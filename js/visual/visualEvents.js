/**
 * Traduz eventos puros do motor (Fase 2) em intenções visuais/sonoras (Fase 6).
 * Mantém separação limpa para permitir futura quadra 2D sem tocar no motor.
 */
export function mapEngineEventToVisual(event) {
  if (!event) return null;

  if (event.type === 'period_end') {
    return { kind: 'period_end', sound: 'buzzer', isBuzzer: true, bannerText: event.text };
  }
  if (event.type === 'foul') {
    return { kind: 'foul', sound: 'whistle', isBuzzer: false, bannerText: null };
  }
  if (event.type === 'shot') {
    if (event.buzzerBeater) {
      return { kind: 'buzzer_beater', sound: 'buzzer', isBuzzer: true, bannerText: `🚨 BUZZER BEATER DE ${event.playerName}!` };
    }
    if (event.made && event.becameHot) {
      return { kind: 'hot_hand', sound: 'crowd', isBuzzer: false, bannerText: `🔥 ${event.playerName} ESTÁ ON FIRE!` };
    }
    if (event.made) {
      return {
        kind: event.inPaint ? 'dunk_or_layup' : 'shot_made',
        sound: event.inPaint && event.fastBreak ? 'dunk' : 'swish',
        isBuzzer: false,
        bannerText: null,
      };
    }
    return { kind: 'shot_missed', sound: 'rim', isBuzzer: false, bannerText: null };
  }
  if (event.type === 'turnover' && event.stealerId) {
    return { kind: 'steal', sound: 'crowd', isBuzzer: false, bannerText: null };
  }

  return { kind: event.type, sound: null, isBuzzer: false, bannerText: null };
}
