import { el } from '../../core/dom.js';
import { formatMoney, getOvrClass } from '../../core/format.js';
import { average } from '../../core/math.js';

export function computeTeamAvgOvr(team, playersMap) {
  const ovrs = team.roster.map((pid) => playersMap[pid]?.overall ?? 0);
  return Math.round(average(ovrs));
}

export function renderTeamCard(team, playersMap, { isUserTeam = false, onClick } = {}) {
  const avgOvr = computeTeamAvgOvr(team, playersMap);
  const capSpace = team.finance.capSpace;

  return el(
    'article',
    {
      className: 'card card-interactive',
      onClick,
      style: isUserTeam ? { borderColor: team.colors.primary } : {},
    },
    [
      el('div', { className: 'card-header' }, [
        el('div', { className: 'row-wrap' }, [
          el('div', {
            className: 'team-crest',
            text: team.abbr,
            style: {
              backgroundColor: team.colors.primary,
              color: '#090d16',
            },
          }),
          el('div', {}, [
            el('div', { className: 'card-title', text: `${team.city} ${team.name}` }),
            el('div', {
              className: 'text-muted',
              style: { fontSize: '0.8rem' },
              text: `${team.conference === 'East' ? 'Leste' : 'Oeste'} · ${team.division}`,
            }),
          ]),
        ]),
        el('span', { className: `ovr-pill ${getOvrClass(avgOvr)}`, text: avgOvr }),
      ]),
      el('div', { className: 'row-wrap', style: { justifyContent: 'space-between', fontSize: '0.84rem' } }, [
        el('span', { className: 'text-muted', text: `Folha: ${formatMoney(team.finance.payroll)}` }),
        el('span', {
          className: capSpace < 0 ? 'text-danger mono' : 'text-success mono',
          text: `Cap: ${formatMoney(capSpace)}`,
        }),
      ]),
      isUserTeam
        ? el('div', { style: { marginTop: '0.6rem' } }, [
            el('span', { className: 'badge', text: 'Seu Time' }),
          ])
        : null,
    ]
  );
}
