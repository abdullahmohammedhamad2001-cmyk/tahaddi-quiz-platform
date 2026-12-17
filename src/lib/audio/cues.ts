// Every sound the display can play, in one place. To change a sound, replace
// the file under /public/assets/audio with the same name, or point a cue at
// another file here. A missing file never breaks the show: a short tone made
// in the browser plays instead.

export type SfxCue =
  | "intro"
  | "team-in"
  | "round"
  | "question"
  | "tick"
  | "hurry"
  | "time-up"
  | "correct"
  | "wrong"
  | "points"
  | "lifeline"
  | "glass-break"
  | "challenge"
  | "drumroll"
  | "crowd-cheer";

export type MusicCue = "bg-loop" | "opening-theme" | "victory";

/** Volume layers: background music, effects, and the big moments. */
export type Layer = "music" | "sfx" | "climax";
export const VOLUMES: Record<Layer, number> = { music: 0.25, sfx: 0.8, climax: 1 };
/** Music level while a question is on screen. */
export const DUCKED_MUSIC = 0.07;

export const SFX: Record<SfxCue, { file: string; layer: Layer }> = {
  intro: { file: "/assets/audio/sfx/intro.mp3", layer: "climax" },
  "team-in": { file: "/assets/audio/sfx/team-in.mp3", layer: "sfx" },
  round: { file: "/assets/audio/sfx/round.mp3", layer: "sfx" },
  question: { file: "/assets/audio/sfx/question.mp3", layer: "sfx" },
  tick: { file: "/assets/audio/sfx/tick.mp3", layer: "sfx" },
  hurry: { file: "/assets/audio/sfx/hurry.mp3", layer: "sfx" },
  "time-up": { file: "/assets/audio/sfx/time-up.mp3", layer: "climax" },
  correct: { file: "/assets/audio/sfx/correct.mp3", layer: "climax" },
  wrong: { file: "/assets/audio/sfx/wrong.mp3", layer: "sfx" },
  points: { file: "/assets/audio/sfx/points.mp3", layer: "sfx" },
  lifeline: { file: "/assets/audio/sfx/lifeline.mp3", layer: "sfx" },
  "glass-break": { file: "/assets/audio/sfx/glass-break.mp3", layer: "sfx" },
  challenge: { file: "/assets/audio/sfx/challenge.mp3", layer: "climax" },
  drumroll: { file: "/assets/audio/sfx/drumroll.mp3", layer: "climax" },
  "crowd-cheer": { file: "/assets/audio/sfx/crowd-cheer.mp3", layer: "climax" },
};

/**
 * Music tracks. All three are cut from the platform's quiz theme: the opening
 * is its first 15 s, the victory its last 14 s (starting 1.7 s in, when the
 * winner is revealed). If a file goes missing, the opening falls back to the
 * background loop and the victory to a short tone.
 */
export const MUSIC: Record<MusicCue, { file: string; loop: boolean; layer: Layer; fallback?: MusicCue }> = {
  "bg-loop": { file: "/assets/audio/music/bg-loop.mp3", loop: true, layer: "music" },
  "opening-theme": { file: "/assets/audio/music/opening-theme.mp3", loop: false, layer: "climax", fallback: "bg-loop" },
  victory: { file: "/assets/audio/music/victory.mp3", loop: false, layer: "climax" },
};

/** Notes (Hz) of the stand-in tone for each cue, when its file is missing. */
export const TONES: Record<SfxCue | MusicCue, number[]> = {
  intro: [392, 523, 659, 784],
  "team-in": [330, 440],
  round: [523, 784],
  question: [660],
  tick: [1200],
  hurry: [880, 880, 880],
  "time-up": [300, 200],
  correct: [660, 880, 1046],
  wrong: [240, 180],
  points: [784, 1046],
  lifeline: [523, 659, 784],
  "glass-break": [1800, 1400, 1000],
  challenge: [440, 330, 440, 330],
  drumroll: [200, 200, 200, 200, 200, 200],
  "crowd-cheer": [523, 659, 784, 1046],
  "bg-loop": [],
  "opening-theme": [392, 523, 659, 784, 1046],
  victory: [523, 659, 784, 1046, 784, 1046],
};

/**
 * Spoken commentary: short Arabic lines by an Iraqi commentator voice
 * (ElevenLabs "Muammal al-Abbas"), several takes per moment. Files are
 * /assets/audio/voice/{event}-{n}.mp3, n from 1 to count; one is picked at
 * random, never the same one twice in a row. A higher priority line is never
 * cut off by a lower one. To add a take, drop the file in and raise count.
 */
export type VoiceEvent =
  | "welcome"
  | "round"
  | "tiebreak"
  | "question"
  | "hurry"
  | "timeup"
  | "correct"
  | "wrong"
  | "lifeline"
  | "challenge"
  | "scores"
  | "congrats";

/** A scene can ask for a spoken line directly with "say:<event>". */
export type VoiceCue = `say:${VoiceEvent}`;
/** Anything a scene can announce: a sound effect or a spoken line. */
export type Cue = SfxCue | VoiceCue;

export const VOICE: Record<VoiceEvent, { count: number; priority: number }> = {
  welcome: { count: 3, priority: 3 },
  round: { count: 3, priority: 2 },
  tiebreak: { count: 2, priority: 3 },
  question: { count: 4, priority: 1 },
  hurry: { count: 3, priority: 2 },
  timeup: { count: 3, priority: 3 },
  correct: { count: 5, priority: 3 },
  wrong: { count: 4, priority: 3 },
  lifeline: { count: 2, priority: 2 },
  challenge: { count: 2, priority: 3 },
  scores: { count: 3, priority: 1 },
  congrats: { count: 3, priority: 4 },
};

export const voiceFile = (event: VoiceEvent, n: number) => `/assets/audio/voice/${event}-${n}.mp3`;

/** Effects that also bring a spoken line, and how long after the effect it starts (ms). */
export const VOICE_AFTER_SFX: Partial<Record<SfxCue, { event: VoiceEvent; delay: number }>> = {
  intro: { event: "welcome", delay: 2200 },
  question: { event: "question", delay: 600 },
  hurry: { event: "hurry", delay: 300 },
  "time-up": { event: "timeup", delay: 500 },
  correct: { event: "correct", delay: 700 },
  wrong: { event: "wrong", delay: 450 },
  lifeline: { event: "lifeline", delay: 1000 },
  challenge: { event: "challenge", delay: 500 },
  "crowd-cheer": { event: "congrats", delay: 1500 },
};

/** Spoken lines play at this level; all music is lowered to MUSIC_UNDER_VOICE times its level meanwhile. */
export const VOICE_VOLUME = 1;
export const MUSIC_UNDER_VOICE = 0.3;
