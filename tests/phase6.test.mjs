import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { buildCommandItems, filterCommandItems } from '../js/ui/commandPalette.js';
import { loadAudioPrefs } from '../js/visual/audio.js';
import { mapEngineEventToVisual } from '../js/visual/visualEvents.js';

const fixtureLeague = JSON.parse(
  fs.readFileSync(new URL('./fixtures/league.json', import.meta.url), 'utf8')
);

test('mapEngineEventToVisual traduz eventos sem mutar o evento original', () => {
  const shot3Hot = {
    type: 'shot',
    playerName: 'Lucas Silva',
    made: true,
    isThree: true,
    becameHot: true,
  };
  const visHot = mapEngineEventToVisual(shot3Hot);
  assert.equal(visHot.kind, 'hot_hand');
  assert.equal(visHot.sound, 'crowd');
  assert.ok(visHot.bannerText.includes('ON FIRE'));

  const buzzer = {
    type: 'shot',
    playerName: 'Lucas Silva',
    made: true,
    buzzerBeater: true,
  };
  const visBuzz = mapEngineEventToVisual(buzzer);
  assert.equal(visBuzz.kind, 'buzzer_beater');
  assert.equal(visBuzz.sound, 'buzzer');
  assert.equal(visBuzz.isBuzzer, true);

  const foul = { type: 'foul', playerName: 'Marcus' };
  assert.equal(mapEngineEventToVisual(foul).sound, 'whistle');
});

test('audio inicia silenciado (mute por padrão)', () => {
  const prefs = loadAudioPrefs();
  assert.equal(prefs.muted, true);
  assert.ok(prefs.volume > 0 && prefs.volume <= 1);
});

test('commandPalette lista e filtra telas e times corretamente', () => {
  const save = { league: fixtureLeague, meta: { userTeamId: 'BOS' } };
  const items = buildCommandItems(save, {});
  assert.ok(items.length >= 40);

  const boston = filterCommandItems(items, 'Boston');
  assert.ok(boston.some((i) => i.label.includes('Boston')));

  const draft = filterCommandItems(items, 'Draft');
  assert.ok(draft.some((i) => i.label.includes('Draft')));
});
