import { archiveSeason } from '../season/history.js';
import { updatePlayerCareers } from './career.js';
import { runHallOfFameInduction } from './hof.js';
import { updateSeasonAndCareerRecords } from './records.js';

/**
 * Consolida o arquivo completo da temporada (histórico, carreiras, recordes e Hall da Fama).
 */
export function finalizeSeasonDynastyArchive(league) {
  updatePlayerCareers(league);
  updateSeasonAndCareerRecords(league);
  archiveSeason(league);
  const inducted = runHallOfFameInduction(league);

  // Anexa resumo da classe do draft ao último registro do histórico se disponível
  const lastHist = league.history?.[league.history.length - 1];
  if (lastHist && league.draft && league.draft.seasonYear === lastHist.seasonYear) {
    lastHist.draftClass = {
      strength: league.draft.classStrength,
      topPicks: (league.draft.picksMade || []).slice(0, 5),
    };
  }

  return { inducted };
}
