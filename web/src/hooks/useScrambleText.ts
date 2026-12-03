import { useEffect, useState } from 'react';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-';

export function useScrambleText(text: string, trigger: number, reducedMotion: boolean): string {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (reducedMotion || trigger === 0) {
      setDisplay(text);
      return;
    }

    let frame = 0;
    const totalFrames = Math.min(18, Math.max(8, text.length));
    const interval = window.setInterval(() => {
      frame += 1;
      const progress = frame / totalFrames;
      const lockedCount = Math.floor(progress * text.length);

      const next = text
        .split('')
        .map((char, idx) => {
          if (char === ' ') return ' ';
          if (idx < lockedCount) return char;
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        })
        .join('');

      setDisplay(next);
      if (frame >= totalFrames) {
        window.clearInterval(interval);
        setDisplay(text);
      }
    }, 24);

    return () => window.clearInterval(interval);
  }, [text, trigger, reducedMotion]);

  return display;
}
