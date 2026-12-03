import { clamp } from '../core/math.js';
import { BASE_SHOT_PROBS } from './constants.js';
import { pickWeighted } from './turnover.js';

export function determineShotProfile(action, shooter, threeRate, rng) {
  if (action === 'transition') {
    const isThree = rng.next() < threeRate * 0.55;
    return isThree
      ? { isThree: true, inPaint: false, baseProb: BASE_SHOT_PROBS.arc3, mainAttr: 'shooting', zone: 'arc3' }
      : { isThree: false, inPaint: true, baseProb: BASE_SHOT_PROBS.transition_rim, mainAttr: 'finishing', zone: 'rim' };
  }
  if (action === 'post') {
    return { isThree: false, inPaint: true, baseProb: BASE_SHOT_PROBS.post, mainAttr: 'finishing', zone: 'post' };
  }
  if (action === 'cut' || action === 'putback') {
    return { isThree: false, inPaint: true, baseProb: BASE_SHOT_PROBS.rim, mainAttr: 'finishing', zone: 'rim' };
  }
  if (action === 'spotup') {
    const isThree = rng.next() < clamp(threeRate * 1.95, 0.55, 0.88);
    if (isThree) {
      const isCorner = rng.next() < 0.32;
      return {
        isThree: true,
        inPaint: false,
        baseProb: isCorner ? BASE_SHOT_PROBS.corner3 : BASE_SHOT_PROBS.arc3,
        mainAttr: 'shooting',
        zone: isCorner ? 'corner3' : 'arc3',
      };
    }
    return { isThree: false, inPaint: false, baseProb: BASE_SHOT_PROBS.mid, mainAttr: 'shooting', zone: 'mid' };
  }

  // pnr ou iso
  const shootThreeBias = (shooter.ratings.shooting - shooter.ratings.finishing) * 0.005;
  const isThree = rng.next() < clamp(threeRate + shootThreeBias, 0.18, 0.62);
  if (isThree) {
    return { isThree: true, inPaint: false, baseProb: BASE_SHOT_PROBS.arc3, mainAttr: 'shooting', zone: 'arc3' };
  }
  const isRim = rng.next() < 0.62;
  return isRim
    ? { isThree: false, inPaint: true, baseProb: BASE_SHOT_PROBS.rim, mainAttr: 'finishing', zone: 'rim' }
    : { isThree: false, inPaint: false, baseProb: BASE_SHOT_PROBS.mid, mainAttr: 'shooting', zone: 'mid' };
}

export function computeShotProbability({
  shooter,
  defCourt,
  shotProfile,
  offMomentum,
  isHome,
  isClutch,
  arcadeScale,
}) {
  const avgDef = defCourt.reduce((s, p) => s + p.ratings.defense, 0) / 5;
  const skillRating =
    shotProfile.zone === 'post'
      ? (shooter.ratings.finishing * 0.7 + shooter.ratings.athleticism * 0.3)
      : shotProfile.zone === 'mid'
      ? (shooter.ratings.shooting * 0.7 + shooter.ratings.finishing * 0.3)
      : shooter.ratings[shotProfile.mainAttr];

  let prob = shotProfile.baseProb;
  prob += (skillRating - 70) * 0.0014;
  prob -= (avgDef - 70) * 0.0012;
  prob -= (100 - shooter.stamina) * 0.0008;
  prob += offMomentum * 0.002 * arcadeScale;
  if (shooter.hotPossessionsLeft > 0) prob += 0.02 * arcadeScale;
  prob += isHome ? 0.016 : -0.006;
  if (isClutch) prob += (shooter.ratings.iq - 70) * 0.0008;

  return clamp(prob, 0.02, 0.95);
}

export function maybeBlockShot({ shotProfile, defCourt, rng }) {
  let blockChance = shotProfile.inPaint ? 0.062 : shotProfile.zone === 'mid' ? 0.028 : 0.008;
  const maxDef = Math.max(...defCourt.map((p) => p.ratings.defense));
  blockChance += (maxDef - 75) * 0.0008;
  if (rng.next() >= clamp(blockChance, 0.004, 0.11)) return null;

  const blocker = pickWeighted(
    defCourt,
    (p) => (p.position === 'C' ? 2.4 : p.position === 'PF' ? 1.8 : 0.7) * (p.ratings.defense + p.ratings.athleticism * 0.4),
    rng
  );
  return blocker;
}

export function resolveFreeThrow(shooter, rng) {
  const prob = clamp(BASE_SHOT_PROBS.freeThrow + (shooter.ratings.shooting - 70) * 0.0025, 0.50, 0.94);
  return rng.next() < prob;
}

export function pickAssister(offCourt, shooter, action, rng) {
  let assistRate = 0.62;
  if (action === 'iso' || action === 'putback') assistRate = 0.18;
  else if (action === 'spotup' || action === 'cut') assistRate = 0.84;
  else if (action === 'transition') assistRate = 0.66;

  if (rng.next() >= assistRate) return null;

  const teammates = offCourt.filter((p) => p.id !== shooter.id);
  if (!teammates.length) return null;

  return pickWeighted(
    teammates,
    (p) => Math.pow(Math.max(25, p.ratings.playmaking), 1.7) * (p.position === 'PG' ? 1.5 : 1.0),
    rng
  );
}
