import { CaseDef, GameState } from '../types/game';

export function calculateCaseProgress(state: GameState, caseDef: CaseDef): number {
  if (!state.caseStarted) return 0;
  if (state.ending?.code === 'SEMPURNA') return 100;

  const totalLocations = Math.max(1, caseDef.locationOrder.length);
  const visitedScore = Math.min(1, state.visitedLocations.length / totalLocations) * 15;

  const totalEvidence = Math.max(1, Object.keys(caseDef.evidence).length);
  const evidenceScore = Math.min(1, state.inventory.length / totalEvidence) * 25;

  const nonCraftableCount = Math.max(
    1,
    Object.values(caseDef.evidence).filter((e) => !e.craftableOnly).length,
  );
  const analyzedScore = Math.min(1, state.analyzedItems.length / nonCraftableCount) * 10;

  const totalHidden = Math.max(1, Object.keys(caseDef.hiddenClues).length);
  const hiddenScore = Math.min(1, state.hiddenClues.length / totalHidden) * 25;

  const vaultScore = state.flags.safe_opened ? 10 : 0;

  const epSpan = Math.max(1, caseDef.episodes.length - 1);
  const epScore = Math.min(1, (state.currentEpisode - 1) / epSpan) * 10;

  const endingScore = state.ending ? 5 : 0;

  const total = Math.round(
    visitedScore + evidenceScore + analyzedScore + hiddenScore + vaultScore + epScore + endingScore,
  );
  return Math.max(0, Math.min(100, total));
}

export function formatAsciiProgressBar(pct: number, width = 16): string {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  const filled = Math.round((clamped / 100) * width);
  return `[${'█'.repeat(filled)}${'░'.repeat(width - filled)}] ${clamped}%`;
}
