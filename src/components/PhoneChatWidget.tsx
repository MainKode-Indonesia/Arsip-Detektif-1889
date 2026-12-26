import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Send, Smartphone, Wifi, X } from 'lucide-react';
import { CaseDef, PrologueMessage, WitnessId } from '../types/game';
import { audioEngine } from '../engine/audio';
import { TypewriterText } from './TypewriterText';

interface PhoneChatWidgetProps {
  open: boolean;
  caseDef: CaseDef;
  metWitnesses: WitnessId[];
  activeNpcId: WitnessId | null;
  npcChats: Record<WitnessId, PrologueMessage[]>;
  inventoryIds: string[];
  witnessPressure: Record<WitnessId, number>;
  isSending: boolean;
  freshMessageIds: Set<string>;
  onMarkMessageAnimated: (id: string) => void;
  onToggleOpen: () => void;
  onSelectContact: (wid: WitnessId | null) => void;
  onSendMessage: (npcId: WitnessId, text: string) => void;
}

function getInitials(name: string): string {
  return name
    .replace(/^(Dr\.|Sir|Lady|Inspektur|Baroness)\s+/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function PhoneChatWidget({
  open,
  caseDef,
  metWitnesses,
  activeNpcId,
  npcChats,
  inventoryIds,
  witnessPressure,
  isSending,
  freshMessageIds,
  onMarkMessageAnimated,
  onToggleOpen,
  onSelectContact,
  onSendMessage,
}: PhoneChatWidgetProps) {
  const [draft, setDraft] = useState('');
  const [showEvidenceRow, setShowEvidenceRow] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  // Strict rule: only NPCs the player has already met AND exist in active case
  const activeContacts = metWitnesses.filter((wid) => Boolean(caseDef.witnesses[wid]));
  const currentNpc = activeNpcId ? caseDef.witnesses[activeNpcId] : null;
  const messages = activeNpcId ? npcChats[activeNpcId] ?? [] : [];

  useEffect(() => {
    if (open && currentNpc) {
      inputRef.current?.focus();
    }
  }, [open, currentNpc]);

  useEffect(() => {
    if (open && currentNpc) {
      endRef.current?.scrollIntoView({ behavior: 'auto' });
    }
  }, [open, currentNpc, messages.length, isSending]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onToggleOpen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onToggleOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeNpcId || !draft.trim() || isSending) return;
    const text = draft.trim();
    setDraft('');
    audioEngine.playReturn();
    onSendMessage(activeNpcId, text);
  };

  return (
    <div className="fixed right-5 bottom-5 z-50 flex flex-col items-end gap-3 pointer-events-none">
      {/* Expanded WhatsApp-style Smartphone Window */}
      {open && (
        <div
          className="pointer-events-auto w-[340px] max-w-[calc(100vw-2.5rem)] h-[540px] max-h-[calc(100vh-7rem)] rounded-[28px] border-2 bg-[#0b141a] shadow-2xl flex flex-col overflow-hidden"
          style={{
            borderColor: '#2f3d44',
            boxShadow: '0 22px 60px rgba(0,0,0,0.75)',
          }}
        >
          {/* Phone speaker notch + status bar */}
          <div className="px-5 pt-2 pb-1.5 bg-[#0f1a20] flex items-center justify-between text-[10px] text-[#aebac1] select-none shrink-0">
            <span className="tabular-nums font-medium">23:17</span>
            <div className="w-16 h-1.5 rounded-full bg-[#243239]" />
            <div className="flex items-center gap-1.5">
              <Wifi className="w-3 h-3" />
              <span>89%</span>
            </div>
          </div>

          {/* App Header (WhatsApp style) */}
          <div className="px-3 py-2.5 bg-[#1f2c34] border-b border-[#2a3942] flex items-center gap-2.5 shrink-0">
            {currentNpc ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onSelectContact(null);
                    audioEngine.playKeyClick();
                  }}
                  title="Daftar kontak"
                  className="p-1 text-[#d1d7db] hover:bg-[#2a3942] rounded-full cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="w-8 h-8 rounded-full bg-[#005c4b] text-[#e9edef] flex items-center justify-center text-xs font-semibold shrink-0">
                  {getInitials(currentNpc.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-[#e9edef] truncate">
                    {currentNpc.name}
                  </div>
                  <div className="text-[10px] text-[#25d366] truncate">
                    {isSending
                      ? 'mengetik...'
                      : `aktif · ${caseDef.locations[currentNpc.location]?.shortName ?? currentNpc.location} · tekanan ${witnessPressure[currentNpc.id] ?? 0}`}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="w-7 h-7 rounded-full bg-[#00a884] text-[#0b141a] flex items-center justify-center shrink-0">
                  <Smartphone className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-[#e9edef]">Kontak Saksi</div>
                  <div className="text-[10px] text-[#8696a0]">
                    {activeContacts.length} kontak ditemui &amp; aktif
                  </div>
                </div>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                onToggleOpen();
                audioEngine.playKeyClick();
              }}
              title="Tutup ponsel [ESC]"
              className="p-1 text-[#aebac1] hover:bg-[#2a3942] rounded-full cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body: Contact List OR Chat Thread */}
          {!currentNpc ? (
            <div className="flex-1 min-h-0 overflow-y-auto bg-[#0b141a] divide-y divide-[#1f2c34]">
              {activeContacts.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center px-6 text-center space-y-2">
                  <div className="text-xs font-semibold text-[#d1d7db]">
                    Belum Ada Kontak Aktif
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#8696a0]">
                    Kontak hanya muncul setelah Anda bertemu langsung dengan orang di lokasi
                    kejadian. Jelajahi ruangan lain terlebih dahulu.
                  </p>
                </div>
              ) : (
                activeContacts.map((wid) => {
                  const w = caseDef.witnesses[wid];
                  const thread = npcChats[wid] ?? [];
                  const lastMsg = thread[thread.length - 1];
                  const locName = caseDef.locations[w.location]?.shortName ?? w.location;
                  return (
                    <button
                      key={wid}
                      type="button"
                      onClick={() => {
                        onSelectContact(wid);
                        audioEngine.playKeyClick();
                      }}
                      className="w-full px-3.5 py-3 flex items-center gap-3 hover:bg-[#1f2c34] transition-colors text-left cursor-pointer"
                    >
                      <div className="relative shrink-0">
                        <div className="w-10 h-10 rounded-full bg-[#2a3942] text-[#e9edef] flex items-center justify-center text-xs font-semibold">
                          {getInitials(w.name)}
                        </div>
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#25d366] border-2 border-[#0b141a]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-semibold text-[#e9edef] truncate">
                            {w.name}
                          </span>
                          <span className="text-[10px] text-[#25d366] shrink-0">aktif</span>
                        </div>
                        <div className="text-[10px] text-[#8696a0] truncate mt-0.5">
                          {lastMsg ? lastMsg.text : `${w.role} · ${locName}`}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          ) : (
            <>
              {/* Chat bubbles area */}
              <div
                className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-2"
                style={{
                  backgroundColor: '#0b141a',
                  backgroundImage:
                    'radial-gradient(rgba(255,255,255,0.03) 1px, transparent 1px)',
                  backgroundSize: '18px 18px',
                }}
              >
                <div className="text-center text-[10px] text-[#8696a0] bg-[#182229] px-2.5 py-1 rounded-lg mx-auto max-w-[92%] mb-2">
                  {currentNpc.role} · {caseDef.locations[currentNpc.location]?.shortName ?? currentNpc.location}
                </div>

                {messages.map((msg) => {
                  if (msg.role === 'player') {
                    return (
                      <div key={msg.id} className="flex justify-end">
                        <div className="max-w-[84%] rounded-xl rounded-tr-sm bg-[#005c4b] text-[#e9edef] px-3 py-2 text-xs leading-relaxed break-words">
                          {msg.text}
                        </div>
                      </div>
                    );
                  }
                  if (msg.role === 'error') {
                    return (
                      <div key={msg.id} className="flex justify-start">
                        <div className="max-w-[90%] rounded-xl bg-[#3b1c1c] text-[#f4b6b6] px-3 py-2 text-[11px] leading-relaxed break-words">
                          {msg.text}
                        </div>
                      </div>
                    );
                  }
                  if (msg.role === 'system') {
                    return (
                      <div key={msg.id} className="text-center text-[10px] text-[#8696a0] px-2 py-1">
                        {msg.text}
                      </div>
                    );
                  }
                  const shouldAnimate = freshMessageIds.has(msg.id);
                  return (
                    <div key={msg.id} className="flex justify-start">
                      <div className="max-w-[86%] rounded-xl rounded-tl-sm bg-[#202c33] text-[#e9edef] px-3 py-2 text-xs leading-relaxed break-words">
                        <TypewriterText
                          text={msg.text}
                          animate={shouldAnimate}
                          speedMs={20}
                          onProgress={() => endRef.current?.scrollIntoView({ behavior: 'auto' })}
                          onComplete={() => onMarkMessageAnimated(msg.id)}
                        />
                      </div>
                    </div>
                  );
                })}

                {isSending && (
                  <div className="flex justify-start">
                    <div className="rounded-xl rounded-tl-sm bg-[#202c33] text-[#8696a0] px-3 py-2 text-xs italic">
                      {currentNpc.name.split(' ')[0]} sedang mengetik...
                    </div>
                  </div>
                )}
                <div ref={endRef} />
              </div>

              {/* Optional quick evidence mention drawer */}
              {showEvidenceRow && inventoryIds.length > 0 && (
                <div className="px-2.5 py-2 bg-[#141f26] border-t border-[#2a3942] flex flex-wrap gap-1.5 max-h-24 overflow-y-auto shrink-0">
                  {inventoryIds.map((id) => {
                    const item = caseDef.evidence[id];
                    const label = item?.name ?? id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setDraft((d) =>
                            d ? `${d} tentang ${label}` : `Apa yang Anda ketahui tentang ${label}?`,
                          );
                          setShowEvidenceRow(false);
                          inputRef.current?.focus();
                        }}
                        className="text-[10px] px-2 py-1 rounded bg-[#202c33] text-[#d1d7db] hover:bg-[#2a3942] cursor-pointer"
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Message input bar */}
              <form
                onSubmit={handleSubmit}
                className="px-2.5 py-2 bg-[#1f2c34] border-t border-[#2a3942] flex items-center gap-2 shrink-0"
              >
                {inventoryIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowEvidenceRow((v) => !v)}
                    title="Sebut barang bukti"
                    className="px-2 py-1.5 rounded-full text-[10px] font-semibold bg-[#2a3942] text-[#aebac1] hover:text-[#e9edef] cursor-pointer shrink-0"
                  >
                    Bukti
                  </button>
                )}
                <input
                  ref={inputRef}
                  type="text"
                  value={draft}
                  disabled={isSending}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key.length === 1) audioEngine.playKeyClick();
                  }}
                  placeholder={isSending ? 'Menunggu balasan...' : 'Ketik pesan...'}
                  autoComplete="off"
                  spellCheck={false}
                  className="flex-1 min-w-0 rounded-full bg-[#2a3942] px-3.5 py-2 text-xs text-[#e9edef] placeholder-[#8696a0] focus:outline-none disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={isSending || !draft.trim()}
                  title="Kirim pesan"
                  className="w-8 h-8 rounded-full bg-[#00a884] text-[#0b141a] flex items-center justify-center hover:opacity-90 disabled:opacity-40 cursor-pointer shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </>
          )}

          {/* Home indicator bar */}
          <div className="py-1.5 bg-[#0f1a20] flex justify-center shrink-0">
            <div className="w-24 h-1 rounded-full bg-[#36454e]" />
          </div>
        </div>
      )}

      {/* Floating Bottom-Right Smartphone Launcher Button */}
      <button
        type="button"
        onClick={() => {
          onToggleOpen();
          audioEngine.playKeyClick();
        }}
        title="Buka ponsel untuk chat saksi yang sudah ditemui"
        className="pointer-events-auto relative w-14 h-14 rounded-full bg-[#00a884] text-[#0b141a] border-2 border-[#0b141a] shadow-xl flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
        style={{ boxShadow: '0 8px 28px rgba(0, 168, 132, 0.35)' }}
      >
        {open ? <X className="w-6 h-6" /> : <Smartphone className="w-6 h-6" />}
        {!open && activeContacts.length > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-[#25d366] text-[#0b141a] text-[10px] font-bold flex items-center justify-center border-2 border-[#0b141a]">
            {activeContacts.length}
          </span>
        )}
      </button>
    </div>
  );
}
