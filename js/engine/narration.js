function pickVariant(variants, rng) {
  if (!rng) return variants[0];
  return variants[Math.floor(rng.next() * variants.length)];
}

export function formatNarration(event, rng, ctx = {}) {
  const { offTeamName = '', defTeamName = '' } = ctx;

  if (event.type === 'shot') {
    if (event.blocked) {
      return pickVariant([
        `Toco monumental de ${event.blockerName} em ${event.playerName}!`,
        `${event.blockerName} fecha a porta e bloqueia ${event.playerName}!`,
        `Parede no garrafão! ${event.blockerName} dá um toco em ${event.playerName}.`,
      ], rng);
    }
    if (event.made && event.isThree) {
      const fire = event.becameHot ? ' 🔥 ON FIRE!' : '!';
      const ast = event.assisterName ? ` (Assist. ${event.assisterName})` : '';
      return pickVariant([
        `${event.playerName} puxa de três… CAIU${fire}${ast}`,
        `Bola de 3 pontos convertida por ${event.playerName}${fire}${ast}`,
        `Do perímetro, ${event.playerName} castiga a defesa! +3${fire}${ast}`,
      ], rng);
    }
    if (event.made) {
      const prefix = event.buzzerBeater ? 'NO ESTOURO DO RELÓGIO! ' : '';
      const ast = event.assisterName ? ` (Assist. ${event.assisterName})` : '';
      const fire = event.becameHot ? ' 🔥 ON FIRE!' : '';
      return pickVariant([
        `${prefix}${event.playerName} converte para 2 pontos${ast}${fire}.`,
        `${prefix}Cesta de ${event.playerName} no ataque de ${offTeamName}${ast}${fire}!`,
        `${prefix}${event.playerName} finaliza com categoria! +2${ast}${fire}`,
      ], rng);
    }
    return pickVariant([
      `${event.playerName} arrisca o arremesso, mas não cai.`,
      `Erro de ${event.playerName} ${event.isThree ? 'na linha de 3' : 'na meia distância'}.`,
      `A bola bate no aro e sai após tentativa de ${event.playerName}.`,
    ], rng);
  }

  if (event.type === 'free_throw') {
    return event.made
      ? `${event.playerName} converte o lance livre (${event.attemptNumber}/${event.totalAttempts}).`
      : `${event.playerName} desperdiça o lance livre (${event.attemptNumber}/${event.totalAttempts}).`;
  }

  if (event.type === 'turnover') {
    if (event.stealerName) {
      return pickVariant([
        `Roubo de ${event.stealerName} em cima de ${event.playerName}!`,
        `${event.stealerName} antecipa o passe e rouba a bola de ${event.playerName}!`,
        `Desarme limpo de ${event.stealerName}! Turnover de ${event.playerName}.`,
      ], rng);
    }
    if (event.reason === 'shot_clock') {
      return `Estouro dos 24 segundos! Turnover de ${event.playerName}.`;
    }
    if (event.reason === 'offensive_foul') {
      return `Falta de ataque marcada contra ${event.playerName}.`;
    }
    return pickVariant([
      `Passe errado de ${event.playerName}, posse perdida.`,
      `Turnover de ${event.playerName} na armação de ${offTeamName}.`,
      `${event.playerName} perde o controle da bola.`,
    ], rng);
  }

  if (event.type === 'foul') {
    const bonus = event.inBonus ? ` ${event.bonusTeamName} na penalidade.` : '';
    const out = event.fouledOut ? ' (6ª falta — ELIMINADO!)' : '';
    return `Falta de ${event.playerName}${out}.${bonus}`;
  }

  if (event.type === 'rebound') {
    return event.offensive
      ? `Rebote ofensivo de ${event.playerName}!`
      : `Rebote defensivo de ${event.playerName}.`;
  }

  if (event.type === 'timeout') {
    return `Pedido de tempo (${defTeamName || offTeamName}) para esfriar o jogo.`;
  }

  if (event.type === 'period_end') {
    return `Fim do ${event.period <= 4 ? `${event.period}º Quarto` : `OT${event.period - 4}`}.`;
  }

  return '';
}
