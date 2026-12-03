import { el } from '../../core/dom.js';
import { loadAudioPrefs, playGameSound, saveAudioPrefs } from '../../visual/audio.js';
import { getEffectsPrefs, saveEffectsPrefs } from '../../visual/effects.js';

export function renderSettingsScreen() {
  let audio = loadAudioPrefs();
  let effects = getEffectsPrefs();

  const container = el('section', { className: 'stack-md' });

  function draw() {
    container.replaceChildren(
      el('div', { className: 'page-header' }, [
        el('div', {}, [
          el('h1', { className: 'page-title', text: 'Configurações' }),
          el('p', { className: 'page-subtitle', text: 'Áudio sintetizado (WebAudio), intensidade arcade e acessibilidade.' }),
        ]),
      ]),

      el('div', { className: 'card stack-md', style: { maxWidth: '580px' } }, [
        el('h2', { className: 'card-title', text: 'Áudio do Modo TV' }),
        el('div', { className: 'row-wrap', style: { justifyContent: 'space-between' } }, [
          el('span', { text: audio.muted ? 'Som Desativado (Mute)' : 'Som Ativado' }),
          el('div', { className: 'row-wrap' }, [
            el('button', {
              type: 'button',
              className: `btn btn-sm ${!audio.muted ? 'btn-primary' : ''}`,
              text: audio.muted ? 'Ativar Som' : 'Silenciar',
              onClick: () => {
                audio.muted = !audio.muted;
                saveAudioPrefs(audio);
                if (!audio.muted) playGameSound('swish');
                draw();
              },
            }),
            el('button', {
              type: 'button',
              className: 'btn btn-sm',
              disabled: audio.muted,
              text: 'Testar Som',
              onClick: () => playGameSound('buzzer'),
            }),
          ]),
        ]),
        el('div', { className: 'slider-row' }, [
          el('span', { text: 'Volume' }),
          el('input', {
            type: 'range',
            min: 0,
            max: 100,
            value: Math.round(audio.volume * 100),
            onInput: (e) => {
              audio.volume = Number(e.target.value) / 100;
              saveAudioPrefs(audio);
              draw();
            },
          }),
          el('strong', { className: 'mono', text: `${Math.round(audio.volume * 100)}%` }),
        ]),

        el('h2', { className: 'card-title', text: 'Efeitos Visuais & Arcade', style: { marginTop: '0.5rem' } }),
        el('div', { className: 'field' }, [
          el('label', { text: 'Intensidade dos Efeitos Visuais' }),
          el(
            'select',
            {
              className: 'select',
              value: effects.level,
              onChange: (e) => {
                effects.level = e.target.value;
                saveEffectsPrefs(effects);
                draw();
              },
            },
            [
              el('option', { value: 'full', text: 'Completa (banners, flash, clutch)' }),
              el('option', { value: 'reduced', text: 'Reduzida' }),
              el('option', { value: 'off', text: 'Desligada' }),
            ]
          ),
        ]),
      ])
    );
  }

  draw();
  return container;
}
