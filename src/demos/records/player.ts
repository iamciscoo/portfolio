import { useEffect, useRef, useState } from "react";
export const tracks = [
  {
    title: "Harbour Lights",
    artist: "Maji Trio",
    genre: "Coastal jazz",
    price: 54000,
    notes: [0, 7, 10, 14, 12, 10, 7, 3],
    tempo: 96,
  },
  {
    title: "Night Bus",
    artist: "Kito FM",
    genre: "Broken beat",
    price: 46000,
    notes: [0, 3, 7, 12, 10, 7, 5, 3],
    tempo: 112,
  },
  {
    title: "After Rain",
    artist: "Asha K.",
    genre: "Ambient",
    price: 48000,
    notes: [0, 5, 9, 16, 12, 9, 7, 5],
    tempo: 80,
  },
];
export function usePlayer() {
  const audio = useRef<AudioContext | null>(null);
  const analyser = useRef<AnalyserNode | null>(null);
  const [active, select] = useState(-1);
  const [current, choose] = useState(0);
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  function play(index: number) {
    void audio.current?.close();
    analyser.current = null;
    audio.current = null;
    if (index < 0 || active === index) {
      select(-1);
      return;
    }
    const ctx = new AudioContext();
    audio.current = ctx;
    const spectrum = ctx.createAnalyser();
    spectrum.fftSize = 2048;
    spectrum.connect(ctx.destination);
    analyser.current = spectrum;
    select(index);
    choose(index);
    const { notes, tempo } = tracks[index];
    const beat = 30 / tempo;
    // Two voices with short attack and a longer tail, four bars per preview.
    function tone(semitones: number, start: number, level: number) {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.frequency.value = 220 * 2 ** (semitones / 12);
      osc.type = "triangle";
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(level, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + beat * 2);
      osc.connect(gain).connect(spectrum);
      osc.start(start);
      osc.stop(start + beat * 2);
      return osc;
    }
    const start = ctx.currentTime + 0.04;
    for (let i = 0; i < 32; i++) {
      const at = start + i * beat;
      const root = [0, -2, -5, -7][Math.floor(i / 8)];
      if (i % 4 === 0) tone(root - 12, at, 0.13);
      const note = tone(root + notes[i % 8], at, 0.085);
      if (i === 31)
        note.onended = () => {
          if (audio.current === ctx) {
            select(-1);
            analyser.current = null;
            audio.current = null;
            void ctx.close();
          }
        };
    }
  }
  return { active, current, play, analyser };
}
