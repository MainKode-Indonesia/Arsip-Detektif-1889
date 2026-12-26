import { useEffect, useRef, useState } from 'react';
import { CaseDef, CrtSettings, PrologueMessage } from '../types/game';
import { audioEngine } from '../engine/audio';
import { TypewriterText } from './TypewriterText';

interface PrologueChatProps {
  caseDef: CaseDef;
  messages: PrologueMessage[];
  crt: CrtSettings;
  isSending: boolean;
  freshMessageIds: Set<string>;
  onMarkMessageAnimated: (id: string) => void;
  onSendChat: (text: string) => void;
  onAcceptCase: () => void;
  onOpenBoard: () => void;
  onReturnMenu: () => void;
  onQuickSetting: (rawCmd: string) => void;
  onSystemMessage: (text: string) => void;
}

export function PrologueChat({
  caseDef,
  messages,
  crt,
  isSending,
  freshMessageIds,
  onMarkMessageAnimated,
  onSendChat,
  onAcceptCase,
  onOpenBoard,
  onReturnMenu,
  onQuickSetting,
  onSystemMessage,
}: PrologueChatProps) {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [messages, isSending]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = input.trim();
    if (!raw || isSending) return;

    setInput('');
    setHistory((prev) => [raw, ...prev.slice(0, 30)]);
    setHistoryIdx(-1);
    audioEngine.playReturn();

    const lower = raw.toLowerCase().replace(/\s+/g, ' ');

    if (
      lower === 'papan' ||
      lower === 'analisis' ||
      lower === 'catatan' ||
      lower === 'notes' ||
      lower === 'note'
    ) {
      onOpenBoard();
      return;
    }

    if (
      lower === 'berangkat' ||
      lower === 'terima' ||
      lower === 'terima kasus' ||
      lower === 'mulai' ||
      lower === 'mulai penyelidikan' ||
      lower === 'mulai kasus' ||
      lower === 'pergi' ||
      lower === 'pergi tkp' ||
      lower === 'ke tkp' ||
      lower === 'tkp' ||
      lower === 'siap'
    ) {
      onAcceptCase();
      return;
    }

    if (lower === 'menu' || lower === 'kembali' || lower === 'keluar') {
      onReturnMenu();
      return;
    }

    if (lower === 'bantuan' || lower === 'help' || lower === '?') {
      onSystemMessage(
        'Ketik pertanyaan atau tanggapan bebas apa pun untuk berbicara langsung dengan tamu Anda. Anda juga dapat memakai tombol di atas atau ketik "papan", "berangkat", atau "menu".',
      );
      return;
    }

    if (lower.startsWith('crt ') || lower.startsWith('musik ') || lower.startsWith('sfx ')) {
      onQuickSetting(raw);
      return;
    }

    onSendChat(raw);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const nextIdx = Math.min(historyIdx + 1, history.length - 1);
      setHistoryIdx(nextIdx);
      setInput(history[nextIdx]);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setInput('');
      } else {
        const nextIdx = historyIdx - 1;
        setHistoryIdx(nextIdx);
        setInput(history[nextIdx]);
      }
      return;
    }
    if (e.key.length === 1) {
      audioEngine.playKeyClick();
    }
  };

  return (
    <div
      className="flex flex-col h-full w-full min-h-0"
      onClick={() => inputRef.current?.focus()}
    >
      {/* Top bar with status + clickable action buttons */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 border-b text-xs shrink-0 tabular-nums"
        style={{ borderColor: 'var(--crt-border)', color: 'var(--crt-fg-dim)' }}
      >
        <div className="truncate">
          <span style={{ color: 'var(--crt-fg-bright)' }}>
            Kasus {caseDef.number}
          </span>
          <span className="mx-2">·</span>
          <span style={{ color: 'var(--crt-accent)' }}>Kantor Detektif</span>
          <span className="mx-2">·</span>
          <span>Progress 0%</span>
          <span className="mx-2">·</span>
          <span>Tamu: {caseDef.prologue.visitorName}</span>
          <span className="hidden md:inline mx-2">·</span>
          <span className="hidden md:inline">CRT {crt.flicker}%</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              audioEngine.playKeyClick();
              onOpenBoard();
            }}
            className="border px-3 py-1 hover:opacity-85 cursor-pointer whitespace-nowrap"
            style={{ borderColor: 'var(--crt-border-strong)', color: 'var(--crt-fg)' }}
          >
            Papan &amp; Catatan
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAcceptCase();
            }}
            className="border px-3 py-1 font-medium hover:opacity-85 cursor-pointer whitespace-nowrap"
            style={{
              borderColor: 'var(--crt-accent)',
              color: 'var(--crt-bg)',
              backgroundColor: 'var(--crt-accent)',
            }}
          >
            Berangkat ke TKP
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              audioEngine.playKeyClick();
              onReturnMenu();
            }}
            className="border px-2.5 py-1 hover:opacity-85 cursor-pointer whitespace-nowrap"
            style={{ borderColor: 'var(--crt-border)', color: 'var(--crt-fg-dim)' }}
          >
            Menu
          </button>
        </div>
      </div>

      {/* Main conversation scroll area */}
      <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-3 crt-scroll">
        <div className="space-y-1 pb-3 border-b" style={{ borderColor: 'var(--crt-border)' }}>
          <div className="text-xs tracking-widest" style={{ color: 'var(--crt-fg-dim)' }}>
            {caseDef.prologue.locationLabel}
          </div>
          <h2
            className="text-lg font-semibold tracking-wide crt-text-glow-strong"
            style={{ color: 'var(--crt-fg-bright)' }}
          >
            {caseDef.title}
          </h2>
          <div className="text-xs" style={{ color: 'var(--crt-fg-dim)' }}>
            Klien datang menemui Anda: {caseDef.prologue.visitorName} —{' '}
            {caseDef.prologue.visitorRole}.
          </div>
        </div>

        <div className="space-y-3 pt-1">
          {messages.map((msg) => {
            if (msg.role === 'system') {
              return (
                <div
                  key={msg.id}
                  className="text-sm leading-relaxed max-w-[74ch]"
                  style={{ color: 'var(--crt-fg-dim)' }}
                >
                  {msg.text}
                </div>
              );
            }
            if (msg.role === 'error') {
              return (
                <div
                  key={msg.id}
                  className="text-sm leading-relaxed max-w-[74ch]"
                  style={{ color: 'var(--crt-danger)' }}
                >
                  {msg.text}
                </div>
              );
            }
            if (msg.role === 'player') {
              return (
                <div key={msg.id} className="text-sm leading-relaxed max-w-[74ch] pt-1">
                  <span className="font-semibold mr-2" style={{ color: 'var(--crt-accent)' }}>
                    Anda:
                  </span>
                  <span style={{ color: 'var(--crt-fg-bright)' }}>{msg.text}</span>
                </div>
              );
            }
            const shouldAnimate = freshMessageIds.has(msg.id);
            return (
              <div key={msg.id} className="text-sm leading-relaxed max-w-[74ch]">
                <span className="font-semibold mr-2" style={{ color: 'var(--crt-fg-bright)' }}>
                  {msg.speaker || caseDef.prologue.visitorName}:
                </span>
                <span className="italic" style={{ color: 'var(--crt-fg)' }}>
                  <TypewriterText
                    text={msg.text}
                    animate={shouldAnimate}
                    speedMs={20}
                    onProgress={() => endRef.current?.scrollIntoView({ behavior: 'auto' })}
                    onComplete={() => onMarkMessageAnimated(msg.id)}
                  />
                </span>
              </div>
            );
          })}

          {isSending && (
            <div className="text-xs italic pt-1" style={{ color: 'var(--crt-fg-dim)' }}>
              {caseDef.prologue.visitorName} sedang memikirkan jawabannya...
            </div>
          )}
        </div>

        <div
          className="pt-4 mt-4 border-t text-xs leading-relaxed"
          style={{ borderColor: 'var(--crt-border)', color: 'var(--crt-fg-dim)' }}
        >
          Tanyakan apa pun seputar kejadian, waktu, atau orang di sekitar korban. Klik teks
          berjalan jika ingin menampilkannya langsung. Gunakan tombol{' '}
          <span style={{ color: 'var(--crt-fg-bright)' }}>Papan &amp; Catatan</span> untuk menulis
          catatan pribadi, atau{' '}
          <span style={{ color: 'var(--crt-accent)' }}>Berangkat ke TKP</span> saat siap menuju
          Episode 1.
        </div>

        <div ref={endRef} />
      </div>

      {/* Command & Free-Form Chat Prompt */}
      <form
        onSubmit={handleSubmit}
        className="px-6 py-3.5 border-t flex items-center gap-2.5 shrink-0"
        style={{ borderColor: 'var(--crt-border-strong)' }}
      >
        <span
          className="text-sm font-semibold shrink-0 select-none"
          style={{ color: 'var(--crt-accent)' }}
        >
          kantor &gt;
        </span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          disabled={isSending}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            isSending
              ? 'menunggu jawaban...'
              : 'ketik pertanyaan bebas untuk tamu Anda...'
          }
          autoComplete="off"
          spellCheck={false}
          className="flex-1 min-w-0 bg-transparent text-sm focus:outline-none crt-input-native disabled:opacity-60"
          style={{ color: 'var(--crt-fg-bright)' }}
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="border px-3.5 py-1 text-xs font-medium hover:opacity-85 disabled:opacity-40 cursor-pointer shrink-0"
          style={{
            borderColor: 'var(--crt-border-strong)',
            color: 'var(--crt-fg-bright)',
          }}
        >
          Kirim
        </button>
      </form>
    </div>
  );
}
