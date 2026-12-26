import { useEffect, useRef, useState } from 'react';
import { CASE_LIST } from '../data/cases';
import { CaseId, CaseSaveSummary, CrtSettings } from '../types/game';

interface BootMenuProps {
  activeCaseId: CaseId;
  hasSavedProgress: boolean;
  caseSaves: Partial<Record<CaseId, CaseSaveSummary>>;
  crt: CrtSettings;
  onStartCase: (caseId: CaseId) => void;
  onContinue: () => void;
  onOpenCommand: (cmd: string) => void;
}

export function BootMenu({
  activeCaseId,
  hasSavedProgress,
  caseSaves,
  crt,
  onStartCase,
  onContinue,
  onOpenCommand,
}: BootMenuProps) {
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<string>('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const resolveCase = (raw: string): CaseId | null => {
    const q = raw.trim().toLowerCase().replace(/\s+/g, '_');
    if (q === '1' || q === 'jam_2317' || q === 'jam' || q === 'blackwood') return 'jam_2317';
    if (q === '2' || q === 'teater_kabut' || q === 'teater' || q === 'bellini') return 'teater_kabut';
    if (q === '3' || q === 'ekspres_tengah_malam' || q === 'ekspres' || q === 'kereta') {
      return 'ekspres_tengah_malam';
    }
    return null;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim().toLowerCase();
    setInput('');
    if (!q) return;

    const directCase = resolveCase(q);
    if (directCase) {
      onStartCase(directCase);
      return;
    }

    if (q.startsWith('mulai ') || q.startsWith('kasus ') || q.startsWith('buka ')) {
      const arg = q.split(/\s+/).slice(1).join(' ');
      const picked = resolveCase(arg);
      if (picked) {
        onStartCase(picked);
        return;
      }
      setFeedback(`Kasus "${arg}" tidak ditemukan. Ketik 1, 2, atau 3.`);
      return;
    }

    if (q === 'mulai' || q === 'start') {
      onStartCase('jam_2317');
      return;
    }

    if (q === 'lanjut' || q === 'continue' || q === 'sambung') {
      if (hasSavedProgress) {
        onContinue();
      } else {
        setFeedback('Belum ada berkas tersimpan. Ketik 1, 2, atau 3 untuk memulai dari Episode 1.');
      }
      return;
    }

    if (
      q === 'pengaturan' ||
      q === 'crt' ||
      q.startsWith('crt ') ||
      q.startsWith('musik ') ||
      q.startsWith('sfx ')
    ) {
      if (q === 'pengaturan' || q === 'crt') {
        setFeedback(
          `CRT: warna ${crt.theme} · kedip ${crt.flicker}% · scanline ${crt.scanline}%. Contoh: "crt warna hijau" atau "crt kedip 10".`,
        );
        return;
      }
      onOpenCommand(q);
      return;
    }

    if (q === 'panduan' || q === 'bantuan' || q === 'help') {
      onContinue();
      onOpenCommand('bantuan');
      return;
    }

    setFeedback(
      `Perintah "${q}" tidak dikenali. Ketik 1, 2, atau 3 untuk masuk kasus (mulai Episode 1), "lanjut" untuk sesi terakhir, atau "pengaturan".`,
    );
  };

  return (
    <div
      className="flex flex-col justify-between h-full w-full px-7 sm:px-10 py-8 max-w-5xl mx-auto"
      onClick={() => inputRef.current?.focus()}
    >
      <div className="space-y-6 my-auto overflow-y-auto crt-scroll pr-1">
        <div className="space-y-2">
          <div className="text-xs tracking-widest" style={{ color: 'var(--crt-fg-dim)' }}>
            ARSIP KEPOLISIAN LONDON · TERMINAL DETEKTIF 1984
          </div>
          <h1
            className="font-crt-display text-5xl md:text-6xl leading-none tracking-wide crt-text-glow-strong"
            style={{ color: 'var(--crt-fg-bright)', textWrap: 'balance' }}
          >
            PILIH BERKAS KASUS
          </h1>
          <p className="text-sm max-w-2xl leading-relaxed" style={{ color: 'var(--crt-fg)' }}>
            Setiap kasus diawali percakapan langsung dengan klien atau polisi di kantor Anda,
            dilanjutkan 3 episode investigasi dengan papan analisis elastis, petunjuk tersembunyi,
            inspeksi barang bukti 3D, dan alur cerita bercabang.
          </p>
        </div>

        {/* All Cases Directory (no pill badges, no buttons — pure retro CRT typography) */}
        <div
          className="divide-y border-t border-b"
          style={{ borderColor: 'var(--crt-border)' }}
        >
          {CASE_LIST.map((c) => {
            const saved = caseSaves[c.id];
            const isLast = c.id === activeCaseId && hasSavedProgress;
            const statusText = saved?.endingCode
              ? `selesai: ${saved.endingCode} · ${saved.progressPct ?? 100}%`
              : saved
                ? `terakhir: Ep ${saved.episode}/3 · ${saved.progressPct ?? 0}%`
                : 'belum dimulai';

            return (
              <div
                key={c.id}
                className="py-4 flex flex-col md:flex-row md:items-center gap-4 md:gap-6"
                style={{ borderColor: 'var(--crt-border)' }}
              >
                <pre
                  className="hidden sm:block text-[10px] leading-[1.15] shrink-0 crt-text-glow"
                  style={{ color: 'var(--crt-fg-dim)' }}
                >
                  {c.asciiEmblem}
                </pre>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span
                      className="text-base font-semibold tracking-wide crt-text-glow-strong"
                      style={{ color: 'var(--crt-fg-bright)' }}
                    >
                      {c.number}. {c.title}
                    </span>
                    <span className="text-xs" style={{ color: 'var(--crt-fg-dim)' }}>
                      {c.id} · {c.difficulty} · {c.episodes.length} episode · {statusText}
                      {isLast ? ' · sesi aktif' : ''}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--crt-fg)' }}>
                    {c.shortPremise}
                  </p>
                  <div className="text-xs leading-relaxed" style={{ color: 'var(--crt-fg-dim)' }}>
                    Objektif: {c.finalObjective}
                  </div>
                </div>

                <div className="flex md:flex-col items-center md:items-end gap-2 shrink-0 text-xs">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onStartCase(c.id);
                    }}
                    className="border px-3.5 py-1.5 font-medium hover:opacity-85 cursor-pointer whitespace-nowrap"
                    style={{
                      borderColor: 'var(--crt-accent)',
                      color: 'var(--crt-bg)',
                      backgroundColor: 'var(--crt-accent)',
                    }}
                  >
                    Mulai Kasus {c.number}
                  </button>
                  {isLast && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onContinue();
                      }}
                      className="border px-3 py-1 hover:opacity-85 cursor-pointer whitespace-nowrap"
                      style={{
                        borderColor: 'var(--crt-border-strong)',
                        color: 'var(--crt-fg-bright)',
                      }}
                    >
                      Lanjutkan Sesi
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="text-xs space-y-1" style={{ color: 'var(--crt-fg-dim)' }}>
          <div>
            Klik tombol <span style={{ color: 'var(--crt-fg-bright)' }}>Mulai Kasus</span> atau ketik{' '}
            <span style={{ color: 'var(--crt-fg-bright)' }}>1</span>,{' '}
            <span style={{ color: 'var(--crt-fg-bright)' }}>2</span>, atau{' '}
            <span style={{ color: 'var(--crt-fg-bright)' }}>3</span>
            {hasSavedProgress && (
              <>
                {' '}· ketik <span style={{ color: 'var(--crt-fg-bright)' }}>lanjut</span> untuk meneruskan sesi terakhir
              </>
            )}
          </div>
          <div>
            Perintah lain: <span style={{ color: 'var(--crt-fg-bright)' }}>pengaturan</span> ·{' '}
            <span style={{ color: 'var(--crt-fg-bright)' }}>panduan</span> ·{' '}
            <span style={{ color: 'var(--crt-fg-bright)' }}>crt warna hijau</span> ·{' '}
            <span style={{ color: 'var(--crt-fg-bright)' }}>musik off</span>
          </div>
        </div>

        {feedback && (
          <div className="text-xs leading-relaxed" style={{ color: 'var(--crt-accent)' }}>
            {feedback}
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="pt-4 mt-4 border-t flex items-center gap-2.5 shrink-0"
        style={{ borderColor: 'var(--crt-border-strong)' }}
      >
        <span className="text-sm font-semibold shrink-0" style={{ color: 'var(--crt-accent)' }}>
          &gt;
        </span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="ketik nomor kasus (1 / 2 / 3) lalu tekan Enter..."
          autoComplete="off"
          spellCheck={false}
          className="flex-1 bg-transparent text-sm focus:outline-none crt-input-native"
          style={{ color: 'var(--crt-fg-bright)' }}
        />
      </form>
    </div>
  );
}
