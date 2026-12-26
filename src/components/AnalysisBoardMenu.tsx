import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CASES } from '../data/cases';
import { audioEngine } from '../engine/audio';
import { decryptNoteText, encryptNoteText } from '../engine/cipher';
import { calculateCaseProgress } from '../engine/progress';
import {
  AnalysisBoardState,
  BoardCardKind,
  BoardCardPos,
  BoardRope,
  CustomBoardCard,
  GameState,
  PlayerNotesState,
} from '../types/game';

interface AnalysisBoardMenuProps {
  state: GameState;
  onUpdateBoard: (board: AnalysisBoardState) => void;
  onUpdateNotes: (notes: PlayerNotesState) => void;
  onClose: () => void;
}

const CARD_WIDTH = 224;
const CARD_PIN_OFFSET_Y = 10;
const BOARD_MIN_W = 1120;
const BOARD_MIN_H = 540;

const KIND_OPTIONS: Array<{ value: BoardCardKind; label: string }> = [
  { value: 'bukti', label: 'Bukti' },
  { value: 'saksi', label: 'Saksi' },
  { value: 'lokasi', label: 'Lokasi' },
  { value: 'dugaan', label: 'Dugaan' },
  { value: 'kebenaran', label: 'Kebenaran' },
];

interface RopeSpring {
  curX: number;
  curY: number;
  velX: number;
  velY: number;
}

function normalizeKind(raw: string): BoardCardKind {
  if (raw === 'bukti' || raw === 'saksi' || raw === 'lokasi' || raw === 'dugaan' || raw === 'kebenaran') {
    return raw;
  }
  return 'kebenaran';
}

function kindLabel(kind: BoardCardKind): string {
  switch (kind) {
    case 'kebenaran':
      return 'Kebenaran';
    case 'saksi':
      return 'Saksi';
    case 'lokasi':
      return 'Lokasi';
    case 'dugaan':
      return 'Dugaan';
    default:
      return 'Bukti';
  }
}

function kindAccentColor(kind: BoardCardKind): string {
  switch (kind) {
    case 'kebenaran':
      return '#6ee7b7';
    case 'saksi':
      return '#8ab4e8';
    case 'lokasi':
      return '#7dd48e';
    case 'dugaan':
      return '#e6c56f';
    default:
      return 'var(--crt-fg-bright)';
  }
}

function arrangeCardsGrid(cards: CustomBoardCard[]): Record<string, BoardCardPos> {
  const pos: Record<string, BoardCardPos> = {};
  const cols = 4;
  cards.forEach((c, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    pos[c.id] = { x: 28 + col * 260, y: 28 + row * 150 };
  });
  return pos;
}

export function AnalysisBoardMenu({
  state,
  onUpdateBoard,
  onUpdateNotes,
  onClose,
}: AnalysisBoardMenuProps) {
  const caseDef = CASES[state.activeCaseId] ?? CASES.jam_2317;
  const progressPct = calculateCaseProgress(state, caseDef);
  const savedBoard = state.caseBoards[state.activeCaseId];

  const [cards, setCards] = useState<CustomBoardCard[]>(() =>
    (savedBoard?.cards ?? []).map((c) => ({ ...c, kind: normalizeKind(c.kind) })),
  );
  const [positions, setPositions] = useState<Record<string, BoardCardPos>>(
    () => savedBoard?.positions ?? {},
  );
  const [ropes, setRopes] = useState<BoardRope[]>(() => savedBoard?.ropes ?? []);
  const [zoom, setZoom] = useState(1);

  const clampZoom = (z: number) => Math.max(0.4, Math.min(1.8, Math.round(z * 100) / 100));
  const handleZoomIn = () => setZoom((z) => clampZoom(z + 0.15));
  const handleZoomOut = () => setZoom((z) => clampZoom(z - 0.15));
  const handleZoomReset = () => setZoom(1);

  // Add / edit card composer state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newKind, setNewKind] = useState<BoardCardKind>('bukti');
  const [newTitle, setNewTitle] = useState('');
  const [newDetail, setNewDetail] = useState('');
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const [showNotesModal, setShowNotesModal] = useState(false);
  const notesTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (showNotesModal && !state.notes.isEncrypted) {
      notesTextareaRef.current?.focus();
    }
  }, [showNotesModal, state.notes.isEncrypted]);

  useEffect(() => {
    if (showAddForm) {
      titleInputRef.current?.focus();
    }
  }, [showAddForm, editingCardId]);

  const persistBoard = useCallback(
    (
      nextCards: CustomBoardCard[],
      nextPositions: Record<string, BoardCardPos>,
      nextRopes: BoardRope[],
    ) => {
      onUpdateBoard({ cards: nextCards, positions: nextPositions, ropes: nextRopes });
    },
    [onUpdateBoard],
  );

  // Refs for smooth 60fps elastic rope physics
  const cardsRef = useRef(cards);
  cardsRef.current = cards;
  const positionsRef = useRef(positions);
  positionsRef.current = positions;
  const ropesRef = useRef(ropes);
  ropesRef.current = ropes;

  const boardRef = useRef<HTMLDivElement | null>(null);
  const innerCanvasRef = useRef<HTMLDivElement | null>(null);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const cardDragRef = useRef<{
    cardId: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const ropeDragRef = useRef<{
    ropeId: string;
  } | null>(null);

  const connectDragRef = useRef<{
    fromId: string;
    cursorX: number;
    cursorY: number;
  } | null>(null);

  const [pendingConnectId, setPendingConnectId] = useState<string | null>(null);
  const [liveConnectLine, setLiveConnectLine] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);

  const springsRef = useRef<Record<string, RopeSpring>>({});
  const [renderedCurves, setRenderedCurves] = useState<
    Array<{
      id: string;
      path: string;
      midX: number;
      midY: number;
      isPinned: boolean;
    }>
  >([]);

  const getPinCoords = useCallback((cardId: string, posMap: Record<string, BoardCardPos>) => {
    const p = posMap[cardId] ?? { x: 40, y: 40 };
    return { x: p.x + CARD_WIDTH / 2, y: p.y + CARD_PIN_OFFSET_Y };
  }, []);

  const getBoardCoords = (clientX: number, clientY: number) => {
    const inner = innerCanvasRef.current;
    const z = zoomRef.current;
    if (inner) {
      const rect = inner.getBoundingClientRect();
      return {
        x: Math.max(0, (clientX - rect.left) / z),
        y: Math.max(0, (clientY - rect.top) / z),
      };
    }
    const el = boardRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return {
      x: Math.max(0, (clientX - rect.left + el.scrollLeft) / z),
      y: Math.max(0, (clientY - rect.top + el.scrollTop) / z),
    };
  };

  // Elastic spring simulation loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const curPos = positionsRef.current;
      const curRopes = ropesRef.current;
      const springs = springsRef.current;

      const nextCurves = curRopes.map((rope) => {
        const p1 = getPinCoords(rope.fromId, curPos);
        const p2 = getPinCoords(rope.toId, curPos);
        const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);

        const naturalSag = Math.min(115, 22 + dist * 0.14);
        const targetX = (p1.x + p2.x) / 2 + rope.bendX;
        const targetY = (p1.y + p2.y) / 2 + naturalSag + rope.bendY;

        let sp = springs[rope.id];
        if (!sp) {
          sp = { curX: targetX, curY: targetY, velX: 0, velY: 0 };
          springs[rope.id] = sp;
        }

        const isDraggingThis = ropeDragRef.current?.ropeId === rope.id;
        const stiffness = isDraggingThis ? 320 : 120;
        const damping = isDraggingThis ? 24 : 11;

        const forceX = (targetX - sp.curX) * stiffness;
        const forceY = (targetY - sp.curY) * stiffness;
        sp.velX = (sp.velX + forceX * dt) * Math.exp(-damping * dt);
        sp.velY = (sp.velY + forceY * dt) * Math.exp(-damping * dt);
        sp.curX += sp.velX * dt;
        sp.curY += sp.velY * dt;

        const ctrlX = 2 * sp.curX - 0.5 * (p1.x + p2.x);
        const ctrlY = 2 * sp.curY - 0.5 * (p1.y + p2.y);

        return {
          id: rope.id,
          path: `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`,
          midX: sp.curX,
          midY: sp.curY,
          isPinned: Boolean(rope.isPinned),
        };
      });

      setRenderedCurves(nextCurves);
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [getPinCoords]);

  const handleSaveCard = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    const detail = newDetail.trim();
    if (!title) {
      audioEngine.playError();
      titleInputRef.current?.focus();
      return;
    }

    if (editingCardId) {
      const nextCards = cardsRef.current.map((c) =>
        c.id === editingCardId ? { ...c, kind: newKind, title, detail } : c,
      );
      setCards(nextCards);
      persistBoard(nextCards, positionsRef.current, ropesRef.current);
      setEditingCardId(null);
      setNewTitle('');
      setNewDetail('');
      setShowAddForm(false);
      audioEngine.playKeyClick();
      return;
    }

    const id = `card_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const newCard: CustomBoardCard = { id, kind: newKind, title, detail };
    const idx = cardsRef.current.length;
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const z = zoomRef.current;
    const scrollX = (boardRef.current?.scrollLeft ?? 0) / z;
    const scrollY = (boardRef.current?.scrollTop ?? 0) / z;
    const nextPos: Record<string, BoardCardPos> = {
      ...positionsRef.current,
      [id]: { x: scrollX + 28 + col * 246, y: scrollY + 28 + (row % 3) * 140 },
    };
    const nextCards = [...cardsRef.current, newCard];
    setCards(nextCards);
    setPositions(nextPos);
    persistBoard(nextCards, nextPos, ropesRef.current);
    setNewTitle('');
    setNewDetail('');
    audioEngine.playDiscovery();
    titleInputRef.current?.focus();
  };

  const handleStartEditCard = (card: CustomBoardCard) => {
    setEditingCardId(card.id);
    setNewKind(card.kind);
    setNewTitle(card.title);
    setNewDetail(card.detail);
    setShowAddForm(true);
    audioEngine.playKeyClick();
  };

  const handleDeleteCard = (cardId: string) => {
    const nextCards = cardsRef.current.filter((c) => c.id !== cardId);
    const nextPos = { ...positionsRef.current };
    delete nextPos[cardId];
    const nextRopes = ropesRef.current.filter((r) => r.fromId !== cardId && r.toId !== cardId);
    ropesRef.current.forEach((r) => {
      if (r.fromId === cardId || r.toId === cardId) delete springsRef.current[r.id];
    });
    if (pendingConnectId === cardId) setPendingConnectId(null);
    if (editingCardId === cardId) {
      setEditingCardId(null);
      setNewTitle('');
      setNewDetail('');
      setShowAddForm(false);
    }
    setCards(nextCards);
    setPositions(nextPos);
    setRopes(nextRopes);
    persistBoard(nextCards, nextPos, nextRopes);
    audioEngine.playReturn();
  };

  const connectCards = useCallback(
    (fromId: string, toId: string) => {
      if (!fromId || !toId || fromId === toId) return;
      const already = ropesRef.current.some(
        (r) =>
          (r.fromId === fromId && r.toId === toId) ||
          (r.fromId === toId && r.toId === fromId),
      );
      if (already) return;
      const nextRope: BoardRope = {
        id: `rope_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        fromId,
        toId,
        bendX: 0,
        bendY: 0,
        isPinned: false,
      };
      const nextRopes = [...ropesRef.current, nextRope];
      setRopes(nextRopes);
      persistBoard(cardsRef.current, positionsRef.current, nextRopes);
      audioEngine.playDiscovery();
    },
    [persistBoard],
  );

  const removeRope = useCallback(
    (ropeId: string) => {
      const nextRopes = ropesRef.current.filter((r) => r.id !== ropeId);
      setRopes(nextRopes);
      delete springsRef.current[ropeId];
      persistBoard(cardsRef.current, positionsRef.current, nextRopes);
      audioEngine.playReturn();
    },
    [persistBoard],
  );

  const resetRopeBend = useCallback(
    (ropeId: string) => {
      const nextRopes = ropesRef.current.map((r) =>
        r.id === ropeId ? { ...r, bendX: 0, bendY: 0, isPinned: false } : r,
      );
      setRopes(nextRopes);
      persistBoard(cardsRef.current, positionsRef.current, nextRopes);
      audioEngine.playKeyClick();
    },
    [persistBoard],
  );

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (cardDragRef.current) {
        const pt = getBoardCoords(e.clientX, e.clientY);
        const { cardId, offsetX, offsetY } = cardDragRef.current;
        const x = Math.max(12, pt.x - offsetX);
        const y = Math.max(12, pt.y - offsetY);
        setPositions((prev) => ({
          ...prev,
          [cardId]: { x, y },
        }));
      } else if (ropeDragRef.current) {
        const pt = getBoardCoords(e.clientX, e.clientY);
        const { ropeId } = ropeDragRef.current;
        setRopes((prev) =>
          prev.map((r) => {
            if (r.id !== ropeId) return r;
            const p1 = getPinCoords(r.fromId, positionsRef.current);
            const p2 = getPinCoords(r.toId, positionsRef.current);
            const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
            const naturalSag = Math.min(115, 22 + dist * 0.14);
            return {
              ...r,
              bendX: pt.x - (p1.x + p2.x) / 2,
              bendY: pt.y - ((p1.y + p2.y) / 2 + naturalSag),
              isPinned: true,
            };
          }),
        );
      } else if (connectDragRef.current) {
        const pt = getBoardCoords(e.clientX, e.clientY);
        const p1 = getPinCoords(connectDragRef.current.fromId, positionsRef.current);
        connectDragRef.current.cursorX = pt.x;
        connectDragRef.current.cursorY = pt.y;
        setLiveConnectLine({ x1: p1.x, y1: p1.y, x2: pt.x, y2: pt.y });
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (cardDragRef.current) {
        cardDragRef.current = null;
        persistBoard(cardsRef.current, positionsRef.current, ropesRef.current);
      }
      if (ropeDragRef.current) {
        ropeDragRef.current = null;
        persistBoard(cardsRef.current, positionsRef.current, ropesRef.current);
        audioEngine.playKeyClick();
      }
      if (connectDragRef.current) {
        const fromId = connectDragRef.current.fromId;
        connectDragRef.current = null;
        setLiveConnectLine(null);

        const elAtPoint = document.elementFromPoint(e.clientX, e.clientY);
        const cardEl = elAtPoint?.closest('[data-board-card-id]') as HTMLElement | null;
        const targetId = cardEl?.getAttribute('data-board-card-id');
        if (targetId && targetId !== fromId) {
          connectCards(fromId, targetId);
          setPendingConnectId(null);
        }
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [connectCards, getPinCoords, persistBoard]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (showNotesModal) {
          setShowNotesModal(false);
          return;
        }
        if (showAddForm) {
          setShowAddForm(false);
          setEditingCardId(null);
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, showAddForm, showNotesModal]);

  const handleAutoArrange = () => {
    const nextPos = arrangeCardsGrid(cards);
    setPositions(nextPos);
    persistBoard(cards, nextPos, ropes);
    audioEngine.playKeyClick();
  };

  const handleClearRopes = () => {
    setRopes([]);
    springsRef.current = {};
    persistBoard(cards, positions, []);
    audioEngine.playReturn();
  };

  const canvasBounds = useMemo(() => {
    let maxX = BOARD_MIN_W;
    let maxY = BOARD_MIN_H;
    Object.values(positions).forEach((p) => {
      maxX = Math.max(maxX, p.x + CARD_WIDTH + 80);
      maxY = Math.max(maxY, p.y + 180);
    });
    return { width: maxX, height: maxY };
  }, [positions]);

  // ---- Personal Conclusion Notes (Modal) ----
  const [draft, setDraft] = useState(state.notes.content);
  const [passphrase, setPassphrase] = useState('');
  const [noteStatus, setNoteStatus] = useState(
    state.notes.isEncrypted
      ? 'Catatan sedang terenkripsi. Masukkan kata sandi untuk mendekripsi.'
      : 'Tuliskan kronologi, alasan, atau kesimpulan sementara Anda di sini. Tersimpan otomatis.',
  );
  const [noteError, setNoteError] = useState(false);

  useEffect(() => {
    setDraft(state.notes.content);
  }, [state.notes.content]);

  const handleDraftChange = (val: string) => {
    if (state.notes.isEncrypted) return;
    setDraft(val);
    onUpdateNotes({
      ...state.notes,
      content: val,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleEncrypt = () => {
    const key = passphrase.trim();
    if (!key) {
      setNoteError(true);
      setNoteStatus('Masukkan kata sandi terlebih dahulu untuk mengenkripsi kesimpulan.');
      audioEngine.playError();
      return;
    }
    if (!draft.trim()) {
      setNoteError(true);
      setNoteStatus('Kolom kesimpulan masih kosong.');
      audioEngine.playError();
      return;
    }
    const cipher = encryptNoteText(draft, key);
    onUpdateNotes({
      content: cipher,
      isEncrypted: true,
      hint: key.length >= 2 ? `${key[0]}***` : '*',
      updatedAt: new Date().toISOString(),
    });
    setDraft(cipher);
    setPassphrase('');
    setNoteError(false);
    setNoteStatus('Catatan kesimpulan berhasil dienkripsi.');
    audioEngine.playDiscovery();
  };

  const handleDecrypt = () => {
    const key = passphrase.trim();
    if (!key) {
      setNoteError(true);
      setNoteStatus('Masukkan kata sandi dekripsi.');
      audioEngine.playError();
      return;
    }
    const res = decryptNoteText(state.notes.content, key);
    if (res.ok === false) {
      setNoteError(true);
      setNoteStatus(res.error);
      audioEngine.playError();
      return;
    }
    onUpdateNotes({
      content: res.text,
      isEncrypted: false,
      hint: '',
      updatedAt: new Date().toISOString(),
    });
    setDraft(res.text);
    setPassphrase('');
    setNoteError(false);
    setNoteStatus('Catatan kesimpulan berhasil dibuka kembali.');
    audioEngine.playDiscovery();
  };

  const wordCount = draft.trim() ? draft.trim().split(/\s+/).length : 0;

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#080604]/98 crt-text-glow overflow-hidden">
      {/* Header strip */}
      <div
        className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 border-b shrink-0"
        style={{ borderColor: 'var(--crt-border)' }}
      >
        <div className="min-w-0">
          <div className="text-base font-semibold tracking-wide" style={{ color: 'var(--crt-fg-bright)' }}>
            Menu Analisis Kasus — {caseDef.title}
          </div>
          <div className="text-xs mt-0.5 tabular-nums" style={{ color: 'var(--crt-fg-dim)' }}>
            Progress: <span style={{ color: 'var(--crt-accent)' }}>{progressPct}%</span> ·{' '}
            Kartu buatan Anda: {cards.length} · Tali: {ropes.length}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
          {/* Zoom controls */}
          <div
            className="flex items-center border"
            style={{ borderColor: 'var(--crt-border-strong)' }}
          >
            <button
              type="button"
              onClick={handleZoomOut}
              title="Perkecil papan (Ctrl + scroll)"
              className="px-2 py-1 hover:bg-[#ffffff12] cursor-pointer"
              style={{ color: 'var(--crt-fg)' }}
            >
              −
            </button>
            <button
              type="button"
              onClick={handleZoomReset}
              title="Reset zoom ke 100%"
              className="px-2 py-1 tabular-nums border-l border-r hover:bg-[#ffffff12] cursor-pointer min-w-[48px]"
              style={{ borderColor: 'var(--crt-border)', color: 'var(--crt-fg-bright)' }}
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              title="Perbesar papan (Ctrl + scroll)"
              className="px-2 py-1 hover:bg-[#ffffff12] cursor-pointer"
              style={{ color: 'var(--crt-fg)' }}
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingCardId(null);
              setNewTitle('');
              setNewDetail('');
              setShowAddForm((v) => !v);
              audioEngine.playKeyClick();
            }}
            className="border px-3 py-1 hover:opacity-85 cursor-pointer whitespace-nowrap font-medium"
            style={{
              borderColor: 'var(--crt-accent)',
              color: showAddForm ? 'var(--crt-bg)' : 'var(--crt-accent)',
              backgroundColor: showAddForm ? 'var(--crt-accent)' : 'transparent',
            }}
          >
            + Tambah Kartu
          </button>
          <button
            type="button"
            onClick={() => {
              setShowNotesModal(true);
              audioEngine.playKeyClick();
            }}
            className="border px-3 py-1 hover:opacity-85 cursor-pointer whitespace-nowrap font-medium"
            style={{
              borderColor: showNotesModal ? 'var(--crt-accent)' : 'var(--crt-border-strong)',
              color: showNotesModal ? 'var(--crt-bg)' : 'var(--crt-fg-bright)',
              backgroundColor: showNotesModal ? 'var(--crt-accent)' : 'transparent',
            }}
          >
            {state.notes.isEncrypted
              ? 'Catatan (Terkunci)'
              : wordCount > 0
                ? `Catatan (${wordCount})`
                : 'Catatan'}
          </button>
          {cards.length > 0 && (
            <button
              type="button"
              onClick={handleAutoArrange}
              className="border px-3 py-1 hover:opacity-85 cursor-pointer whitespace-nowrap"
              style={{ borderColor: 'var(--crt-border-strong)', color: 'var(--crt-fg)' }}
            >
              Rapikan Kartu
            </button>
          )}
          {ropes.length > 0 && (
            <button
              type="button"
              onClick={handleClearRopes}
              className="border px-3 py-1 hover:opacity-85 cursor-pointer whitespace-nowrap"
              style={{ borderColor: 'var(--crt-border)', color: 'var(--crt-fg-dim)' }}
            >
              Hapus Tali
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="border px-3 py-1 hover:opacity-85 cursor-pointer whitespace-nowrap"
            style={{
              borderColor: 'var(--crt-border-strong)',
              color: 'var(--crt-bg)',
              backgroundColor: 'var(--crt-fg)',
            }}
          >
            Kembali [ESC]
          </button>
        </div>
      </div>

      {/* Full-height board workspace */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {/* Manual Card Composer (shown when player clicks + Tambah Kartu or Edit) */}
        {showAddForm && (
          <form
            onSubmit={handleSaveCard}
            className="px-5 py-3 border-b shrink-0 bg-[#100c07] flex flex-wrap items-end gap-3"
            style={{ borderColor: 'var(--crt-border-strong)' }}
          >
            <div className="space-y-1">
              <label className="block text-[10px] uppercase tracking-wider" style={{ color: 'var(--crt-fg-dim)' }}>
                Jenis Kartu
              </label>
              <select
                value={newKind}
                onChange={(e) => setNewKind(e.target.value as BoardCardKind)}
                className="bg-[#0a0805] border px-2.5 py-1.5 text-xs focus:outline-none"
                style={{
                  borderColor: 'var(--crt-border-strong)',
                  color: 'var(--crt-fg-bright)',
                }}
              >
                {KIND_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1 flex-1 min-w-[180px]">
              <label className="block text-[10px] uppercase tracking-wider" style={{ color: 'var(--crt-fg-dim)' }}>
                Judul Kartu
              </label>
              <input
                ref={titleInputRef}
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="mis. Jam saku 23:17 / Alibi Dr. Corvus..."
                maxLength={80}
                className="w-full bg-transparent border px-2.5 py-1.5 text-xs focus:outline-none crt-input-native"
                style={{
                  borderColor: 'var(--crt-border-strong)',
                  color: 'var(--crt-fg-bright)',
                }}
              />
            </div>

            <div className="space-y-1 flex-[2] min-w-[220px]">
              <label className="block text-[10px] uppercase tracking-wider" style={{ color: 'var(--crt-fg-dim)' }}>
                Keterangan / Detail (opsional)
              </label>
              <input
                type="text"
                value={newDetail}
                onChange={(e) => setNewDetail(e.target.value)}
                placeholder="tuliskan fakta, waktu, atau alasan Anda..."
                maxLength={240}
                className="w-full bg-transparent border px-2.5 py-1.5 text-xs focus:outline-none crt-input-native"
                style={{
                  borderColor: 'var(--crt-border)',
                  color: 'var(--crt-fg)',
                }}
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="submit"
                className="border px-3 py-1.5 text-xs font-medium hover:opacity-85 cursor-pointer whitespace-nowrap"
                style={{
                  borderColor: 'var(--crt-accent)',
                  color: 'var(--crt-bg)',
                  backgroundColor: 'var(--crt-accent)',
                }}
              >
                {editingCardId ? 'Simpan' : 'Pasang di Papan'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setEditingCardId(null);
                  setNewTitle('');
                  setNewDetail('');
                }}
                className="border px-2.5 py-1.5 text-xs hover:opacity-85 cursor-pointer whitespace-nowrap"
                style={{ borderColor: 'var(--crt-border)', color: 'var(--crt-fg-dim)' }}
              >
                Batal
              </button>
            </div>
          </form>
        )}

        {/* Instruction bar */}
        <div
          className="px-5 py-2 text-xs border-b shrink-0 flex flex-wrap justify-between gap-2"
          style={{ borderColor: 'var(--crt-border)', color: 'var(--crt-fg-dim)' }}
        >
          <span>
            Klik <span style={{ color: 'var(--crt-accent)' }}>+ Tambah Kartu</span> · Seret kartu · Tarik/klik pin atas untuk tali elastis · Gunakan − / + atau Ctrl+Scroll untuk zoom · Klik dua kali tali untuk meluruskan · Klik kanan untuk memutus
          </span>
          {pendingConnectId && (
            <span style={{ color: 'var(--crt-accent)' }}>
              Mode sambung aktif — klik pin kartu tujuan!
            </span>
          )}
        </div>

        {/* SECTION 1: Manual Zoomable Draggable Card & Elastic Rope Board */}
        <div
          ref={boardRef}
          onWheel={(e) => {
            if (e.ctrlKey || e.metaKey) {
              e.preventDefault();
              const delta = e.deltaY < 0 ? 0.1 : -0.1;
              setZoom((z) => clampZoom(z + delta));
            }
          }}
          className="relative flex-1 min-h-0 overflow-auto crt-scroll"
          style={{
            borderColor: 'var(--crt-border-strong)',
            backgroundImage:
              'radial-gradient(rgba(var(--crt-glow-rgb), 0.14) 1px, transparent 1px)',
            backgroundSize: `${Math.max(12, Math.round(28 * zoom))}px ${Math.max(12, Math.round(28 * zoom))}px`,
            backgroundColor: '#0c0905',
          }}
        >
          {cards.length === 0 ? (
            <div className="h-full w-full flex flex-col items-center justify-center px-6 text-center space-y-3">
              <div
                className="text-sm font-semibold tracking-wider"
                style={{ color: 'var(--crt-fg-bright)' }}
              >
                PAPAN ANALISIS KOSONG
              </div>
              <p
                className="text-xs max-w-md leading-relaxed"
                style={{ color: 'var(--crt-fg-dim)' }}
              >
                Semua kartu di papan ini Anda tambahkan sendiri — tidak ada yang dipasang otomatis.
                Catat temuan penting dari percakapan, saksi, lokasi, dugaan, atau kebenaran lalu
                hubungkan semuanya dengan tali elastis.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditingCardId(null);
                  setShowAddForm(true);
                  audioEngine.playKeyClick();
                }}
                className="border px-4 py-1.5 text-xs font-medium hover:opacity-85 cursor-pointer"
                style={{
                  borderColor: 'var(--crt-accent)',
                  color: 'var(--crt-accent)',
                }}
              >
                + Tambah Kartu Pertama
              </button>
            </div>
          ) : (
            <div
              style={{
                width: Math.ceil(canvasBounds.width * zoom),
                height: Math.ceil(canvasBounds.height * zoom),
                position: 'relative',
              }}
            >
              <div
                ref={innerCanvasRef}
                className="relative select-none"
                style={{
                  width: canvasBounds.width,
                  height: canvasBounds.height,
                  transform: `scale(${zoom})`,
                  transformOrigin: '0 0',
                }}
              >
              {/* SVG Layer for Elastic Ropes */}
              <svg
                className="absolute inset-0 pointer-events-none"
                width={canvasBounds.width}
                height={canvasBounds.height}
              >
                {renderedCurves.map((rc) => (
                  <g key={rc.id}>
                    <path
                      d={rc.path}
                      fill="none"
                      stroke="rgba(0,0,0,0.65)"
                      strokeWidth={5}
                      strokeLinecap="round"
                      transform="translate(0, 4)"
                    />
                    <path
                      d={rc.path}
                      fill="none"
                      stroke={rc.isPinned ? '#f06348' : '#d64531'}
                      strokeWidth={2.75}
                      strokeLinecap="round"
                    />
                    <path
                      d={rc.path}
                      fill="none"
                      stroke="rgba(255, 210, 175, 0.35)"
                      strokeWidth={1}
                      strokeLinecap="round"
                    />
                    <path
                      d={rc.path}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={22}
                      style={{ pointerEvents: 'stroke', cursor: 'grab' }}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        ropeDragRef.current = { ropeId: rc.id };
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        resetRopeBend(rc.id);
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        removeRope(rc.id);
                      }}
                    />
                    <circle
                      cx={rc.midX}
                      cy={rc.midY}
                      r={rc.isPinned ? 6.5 : 5}
                      fill={rc.isPinned ? '#ffcb74' : '#d64531'}
                      stroke="#0b0805"
                      strokeWidth={1.5}
                      style={{ pointerEvents: 'all', cursor: 'grab' }}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        ropeDragRef.current = { ropeId: rc.id };
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        resetRopeBend(rc.id);
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        removeRope(rc.id);
                      }}
                    />
                  </g>
                ))}

                {liveConnectLine && (
                  <path
                    d={`M ${liveConnectLine.x1} ${liveConnectLine.y1} Q ${(liveConnectLine.x1 + liveConnectLine.x2) / 2} ${(liveConnectLine.y1 + liveConnectLine.y2) / 2 + 28} ${liveConnectLine.x2} ${liveConnectLine.y2}`}
                    fill="none"
                    stroke="#ffcf6e"
                    strokeWidth={2.5}
                    strokeDasharray="6 4"
                  />
                )}
              </svg>

              {/* Player-Created Draggable Cards */}
              {cards.map((card) => {
                const p = positions[card.id] ?? { x: 24, y: 24 };
                const isPending = pendingConnectId === card.id;
                return (
                  <div
                    key={card.id}
                    data-board-card-id={card.id}
                    className="absolute border bg-[#14100a] shadow-lg transition-shadow"
                    style={{
                      left: p.x,
                      top: p.y,
                      width: CARD_WIDTH,
                      borderColor: isPending ? 'var(--crt-accent)' : 'var(--crt-border-strong)',
                      cursor: 'move',
                    }}
                    onPointerDown={(e) => {
                      const target = e.target as HTMLElement;
                      if (target.closest('[data-card-action]')) return;
                      const pt = getBoardCoords(e.clientX, e.clientY);
                      cardDragRef.current = {
                        cardId: card.id,
                        offsetX: pt.x - p.x,
                        offsetY: pt.y - p.y,
                      };
                    }}
                  >
                    {/* Elastic Rope Connector Pin */}
                    <button
                      type="button"
                      data-card-action="pin"
                      title="Tarik atau klik untuk menghubungkan tali elastis"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        const pin = getPinCoords(card.id, positionsRef.current);
                        connectDragRef.current = {
                          fromId: card.id,
                          cursorX: pin.x,
                          cursorY: pin.y,
                        };
                        setLiveConnectLine({ x1: pin.x, y1: pin.y, x2: pin.x, y2: pin.y });
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!pendingConnectId) {
                          setPendingConnectId(card.id);
                          audioEngine.playKeyClick();
                        } else if (pendingConnectId === card.id) {
                          setPendingConnectId(null);
                        } else {
                          connectCards(pendingConnectId, card.id);
                          setPendingConnectId(null);
                        }
                      }}
                      className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full border-2 cursor-crosshair transition-transform hover:scale-125"
                      style={{
                        backgroundColor: isPending ? '#ffcf6e' : '#d64531',
                        borderColor: '#0c0905',
                      }}
                    />

                    <div className="p-2.5 pt-3.5 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[10px]">
                        <span
                          className="font-semibold tracking-wider uppercase"
                          style={{ color: kindAccentColor(card.kind) }}
                        >
                          {kindLabel(card.kind)}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            data-card-action="edit"
                            title="Ubah kartu"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStartEditCard(card);
                            }}
                            className="hover:opacity-100 opacity-70 cursor-pointer"
                            style={{ color: 'var(--crt-fg-dim)' }}
                          >
                            ubah
                          </button>
                          <button
                            type="button"
                            data-card-action="delete"
                            title="Hapus kartu"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteCard(card.id);
                            }}
                            className="hover:opacity-100 opacity-70 cursor-pointer"
                            style={{ color: 'var(--crt-danger)' }}
                          >
                            ×
                          </button>
                        </div>
                      </div>
                      <div
                        className="text-xs font-semibold leading-snug break-words"
                        style={{ color: 'var(--crt-fg-bright)' }}
                      >
                        {card.title}
                      </div>
                      {card.detail && (
                        <p
                          className="text-[11px] leading-relaxed break-words"
                          style={{ color: 'var(--crt-fg)' }}
                        >
                          {card.detail}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Personal Conclusion Notes Modal */}
      {showNotesModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setShowNotesModal(false)}
        >
          <div
            className="w-full max-w-2xl border bg-[#0c0905] shadow-2xl flex flex-col max-h-[88vh]"
            style={{ borderColor: 'var(--crt-border-strong)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-start justify-between gap-4 px-5 py-3.5 border-b shrink-0"
              style={{ borderColor: 'var(--crt-border)' }}
            >
              <div>
                <h3
                  className="text-sm font-semibold tracking-wide"
                  style={{ color: 'var(--crt-fg-bright)' }}
                >
                  Catatan Analisis &amp; Kesimpulan Pribadi
                </h3>
                <p className="text-xs mt-0.5 tabular-nums" style={{ color: 'var(--crt-fg-dim)' }}>
                  {state.notes.isEncrypted ? 'Status: TERENKRIPSI' : 'Status: TERBUKA'} · {wordCount}{' '}
                  kata
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNotesModal(false)}
                className="border px-3 py-1 text-xs hover:opacity-85 cursor-pointer whitespace-nowrap"
                style={{
                  borderColor: 'var(--crt-border-strong)',
                  color: 'var(--crt-fg)',
                }}
              >
                Tutup [ESC]
              </button>
            </div>

            <div className="p-5 space-y-3 overflow-y-auto crt-scroll">
              <textarea
                ref={notesTextareaRef}
                value={draft}
                onChange={(e) => handleDraftChange(e.target.value)}
                readOnly={state.notes.isEncrypted}
                rows={10}
                spellCheck={false}
                placeholder="Tuliskan kesimpulan sementara Anda: siapa pelakunya, bagaimana metodenya, mengapa waktunya cocok, dan bukti mana yang menguatkannya..."
                className="w-full min-h-[240px] resize-y bg-[#080604] border p-3.5 text-sm leading-relaxed focus:outline-none crt-scroll"
                style={{
                  borderColor: 'var(--crt-border)',
                  color: state.notes.isEncrypted ? 'var(--crt-fg-dim)' : 'var(--crt-fg-bright)',
                }}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div
                  className="text-xs flex-1 min-w-[200px]"
                  style={{ color: noteError ? 'var(--crt-danger)' : 'var(--crt-fg-dim)' }}
                >
                  {noteStatus}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (state.notes.isEncrypted) handleDecrypt();
                    else handleEncrypt();
                  }}
                  className="flex items-center gap-2 shrink-0"
                >
                  <input
                    type="password"
                    value={passphrase}
                    onChange={(e) => setPassphrase(e.target.value)}
                    placeholder={state.notes.isEncrypted ? 'Kunci dekripsi...' : 'Sandi enkripsi...'}
                    className="bg-transparent border px-2.5 py-1.5 text-xs w-40 focus:outline-none crt-input-native"
                    style={{
                      borderColor: 'var(--crt-border-strong)',
                      color: 'var(--crt-fg-bright)',
                    }}
                  />
                  <button
                    type="submit"
                    className="border px-3 py-1.5 text-xs font-medium hover:opacity-85 cursor-pointer whitespace-nowrap"
                    style={{
                      borderColor: 'var(--crt-border-strong)',
                      color: 'var(--crt-bg)',
                      backgroundColor: 'var(--crt-fg)',
                    }}
                  >
                    {state.notes.isEncrypted ? 'Dekripsi' : 'Enkripsi'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
