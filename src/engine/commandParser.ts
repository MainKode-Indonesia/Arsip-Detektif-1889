import { CASE_LIST, CASES } from '../data/cases';
import {
  CaseDef,
  CaseId,
  CaseSaveSummary,
  CrtTheme,
  EndingResult,
  GameState,
  LogEntry,
  LogKind,
  MusicMood,
} from '../types/game';
import { atbashCipher, caesarShift, decryptNoteText, encryptNoteText } from './cipher';
import { calculateCaseProgress, formatAsciiProgressBar } from './progress';

export interface CommandEffect {
  sound?: 'discovery' | 'hidden' | 'error' | 'sting_ok' | 'sting_bad' | 'none';
  open3D?: string;
  openAnalysis?: boolean;
  openNpcChat?: string; // witnessId or '__pick__'
  saveNow?: boolean;
  resetGame?: boolean;
  switchCaseId?: CaseId;
  returnMenu?: boolean;
  clearLogs?: boolean;
  musicMoodHint?: MusicMood;
}

export interface CommandResult {
  state: GameState;
  effect: CommandEffect;
}

let logSeq = 1;
export function mkLog(kind: LogKind, text: string, speaker?: string): LogEntry {
  return {
    id: `log_${Date.now()}_${logSeq++}`,
    kind,
    text,
    speaker,
  };
}

export function getActiveCase(state: Pick<GameState, 'activeCaseId'>): CaseDef {
  return CASES[state.activeCaseId] ?? CASES.jam_2317;
}

function buildEpisodeIntroLogs(caseDef: CaseDef, _epNumber: number, locationId?: string): LogEntry[] {
  const loc = caseDef.locations[locationId ?? caseDef.initialLocation];
  return [
    mkLog('divider', '──────────────────────────────────────────────────────────────────'),
    mkLog('title', caseDef.title),
    mkLog('system', `Lokasi   : ${loc?.name ?? caseDef.initialLocation}`),
    mkLog('system', `Objektif : ${caseDef.finalObjective}`),
  ];
}

export function createInitialGameState(
  caseId: CaseId = 'jam_2317',
  overrides?: Partial<
    Pick<GameState, 'crt' | 'audio' | 'notes' | 'hasSavedProgress' | 'caseSaves' | 'caseBoards'>
  >,
): GameState {
  const caseDef = CASES[caseId] ?? CASES.jam_2317;
  const startLoc = caseDef.locations[caseDef.initialLocation];
  const witnessPressure: Record<string, number> = {};
  caseDef.witnessOrder.forEach((wid) => {
    witnessPressure[wid] = 0;
  });

  const firstItem = caseDef.initialInventory[0];
  return {
    screen: 'TITLE_MENU',
    activeCaseId: caseDef.id,
    caseStarted: false,
    prologueMessages: [
      {
        id: `pro_nar_${caseDef.id}`,
        role: 'system',
        text: caseDef.prologue.arrivalNarration,
      },
      {
        id: `pro_open_${caseDef.id}`,
        role: 'visitor',
        speaker: caseDef.prologue.visitorName,
        text: caseDef.prologue.openingLine,
      },
    ],
    analysisReturnScreen: 'PROLOGUE_CHAT',
    metWitnesses: [...startLoc.witnesses],
    activeNpcId: null,
    npcChats: {},
    currentEpisode: 1,
    episodeReadyNotified: [],
    location: caseDef.initialLocation,
    visitedLocations: [caseDef.initialLocation],
    unlockedLocations: [...caseDef.initialUnlockedLocations],
    inventory: [...caseDef.initialInventory],
    examinedObjects: [],
    analyzedItems: [],
    hiddenClues: [],
    flags: {},
    witnessPressure,
    activeDilemma: null,
    branchChoices: {},
    logs: [
      ...buildEpisodeIntroLogs(caseDef, 1, caseDef.initialLocation),
      mkLog('divider', '──────────────────────────────────────────────────────────────────'),
    ],
    commandHistory: [],
    active3DItemId: null,
    inspected3DItems: [],
    turnCount: 0,
    ending: null,
    crt: overrides?.crt ?? {
      flicker: 22,
      scanline: 38,
      glow: 48,
      theme: 'amber',
    },
    audio: overrides?.audio ?? {
      musicOn: true,
      musicVolume: 55,
      musicMood: 'noir',
      sfxOn: true,
    },
    notes: overrides?.notes ?? {
      content: '',
      isEncrypted: false,
      hint: '',
      updatedAt: '',
    },
    caseBoards: overrides?.caseBoards ?? {},
    hasSavedProgress: overrides?.hasSavedProgress ?? false,
    caseSaves: overrides?.caseSaves ?? {},
  };
}

export function buildCaseSaveSummary(state: GameState): CaseSaveSummary {
  const caseDef = getActiveCase(state);
  return {
    caseId: state.activeCaseId,
    episode: state.currentEpisode,
    turnCount: state.turnCount,
    hiddenCount: state.hiddenClues.length,
    progressPct: calculateCaseProgress(state, caseDef),
    endingCode: state.ending?.code,
  };
}

function append(state: GameState, entries: LogEntry[]): GameState {
  const nextLogs = [...state.logs, ...entries];
  const trimmed = nextLogs.length > 260 ? nextLogs.slice(nextLogs.length - 260) : nextLogs;
  return { ...state, logs: trimmed };
}

function normalize(input: string): string {
  return input.trim().toLowerCase().replace(/\s+/g, ' ');
}

function isEpisodeComplete(state: GameState, caseDef: CaseDef, epNumber: number): boolean {
  const ep = caseDef.episodes.find((e) => e.number === epNumber);
  if (!ep) return false;
  const cc = ep.completionCheck;
  if (cc.minInventoryCount !== undefined && state.inventory.length < cc.minInventoryCount) {
    return false;
  }
  if (cc.minHiddenClues !== undefined && state.hiddenClues.length < cc.minHiddenClues) {
    return false;
  }
  if (cc.requiredItems && !cc.requiredItems.every((id) => state.inventory.includes(id))) {
    return false;
  }
  if (cc.requiredFlags && !cc.requiredFlags.every((f) => Boolean(state.flags[f]))) {
    return false;
  }
  if (cc.anyOfItems && !cc.anyOfItems.some((id) => state.inventory.includes(id))) {
    return false;
  }
  return true;
}

function checkEpisodeReadyNotice(
  state: GameState,
  caseDef: CaseDef,
  logs: LogEntry[],
): { state: GameState; becameReady: boolean } {
  const nextEp = state.currentEpisode + 1;
  if (nextEp > caseDef.episodes.length) return { state, becameReady: false };
  if (state.episodeReadyNotified.includes(state.currentEpisode)) {
    return { state, becameReady: false };
  }
  if (!isEpisodeComplete(state, caseDef, state.currentEpisode)) {
    return { state, becameReady: false };
  }
  logs.push(mkLog('divider', '──────────────────────────────────────────────────────────────────'));
  logs.push(mkLog('system', 'Area baru dapat dibuka. Ketik "lanjut" untuk melanjutkan.'));
  return {
    state: {
      ...state,
      episodeReadyNotified: [...state.episodeReadyNotified, state.currentEpisode],
    },
    becameReady: true,
  };
}

function resolveLocation(raw: string, caseDef: CaseDef): string | null {
  const q = normalize(raw).replace(/\s+/g, '_');
  if (q in caseDef.locations) return q;
  // Partial / friendly match against location ids & short names
  for (const id of caseDef.locationOrder) {
    const loc = caseDef.locations[id];
    const sn = normalize(loc.shortName).replace(/\s+/g, '_');
    if (id.includes(q) || q.includes(id) || sn.includes(q) || q.includes(sn)) {
      return id;
    }
  }
  const aliases: Record<string, string> = {
    kerja: 'ruang_kerja',
    tkp: 'ruang_kerja',
    perpus: 'perpustakaan',
    kaca: 'beranda_kaca',
    rumah_kaca: 'beranda_kaca',
    pelayan: 'ruang_pelayan',
    dermaga: 'dermaga_kabut',
    rias: 'ruang_rias',
    panggung: 'panggung_utama',
    lampu: 'ruang_lampu',
    kostum: 'gudang_kostum',
    kompartemen: 'kompartemen_4',
    makan: 'gerbong_makan',
    bagasi: 'gerbong_bagasi',
    telegraf: 'kabin_telegraf',
  };
  const mapped = aliases[q];
  return mapped && mapped in caseDef.locations ? mapped : null;
}

function resolveWitness(raw: string, caseDef: CaseDef): string | null {
  const q = normalize(raw).replace(/\s+/g, '_');
  if (q in caseDef.witnesses) return q;
  for (const wid of caseDef.witnessOrder) {
    const w = caseDef.witnesses[wid];
    if (wid.includes(q) || q.includes(wid) || normalize(w.name).includes(normalize(raw))) {
      return wid;
    }
  }
  const aliases: Record<string, string> = {
    corvus: 'dr_corvus',
    dokter: 'dr_corvus',
    julian: 'dr_corvus',
    vance: 'elena',
    lady: 'elena',
    thorne: 'marcus',
    ashford: 'clara',
    lindqvist: 'henrik',
    konduktor: caseDef.id === 'teater_kabut' ? 'henrik' : 'kondektur',
    rossi: 'sofia',
    conti: 'bruno',
    varga: 'baroness',
    nadia: 'baroness',
    hale: 'kondektur',
    thomas: 'kondektur',
  };
  const mapped = aliases[q];
  return mapped && mapped in caseDef.witnesses ? mapped : null;
}

function resolveItem(raw: string, caseDef: CaseDef): string | null {
  const q = normalize(raw).replace(/\s+/g, '_');
  if (q in caseDef.evidence) return q;
  for (const id of Object.keys(caseDef.evidence)) {
    if (id.includes(q) || q.includes(id)) return id;
  }
  const aliases: Record<string, string> = {
    jam: 'jam_saku',
    arloji: 'jam_saku',
    teh: 'cangkir_teh',
    cangkir: 'cangkir_teh',
    sirup: 'cangkir_teh',
    botol: 'botol_kaca',
    laudanum: 'botol_kaca',
    kunci: 'kunci_kerangka',
    kawat: 'kawat_halus',
    lilin: 'lilin_segel',
    segel: 'lilin_segel',
    silinder: 'silinder_sandi',
    telegram: 'telegram_sobek',
    catatan: 'catatan_sandi',
    naskah: 'catatan_sandi',
    cufflink: 'cufflink_perak',
    manset: 'cufflink_perak',
    kancing: 'cufflink_perak',
    tiket: 'tiket_kereta',
    karcis: 'tiket_kereta',
    log: 'log_bel',
    bel: 'log_bel',
    nota: 'nota_apotek',
    dokumen: 'dokumen_skandal',
    skandal: 'dokumen_skandal',
    partitur: 'partitur_asli',
    perjanjian: 'perjanjian_rahasia',
  };
  const mapped = aliases[q];
  return mapped && mapped in caseDef.evidence ? mapped : null;
}

function resolveCaseId(raw: string): CaseId | null {
  const q = normalize(raw).replace(/\s+/g, '_');
  if (q === '1' || q === 'jam_2317' || q === 'jam' || q === 'blackwood') return 'jam_2317';
  if (q === '2' || q === 'teater_kabut' || q === 'teater' || q === 'bellini') return 'teater_kabut';
  if (q === '3' || q === 'ekspres_tengah_malam' || q === 'ekspres' || q === 'kereta') {
    return 'ekspres_tengah_malam';
  }
  return null;
}

function grantItem(state: GameState, caseDef: CaseDef, itemId: string, logs: LogEntry[]): GameState {
  if (state.inventory.includes(itemId)) return state;
  const item = caseDef.evidence[itemId];
  if (!item) return state;
  logs.push(mkLog('clue', `[BUKTI BARU] ${item.name} (${item.id}) ditambahkan ke inventaris.`));
  return { ...state, inventory: [...state.inventory, itemId] };
}

function grantHiddenClue(
  state: GameState,
  caseDef: CaseDef,
  clueId: string,
  logs: LogEntry[],
): GameState {
  if (state.hiddenClues.includes(clueId)) return state;
  const clue = caseDef.hiddenClues[clueId];
  if (!clue) return state;
  logs.push(mkLog('hidden', `[PETUNJUK TERSEMBUNYI] ${clue.title}`));
  logs.push(mkLog('hidden', `  ${clue.summary}`));
  return { ...state, hiddenClues: [...state.hiddenClues, clueId] };
}

function renderLocationView(state: GameState, caseDef: CaseDef, locId: string): LogEntry[] {
  const loc = caseDef.locations[locId];
  const entries: LogEntry[] = [
    mkLog('divider', '──────────────────────────────────────────────────────────────────'),
    mkLog('title', loc.name.toUpperCase()),
    mkLog('normal', loc.intro),
    mkLog('normal', loc.atmosphere),
  ];

  const objNames = loc.objects.map((o) => `${o.label} (${o.id})`).join(' · ');
  entries.push(mkLog('system', `Objek terlihat : ${objNames}`));

  if (loc.witnesses.length > 0) {
    const witNames = loc.witnesses
      .map((wid) => `${caseDef.witnesses[wid].name} (${wid})`)
      .join(' · ');
    entries.push(mkLog('system', `Orang di sini  : ${witNames}`));
  }

  const exitNames = loc.exits
    .map((eid) => {
      const unlocked = state.unlockedLocations.includes(eid);
      return unlocked ? `${caseDef.locations[eid].shortName} (${eid})` : `${eid} [terkunci]`;
    })
    .join(' · ');
  entries.push(mkLog('system', `Akses keluar   : ${exitNames}`));
  return entries;
}

function evaluateAccusation(
  state: GameState,
  caseDef: CaseDef,
  suspect: string,
  evidenceIds: string[],
  motifHint: string,
): EndingResult {
  const hasItem = (id: string) => state.inventory.includes(id) || evidenceIds.includes(id);

  let keyEvidenceScore = 0;
  for (const grp of caseDef.keyEvidenceGroups) {
    if (evidenceIds.some((e) => grp.includes(e))) keyEvidenceScore++;
  }

  const hiddenCount = state.hiddenClues.length;
  const totalHidden = Object.keys(caseDef.hiddenClues).length;
  const motifMatch = !motifHint || caseDef.motifRegex.test(motifHint);
  const branchNote = caseDef.branchNoteBuilder(state.branchChoices);
  const accusedName = caseDef.witnesses[suspect]?.name ?? suspect;

  if (suspect === caseDef.culpritId) {
    if (
      keyEvidenceScore >= Math.min(2, caseDef.keyEvidenceGroups.length) &&
      hiddenCount >= Math.min(3, totalHidden) &&
      motifMatch &&
      hasItem(caseDef.vault.grantsItemId)
    ) {
      return {
        code: 'SEMPURNA',
        title: caseDef.perfectTitle,
        verdict: caseDef.solutionSummary,
        epilogue: [
          ...caseDef.perfectEpilogue,
          `Statistik deduksi: ${hiddenCount}/${totalHidden} petunjuk tersembunyi dalam ${state.turnCount} langkah.`,
        ],
        scoreLabel: `Peringkat: Mahaguru Deduksi (${hiddenCount}/${totalHidden} petunjuk)`,
        accused: accusedName,
        branchNote,
      };
    }

    if (keyEvidenceScore < 1) {
      return {
        code: 'KOMPROMI',
        title: caseDef.compromiseTitle,
        verdict: `Anda menuding pelaku yang tepat (${accusedName}), namun bukti inti belum cukup kuat di hadapan pengadilan.`,
        epilogue: [
          ...caseDef.compromiseEpilogue,
          `Petunjuk tersembunyi ditemukan: ${hiddenCount}/${totalHidden}.`,
        ],
        scoreLabel: `Peringkat: Bukti Kurang Kuat (${hiddenCount}/${totalHidden} petunjuk)`,
        accused: accusedName,
        branchNote,
      };
    }

    return {
      code: 'PARSIAL',
      title: caseDef.partialTitle,
      verdict: `Naluri Anda tepat menuding ${accusedName}. ${caseDef.solutionSummary}`,
      epilogue: [
        ...caseDef.partialEpilogue,
        `Petunjuk tersembunyi ditemukan: ${hiddenCount}/${totalHidden} · Bukti terkumpul: ${state.inventory.length}.`,
      ],
      scoreLabel: `Peringkat: Detektif Andal (${hiddenCount}/${totalHidden} petunjuk)`,
      accused: accusedName,
      branchNote,
    };
  }

  return {
    code: 'KELIRU',
    title: caseDef.wrongTitle,
    verdict: `Anda mendakwa ${accusedName}, padahal seluruh bukti fisik mengarah ke pelaku sebenarnya.`,
    epilogue: [
      ...caseDef.wrongEpilogue(accusedName),
      `Petunjuk tersembunyi ditemukan: ${hiddenCount}/${totalHidden}.`,
    ],
    scoreLabel: 'Peringkat: Jejak Terlepas — Coba Ulang dari Episode 1',
    accused: accusedName,
    branchNote,
  };
}

export function getAutocompleteCandidates(state: GameState): string[] {
  const caseDef = getActiveCase(state);
  const base = [
    'bantuan',
    'lihat',
    'peta',
    'tas',
    'saksi',
    'petunjuk',
    'episode',
    'lanjut',
    'kasus',
    'papan',
    'analisis',
    'catatan',
    '3d',
    'bersih',
    'simpan',
    'menu',
    'ulang',
    `buka ${caseDef.vault.keyword} `,
    'sandi',
    'crt kedip 20',
    'crt scanline 35',
    'crt kilau 50',
    'crt warna amber',
    'crt warna hijau',
    'crt warna putih',
    'musik on',
    'musik off',
    'musik tema noir',
    'musik tema tegang',
    'musik tema sunyi',
    'sfx on',
    'sfx off',
  ];

  const loc = caseDef.locations[state.location];
  const dynamic: string[] = [];

  for (const eid of caseDef.locationOrder) {
    dynamic.push(`pergi ${eid}`);
  }
  for (const o of loc.objects) {
    dynamic.push(`periksa ${o.id}`);
  }
  for (const itemId of state.inventory) {
    dynamic.push(`periksa ${itemId}`);
    dynamic.push(`analisis ${itemId}`);
    dynamic.push(`3d ${itemId}`);
  }
  for (const wid of state.metWitnesses) {
    dynamic.push(`npc ${wid}`);
    dynamic.push(`interogasi ${wid} alibi`);
    dynamic.push(`interogasi ${wid} korban`);
    dynamic.push(`interogasi ${wid} malam`);
    for (const itemId of state.inventory) {
      dynamic.push(`interogasi ${wid} ${itemId}`);
    }
  }
  for (const r of caseDef.recipes) {
    if (state.inventory.includes(r.itemA) && state.inventory.includes(r.itemB)) {
      dynamic.push(`gabung ${r.itemA} ${r.itemB}`);
    }
  }
  if (state.activeDilemma && caseDef.dilemmas[state.activeDilemma]) {
    for (const opt of caseDef.dilemmas[state.activeDilemma].options) {
      dynamic.push(`pilih ${opt.keyword}`);
    }
  }
  return [...base, ...dynamic];
}

export function executeCommand(rawInput: string, currentState: GameState): CommandResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { state: currentState, effect: { sound: 'none' } };
  }

  const caseDef = getActiveCase(currentState);
  let state: GameState = {
    ...currentState,
    turnCount: currentState.turnCount + 1,
    commandHistory: [
      trimmed,
      ...currentState.commandHistory.filter((c) => c !== trimmed),
    ].slice(0, 60),
    hasSavedProgress: true,
  };

  const logs: LogEntry[] = [mkLog('command', `> ${trimmed}`)];
  const effect: CommandEffect = { sound: 'none' };

  const parts =
    trimmed.match(/(?:[^\s"]+|"[^"]*")+/g)?.map((s) => s.replace(/^"|"$/g, '')) ?? [];
  const cmd = (parts[0] ?? '').toLowerCase();
  const args = parts.slice(1);
  const rest = args.join(' ');

  // ---- HELP ----
  if (cmd === 'bantuan' || cmd === 'help' || cmd === '?') {
    logs.push(
      mkLog('divider', '──────────────────────────────────────────────────────────────────'),
      mkLog('title', 'DAFTAR PERINTAH TERMINAL DETEKTIF'),
      mkLog('normal', '  episode                      Lihat judul, lokasi, objektif akhir & progress'),
      mkLog('normal', '  lanjut                       Buka area berikutnya bila tersedia'),
      mkLog('normal', '  kasus [1|2|3]                Daftar semua kasus / pindah kasus (mulai Ep 1)'),
      mkLog('normal', '  lihat / l                    Amati lokasi & objek saat ini'),
      mkLog('normal', '  pergi <lokasi>               Pindah ruang yang sudah terbuka'),
      mkLog('normal', '  peta                         Tampilkan peta lokasi ASCII'),
      mkLog('normal', '  periksa <objek|bukti>        Investigasi detail & ambil barang bukti'),
      mkLog('normal', '  papan / analisis             Buka Menu Analisis (kartu, tali elastis & catatan)'),
      mkLog('normal', '  analisis <bukti>             Uji forensik / dokumen mendalam di terminal'),
      mkLog('normal', '  saksi                        Daftar orang yang sudah Anda temui'),
      mkLog('normal', '  npc / bicara [saksi]         Buka menu obrolan bebas dengan NPC'),
      mkLog('normal', '  interogasi <saksi> [topik]   Tanya alibi/korban/malam atau tunjukkan bukti'),
      mkLog('normal', '  tas / inv                    Lihat daftar bukti terkumpul'),
      mkLog('normal', '  gabung <bukti1> <bukti2>     Kombinasikan dua bukti untuk petunjuk baru'),
      mkLog('normal', '  3d [bukti] / putar [bukti]   Buka Inspektor Barang Bukti 3D interaktif'),
      mkLog('normal', '  petunjuk / deduksi           Catatan temuan Anda'),
      mkLog('normal', `  buka ${caseDef.vault.keyword} <kode>          Coba kombinasi 3 angka`),
      mkLog('normal', '  sandi <teks> [geser]         Dekode/enkode Caesar Cipher interaktif'),
      mkLog('normal', '  pilih <opsi>                 Ambil keputusan pada dilema alur bercabang'),
      mkLog('normal', '  catatan [lihat|tulis|...]    Buka catatan kesimpulan di Menu Analisis'),
      mkLog('normal', '  dakwa <saksi> <b1> <b2>      Ajukan dakwaan akhir kasus'),
      mkLog('divider', '──────────────────────────────────────────────────────────────────'),
      mkLog('system', '  CRT & AUDIO: crt kedip/scanline/kilau <0-100> · crt warna <amber|hijau|putih>'),
      mkLog('system', '               musik <on|off|0-100|tema noir/tegang/sunyi> · sfx <on|off> · menu · ulang'),
    );
    return { state: append(state, logs), effect };
  }

  // ---- CASES LIST / SWITCH ----
  if (cmd === 'kasus' || cmd === 'cases') {
    if (!rest) {
      logs.push(mkLog('divider', '──────────────────────────────────────────────────────────────────'));
      logs.push(mkLog('title', 'ARSIP SEMUA KASUS DETEKTIF'));
      CASE_LIST.forEach((c) => {
        const activeMark = c.id === state.activeCaseId ? ' [aktif]' : '';
        const saved = state.caseSaves[c.id];
        const status = saved?.endingCode
          ? `selesai: ${saved.endingCode} · ${saved.progressPct ?? 100}%`
          : saved
            ? `tersimpan di Ep ${saved.episode} · ${saved.progressPct ?? 0}%`
            : 'belum dimulai';
        logs.push(mkLog('normal', `  ${c.number}. ${c.title}${activeMark} — ${c.difficulty} · 3 episode · ${status}`));
        logs.push(mkLog('system', `     ${c.shortPremise}`));
      });
      logs.push(mkLog('system', 'Ketik "kasus <1|2|3>" untuk langsung memulai kasus tersebut dari Episode 1, atau "menu" ke layar utama.'));
      return { state: append(state, logs), effect };
    }
    const targetCase = resolveCaseId(rest);
    if (!targetCase) {
      logs.push(mkLog('error', `Kasus "${rest}" tidak ditemukan. Pilih 1, 2, atau 3.`));
      effect.sound = 'error';
      return { state: append(state, logs), effect };
    }
    effect.switchCaseId = targetCase;
    return { state, effect };
  }

  // ---- MISSION STATUS & ADVANCE ----
  if (cmd === 'episode' || cmd === 'ep' || cmd === 'progress' || cmd === 'misi') {
    const pct = calculateCaseProgress(state, caseDef);
    const curLoc = caseDef.locations[state.location];
    logs.push(mkLog('divider', '──────────────────────────────────────────────────────────────────'));
    logs.push(mkLog('title', caseDef.title));
    logs.push(mkLog('system', `  Lokasi   : ${curLoc?.name ?? state.location}`));
    logs.push(mkLog('system', `  Objektif : ${caseDef.finalObjective}`));
    logs.push(mkLog('clue', `  Progress : ${formatAsciiProgressBar(pct, 20)}`));
    if (
      state.currentEpisode < caseDef.episodes.length &&
      isEpisodeComplete(state, caseDef, state.currentEpisode)
    ) {
      logs.push(mkLog('system', '  Ketik "lanjut" untuk membuka area berikutnya.'));
    }
    return { state: append(state, logs), effect };
  }

  if (cmd === 'lanjut' || cmd === 'next') {
    const nextEpNum = state.currentEpisode + 1;
    if (nextEpNum > caseDef.episodes.length) {
      logs.push(
        mkLog(
          'system',
          'Seluruh area telah terbuka. Ajukan dakwaan dengan perintah "dakwa" jika Anda sudah siap.',
        ),
      );
      return { state: append(state, logs), effect };
    }
    if (!isEpisodeComplete(state, caseDef, state.currentEpisode)) {
      logs.push(
        mkLog(
          'warning',
          'Belum ada area baru yang dapat dibuka saat ini.',
        ),
      );
      effect.sound = 'error';
      return { state: append(state, logs), effect };
    }
    const nextEp = caseDef.episodes.find((e) => e.number === nextEpNum)!;
    const mergedUnlocked = Array.from(
      new Set([...state.unlockedLocations, ...nextEp.unlocksLocations]),
    );
    state = {
      ...state,
      currentEpisode: nextEpNum,
      unlockedLocations: mergedUnlocked,
      audio: nextEp.mood ? { ...state.audio, musicMood: nextEp.mood } : state.audio,
    };
    if (nextEp.unlocksLocations.length > 0) {
      logs.push(
        mkLog(
          'clue',
          `[AREA TERBUKA] ${nextEp.unlocksLocations
            .map((id) => `${caseDef.locations[id].shortName} (${id})`)
            .join(' · ')}`,
        ),
      );
    }
    effect.sound = 'hidden';
    effect.saveNow = true;
    return { state: append(state, logs), effect };
  }

  // ---- CLEAR / SAVE / MENU / RESET ----
  if (cmd === 'bersih' || cmd === 'clear' || cmd === 'cls') {
    return { state: { ...state, logs: [] }, effect: { clearLogs: true } };
  }
  if (cmd === 'simpan' || cmd === 'save') {
    logs.push(mkLog('system', 'Berkas penyelidikan telah disimpan ke penyimpanan lokal peramban.'));
    effect.saveNow = true;
    return { state: append(state, logs), effect };
  }
  if (cmd === 'menu') {
    effect.returnMenu = true;
    return { state, effect };
  }
  if (cmd === 'ulang' || cmd === 'reset') {
    effect.resetGame = true;
    return { state, effect };
  }

  // ---- CRT SETTINGS ----
  if (cmd === 'crt') {
    const sub = (args[0] ?? 'status').toLowerCase();
    const valRaw = args[1];
    if (sub === 'status') {
      logs.push(
        mkLog(
          'system',
          `Status CRT · Warna: ${state.crt.theme} · Kedip: ${state.crt.flicker}% · Scanline: ${state.crt.scanline}% · Kilau: ${state.crt.glow}%`,
        ),
      );
      return { state: append(state, logs), effect };
    }
    if (sub === 'warna' || sub === 'tema' || sub === 'color') {
      const themeMap: Record<string, CrtTheme> = {
        amber: 'amber',
        kuning: 'amber',
        emas: 'amber',
        hijau: 'hijau',
        green: 'hijau',
        putih: 'putih',
        white: 'putih',
        monokrom: 'putih',
      };
      const picked = themeMap[(valRaw ?? '').toLowerCase()];
      if (!picked) {
        logs.push(mkLog('error', 'Pilih warna CRT: amber, hijau, atau putih.'));
        effect.sound = 'error';
      } else {
        state = { ...state, crt: { ...state.crt, theme: picked } };
        logs.push(mkLog('system', `Warna fosfor CRT diubah menjadi ${picked}.`));
        effect.saveNow = true;
      }
      return { state: append(state, logs), effect };
    }
    if (['kedip', 'flicker', 'scanline', 'garis', 'kilau', 'glow'].includes(sub)) {
      const num = Number(valRaw);
      if (valRaw === undefined || Number.isNaN(num) || num < 0 || num > 100) {
        logs.push(mkLog('error', `Masukkan angka 0 sampai 100. Contoh: crt ${sub} 25`));
        effect.sound = 'error';
      } else {
        const clamped = Math.round(num);
        if (sub === 'kedip' || sub === 'flicker') {
          state = { ...state, crt: { ...state.crt, flicker: clamped } };
          logs.push(mkLog('system', `Efek kedap-kedip CRT diatur ke ${clamped}%.`));
        } else if (sub === 'scanline' || sub === 'garis') {
          state = { ...state, crt: { ...state.crt, scanline: clamped } };
          logs.push(mkLog('system', `Intensitas scanline diatur ke ${clamped}%.`));
        } else {
          state = { ...state, crt: { ...state.crt, glow: clamped } };
          logs.push(mkLog('system', `Pendaran fosfor diatur ke ${clamped}%.`));
        }
        effect.saveNow = true;
      }
      return { state: append(state, logs), effect };
    }
    logs.push(mkLog('error', 'Sub-perintah CRT: kedip, scanline, kilau, warna, atau status.'));
    effect.sound = 'error';
    return { state: append(state, logs), effect };
  }

  // ---- AUDIO SETTINGS ----
  if (cmd === 'musik' || cmd === 'music' || cmd === 'audio') {
    const sub = (args[0] ?? '').toLowerCase();
    if (!sub) {
      logs.push(
        mkLog(
          'system',
          `Audio · Musik: ${state.audio.musicOn ? 'ON' : 'OFF'} (${state.audio.musicVolume}%) · Tema: ${state.audio.musicMood} · SFX: ${state.audio.sfxOn ? 'ON' : 'OFF'}`,
        ),
      );
      return { state: append(state, logs), effect };
    }
    if (sub === 'on' || sub === 'nyala' || sub === 'hidup') {
      state = { ...state, audio: { ...state.audio, musicOn: true } };
      logs.push(mkLog('system', 'Musik latar lo-fi detektif diaktifkan.'));
      effect.saveNow = true;
      return { state: append(state, logs), effect };
    }
    if (sub === 'off' || sub === 'mati' || sub === 'diam') {
      state = { ...state, audio: { ...state.audio, musicOn: false } };
      logs.push(mkLog('system', 'Musik latar dimatikan.'));
      effect.saveNow = true;
      return { state: append(state, logs), effect };
    }
    if (sub === 'tema' || sub === 'mood') {
      const m = (args[1] ?? '').toLowerCase() as MusicMood;
      if (!['noir', 'tegang', 'sunyi'].includes(m)) {
        logs.push(mkLog('error', 'Pilih tema musik: noir, tegang, atau sunyi.'));
        effect.sound = 'error';
      } else {
        state = { ...state, audio: { ...state.audio, musicMood: m, musicOn: true } };
        logs.push(mkLog('system', `Suasana musik diubah menjadi "${m}".`));
        effect.saveNow = true;
      }
      return { state: append(state, logs), effect };
    }
    const vol = Number(sub);
    if (!Number.isNaN(vol) && vol >= 0 && vol <= 100) {
      state = {
        ...state,
        audio: { ...state.audio, musicVolume: Math.round(vol), musicOn: vol > 0 },
      };
      logs.push(mkLog('system', `Volume musik diatur ke ${Math.round(vol)}%.`));
      effect.saveNow = true;
      return { state: append(state, logs), effect };
    }
    logs.push(mkLog('error', 'Gunakan: musik on | off | <0-100> | tema <noir|tegang|sunyi>'));
    effect.sound = 'error';
    return { state: append(state, logs), effect };
  }

  if (cmd === 'sfx' || cmd === 'suara') {
    const sub = (args[0] ?? '').toLowerCase();
    if (sub === 'on' || sub === 'nyala') {
      state = { ...state, audio: { ...state.audio, sfxOn: true } };
      logs.push(mkLog('system', 'Efek suara retro diaktifkan.'));
    } else if (sub === 'off' || sub === 'mati') {
      state = { ...state, audio: { ...state.audio, sfxOn: false } };
      logs.push(mkLog('system', 'Efek suara retro dimatikan.'));
    } else {
      logs.push(mkLog('system', `Status SFX: ${state.audio.sfxOn ? 'ON' : 'OFF'}. Ketik "sfx on" atau "sfx off".`));
    }
    effect.saveNow = true;
    return { state: append(state, logs), effect };
  }

  // ---- ANALYSIS BOARD / PAPAN ----
  if (cmd === 'papan' || cmd === 'board' || (cmd === 'analisis' && !rest) || (cmd === 'analyze' && !rest)) {
    logs.push(
      mkLog(
        'system',
        'Membuka Menu Analisis (tambah kartu sendiri, tali elastis & catatan kesimpulan). Tekan ESC untuk kembali.',
      ),
    );
    effect.openAnalysis = true;
    return { state: append(state, logs), effect };
  }

  // ---- NOTES (now integrated inside Analysis Menu) ----
  if (cmd === 'catatan' || cmd === 'notes' || cmd === 'note') {
    const sub = (args[0] ?? '').toLowerCase();
    if (!sub || sub === 'buka') {
      logs.push(
        mkLog(
          'system',
          'Membuka Menu Analisis — klik tombol "Catatan" di bagian atas papan untuk menulis kesimpulan pribadi.',
        ),
      );
      effect.openAnalysis = true;
      return { state: append(state, logs), effect };
    }
    if (sub === 'lihat' || sub === 'baca') {
      if (!state.notes.content.trim()) {
        logs.push(mkLog('normal', 'Catatan masih kosong. Ketik "catatan" untuk menulis.'));
      } else if (state.notes.isEncrypted) {
        logs.push(mkLog('warning', '[CATATAN TERENKRIPSI]'));
        logs.push(mkLog('ascii', state.notes.content));
        logs.push(mkLog('system', 'Gunakan "catatan dekripsi <kunci>" untuk membukanya.'));
      } else {
        logs.push(mkLog('title', 'CATATAN PRIBADI DETEKTIF'));
        logs.push(mkLog('normal', state.notes.content));
      }
      return { state: append(state, logs), effect };
    }
    if (sub === 'tulis' || sub === 'tambah') {
      if (state.notes.isEncrypted) {
        logs.push(mkLog('error', 'Catatan sedang terenkripsi. Dekripsi dulu sebelum menambah teks.'));
        effect.sound = 'error';
        return { state: append(state, logs), effect };
      }
      const line = args.slice(1).join(' ');
      if (!line) {
        logs.push(mkLog('error', 'Contoh: catatan tulis Periksa sisi belakang jam saku.'));
        effect.sound = 'error';
        return { state: append(state, logs), effect };
      }
      const nextContent = state.notes.content ? `${state.notes.content}\n- ${line}` : `- ${line}`;
      state = {
        ...state,
        notes: { ...state.notes, content: nextContent, updatedAt: new Date().toISOString() },
      };
      logs.push(mkLog('system', 'Baris baru disimpan ke catatan pribadi.'));
      effect.saveNow = true;
      return { state: append(state, logs), effect };
    }
    if (sub === 'enkripsi' || sub === 'kunci' || sub === 'encrypt') {
      const key = args.slice(1).join(' ');
      if (!key || !state.notes.content.trim() || state.notes.isEncrypted) {
        logs.push(mkLog('error', 'Pastikan catatan berisi teks, belum terenkripsi, dan sertakan kata sandi.'));
        effect.sound = 'error';
        return { state: append(state, logs), effect };
      }
      const cipher = encryptNoteText(state.notes.content, key);
      state = {
        ...state,
        notes: {
          content: cipher,
          isEncrypted: true,
          hint: key.length >= 2 ? `${key[0]}***` : '*',
          updatedAt: new Date().toISOString(),
        },
      };
      logs.push(mkLog('clue', 'Catatan berhasil dienkripsi.'));
      effect.sound = 'discovery';
      effect.saveNow = true;
      return { state: append(state, logs), effect };
    }
    if (sub === 'dekripsi' || sub === 'buka_kunci' || sub === 'decrypt') {
      const key = args.slice(1).join(' ');
      if (!key || !state.notes.isEncrypted) {
        logs.push(mkLog('error', 'Catatan tidak sedang terkunci atau kata sandi kosong.'));
        effect.sound = 'error';
        return { state: append(state, logs), effect };
      }
      const res = decryptNoteText(state.notes.content, key);
      if (res.ok === false) {
        logs.push(mkLog('error', res.error));
        effect.sound = 'error';
      } else {
        state = {
          ...state,
          notes: { content: res.text, isEncrypted: false, hint: '', updatedAt: new Date().toISOString() },
        };
        logs.push(mkLog('clue', 'Catatan berhasil didekripsi.'));
        effect.sound = 'discovery';
        effect.saveNow = true;
      }
      return { state: append(state, logs), effect };
    }
    if (sub === 'hapus' || sub === 'clear') {
      state = {
        ...state,
        notes: { content: '', isEncrypted: false, hint: '', updatedAt: new Date().toISOString() },
      };
      logs.push(mkLog('system', 'Catatan pribadi telah dikosongkan.'));
      effect.saveNow = true;
      return { state: append(state, logs), effect };
    }
    logs.push(mkLog('error', 'Gunakan: catatan | catatan tulis | catatan lihat | catatan enkripsi | catatan dekripsi'));
    effect.sound = 'error';
    return { state: append(state, logs), effect };
  }

  // ---- 3D INSPECTOR ----
  if (cmd === '3d' || cmd === 'putar' || cmd === 'rotate' || cmd === 'model') {
    if (!rest) {
      const firstId = state.inventory.find((id) => caseDef.evidence[id]?.artifact3d) ?? state.inventory[0];
      if (!firstId) {
        logs.push(mkLog('warning', 'Belum ada barang bukti di inventaris Anda.'));
        return { state: append(state, logs), effect };
      }
      logs.push(mkLog('system', `Membuka Inspektor 3D untuk ${caseDef.evidence[firstId].name}.`));
      effect.open3D = firstId;
      return { state: append(state, logs), effect };
    }
    const targetId = resolveItem(rest, caseDef);
    if (!targetId || !state.inventory.includes(targetId)) {
      logs.push(mkLog('error', `Barang bukti "${rest}" belum ada di inventaris Anda. Ketik "tas" untuk daftar.`));
      effect.sound = 'error';
      return { state: append(state, logs), effect };
    }
    logs.push(mkLog('system', `Membuka Inspektor 3D: ${caseDef.evidence[targetId].name}.`));
    effect.open3D = targetId;
    return { state: append(state, logs), effect };
  }

  // ---- LOOK & MAP ----
  if (cmd === 'lihat' || cmd === 'l' || cmd === 'look' || cmd === 'amati') {
    logs.push(...renderLocationView(state, caseDef, state.location));
    return { state: append(state, logs), effect };
  }

  if (cmd === 'peta' || cmd === 'map') {
    logs.push(mkLog('title', `PETA LOKASI — ${caseDef.title}`));
    logs.push(mkLog('ascii', caseDef.mapLines(state)));
    logs.push(mkLog('system', 'Gunakan: pergi <nama_lokasi> · ketik "episode" untuk progres pembukaan ruang'));
    return { state: append(state, logs), effect };
  }

  // ---- MOVE ----
  if (cmd === 'pergi' || cmd === 'go' || cmd === 'ke' || cmd === 'pindah') {
    if (!rest) {
      logs.push(mkLog('error', `Tentukan tujuan. Ketik "peta" untuk daftar lokasi.`));
      effect.sound = 'error';
      return { state: append(state, logs), effect };
    }
    const targetLoc = resolveLocation(rest, caseDef);
    if (!targetLoc) {
      logs.push(mkLog('error', `Lokasi "${rest}" tidak dikenali. Ketik "peta" untuk daftar.`));
      effect.sound = 'error';
      return { state: append(state, logs), effect };
    }
    if (!state.unlockedLocations.includes(targetLoc)) {
      logs.push(
        mkLog(
          'warning',
          caseDef.locations[targetLoc].lockedMessage ?? 'Akses ke lokasi tersebut masih terkunci.',
        ),
      );
      effect.sound = 'error';
      return { state: append(state, logs), effect };
    }
    if (targetLoc === state.location) {
      logs.push(mkLog('system', `Anda sudah berada di ${caseDef.locations[targetLoc].name}.`));
      return { state: append(state, logs), effect };
    }
    const visited = state.visitedLocations.includes(targetLoc)
      ? state.visitedLocations
      : [...state.visitedLocations, targetLoc];
    const locWitnesses = caseDef.locations[targetLoc]?.witnesses ?? [];
    const met = [...new Set([...state.metWitnesses, ...locWitnesses])];
    state = { ...state, location: targetLoc, visitedLocations: visited, metWitnesses: met };
    logs.push(...renderLocationView(state, caseDef, targetLoc));
    effect.saveNow = true;
    return { state: append(state, logs), effect };
  }

  // ---- INVENTORY & CLUES ----
  if (cmd === 'tas' || cmd === 'inventaris' || cmd === 'inv' || cmd === 'bukti') {
    logs.push(mkLog('divider', '──────────────────────────────────────────────────────────────────'));
    logs.push(mkLog('title', `INVENTARIS BARANG BUKTI (${state.inventory.length})`));
    state.inventory.forEach((id) => {
      const item = caseDef.evidence[id];
      if (!item) return;
      const analyzedMark = state.analyzedItems.includes(id) ? ' [dianalisis]' : '';
      const has3d = item.artifact3d ? ' · 3D' : '';
      logs.push(mkLog('normal', `  ${id.padEnd(22)} ${item.name}${analyzedMark}${has3d}`));
    });
    return { state: append(state, logs), effect };
  }

  if (cmd === 'petunjuk' || cmd === 'deduksi' || cmd === 'clues') {
    logs.push(mkLog('divider', '──────────────────────────────────────────────────────────────────'));
    logs.push(mkLog('title', `TEMUAN TERCATAT (${state.hiddenClues.length})`));
    if (state.hiddenClues.length === 0) {
      logs.push(mkLog('normal', '  Belum ada temuan khusus yang tercatat.'));
    } else {
      state.hiddenClues.forEach((cid) => {
        const clue = caseDef.hiddenClues[cid];
        if (!clue) return;
        logs.push(mkLog('hidden', `  • ${clue.title} (${clue.source})`));
        logs.push(mkLog('normal', `    ${clue.summary}`));
      });
    }
    return { state: append(state, logs), effect };
  }

  // ---- EXAMINE ----
  if (cmd === 'periksa' || cmd === 'investigasi' || cmd === 'inspect' || cmd === 'cek') {
    if (!rest) {
      logs.push(mkLog('error', 'Apa yang ingin diperiksa? Ketik "lihat" untuk daftar objek di ruangan ini.'));
      effect.sound = 'error';
      return { state: append(state, logs), effect };
    }
    const loc = caseDef.locations[state.location];
    const normRest = normalize(rest).replace(/\s+/g, '_');

    const matchedObj = loc.objects.find(
      (o) =>
        o.id === normRest ||
        o.aliases.some((a) => normRest.includes(a) || a.includes(normRest)),
    );
    if (matchedObj) {
      logs.push(mkLog('normal', matchedObj.examineText));
      if (!state.examinedObjects.includes(matchedObj.id)) {
        state = { ...state, examinedObjects: [...state.examinedObjects, matchedObj.id] };
      }
      if (matchedObj.grantsItemId) {
        const had = state.inventory.includes(matchedObj.grantsItemId);
        state = grantItem(state, caseDef, matchedObj.grantsItemId, logs);
        if (!had) effect.sound = 'discovery';
      }
      if (matchedObj.grantsHiddenClueId) {
        const had = state.hiddenClues.includes(matchedObj.grantsHiddenClueId);
        state = grantHiddenClue(state, caseDef, matchedObj.grantsHiddenClueId, logs);
        if (!had) effect.sound = 'hidden';
      }
      if (
        matchedObj.unlocksLocation &&
        !state.unlockedLocations.includes(matchedObj.unlocksLocation)
      ) {
        state = {
          ...state,
          unlockedLocations: [...state.unlockedLocations, matchedObj.unlocksLocation],
          flags: { ...state.flags, dock_unlocked: true },
        };
        logs.push(
          mkLog('clue', `[AKSES BARU] Anda kini dapat pergi ke "${matchedObj.unlocksLocation}"!`),
        );
        effect.sound = 'discovery';
      }
      const prog = checkEpisodeReadyNotice(state, caseDef, logs);
      state = prog.state;
      if (prog.becameReady) effect.sound = 'hidden';
      effect.saveNow = true;
      return { state: append(state, logs), effect };
    }

    const itemId = resolveItem(rest, caseDef);
    if (itemId && state.inventory.includes(itemId)) {
      const item = caseDef.evidence[itemId];
      logs.push(mkLog('title', item.name));
      logs.push(mkLog('normal', item.description));
      return { state: append(state, logs), effect };
    }

    logs.push(mkLog('error', `Tidak menemukan "${rest}" di ${loc.shortName} atau inventaris.`));
    effect.sound = 'error';
    return { state: append(state, logs), effect };
  }

  // ---- ANALYZE ----
  if (cmd === 'analisis' || cmd === 'analyze' || cmd === 'forensik' || cmd === 'uji') {
    if (!rest) {
      logs.push(mkLog('error', 'Tentukan bukti yang akan dianalisis. Contoh: analisis botol_kaca'));
      effect.sound = 'error';
      return { state: append(state, logs), effect };
    }
    const itemId = resolveItem(rest, caseDef);
    if (!itemId || !state.inventory.includes(itemId)) {
      logs.push(mkLog('error', `Bukti "${rest}" belum ada di inventaris.`));
      effect.sound = 'error';
      return { state: append(state, logs), effect };
    }
    const item = caseDef.evidence[itemId];
    logs.push(mkLog('title', `HASIL ANALISIS: ${item.name.toUpperCase()}`));
    logs.push(mkLog('normal', item.analysisText));
    if (!state.analyzedItems.includes(itemId)) {
      state = { ...state, analyzedItems: [...state.analyzedItems, itemId] };
      effect.sound = 'discovery';
    }
    effect.saveNow = true;
    return { state: append(state, logs), effect };
  }

  // ---- COMBINE ----
  if (cmd === 'gabung' || cmd === 'kombinasi' || cmd === 'combine' || cmd === 'satukan') {
    if (args.length < 2) {
      logs.push(mkLog('error', 'Format: gabung <bukti1> <bukti2>'));
      effect.sound = 'error';
      return { state: append(state, logs), effect };
    }
    const idA = resolveItem(args[0], caseDef);
    const idB = resolveItem(args[1], caseDef);
    if (!idA || !idB || !state.inventory.includes(idA) || !state.inventory.includes(idB)) {
      logs.push(mkLog('error', 'Pastikan kedua ID barang bukti sudah ada di inventaris ("tas").'));
      effect.sound = 'error';
      return { state: append(state, logs), effect };
    }
    const recipe = caseDef.recipes.find(
      (r) => (r.itemA === idA && r.itemB === idB) || (r.itemA === idB && r.itemB === idA),
    );
    if (!recipe) {
      logs.push(mkLog('warning', `Menggabungkan ${idA} dan ${idB} belum menghasilkan kaitan baru.`));
      effect.sound = 'error';
      return { state: append(state, logs), effect };
    }
    if (state.inventory.includes(recipe.resultId)) {
      logs.push(mkLog('system', `Hasil kombinasi sudah tersedia: ${caseDef.evidence[recipe.resultId].name}.`));
      return { state: append(state, logs), effect };
    }
    logs.push(mkLog('deduction', '[KOMBINASI BERHASIL]'));
    logs.push(mkLog('normal', recipe.message));
    state = grantItem(state, caseDef, recipe.resultId, logs);
    if (recipe.grantsHiddenClueId) {
      state = grantHiddenClue(state, caseDef, recipe.grantsHiddenClueId, logs);
    }
    if (recipe.setsFlag) {
      state = { ...state, flags: { ...state.flags, [recipe.setsFlag]: true } };
    }
    const prog = checkEpisodeReadyNotice(state, caseDef, logs);
    state = prog.state;
    effect.sound = 'hidden';
    effect.saveNow = true;
    return { state: append(state, logs), effect };
  }

  // ---- NPC FREE-FORM CHAT MENU ----
  if (cmd === 'npc' || cmd === 'bicara' || cmd === 'ngobrol' || cmd === 'chat') {
    const loc = caseDef.locations[state.location];
    if (!rest) {
      const target = loc.witnesses[0] ?? state.metWitnesses[0];
      if (!target) {
        logs.push(mkLog('warning', 'Belum ada saksi atau NPC yang Anda temui di sini.'));
        effect.sound = 'error';
        return { state: append(state, logs), effect };
      }
      const met = state.metWitnesses.includes(target)
        ? state.metWitnesses
        : [...state.metWitnesses, target];
      state = { ...state, metWitnesses: met };
      logs.push(mkLog('system', 'Membuka menu percakapan NPC... Tekan ESC untuk kembali.'));
      effect.openNpcChat = target;
      return { state: append(state, logs), effect };
    }
    const wid = resolveWitness(rest, caseDef);
    if (!wid) {
      logs.push(mkLog('error', `Orang "${rest}" tidak ditemukan.`));
      effect.sound = 'error';
      return { state: append(state, logs), effect };
    }
    if (!state.metWitnesses.includes(wid) && !loc.witnesses.includes(wid)) {
      logs.push(mkLog('warning', `Anda belum bertemu ${caseDef.witnesses[wid].name}. Kunjungi lokasinya terlebih dahulu.`));
      effect.sound = 'error';
      return { state: append(state, logs), effect };
    }
    const met = state.metWitnesses.includes(wid)
      ? state.metWitnesses
      : [...state.metWitnesses, wid];
    state = { ...state, metWitnesses: met };
    logs.push(mkLog('system', `Membuka percakapan langsung dengan ${caseDef.witnesses[wid].name}. Tekan ESC untuk kembali.`));
    effect.openNpcChat = wid;
    return { state: append(state, logs), effect };
  }

  // ---- WITNESSES & INTERROGATION ----
  if (cmd === 'saksi' || cmd === 'daftar_saksi' || cmd === 'tersangka') {
    logs.push(mkLog('divider', '──────────────────────────────────────────────────────────────────'));
    logs.push(mkLog('title', `ORANG YANG SUDAH DITEMUI (${state.metWitnesses.length})`));
    if (state.metWitnesses.length === 0) {
      logs.push(mkLog('normal', '  Belum ada orang yang Anda temui di lokasi ini. Jelajahi ruangan lain dengan "pergi <lokasi>".'));
    } else {
      state.metWitnesses.forEach((wid) => {
        const w = caseDef.witnesses[wid];
        if (!w) return;
        logs.push(mkLog('normal', `  ${wid.padEnd(14)} ${w.name} — ${w.role}`));
        logs.push(mkLog('system', `                 Lokasi: ${caseDef.locations[w.location].shortName} · Alibi: ${w.alibiSummary}`));
      });
    }
    logs.push(mkLog('system', 'Gunakan: npc <id> (obrolan bebas) atau interogasi <id> <alibi|korban|malam|id_bukti>'));
    return { state: append(state, logs), effect };
  }

  if (cmd === 'interogasi' || cmd === 'tanya' || cmd === 'ask' || cmd === 'konfrontasi') {
    if (args.length === 0) {
      const loc = caseDef.locations[state.location];
      const fallback = loc.witnesses[0] ?? state.metWitnesses[0];
      if (fallback) {
        effect.openNpcChat = fallback;
        logs.push(mkLog('system', 'Membuka menu percakapan NPC...'));
        return { state: append(state, logs), effect };
      }
      logs.push(mkLog('error', 'Belum ada saksi yang ditemui. Gunakan "npc <id>" setelah bertemu seseorang.'));
      effect.sound = 'error';
      return { state: append(state, logs), effect };
    }
    const wid = resolveWitness(args[0], caseDef);
    if (!wid) {
      logs.push(mkLog('error', `Saksi "${args[0]}" tidak ditemukan.`));
      effect.sound = 'error';
      return { state: append(state, logs), effect };
    }
    const loc = caseDef.locations[state.location];
    if (!state.metWitnesses.includes(wid) && !loc.witnesses.includes(wid)) {
      logs.push(mkLog('warning', `Anda belum bertemu ${caseDef.witnesses[wid].name}. Pergi ke lokasinya terlebih dahulu.`));
      effect.sound = 'error';
      return { state: append(state, logs), effect };
    }
    if (!state.metWitnesses.includes(wid)) {
      state = { ...state, metWitnesses: [...state.metWitnesses, wid] };
    }
    const w = caseDef.witnesses[wid];
    const topicRaw = args.slice(1).join(' ');
    if (!topicRaw) {
      logs.push(mkLog('system', `Membuka percakapan langsung dengan ${w.name}. Tekan ESC untuk kembali.`));
      effect.openNpcChat = wid;
      return { state: append(state, logs), effect };
    }
    const topicNorm = normalize(topicRaw);
    if (topicNorm === 'alibi' || topicNorm === 'dimana') {
      logs.push(mkLog('dialogue', w.dialogue.alibi, w.name));
      return { state: append(state, logs), effect };
    }
    if (topicNorm === 'korban') {
      logs.push(mkLog('dialogue', w.dialogue.korban, w.name));
      return { state: append(state, logs), effect };
    }
    if (topicNorm === 'malam' || topicNorm === 'kejadian') {
      logs.push(mkLog('dialogue', w.dialogue.malam, w.name));
      return { state: append(state, logs), effect };
    }

    const itemId = resolveItem(topicRaw, caseDef);
    if (itemId) {
      if (!state.inventory.includes(itemId)) {
        logs.push(mkLog('error', `Anda belum memiliki bukti "${itemId}".`));
        effect.sound = 'error';
        return { state: append(state, logs), effect };
      }
      const reply = w.dialogue.evidenceReplies[itemId];
      if (!reply) {
        logs.push(mkLog('dialogue', w.dialogue.defaultReply, w.name));
        return { state: append(state, logs), effect };
      }
      logs.push(mkLog('dialogue', reply.text, w.name));
      if (reply.pressureLevel !== undefined) {
        state = {
          ...state,
          witnessPressure: {
            ...state.witnessPressure,
            [wid]: Math.max(state.witnessPressure[wid] ?? 0, reply.pressureLevel),
          },
        };
      }
      if (reply.grantsItemId) {
        state = grantItem(state, caseDef, reply.grantsItemId, logs);
        effect.sound = 'discovery';
      }
      if (reply.grantsHiddenClueId) {
        state = grantHiddenClue(state, caseDef, reply.grantsHiddenClueId, logs);
        effect.sound = 'hidden';
      }
      if (reply.setsFlag) {
        state = { ...state, flags: { ...state.flags, [reply.setsFlag]: true } };
        const dilemma = caseDef.dilemmas[reply.setsFlag];
        if (dilemma && !state.branchChoices[reply.setsFlag]) {
          state = { ...state, activeDilemma: dilemma.id };
          logs.push(mkLog('warning', dilemma.prompt));
          dilemma.options.forEach((opt) => {
            logs.push(mkLog('system', `  ketik "pilih ${opt.keyword}" — ${opt.label}`));
          });
          effect.musicMoodHint = 'tegang';
        }
      }
      const prog = checkEpisodeReadyNotice(state, caseDef, logs);
      state = prog.state;
      effect.saveNow = true;
      return { state: append(state, logs), effect };
    }

    logs.push(mkLog('dialogue', w.dialogue.defaultReply, w.name));
    return { state: append(state, logs), effect };
  }

  // ---- BRANCHING CHOICE ----
  if (cmd === 'pilih' || cmd === 'keputusan' || cmd === 'choose') {
    const choice = (args[0] ?? '').toLowerCase();
    if (!state.activeDilemma || !caseDef.dilemmas[state.activeDilemma]) {
      logs.push(mkLog('system', 'Tidak ada keputusan bercabang yang sedang menunggu.'));
      return { state: append(state, logs), effect };
    }
    const dilemma = caseDef.dilemmas[state.activeDilemma];
    const picked = dilemma.options.find((o) => o.keyword === choice);
    if (!picked) {
      logs.push(
        mkLog(
          'error',
          `Pilih salah satu: ${dilemma.options.map((o) => `"pilih ${o.keyword}"`).join(' atau ')}.`,
        ),
      );
      effect.sound = 'error';
      return { state: append(state, logs), effect };
    }
    state = {
      ...state,
      activeDilemma: null,
      branchChoices: { ...state.branchChoices, [dilemma.id]: picked.keyword },
      flags: picked.setsFlag ? { ...state.flags, [picked.setsFlag]: true } : state.flags,
    };
    logs.push(mkLog(picked.sound === 'sting_bad' ? 'warning' : 'clue', picked.resultLog));
    if (picked.grantsHiddenClueId) {
      state = grantHiddenClue(state, caseDef, picked.grantsHiddenClueId, logs);
    }
    if (picked.mood) effect.musicMoodHint = picked.mood;
    effect.sound = picked.sound ?? 'discovery';
    effect.saveNow = true;
    return { state: append(state, logs), effect };
  }

  // ---- VAULT / SAFE / BOX / SUITCASE ----
  if (cmd === 'buka' || cmd === caseDef.vault.keyword || cmd === 'brankas' || cmd === 'kotak' || cmd === 'koper') {
    const code =
      cmd === 'buka'
        ? args[0]?.toLowerCase() === caseDef.vault.keyword
          ? args[1]
          : args[0]
        : args[0];
    if (state.location !== caseDef.vault.locationId) {
      logs.push(
        mkLog('error', `${caseDef.vault.label} berada di ${caseDef.vault.locationId}.`),
      );
      effect.sound = 'error';
      return { state: append(state, logs), effect };
    }
    if (!code) {
      logs.push(
        mkLog('error', `Masukkan kombinasi 3 angka. Format: buka ${caseDef.vault.keyword} <kode>`),
      );
      effect.sound = 'error';
      return { state: append(state, logs), effect };
    }
    const cleanCode = code.replace(/[^0-9]/g, '');
    if (cleanCode === caseDef.vault.code) {
      if (state.flags.safe_opened) {
        logs.push(mkLog('system', `${caseDef.vault.label} sudah terbuka.`));
        return { state: append(state, logs), effect };
      }
      state = { ...state, flags: { ...state.flags, safe_opened: true } };
      logs.push(mkLog('deduction', caseDef.vault.openTitle));
      logs.push(mkLog('normal', caseDef.vault.openText));
      state = grantItem(state, caseDef, caseDef.vault.grantsItemId, logs);
      state = grantHiddenClue(state, caseDef, caseDef.vault.grantsHiddenClueId, logs);
      const prog = checkEpisodeReadyNotice(state, caseDef, logs);
      state = prog.state;
      effect.sound = 'hidden';
      effect.saveNow = true;
    } else {
      logs.push(mkLog('error', `Kode ${cleanCode || code} salah. Mekanisme tetap terkunci.`));
      effect.sound = 'error';
    }
    return { state: append(state, logs), effect };
  }

  // ---- INTERACTIVE CIPHER TOOL ----
  if (cmd === 'sandi' || cmd === 'cipher' || cmd === 'dekode') {
    if (args.length === 0) {
      logs.push(mkLog('title', 'DEKODER SANDI'));
      logs.push(mkLog('system', '  Format: sandi <teks> <geser> · atau · sandi atbash <teks>'));
      return { state: append(state, logs), effect };
    }
    if (args[0].toLowerCase() === 'atbash') {
      logs.push(mkLog('clue', `Hasil Atbash: ${atbashCipher(args.slice(1).join(' '))}`));
      return { state: append(state, logs), effect };
    }
    const maybeShift = Number(args[args.length - 1]);
    const hasShift = args.length >= 2 && !Number.isNaN(maybeShift);
    const shift = hasShift ? maybeShift : 0;
    const targetText = (hasShift ? args.slice(0, -1) : args).join(' ');
    const decoded = caesarShift(targetText, shift);
    logs.push(mkLog('system', `Caesar shift (${shift >= 0 ? `+${shift}` : shift})`));
    logs.push(mkLog('clue', `  HASIL: ${decoded}`));
    if (decoded.toUpperCase().includes(caseDef.cipherSolutionKeyword)) {
      if (!state.inventory.includes(caseDef.cipherResultItemId)) {
        state = grantItem(state, caseDef, caseDef.cipherResultItemId, logs);
      }
      effect.sound = 'hidden';
      effect.saveNow = true;
    }
    return { state: append(state, logs), effect };
  }

  // ---- FINAL ACCUSATION ----
  if (cmd === 'dakwa' || cmd === 'tuduh' || cmd === 'pecahkan' || cmd === 'solve') {
    if (args.length === 0) {
      logs.push(mkLog('divider', '──────────────────────────────────────────────────────────────────'));
      logs.push(mkLog('title', 'SIDANG DEDUKSI AKHIR'));
      logs.push(mkLog('normal', '  Format: dakwa <tersangka> <bukti1> <bukti2> [motif]'));
      logs.push(mkLog('system', `  Tersangka: ${caseDef.witnessOrder.join(' · ')}`));
      return { state: append(state, logs), effect };
    }
    const suspect = resolveWitness(args[0], caseDef);
    if (!suspect) {
      logs.push(mkLog('error', `Tersangka "${args[0]}" tidak dikenali.`));
      effect.sound = 'error';
      return { state: append(state, logs), effect };
    }
    const evidenceIds: string[] = [];
    const motifWords: string[] = [];
    for (let i = 1; i < args.length; i++) {
      const resolved = resolveItem(args[i], caseDef);
      if (resolved && state.inventory.includes(resolved)) {
        evidenceIds.push(resolved);
      } else {
        motifWords.push(args[i]);
      }
    }
    const ending = evaluateAccusation(state, caseDef, suspect, evidenceIds, motifWords.join(' '));
    state = {
      ...state,
      screen: 'ENDING',
      ending,
      caseSaves: {
        ...state.caseSaves,
        [state.activeCaseId]: {
          caseId: state.activeCaseId,
          episode: state.currentEpisode,
          turnCount: state.turnCount,
          hiddenCount: state.hiddenClues.length,
          progressPct: ending.code === 'SEMPURNA' ? 100 : calculateCaseProgress({ ...state, ending }, caseDef),
          endingCode: ending.code,
        },
      },
    };
    effect.sound = ending.code === 'SEMPURNA' || ending.code === 'PARSIAL' ? 'sting_ok' : 'sting_bad';
    effect.saveNow = true;
    return { state, effect };
  }

  // ---- UNKNOWN ----
  logs.push(
    mkLog('error', `Perintah "${trimmed}" tidak dikenali. Ketik "bantuan" atau tekan Tab untuk autocomplete.`),
  );
  effect.sound = 'error';
  return { state: append(state, logs), effect };
}

export function register3DHiddenClue(state: GameState, itemId: string): {
  state: GameState;
  unlockedClueTitle: string | null;
} {
  const caseDef = getActiveCase(state);
  const item = caseDef.evidence[itemId];
  const nextInspected = state.inspected3DItems.includes(itemId)
    ? state.inspected3DItems
    : [...state.inspected3DItems, itemId];

  if (!item?.hiddenClueId || state.hiddenClues.includes(item.hiddenClueId)) {
    return {
      state: { ...state, inspected3DItems: nextInspected },
      unlockedClueTitle: null,
    };
  }

  const clue = caseDef.hiddenClues[item.hiddenClueId];
  if (!clue) {
    return {
      state: { ...state, inspected3DItems: nextInspected },
      unlockedClueTitle: null,
    };
  }
  const logs: LogEntry[] = [
    mkLog('hidden', `[PETUNJUK TERSEMBUNYI DARI INSPEKSI 3D] ${clue.title}`),
    mkLog('hidden', `  ${clue.summary}`),
  ];
  let nextState: GameState = {
    ...state,
    inspected3DItems: nextInspected,
    hiddenClues: [...state.hiddenClues, item.hiddenClueId],
  };
  const prog = checkEpisodeReadyNotice(nextState, caseDef, logs);
  nextState = prog.state;
  return {
    state: append(nextState, logs),
    unlockedClueTitle: clue.title,
  };
}
