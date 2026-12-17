"use client";
// The one place that plays sound. Scenes never play audio themselves: they
// announce cues, and the display passes those cues here. Browsers only allow
// sound after a click, so nothing plays until unlock() runs from a button.
import { Howl, Howler } from "howler";
import { asset } from "@/lib/asset";
import {
  DUCKED_MUSIC,
  MUSIC,
  MUSIC_UNDER_VOICE,
  SFX,
  TONES,
  VOICE,
  VOICE_AFTER_SFX,
  VOICE_VOLUME,
  VOLUMES,
  voiceFile,
  type Cue,
  type MusicCue,
  type SfxCue,
  type VoiceEvent,
} from "./cues";

const MUTE_KEY = "tahaddi-muted";
const VOICE_OFF_KEY = "tahaddi-voice-off";

type Track = { howl: Howl; failed: boolean };

class AudioManager {
  private sfx = new Map<SfxCue, Track>();
  private music = new Map<MusicCue, Track>();
  private current: { cue: MusicCue; howl: Howl | null } | null = null;
  private ducked = false;
  private muted = false;
  private unlocked = false;
  private listeners = new Set<() => void>();
  private fallbackCtx: AudioContext | null = null;
  private voices = new Map<string, Track>();
  private voiceOn = true;
  private speaking: { howl: Howl; id: number; priority: number } | null = null;
  private pending: { timer: ReturnType<typeof setTimeout>; priority: number } | null = null;
  private lastTake = new Map<VoiceEvent, number>();

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === "1";
      this.voiceOn = localStorage.getItem(VOICE_OFF_KEY) !== "1";
    } catch {}
    Howler.mute(this.muted);
  }

  /** Loads every file now so the first cue plays without a delay. */
  preload() {
    for (const cue of Object.keys(SFX) as SfxCue[]) this.sfxTrack(cue);
    for (const cue of Object.keys(MUSIC) as MusicCue[]) this.musicTrack(cue);
    for (const ev of Object.keys(VOICE) as VoiceEvent[]) for (let n = 1; n <= VOICE[ev].count; n++) this.voiceTrack(ev, n);
  }

  /** Call from a click: lets the browser play sound from now on. */
  async unlock() {
    this.preload();
    const ctx = this.ctx();
    if (ctx && ctx.state !== "running") await ctx.resume().catch(() => {});
    this.unlocked = true;
    this.emit();
  }

  get isUnlocked() {
    return this.unlocked;
  }
  get isMuted() {
    return this.muted;
  }
  get isVoiceOn() {
    return this.voiceOn;
  }

  /** Turns the spoken commentary on or off; effects and music keep playing. */
  setVoiceOn(on: boolean) {
    this.voiceOn = on;
    try {
      localStorage.setItem(VOICE_OFF_KEY, on ? "0" : "1");
    } catch {}
    if (!on) this.stopVoice();
    this.emit();
  }

  setMuted(m: boolean) {
    this.muted = m;
    Howler.mute(m);
    try {
      localStorage.setItem(MUTE_KEY, m ? "1" : "0");
    } catch {}
    this.emit();
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }

  /** Plays what a scene announced: an effect (with its spoken line, if any) or "say:<event>". */
  play(cue: Cue): void {
    if (cue.startsWith("say:")) return this.say(cue.slice(4) as VoiceEvent);
    const sfx = cue as SfxCue;
    this.playSfx(sfx);
    const v = VOICE_AFTER_SFX[sfx];
    if (v) this.say(v.event, v.delay);
  }

  /** Speaks one take of a commentary line, after delayMs. A lower priority line never cuts in. */
  say(event: VoiceEvent, delayMs = 0): void {
    if (!this.unlocked || !this.voiceOn) return;
    const priority = VOICE[event].priority;
    if (this.pending && this.pending.priority > priority) return;
    if (this.pending) clearTimeout(this.pending.timer);
    const timer = setTimeout(() => {
      this.pending = null;
      this.speak(event, priority);
    }, delayMs);
    this.pending = { timer, priority };
  }

  private speak(event: VoiceEvent, priority: number) {
    if (!this.unlocked || !this.voiceOn) return;
    const cur = this.speaking;
    if (cur && cur.howl.playing(cur.id)) {
      if (cur.priority > priority) return;
      cur.howl.stop(cur.id);
    }
    const { count } = VOICE[event];
    let n = 1 + Math.floor(Math.random() * count);
    if (count > 1 && n === this.lastTake.get(event)) n = (n % count) + 1;
    this.lastTake.set(event, n);
    const t = this.voiceTrack(event, n);
    if (t.failed || t.howl.state() === "unloaded") return;
    t.howl.volume(VOICE_VOLUME);
    const id = t.howl.play();
    const speaking = { howl: t.howl, id, priority };
    this.speaking = speaking;
    this.refreshMusic(250);
    const done = () => {
      if (this.speaking !== speaking) return;
      this.speaking = null;
      this.refreshMusic(600);
    };
    t.howl.once("end", done, id);
    t.howl.once("stop", done, id);
  }

  private stopVoice() {
    if (this.pending) clearTimeout(this.pending.timer);
    this.pending = null;
    const cur = this.speaking;
    this.speaking = null;
    cur?.howl.stop(cur.id);
    this.refreshMusic(400);
  }

  playSfx(cue: SfxCue): void {
    if (!this.unlocked) return;
    const t = this.sfxTrack(cue);
    const vol = VOLUMES[SFX[cue].layer];
    if (t.failed || t.howl.state() === "unloaded") return this.tone(TONES[cue], vol);
    t.howl.volume(vol);
    t.howl.play();
  }

  /** Starts a music track (fading from the current one). Same track again is a no-op. */
  playMusic(cue: MusicCue, fadeMs = 800): void {
    if (!this.unlocked) return;
    if (this.current?.cue === cue) return;
    this.stopMusic(fadeMs);
    const def = MUSIC[cue];
    const t = this.musicTrack(cue);
    if (t.failed) {
      if (def.fallback) return this.playMusic(def.fallback, fadeMs);
      this.current = { cue, howl: null };
      return this.tone(TONES[cue], VOLUMES[def.layer], 0.18);
    }
    const target = this.musicLevel(cue);
    const id = t.howl.play();
    t.howl.volume(0, id);
    t.howl.fade(0, target, fadeMs, id);
    this.current = { cue, howl: t.howl };
  }

  stopMusic(fadeMs = 600) {
    const cur = this.current;
    this.current = null;
    if (!cur?.howl) return;
    const h = cur.howl;
    if (fadeMs <= 0 || !h.playing()) return void h.stop();
    h.fade(h.volume() as number, 0, fadeMs);
    h.once("fade", () => h.stop());
  }

  pauseMusic() {
    this.current?.howl?.pause();
  }
  resumeMusic() {
    const h = this.current?.howl;
    if (h && !h.playing()) h.play();
  }

  /** Lowers the background music while a question is on screen. */
  duck(on: boolean) {
    if (this.ducked === on) return;
    this.ducked = on;
    this.refreshMusic(400);
  }

  /** Moves the playing music to the level it should be at now. */
  private refreshMusic(ms: number) {
    const cur = this.current;
    if (!cur?.howl) return;
    cur.howl.fade(cur.howl.volume() as number, this.musicLevel(cur.cue), ms);
  }

  private musicLevel(cue: MusicCue) {
    const layer = MUSIC[cue].layer;
    const base = layer === "music" && this.ducked ? DUCKED_MUSIC : VOLUMES[layer];
    return this.speaking ? base * MUSIC_UNDER_VOICE : base;
  }

  private voiceTrack(event: VoiceEvent, n: number) {
    const file = voiceFile(event, n);
    let t = this.voices.get(file);
    if (!t) {
      t = this.load(file, false);
      this.voices.set(file, t);
    }
    return t;
  }

  private sfxTrack(cue: SfxCue) {
    let t = this.sfx.get(cue);
    if (!t) {
      t = this.load(SFX[cue].file, false);
      this.sfx.set(cue, t);
    }
    return t;
  }

  private musicTrack(cue: MusicCue) {
    let t = this.music.get(cue);
    if (!t) {
      const def = MUSIC[cue];
      t = this.load(def.file, def.loop);
      this.music.set(cue, t);
      const track = t;
      // a looping track that fails after it started: switch to its fallback
      track.howl.on("loaderror", () => {
        if (this.current?.cue === cue) {
          this.current = null;
          if (def.fallback) this.playMusic(def.fallback);
        }
      });
    }
    return t;
  }

  private load(file: string, loop: boolean): Track {
    const track: Track = { howl: null as unknown as Howl, failed: false };
    track.howl = new Howl({
      src: [asset(file)],
      loop,
      preload: true,
      onloaderror: () => {
        track.failed = true;
      },
      onplayerror: () => {
        track.howl.once("unlock", () => track.howl.play());
      },
    });
    return track;
  }

  private ctx(): AudioContext | null {
    if (Howler.ctx) return Howler.ctx;
    if (!this.fallbackCtx && typeof AudioContext !== "undefined") this.fallbackCtx = new AudioContext();
    return this.fallbackCtx;
  }

  /** A short tone sequence made in the browser, for a cue whose file is missing. */
  private tone(notes: number[], volume: number, step = 0.12) {
    if (this.muted || !notes.length) return;
    const ctx = this.ctx();
    if (!ctx) return;
    const out = Howler.ctx && Howler.masterGain ? Howler.masterGain : ctx.destination;
    const start = ctx.currentTime + 0.01;
    notes.forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = hz;
      const t0 = start + i * step;
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(0.25 * volume, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + step * 1.6);
      osc.connect(gain).connect(out);
      osc.start(t0);
      osc.stop(t0 + step * 1.7);
    });
  }

  private emit() {
    for (const fn of this.listeners) fn();
  }
}

let instance: AudioManager | null = null;

/** The shared audio manager (browser only). */
export function getAudio() {
  if (typeof window === "undefined") return null;
  instance ??= new AudioManager();
  return instance;
}

export type { AudioManager };
