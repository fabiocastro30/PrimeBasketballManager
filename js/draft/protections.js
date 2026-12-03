import { logTransaction } from '../gm/transactions.js';

/**
 * Resolve proteções de picks da 1ª rodada conforme posição sorteada (1..30).
 * Se protegido, time original mantém o pick e a obrigação rola para o ano seguinte (desprotegido após 1 rollover),
 * ou converte em 2ª rodada caso o time original não tenha pick de 1ª no ano seguinte.
 */
export function resolvePickProtections(league, firstRoundSlots) {
  const year = (league.seasonYear || 2026) + 1;
  const picks = league.picks || [];
  const resolved = [];

  for (const slot of firstRoundSlots) {
    const pick = picks.find((p) => p.year === year && p.round === 1 && p.originalTeamId === slot.originalTeamId);
    if (!pick) {
      resolved.push({ ...slot, ownerTeamId: slot.originalTeamId, pickId: null, rolledOver: false });
      continue;
    }

    const isTraded = pick.ownerTeamId !== pick.originalTeamId;
    const prot = pick.protection;

    let triggered = false;
    if (isTraded && prot) {
      if (prot.type === 'lottery' && slot.pickNumber <= 14) triggered = true;
      else if (prot.type === 'top' && slot.pickNumber <= (prot.n || 4)) triggered = true;
    }

    if (!triggered) {
      resolved.push({ ...slot, ownerTeamId: pick.ownerTeamId, pickId: pick.id, rolledOver: false });
      continue;
    }

    // Proteção ativada: time original mantém a escolha deste ano
    const targetOwner = pick.ownerTeamId;
    pick.ownerTeamId = pick.originalTeamId;
    pick.protection = null;

    // Tenta rolar obrigação para o ano seguinte (sem proteção após rollover)
    const nextYearPick = picks.find(
      (p) => p.year === year + 1 && p.round === 1 && p.originalTeamId === slot.originalTeamId && p.ownerTeamId === slot.originalTeamId
    );
    if (nextYearPick) {
      nextYearPick.ownerTeamId = targetOwner;
      nextYearPick.protection = null;
      logTransaction(league, {
        type: 'option',
        teamIds: [slot.originalTeamId, targetOwner],
        summary: `Proteção ativada na pick #${slot.pickNumber} (${slot.originalTeamId}): obrigação rolou para ${year + 1} (desprotegida).`,
      });
    } else {
      const nextSecond = picks.find(
        (p) => p.year === year + 1 && p.round === 2 && p.originalTeamId === slot.originalTeamId && p.ownerTeamId === slot.originalTeamId
      );
      if (nextSecond) {
        nextSecond.ownerTeamId = targetOwner;
      }
      logTransaction(league, {
        type: 'option',
        teamIds: [slot.originalTeamId, targetOwner],
        summary: `Proteção ativada na pick #${slot.pickNumber} (${slot.originalTeamId}): convertida em 2ª rodada de ${year + 1}.`,
      });
    }

    resolved.push({ ...slot, ownerTeamId: slot.originalTeamId, pickId: pick.id, rolledOver: true });
  }

  return resolved;
}
