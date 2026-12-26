import { useEffect, useMemo, useRef, useState } from 'react';
import { AnalysisBoardMenu } from './components/AnalysisBoardMenu';
import { BootMenu } from './components/BootMenu';
import { CommandLegend } from './components/CommandLegend';
import { EvidenceViewer3D } from './components/EvidenceViewer3D';
import { PhoneChatWidget } from './components/PhoneChatWidget';
import { PrologueChat } from './components/PrologueChat';
import { CASES } from './data/cases';
import { audioEngine } from './engine/audio';
import {
  buildCaseSaveSummary,
  createInitialGameState,
  executeCommand,
  getActiveCase,
  getAutocompleteCandidates,
  mkLog,
  register3DHiddenClue,
} from './engine/commandParser';
import { calculateCaseProgress } from './engine/progress';
import {
  AnalysisBoardState,
  CaseId,
  GameState,
  LogEntry,
  PlayerNotesState,
  PrologueMessage,
} from './types/game';

const STORAGE_KEY = 'arsip_detektif_1889_save_v3';

function loadSavedState(): GameState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialGameState('jam_2317');
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const validCaseId: CaseId =
      parsed.activeCaseId && parsed.activeCaseId in CASES ? parsed.activeCaseId : 'jam_2317';
    const base = createInitialGameState(validCaseId);
    const caseStarted =
      typeof parsed.caseStarted === 'boolean'
        ? parsed.caseStarted
        : Boolean((parsed.turnCount ?? 0) > 0 || parsed.ending);
    return {
      ...base,
      ...parsed,
      activeCaseId: validCaseId,
      caseStarted,
      prologueMessages:
        Array.isArray(parsed.prologueMessages) && parsed.prologueMessages.length > 0
          ? parsed.prologueMessages
          : base.prologueMessages,
      analysisReturnScreen: caseStarted ? 'PLAYING' : 'PROLOGUE_CHAT',
      metWitnesses: Array.isArray(parsed.metWitnesses)
        ? parsed.metWitnesses
        : base.metWitnesses,
      activeNpcId: null,
      npcChats:
        parsed.npcChats && typeof parsed.npcChats === 'object' ? parsed.npcChats : {},
      currentEpisode: parsed.currentEpisode ?? 1,
      episodeReadyNotified: parsed.episodeReadyNotified ?? [],
      caseSaves: parsed.caseSaves ?? {},
      caseBoards: parsed.caseBoards ?? {},
      screen: 'TITLE_MENU',
      active3DItemId: null,
      crt: { ...base.crt, ...(parsed.crt ?? {}) },
      audio: { ...base.audio, ...(parsed.audio ?? {}) },
      notes: { ...base.notes, ...(parsed.notes ?? {}) },
      hasSavedProgress: Boolean(parsed.hasSavedProgress && (parsed.turnCount ?? 0) > 0),
    };
  } catch {
    return createInitialGameState('jam_2317');
  }
}

function saveState(state: GameState): void {
  try {
    const nextSaves =
      state.caseStarted && (state.turnCount > 0 || state.ending)
        ? {
            ...state.caseSaves,
            [state.activeCaseId]: buildCaseSaveSummary(state),
          }
        : state.caseSaves;

    const toStore: Partial<GameState> = {
      activeCaseId: state.activeCaseId,
      caseStarted: state.caseStarted,
      prologueMessages: state.prologueMessages.slice(-40),
      metWitnesses: state.metWitnesses,
      npcChats: state.npcChats,
      currentEpisode: state.currentEpisode,
      episodeReadyNotified: state.episodeReadyNotified,
      location: state.location,
      visitedLocations: state.visitedLocations,
      unlockedLocations: state.unlockedLocations,
      inventory: state.inventory,
      examinedObjects: state.examinedObjects,
      analyzedItems: state.analyzedItems,
      hiddenClues: state.hiddenClues,
      flags: state.flags,
      witnessPressure: state.witnessPressure,
      activeDilemma: state.activeDilemma,
      branchChoices: state.branchChoices,
      logs: state.logs.slice(-160),
      commandHistory: state.commandHistory.slice(0, 40),
      inspected3DItems: state.inspected3DItems,
      turnCount: state.turnCount,
      ending: state.ending,
      crt: state.crt,
      audio: state.audio,
      notes: state.notes,
      caseBoards: state.caseBoards,
      hasSavedProgress: state.hasSavedProgress,
      caseSaves: nextSaves,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
  } catch {
    // Ignore storage quota errors
  }
}

function renderLogLine(entry: LogEntry) {
  switch (entry.kind) {
    case 'divider':
      return (
        <div
          key={entry.id}
          className="text-xs leading-tight overflow-hidden whitespace-nowrap select-none my-1"
          style={{ color: 'var(--crt-fg-muted)' }}
        >
          {entry.text}
        </div>
      );
    case 'title':
      return (
        <div
          key={entry.id}
          className="text-sm font-semibold tracking-wider pt-1 crt-text-glow-strong"
          style={{ color: 'var(--crt-fg-bright)' }}
        >
          {entry.text}
        </div>
      );
    case 'command':
      return (
        <div
          key={entry.id}
          className="text-sm font-medium pt-2.5"
          style={{ color: 'var(--crt-accent)' }}
        >
          {entry.text}
        </div>
      );
    case 'clue':
      return (
        <div
          key={entry.id}
          className="text-sm font-medium leading-relaxed"
          style={{ color: 'var(--crt-fg-bright)' }}
        >
          {entry.text}
        </div>
      );
    case 'hidden':
      return (
        <div
          key={entry.id}
          className="text-sm font-semibold leading-relaxed crt-text-glow-strong"
          style={{ color: 'var(--crt-accent)' }}
        >
          {entry.text}
        </div>
      );
    case 'deduction':
      return (
        <div
          key={entry.id}
          className="text-sm font-semibold tracking-wide pt-1 crt-text-glow-strong"
          style={{ color: 'var(--crt-accent)' }}
        >
          {entry.text}
        </div>
      );
    case 'dialogue':
      return (
        <div key={entry.id} className="text-sm leading-relaxed py-0.5 max-w-[74ch]">
          {entry.speaker && (
            <span className="font-semibold mr-2" style={{ color: 'var(--crt-fg-bright)' }}>
              {entry.speaker}:
            </span>
          )}
          <span className="italic" style={{ color: 'var(--crt-fg)' }}>
            {entry.text}
          </span>
        </div>
      );
    case 'ascii':
      return (
        <pre
          key={entry.id}
          className="text-xs leading-snug py-1 overflow-x-auto"
          style={{ color: 'var(--crt-fg)' }}
        >
          {entry.text}
        </pre>
      );
    case 'warning':
      return (
        <div
          key={entry.id}
          className="text-sm font-medium leading-relaxed"
          style={{ color: 'var(--crt-fg-bright)' }}
        >
          {entry.text}
        </div>
      );
    case 'error':
      return (
        <div
          key={entry.id}
          className="text-sm leading-relaxed"
          style={{ color: 'var(--crt-danger)' }}
        >
          {entry.text}
        </div>
      );
    case 'system':
      return (
        <div
          key={entry.id}
          className="text-xs leading-relaxed"
          style={{ color: 'var(--crt-fg-dim)' }}
        >
          {entry.text}
        </div>
      );
    default:
      return (
        <div
          key={entry.id}
          className="text-sm leading-relaxed max-w-[74ch]"
          style={{ color: 'var(--crt-fg)' }}
        >
          {entry.text}
        </div>
      );
  }
}

export default function App() {
  const [state, setState] = useState<GameState>(() => loadSavedState());
  const [input, setInput] = useState('');
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [tabHint, setTabHint] = useState('');
  const [endingInput, setEndingInput] = useState('');
  const [isPrologueSending, setIsPrologueSending] = useState(false);
  const [isNpcSending, setIsNpcSending] = useState(false);
  const [legendOpen, setLegendOpen] = useState(true);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [freshMessageIds, setFreshMessageIds] = useState<Set<string>>(() => new Set());

  const markMessageFresh = (id: string) => {
    setFreshMessageIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const markMessageAnimated = (id: string) => {
    setFreshMessageIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const inputRef = useRef<HTMLInputElement | null>(null);
  const endingInputRef = useRef<HTMLInputElement | null>(null);
  const logEndRef = useRef<HTMLDivElement | null>(null);

  const activeCase = getActiveCase(state);
  const progressPct = calculateCaseProgress(state, activeCase);

  useEffect(() => {
    audioEngine.configure(state.audio);
  }, [state.audio]);

  useEffect(() => {
    return () => {
      audioEngine.dispose();
    };
  }, []);

  useEffect(() => {
    if (state.screen === 'PLAYING') {
      logEndRef.current?.scrollIntoView({ behavior: 'auto' });
    }
  }, [state.logs, state.screen]);

  useEffect(() => {
    if (state.screen === 'PLAYING') {
      inputRef.current?.focus();
    } else if (state.screen === 'ENDING') {
      endingInputRef.current?.focus();
    }
  }, [state.screen]);

  const crtCssVars = useMemo(() => {
    const scanAlpha = ((state.crt.scanline / 100) * 0.42).toFixed(3);
    const flickerAlpha = ((state.crt.flicker / 100) * 0.085).toFixed(4);
    const glowPx = `${((state.crt.glow / 100) * 10).toFixed(1)}px`;
    return {
      '--crt-scanline-alpha': scanAlpha,
      '--crt-flicker-alpha': flickerAlpha,
      '--crt-glow-px': glowPx,
    } as React.CSSProperties;
  }, [state.crt.flicker, state.crt.glow, state.crt.scanline]);

  const unlockAudio = () => {
    audioEngine.unlock();
  };

  const startCaseFromEpisode1 = (caseId: CaseId) => {
    unlockAudio();
    audioEngine.playBoot();
    const updatedSaves =
      state.caseStarted && (state.turnCount > 0 || state.ending)
        ? { ...state.caseSaves, [state.activeCaseId]: buildCaseSaveSummary(state) }
        : state.caseSaves;

    const fresh = createInitialGameState(caseId, {
      crt: state.crt,
      audio: { ...state.audio, musicMood: 'noir' },
      notes: state.notes,
      caseBoards: { ...state.caseBoards, [caseId]: { positions: {}, ropes: [] } },
      hasSavedProgress: true,
      caseSaves: updatedSaves,
    });
    const active: GameState = {
      ...fresh,
      screen: 'PROLOGUE_CHAT',
      caseStarted: false,
      analysisReturnScreen: 'PROLOGUE_CHAT',
    };
    const openVisitorMsg = active.prologueMessages.find((m) => m.role === 'visitor');
    if (openVisitorMsg) {
      setFreshMessageIds(new Set([openVisitorMsg.id]));
    } else {
      setFreshMessageIds(new Set());
    }
    setPhoneOpen(false);
    setState(active);
    saveState(active);
  };

  const appendPrologueMessage = (msg: PrologueMessage) => {
    setState((prev) => {
      const next: GameState = {
        ...prev,
        prologueMessages: [...prev.prologueMessages, msg],
      };
      saveState(next);
      return next;
    });
  };

  const handleSendPrologueChat = async (text: string) => {
    unlockAudio();
    const playerMsg: PrologueMessage = {
      id: `pro_p_${Date.now()}`,
      role: 'player',
      text,
    };
    const snapshotMessages = [...state.prologueMessages, playerMsg];
    setState((prev) => {
      const next: GameState = { ...prev, prologueMessages: snapshotMessages };
      saveState(next);
      return next;
    });
    setIsPrologueSending(true);

    try {
      const resp = await fetch('/api/prologue-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caseId: activeCase.id,
          caseTitle: activeCase.title,
          visitorName: activeCase.prologue.visitorName,
          visitorRole: activeCase.prologue.visitorRole,
          aiContext: activeCase.prologue.aiContext,
          messages: snapshotMessages.slice(-14).map((m) => ({
            role: m.role,
            text: m.text,
          })),
          userMessage: text,
        }),
      });

      const data = (await resp.json().catch(() => ({}))) as { reply?: string; error?: string };
      if (!resp.ok || !data.reply) {
        const errMsg =
          data.error ||
          `Gagal mendapat balasan dari tamu (HTTP ${resp.status}). Anda tetap dapat mengetik "berangkat" untuk menuju TKP.`;
        appendPrologueMessage({
          id: `pro_err_${Date.now()}`,
          role: 'error',
          text: `[KESALAHAN] ${errMsg}`,
        });
        audioEngine.playError();
        return;
      }

      const replyId = `pro_v_${Date.now()}`;
      markMessageFresh(replyId);
      appendPrologueMessage({
        id: replyId,
        role: 'visitor',
        speaker: activeCase.prologue.visitorName,
        text: data.reply,
      });
      audioEngine.playDiscovery();
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : 'Koneksi terputus.';
      appendPrologueMessage({
        id: `pro_err_${Date.now()}`,
        role: 'error',
        text: `[KESALAHAN] Tidak dapat menghubungi server percakapan (${detail}). Ketik "berangkat" jika ingin langsung menuju TKP.`,
      });
      audioEngine.playError();
    } finally {
      setIsPrologueSending(false);
    }
  };

  const handleAcceptCaseFromPrologue = () => {
    unlockAudio();
    audioEngine.playDiscovery();
    setState((prev) => {
      const next: GameState = {
        ...prev,
        caseStarted: true,
        screen: 'PLAYING',
        analysisReturnScreen: 'PLAYING',
        turnCount: Math.max(1, prev.turnCount),
        hasSavedProgress: true,
        logs: [
          ...prev.logs,
          mkLog(
            'system',
            `Anda tiba di ${activeCase.locations[prev.location]?.name ?? prev.location}.`,
          ),
        ],
      };
      const withSummary: GameState = {
        ...next,
        caseSaves: {
          ...next.caseSaves,
          [next.activeCaseId]: buildCaseSaveSummary(next),
        },
      };
      saveState(withSummary);
      return withSummary;
    });
  };

  const handlePrologueQuickSetting = (rawCmd: string) => {
    unlockAudio();
    const { state: next, effect } = executeCommand(rawCmd, state);
    setState((prev) => {
      const updated: GameState = {
        ...prev,
        crt: next.crt,
        audio: next.audio,
        prologueMessages: [
          ...prev.prologueMessages,
          {
            id: `pro_sys_${Date.now()}`,
            role: 'system',
            text:
              next.logs[next.logs.length - 1]?.text || 'Pengaturan tampilan/suara diperbarui.',
          },
        ],
      };
      saveState(updated);
      return updated;
    });
    if (effect.sound === 'error') audioEngine.playError();
    else audioEngine.playKeyClick();
  };

  const appendNpcMessage = (npcId: string, msg: PrologueMessage) => {
    setState((prev) => {
      const existing = prev.npcChats[npcId] ?? [];
      const next: GameState = {
        ...prev,
        npcChats: {
          ...prev.npcChats,
          [npcId]: [...existing, msg].slice(-40),
        },
      };
      saveState(next);
      return next;
    });
  };

  const openNpcConversation = (npcId: string | null, baseState: GameState = state) => {
    if (!npcId) {
      setState((prev) => ({ ...prev, activeNpcId: null }));
      return;
    }
    const w = activeCase.witnesses[npcId];
    if (!w) return;
    const existing = baseState.npcChats[npcId];
    const hasExisting = Boolean(existing && existing.length > 0);
    const seedId = `npc_open_${npcId}`;
    const seeded: PrologueMessage[] = hasExisting
      ? existing!
      : [
          {
            id: seedId,
            role: 'visitor',
            speaker: w.name,
            text: w.dialogue.defaultReply,
          },
        ];
    if (!hasExisting) {
      markMessageFresh(seedId);
    }
    const met = baseState.metWitnesses.includes(npcId)
      ? baseState.metWitnesses
      : [...baseState.metWitnesses, npcId];
    const next: GameState = {
      ...baseState,
      metWitnesses: met,
      activeNpcId: npcId,
      npcChats: { ...baseState.npcChats, [npcId]: seeded },
    };
    setState(next);
    setPhoneOpen(true);
    saveState(next);
  };

  const handleSendNpcChat = async (npcId: string, text: string) => {
    const npc = activeCase.witnesses[npcId];
    if (!npc) return;

    unlockAudio();
    const playerMsg: PrologueMessage = {
      id: `npc_p_${Date.now()}`,
      role: 'player',
      text,
    };
    const prior = state.npcChats[npcId] ?? [];
    const snapshot = [...prior, playerMsg];
    setState((prev) => {
      const next: GameState = {
        ...prev,
        npcChats: { ...prev.npcChats, [npcId]: snapshot.slice(-40) },
      };
      saveState(next);
      return next;
    });
    setIsNpcSending(true);

    const npcPersona = [
      `Peran: ${npc.role}`,
      `Penampilan & sikap: ${npc.intro}`,
      `Ringkasan alibi: ${npc.alibiSummary}`,
      `Jawaban alibi: ${npc.dialogue.alibi}`,
      `Tentang korban: ${npc.dialogue.korban}`,
      `Tentang malam kejadian: ${npc.dialogue.malam}`,
    ].join('\n');

    const knownEvidence = state.inventory.map((id) => {
      const item = activeCase.evidence[id];
      return item ? `${item.name} (${id}): ${item.description}` : id;
    });

    try {
      const resp = await fetch('/api/npc-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caseTitle: activeCase.title,
          npcName: npc.name,
          npcRole: npc.role,
          npcPersona,
          locationName: activeCase.locations[npc.location]?.name ?? npc.location,
          pressure: state.witnessPressure[npcId] ?? 0,
          knownEvidence,
          messages: snapshot.slice(-14).map((m) => ({ role: m.role, text: m.text })),
          userMessage: text,
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as { reply?: string; error?: string };
      if (!resp.ok || !data.reply) {
        const errMsg =
          data.error ||
          `Gagal mendapat balasan dari ${npc.name} (HTTP ${resp.status}). Anda dapat memakai perintah "interogasi ${npcId} <topik>".`;
        appendNpcMessage(npcId, {
          id: `npc_err_${Date.now()}`,
          role: 'error',
          text: `[KESALAHAN] ${errMsg}`,
        });
        audioEngine.playError();
        return;
      }
      const replyId = `npc_v_${Date.now()}`;
      markMessageFresh(replyId);
      appendNpcMessage(npcId, {
        id: replyId,
        role: 'visitor',
        speaker: npc.name,
        text: data.reply,
      });
      audioEngine.playDiscovery();
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : 'Koneksi terputus.';
      appendNpcMessage(npcId, {
        id: `npc_err_${Date.now()}`,
        role: 'error',
        text: `[KESALAHAN] Tidak dapat menghubungi server percakapan (${detail}).`,
      });
      audioEngine.playError();
    } finally {
      setIsNpcSending(false);
    }
  };

  const applyCommand = (rawCmd: string, baseState: GameState = state) => {
    unlockAudio();
    const { state: next, effect } = executeCommand(rawCmd, baseState);

    if (effect.switchCaseId) {
      startCaseFromEpisode1(effect.switchCaseId);
      return;
    }

    let finalState = next;
    if (effect.open3D) {
      finalState = {
        ...finalState,
        screen: 'INSPECT_3D',
        active3DItemId: effect.open3D,
      };
    } else if (effect.openNpcChat) {
      openNpcConversation(effect.openNpcChat, finalState);
      return;
    } else if (effect.openAnalysis) {
      finalState = {
        ...finalState,
        analysisReturnScreen: finalState.ending ? 'ENDING' : 'PLAYING',
        screen: 'ANALYSIS',
      };
    } else if (effect.returnMenu) {
      finalState = {
        ...finalState,
        screen: 'TITLE_MENU',
        caseSaves:
          finalState.turnCount > 0 || finalState.ending
            ? {
                ...finalState.caseSaves,
                [finalState.activeCaseId]: buildCaseSaveSummary(finalState),
              }
            : finalState.caseSaves,
      };
      saveState(finalState);
    } else if (effect.resetGame) {
      startCaseFromEpisode1(baseState.activeCaseId);
      return;
    }

    if (effect.musicMoodHint) {
      finalState = {
        ...finalState,
        audio: { ...finalState.audio, musicMood: effect.musicMoodHint },
      };
    }

    if (finalState.turnCount > 0 || finalState.ending) {
      finalState = {
        ...finalState,
        caseSaves: {
          ...finalState.caseSaves,
          [finalState.activeCaseId]: buildCaseSaveSummary(finalState),
        },
      };
    }

    setState(finalState);
    if (effect.saveNow || finalState.turnCount > 0) {
      saveState(finalState);
    }

    if (effect.sound === 'discovery') audioEngine.playDiscovery();
    else if (effect.sound === 'hidden') audioEngine.playHiddenClue();
    else if (effect.sound === 'error') audioEngine.playError();
    else if (effect.sound === 'sting_ok') audioEngine.playSting(true);
    else if (effect.sound === 'sting_bad') audioEngine.playSting(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = input;
    setInput('');
    setHistoryIdx(-1);
    setTabHint('');
    audioEngine.playReturn();
    applyCommand(raw);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    unlockAudio();

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (state.commandHistory.length === 0) return;
      const nextIdx = Math.min(historyIdx + 1, state.commandHistory.length - 1);
      setHistoryIdx(nextIdx);
      setInput(state.commandHistory[nextIdx]);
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
        setInput(state.commandHistory[nextIdx]);
      }
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const q = input.trim().toLowerCase();
      const candidates = getAutocompleteCandidates(state).filter((c) =>
        c.toLowerCase().startsWith(q),
      );
      if (candidates.length === 1) {
        setInput(candidates[0]);
        setTabHint('');
      } else if (candidates.length > 1) {
        setInput(candidates[0]);
        setTabHint(`Pilihan lain: ${candidates.slice(1, 6).join(' · ')}`);
      }
      return;
    }

    if (e.key.length === 1) {
      audioEngine.playKeyClick();
    }
  };

  const handleContinue = () => {
    unlockAudio();
    audioEngine.playBoot();
    setState((prev) => {
      const next: GameState = {
        ...prev,
        screen: prev.caseStarted ? 'PLAYING' : 'PROLOGUE_CHAT',
        analysisReturnScreen: prev.caseStarted ? 'PLAYING' : 'PROLOGUE_CHAT',
      };
      saveState(next);
      return next;
    });
  };

  const handleBootCommand = (cmd: string) => {
    unlockAudio();
    const base = { ...state, screen: 'PLAYING' as const };
    applyCommand(cmd, base);
  };

  const handle3DDiscovery = (itemId: string) => {
    setState((prev) => {
      const res = register3DHiddenClue(prev, itemId);
      const updated: GameState = {
        ...res.state,
        caseSaves: {
          ...res.state.caseSaves,
          [res.state.activeCaseId]: buildCaseSaveSummary(res.state),
        },
      };
      saveState(updated);
      return updated;
    });
  };

  const handleUpdateNotes = (notes: PlayerNotesState) => {
    setState((prev) => {
      const next = { ...prev, notes };
      saveState(next);
      return next;
    });
  };

  const handleUpdateBoard = (board: AnalysisBoardState) => {
    setState((prev) => {
      const next: GameState = {
        ...prev,
        caseBoards: {
          ...prev.caseBoards,
          [prev.activeCaseId]: board,
        },
      };
      saveState(next);
      return next;
    });
  };

  const handleEndingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    unlockAudio();
    const q = endingInput.trim().toLowerCase();
    setEndingInput('');
    if (q === 'ulang' || q === 'reset' || q === 'baru') {
      startCaseFromEpisode1(state.activeCaseId);
    } else if (q === 'menu' || q === 'kasus') {
      setState((prev) => ({
        ...prev,
        screen: 'TITLE_MENU',
        caseSaves: {
          ...prev.caseSaves,
          [prev.activeCaseId]: buildCaseSaveSummary(prev),
        },
      }));
    } else if (q === 'analisis' || q === 'papan' || q === 'catatan') {
      setState((prev) => ({
        ...prev,
        analysisReturnScreen: 'ENDING',
        screen: 'ANALYSIS',
      }));
    } else if (q === 'petunjuk' || q === 'lanjut') {
      setState((prev) => ({
        ...prev,
        screen: 'PLAYING',
        logs: [
          ...prev.logs,
          mkLog('system', 'Anda kembali membuka arsip kasus untuk meninjau petunjuk.'),
        ],
      }));
    }
  };

  const currentLocationName =
    activeCase.locations[state.location]?.shortName ?? state.location;

  return (
    <div
      className="h-screen w-screen bg-[#070605] p-2 sm:p-4 flex items-center justify-center overflow-hidden"
      onClick={unlockAudio}
    >
      <div
        data-theme={state.crt.theme}
        style={crtCssVars}
        className="crt-shell crt-boot-anim relative w-full h-full max-w-[1380px] rounded-xl overflow-hidden flex flex-col crt-text-glow"
      >
        {state.screen === 'TITLE_MENU' && (
          <BootMenu
            activeCaseId={state.activeCaseId}
            hasSavedProgress={state.hasSavedProgress}
            caseSaves={state.caseSaves}
            crt={state.crt}
            onStartCase={startCaseFromEpisode1}
            onContinue={handleContinue}
            onOpenCommand={handleBootCommand}
          />
        )}

        {state.screen === 'PROLOGUE_CHAT' && (
          <PrologueChat
            caseDef={activeCase}
            messages={state.prologueMessages}
            crt={state.crt}
            isSending={isPrologueSending}
            freshMessageIds={freshMessageIds}
            onMarkMessageAnimated={markMessageAnimated}
            onSendChat={handleSendPrologueChat}
            onAcceptCase={handleAcceptCaseFromPrologue}
            onOpenBoard={() =>
              setState((prev) => ({
                ...prev,
                analysisReturnScreen: 'PROLOGUE_CHAT',
                screen: 'ANALYSIS',
              }))
            }
            onReturnMenu={() =>
              setState((prev) => {
                const next: GameState = { ...prev, screen: 'TITLE_MENU' };
                saveState(next);
                return next;
              })
            }
            onQuickSetting={handlePrologueQuickSetting}
            onSystemMessage={(text) =>
              appendPrologueMessage({
                id: `pro_sys_${Date.now()}`,
                role: 'system',
                text,
              })
            }
          />
        )}

        {state.screen === 'PLAYING' && (
          <div className="flex h-full w-full min-h-0">
            <CommandLegend
              open={legendOpen}
              onToggle={() => setLegendOpen((o) => !o)}
              vaultKeyword={activeCase.vault.keyword}
              onInsertCommand={(cmd) => {
                setInput(cmd);
                inputRef.current?.focus();
              }}
            />

            <div
              className="flex flex-col flex-1 min-w-0 h-full min-h-0"
              onClick={() => {
                if (!phoneOpen) inputRef.current?.focus();
              }}
            >
              {/* Mission Header: Title, Location, Single Final Objective, Progress % */}
              <div
                className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 border-b text-xs shrink-0 tabular-nums"
                style={{ borderColor: 'var(--crt-border)', color: 'var(--crt-fg-dim)' }}
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="truncate">
                    <span className="font-semibold" style={{ color: 'var(--crt-fg-bright)' }}>
                      {activeCase.title}
                    </span>
                    <span className="mx-2">·</span>
                    <span style={{ color: 'var(--crt-accent)' }}>{currentLocationName}</span>
                    <span className="mx-2">·</span>
                    <span style={{ color: 'var(--crt-fg-bright)' }}>
                      Progress {progressPct}%
                    </span>
                  </div>
                  <div className="truncate" style={{ color: 'var(--crt-fg-dim)' }}>
                    Objektif: <span style={{ color: 'var(--crt-fg)' }}>{activeCase.finalObjective}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      applyCommand('lihat');
                    }}
                    className="border px-2.5 py-1 hover:opacity-85 cursor-pointer whitespace-nowrap"
                    style={{ borderColor: 'var(--crt-border-strong)', color: 'var(--crt-fg-bright)' }}
                  >
                    Lihat
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      applyCommand('papan');
                    }}
                    className="border px-2.5 py-1 hover:opacity-85 cursor-pointer whitespace-nowrap"
                    style={{ borderColor: 'var(--crt-accent)', color: 'var(--crt-accent)' }}
                  >
                    Papan
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      applyCommand('tas');
                    }}
                    className="border px-2.5 py-1 hover:opacity-85 cursor-pointer whitespace-nowrap"
                    style={{ borderColor: 'var(--crt-border-strong)', color: 'var(--crt-fg)' }}
                  >
                    Tas ({state.inventory.length})
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      applyCommand('peta');
                    }}
                    className="border px-2.5 py-1 hover:opacity-85 cursor-pointer whitespace-nowrap"
                    style={{ borderColor: 'var(--crt-border-strong)', color: 'var(--crt-fg)' }}
                  >
                    Peta
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      applyCommand('episode');
                    }}
                    className="border px-2.5 py-1 hover:opacity-85 cursor-pointer whitespace-nowrap"
                    style={{ borderColor: 'var(--crt-border-strong)', color: 'var(--crt-fg)' }}
                  >
                    Misi
                  </button>
                  {state.inventory.some((id) => Boolean(activeCase.evidence[id]?.artifact3d)) && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const first3d = state.inventory.find((id) =>
                          Boolean(activeCase.evidence[id]?.artifact3d),
                        );
                        if (first3d) applyCommand(`3d ${first3d}`);
                      }}
                      className="border px-2.5 py-1 hover:opacity-85 cursor-pointer whitespace-nowrap"
                      style={{ borderColor: 'var(--crt-border-strong)', color: 'var(--crt-fg-bright)' }}
                    >
                      3D
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      applyCommand('menu');
                    }}
                    className="border px-2.5 py-1 hover:opacity-85 cursor-pointer whitespace-nowrap"
                    style={{ borderColor: 'var(--crt-border)', color: 'var(--crt-fg-dim)' }}
                  >
                    Menu
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4 space-y-1 crt-scroll">
                {state.logs.map((entry) => renderLogLine(entry))}
                <div ref={logEndRef} />
              </div>

              {tabHint && (
                <div
                  className="px-6 py-1 text-xs truncate shrink-0"
                  style={{ color: 'var(--crt-fg-dim)' }}
                >
                  {tabHint}
                </div>
              )}

              <form
                onSubmit={handleSubmit}
                className="px-6 py-3.5 pr-24 border-t flex items-center gap-2.5 shrink-0"
                style={{ borderColor: 'var(--crt-border-strong)' }}
              >
                <span
                  className="text-sm font-semibold shrink-0 select-none"
                  style={{ color: 'var(--crt-accent)' }}
                >
                  {state.location} &gt;
                </span>
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleInputKeyDown}
                  placeholder="ketik perintah (lihat, periksa, pergi, gabung, sandi, dakwa)..."
                  autoComplete="off"
                  spellCheck={false}
                  className="flex-1 min-w-0 bg-transparent text-sm focus:outline-none crt-input-native"
                  style={{ color: 'var(--crt-fg-bright)' }}
                />
                <button
                  type="submit"
                  disabled={!input.trim()}
                  className="border px-3 py-1 text-xs font-medium hover:opacity-85 disabled:opacity-40 cursor-pointer shrink-0"
                  style={{
                    borderColor: 'var(--crt-border-strong)',
                    color: 'var(--crt-fg-bright)',
                  }}
                >
                  Jalankan
                </button>
              </form>
            </div>

            {/* Floating Bottom-Right WhatsApp-Style Smartphone NPC Chat */}
            <PhoneChatWidget
              open={phoneOpen}
              caseDef={activeCase}
              metWitnesses={state.metWitnesses}
              activeNpcId={state.activeNpcId}
              npcChats={state.npcChats}
              inventoryIds={state.inventory}
              witnessPressure={state.witnessPressure}
              isSending={isNpcSending}
              freshMessageIds={freshMessageIds}
              onMarkMessageAnimated={markMessageAnimated}
              onToggleOpen={() => setPhoneOpen((v) => !v)}
              onSelectContact={(wid) => openNpcConversation(wid)}
              onSendMessage={(npcId, text) => void handleSendNpcChat(npcId, text)}
            />
          </div>
        )}

        {state.screen === 'ENDING' && state.ending && (
          <div
            className="flex flex-col justify-between h-full w-full px-8 py-10 max-w-3xl mx-auto"
            onClick={() => endingInputRef.current?.focus()}
          >
            <div className="space-y-5 my-auto overflow-y-auto crt-scroll pr-2">
              <div className="text-xs tracking-widest tabular-nums" style={{ color: 'var(--crt-fg-dim)' }}>
                {activeCase.title} · Progress {progressPct}% · PUTUSAN {state.ending.code}
              </div>
              <h2
                className="font-crt-display text-4xl md:text-5xl leading-none crt-text-glow-strong"
                style={{ color: 'var(--crt-fg-bright)', textWrap: 'balance' }}
              >
                {state.ending.title}
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--crt-fg)' }}>
                Terdakwa: <strong style={{ color: 'var(--crt-fg-bright)' }}>{state.ending.accused}</strong>.{' '}
                {state.ending.verdict}
              </p>
              <div
                className="pt-4 border-t space-y-2.5 text-sm leading-relaxed"
                style={{ borderColor: 'var(--crt-border)' }}
              >
                {state.ending.epilogue.map((line, i) => (
                  <p key={i} style={{ color: 'var(--crt-fg)' }}>
                    {line}
                  </p>
                ))}
                <p className="text-xs pt-2" style={{ color: 'var(--crt-fg-dim)' }}>
                  Cabang cerita: {state.ending.branchNote}
                </p>
              </div>
              <div className="text-xs pt-2" style={{ color: 'var(--crt-accent)' }}>
                Ketik &quot;ulang&quot; (Ep 1) · &quot;papan&quot; (menu analisis) · &quot;menu&quot; (pilih kasus)
              </div>
            </div>

            <form
              onSubmit={handleEndingSubmit}
              className="pt-4 border-t flex items-center gap-2.5 shrink-0"
              style={{ borderColor: 'var(--crt-border-strong)' }}
            >
              <span className="text-sm font-semibold shrink-0" style={{ color: 'var(--crt-accent)' }}>
                &gt;
              </span>
              <input
                ref={endingInputRef}
                type="text"
                value={endingInput}
                onChange={(e) => setEndingInput(e.target.value)}
                placeholder="ulang / papan / menu / kasus"
                autoComplete="off"
                spellCheck={false}
                className="flex-1 bg-transparent text-sm focus:outline-none crt-input-native"
                style={{ color: 'var(--crt-fg-bright)' }}
              />
            </form>
          </div>
        )}

        {state.screen === 'INSPECT_3D' && state.active3DItemId && (
          <EvidenceViewer3D
            activeCaseId={state.activeCaseId}
            activeItemId={state.active3DItemId}
            inventoryIds={state.inventory}
            unlockedHiddenClues={state.hiddenClues}
            onSelectItem={(id) =>
              setState((prev) => ({ ...prev, active3DItemId: id }))
            }
            onDiscoverHiddenClue={handle3DDiscovery}
            onClose={() =>
              setState((prev) => ({ ...prev, screen: 'PLAYING', active3DItemId: null }))
            }
          />
        )}

        {state.screen === 'ANALYSIS' && (
          <AnalysisBoardMenu
            state={state}
            onUpdateBoard={handleUpdateBoard}
            onUpdateNotes={handleUpdateNotes}
            onClose={() =>
              setState((prev) => ({
                ...prev,
                screen: prev.analysisReturnScreen || (prev.caseStarted ? 'PLAYING' : 'PROLOGUE_CHAT'),
              }))
            }
          />
        )}

        <div className="crt-scanlines absolute inset-0 z-40" aria-hidden="true" />
        <div className="crt-vignette absolute inset-0 z-40" aria-hidden="true" />
        {state.crt.flicker > 0 && (
          <>
            <div className="crt-flicker-layer absolute inset-0 z-40" aria-hidden="true" />
            <div className="crt-rolling-bar absolute inset-x-0 top-0 z-40" aria-hidden="true" />
          </>
        )}
      </div>
    </div>
  );
}
