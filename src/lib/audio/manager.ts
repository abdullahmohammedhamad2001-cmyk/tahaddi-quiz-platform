"use client";
// The one place that plays sound. Scenes never play audio themselves: they
// announce cues, and the display passes those cues here. Browsers only allow
// sound after a click, so nothing plays until unlock() runs from a button.
import { Howl, Howler } from "howler";
import { asset } from "@/lib/asset";
import { DUCKED_MUSIC, MUSIC, SFX, TONES, VOLUMES, type MusicCue, type SfxCue } from "./cues";

const MUTE_KEY = "tahaddi-muted";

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

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === "1";
    } catch {}
    Howler.mute(this.muted);
  }

  /** Loads every file now so the first cue plays without a delay. */
  preload() {
    for (const cue of Object.keys(SFX) as SfxCue[]) this.sfxTrack(cue);
    for (const cue of Object.keys(MUSIC) as MusicCue[]) this.musicTrack(cue);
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
    const cur = this.current;
    if (!cur?.howl) return;
    cur.howl.fade(cur.howl.volume() as number, this.musicLevel(cur.cue), 400);
  }

  private musicLevel(cue: MusicCue) {
    const layer = MUSIC[cue].layer;
    return layer === "music" && this.ducked ? DUCKED_MUSIC : VOLUMES[layer];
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
