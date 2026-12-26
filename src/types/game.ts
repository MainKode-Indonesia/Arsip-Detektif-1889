export type GameScreen =
  | 'TITLE_MENU'
  | 'PROLOGUE_CHAT'
  | 'PLAYING'
  | 'INSPECT_3D'
  | 'ANALYSIS'
  | 'NPC_CHAT'
  | 'ENDING';

export type CrtTheme = 'amber' | 'hijau' | 'putih';

export type MusicMood = 'noir' | 'tegang' | 'sunyi';

export type CaseId = 'jam_2317' | 'teater_kabut' | 'ekspres_tengah_malam';

export type LocationId = string;

export type WitnessId = string;

export type Artifact3DId =
  | 'jam_saku'
  | 'botol_kaca'
  | 'kunci_kerangka'
  | 'silinder_sandi'
  | 'cufflink_perak'
  | 'tiket_kereta'
  | 'cangkir_teh'
  | 'lilin_segel'
  | 'dokumen_umum';

export type LogKind =
  | 'normal'
  | 'command'
  | 'title'
  | 'clue'
  | 'hidden'
  | 'dialogue'
  | 'warning'
  | 'error'
  | 'ascii'
  | 'divider'
  | 'system'
  | 'deduction';

export interface LogEntry {
  id: string;
  kind: LogKind;
  speaker?: string;
  text: string;
}

export interface CrtSettings {
  flicker: number; // 0..100
  scanline: number; // 0..100
  glow: number; // 0..100
  theme: CrtTheme;
}

export interface AudioSettings {
  musicOn: boolean;
  musicVolume: number; // 0..100
  musicMood: MusicMood;
  sfxOn: boolean;
}

export interface HiddenClueDef {
  id: string;
  title: string;
  summary: string;
  source: string;
  angleHint?: string;
}

export interface EvidenceItem {
  id: string;
  name: string;
  shortLabel: string;
  location?: LocationId;
  description: string;
  analysisText: string;
  hiddenClueId?: string;
  artifact3d?: Artifact3DId;
  hotspotNormal?: [number, number, number];
  hotspotLabel?: string;
  hotspotDetail?: string;
  craftableOnly?: boolean;
  tags: string[];
}

export interface LocationObject {
  id: string;
  aliases: string[];
  label: string;
  examineText: string;
  grantsItemId?: string;
  grantsHiddenClueId?: string;
  requiresFlag?: string;
  unlocksLocation?: LocationId;
}

export interface LocationDef {
  id: LocationId;
  name: string;
  shortName: string;
  intro: string;
  atmosphere: string;
  exits: LocationId[];
  objects: LocationObject[];
  witnesses: WitnessId[];
  lockedByFlag?: string;
  lockedMessage?: string;
}

export interface WitnessDialogue {
  alibi: string;
  korban: string;
  malam: string;
  defaultReply: string;
  evidenceReplies: Record<
    string,
    {
      text: string;
      grantsItemId?: string;
      grantsHiddenClueId?: string;
      setsFlag?: string;
      pressureLevel?: number;
    }
  >;
}

export interface WitnessDef {
  id: WitnessId;
  name: string;
  role: string;
  location: LocationId;
  intro: string;
  alibiSummary: string;
  dialogue: WitnessDialogue;
}

export interface CombinationRecipe {
  itemA: string;
  itemB: string;
  resultId: string;
  message: string;
  grantsHiddenClueId?: string;
  setsFlag?: string;
}

export interface DilemmaOptionDef {
  keyword: string;
  label: string;
  resultLog: string;
  setsFlag?: string;
  grantsHiddenClueId?: string;
  mood?: MusicMood;
  sound?: 'discovery' | 'sting_bad';
}

export interface DilemmaDef {
  id: string;
  prompt: string;
  options: DilemmaOptionDef[];
}

export interface EpisodeDef {
  number: number;
  title: string;
  briefing: string;
  objectiveLabel: string;
  unlocksLocations: LocationId[];
  mood?: MusicMood;
  completionCheck: {
    minInventoryCount?: number;
    minHiddenClues?: number;
    requiredItems?: string[];
    requiredFlags?: string[];
    anyOfItems?: string[];
  };
  readyMessage: string;
}

export interface CaseVaultDef {
  locationId: LocationId;
  label: string;
  keyword: string; // e.g. 'brankas', 'kotak', 'koper'
  code: string;
  openTitle: string;
  openText: string;
  grantsItemId: string;
  grantsHiddenClueId: string;
  wrongHint: string;
}

export interface CaseDef {
  id: CaseId;
  number: number;
  title: string;
  subtitle: string;
  difficulty: string;
  shortPremise: string;
  asciiEmblem: string;
  initialLocation: LocationId;
  initialUnlockedLocations: LocationId[];
  initialInventory: string[];
  introParagraph: string;
  finalObjective: string;
  prologue: PrologueDef;
  cipherText: string;
  cipherShift: number;
  cipherSolutionKeyword: string;
  cipherResultItemId: string;
  vault: CaseVaultDef;
  locationOrder: LocationId[];
  witnessOrder: WitnessId[];
  locations: Record<LocationId, LocationDef>;
  witnesses: Record<WitnessId, WitnessDef>;
  evidence: Record<string, EvidenceItem>;
  hiddenClues: Record<string, HiddenClueDef>;
  recipes: CombinationRecipe[];
  dilemmas: Record<string, DilemmaDef>;
  episodes: EpisodeDef[];
  mapLines: (state: GameState) => string;
  culpritId: WitnessId;
  keyEvidenceGroups: string[][];
  motifRegex: RegExp;
  solutionSummary: string;
  perfectTitle: string;
  perfectEpilogue: string[];
  partialTitle: string;
  partialEpilogue: string[];
  compromiseTitle: string;
  compromiseEpilogue: string[];
  wrongTitle: string;
  wrongEpilogue: (accusedName: string) => string[];
  branchNoteBuilder: (branchChoices: Record<string, string>) => string;
}

export interface PlayerNotesState {
  content: string;
  isEncrypted: boolean;
  hint: string;
  updatedAt: string;
}

export interface EndingResult {
  code: 'SEMPURNA' | 'PARSIAL' | 'KELIRU' | 'KOMPROMI';
  title: string;
  verdict: string;
  epilogue: string[];
  scoreLabel: string;
  accused: string;
  branchNote: string;
}

export interface BoardCardPos {
  x: number;
  y: number;
}

export interface BoardRope {
  id: string;
  fromId: string;
  toId: string;
  /** Offset of the elastic midpoint relative to the natural midpoint between the two pins */
  bendX: number;
  bendY: number;
  isPinned?: boolean;
}

export type BoardCardKind = 'bukti' | 'saksi' | 'lokasi' | 'dugaan' | 'kebenaran';

export interface CustomBoardCard {
  id: string;
  kind: BoardCardKind;
  title: string;
  detail: string;
}

export interface AnalysisBoardState {
  cards?: CustomBoardCard[];
  positions: Record<string, BoardCardPos>;
  ropes: BoardRope[];
}

export interface CaseSaveSummary {
  caseId: CaseId;
  episode: number;
  turnCount: number;
  hiddenCount: number;
  progressPct: number;
  endingCode?: EndingResult['code'];
}

export interface PrologueMessage {
  id: string;
  role: 'visitor' | 'player' | 'system' | 'error';
  speaker?: string;
  text: string;
}

export interface PrologueDef {
  visitorName: string;
  visitorRole: string;
  locationLabel: string;
  arrivalNarration: string;
  openingLine: string;
  aiContext: string;
}

export interface GameState {
  screen: GameScreen;
  activeCaseId: CaseId;
  caseStarted: boolean;
  prologueMessages: PrologueMessage[];
  analysisReturnScreen: 'PROLOGUE_CHAT' | 'PLAYING' | 'NPC_CHAT' | 'ENDING';
  metWitnesses: WitnessId[];
  activeNpcId: WitnessId | null;
  npcChats: Record<WitnessId, PrologueMessage[]>;
  currentEpisode: number;
  episodeReadyNotified: number[];
  location: LocationId;
  visitedLocations: LocationId[];
  unlockedLocations: LocationId[];
  inventory: string[];
  examinedObjects: string[];
  analyzedItems: string[];
  hiddenClues: string[];
  flags: Record<string, boolean>;
  witnessPressure: Record<WitnessId, number>;
  activeDilemma: string | null;
  branchChoices: Record<string, string>;
  logs: LogEntry[];
  commandHistory: string[];
  active3DItemId: string | null;
  inspected3DItems: string[];
  turnCount: number;
  ending: EndingResult | null;
  crt: CrtSettings;
  audio: AudioSettings;
  notes: PlayerNotesState;
  caseBoards: Partial<Record<CaseId, AnalysisBoardState>>;
  hasSavedProgress: boolean;
  caseSaves: Partial<Record<CaseId, CaseSaveSummary>>;
}
