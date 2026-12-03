import { forwardRef, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion.ts';

interface MagneticButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  strength?: number;
}

export const MagneticButton = forwardRef<HTMLButtonElement, MagneticButtonProps>(
  function MagneticButton(
    { children, strength = 0.22, className = '', style, onMouseMove, onMouseLeave, ...rest },
    forwardedRef,
  ) {
    const innerRef = useRef<HTMLButtonElement>(null);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const reducedMotion = useReducedMotion();

    return (
      <button
        ref={(node) => {
          innerRef.current = node;
          if (typeof forwardedRef === 'function') forwardedRef(node);
          else if (forwardedRef) forwardedRef.current = node;
        }}
        className={className}
        style={{
          ...style,
          transform:
            reducedMotion || (offset.x === 0 && offset.y === 0)
              ? undefined
              : `translate3d(${offset.x}px, ${offset.y}px, 0)`,
          transition:
            offset.x === 0 && offset.y === 0
              ? 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), background 0.15s ease, color 0.15s ease, border-color 0.15s ease'
              : 'transform 0.06s linear',
        }}
        onMouseMove={(e) => {
          onMouseMove?.(e);
          if (reducedMotion || rest.disabled || !innerRef.current) return;
          const rect = innerRef.current.getBoundingClientRect();
          const x = (e.clientX - (rect.left + rect.width / 2)) * strength;
          const y = (e.clientY - (rect.top + rect.height / 2)) * strength;
          setOffset({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
        }}
        onMouseLeave={(e) => {
          onMouseLeave?.(e);
          setOffset({ x: 0, y: 0 });
        }}
        {...rest}
      >
        {children}
      </button>
    );
  },
);
