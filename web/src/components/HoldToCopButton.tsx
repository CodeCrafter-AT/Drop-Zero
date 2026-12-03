import { useEffect, useRef, useState } from 'react';
import { sfx } from '../utils/sfx.ts';

interface HoldToCopButtonProps {
  label: string;
  doneLabel: string;
  completed?: boolean;
  disabled?: boolean;
  audioEnabled: boolean;
  durationMs?: number;
  onConfirm: () => void | Promise<void>;
}

export function HoldToCopButton({
  label,
  doneLabel,
  completed = false,
  disabled = false,
  audioEnabled,
  durationMs = 1500,
  onConfirm,
}: HoldToCopButtonProps) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const lastTickRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  function cancelHold() {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHolding(false);
    setProgress(0);
  }

  function startHold() {
    if (disabled || completed || holding) return;
    setHolding(true);
    startRef.current = performance.now();
    lastTickRef.current = 0;

    const step = (now: number) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(100, (elapsed / durationMs) * 100);
      setProgress(pct);

      if (elapsed - lastTickRef.current >= 220) {
        lastTickRef.current = elapsed;
        sfx.tick(audioEnabled);
      }

      if (pct >= 100) {
        rafRef.current = null;
        setHolding(false);
        setProgress(0);
        sfx.confirm(audioEnabled);
        void onConfirm();
        return;
      }

      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
  }

  return (
    <button
      type="button"
      className={`btn hold-btn ${completed ? '' : 'btn-hold-outline'}`}
      disabled={disabled || completed}
      aria-label={completed ? doneLabel : `${label} (press and hold 1.5 seconds)`}
      onMouseDown={startHold}
      onMouseUp={cancelHold}
      onMouseLeave={cancelHold}
      onTouchStart={(e) => {
        e.preventDefault();
        startHold();
      }}
      onTouchEnd={cancelHold}
      onTouchCancel={cancelHold}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          cancelHold();
        }
      }}
    >
      <span className="hold-fill" style={{ width: `${progress}%` }} />
      <span className="hold-label">
        {completed ? doneLabel : holding ? `HOLDING… ${Math.round(progress)}%` : label}
      </span>
    </button>
  );
}
