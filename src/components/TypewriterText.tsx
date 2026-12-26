import { useEffect, useState } from 'react';
import { audioEngine } from '../engine/audio';

interface TypewriterTextProps {
  text: string;
  animate?: boolean;
  speedMs?: number;
  className?: string;
  onProgress?: () => void;
  onComplete?: () => void;
}

export function TypewriterText({
  text,
  animate = false,
  speedMs = 20,
  className,
  onProgress,
  onComplete,
}: TypewriterTextProps) {
  const [shownLen, setShownLen] = useState(() => (animate ? 0 : text.length));

  useEffect(() => {
    if (!animate) {
      setShownLen(text.length);
      return;
    }

    setShownLen(0);
    let idx = 0;
    const timer = window.setInterval(() => {
      idx += 1;
      setShownLen(idx);
      const ch = text[idx - 1];
      if (ch && ch !== ' ' && ch !== '\n') {
        audioEngine.playTypewriterTick();
      }
      if (idx % 6 === 0 || idx === text.length) {
        onProgress?.();
      }
      if (idx >= text.length) {
        window.clearInterval(timer);
        onComplete?.();
      }
    }, speedMs);

    return () => window.clearInterval(timer);
  }, [text, animate, speedMs]);

  const isTyping = animate && shownLen < text.length;

  return (
    <span
      className={className}
      title={isTyping ? 'Klik untuk menampilkan seluruh teks' : undefined}
      onClick={() => {
        if (isTyping) {
          setShownLen(text.length);
          onComplete?.();
        }
      }}
      style={isTyping ? { cursor: 'pointer' } : undefined}
    >
      {text.slice(0, shownLen)}
      {isTyping && (
        <span
          className="inline-block w-1.5 h-3.5 align-middle ml-0.5 crt-caret"
          style={{ backgroundColor: 'currentColor' }}
          aria-hidden="true"
        />
      )}
    </span>
  );
}
