// [OURS - gap-fill] Ladder-only settings. Never bind or mutate the game's registry.
// AMANN_LADDER_SETTINGS is a JSON object of overrides for profile.json.
'use strict';
const defaults = require('./profile.json');
const count = n => Number.isSafeInteger(n) && n > 0;
function loadSettings(raw = '{}') {
  const overrides = JSON.parse(raw);
  function checkKeys(object, known) {
    if (!object || typeof object !== 'object' || Array.isArray(object) ||
        Object.keys(object).some(k => !Object.hasOwn(known,k))) throw Error('Invalid ladder settings');
  }
  checkKeys(overrides, defaults);
  if ('settings' in overrides) checkKeys(overrides.settings,defaults.settings);
  const p = {...defaults,...overrides,settings:{...defaults.settings,...overrides.settings}};
  const steps = p['test.playerSteps'];
  if (!Array.isArray(steps) || !steps.length || !steps.every((n,i) => count(n) && (!i || n > steps[i-1])) ||
      !count(p['test.copies']) || !count(p['test.shipsPerPlayer']) || !count(p.percentScale) ||
      !Object.values(p.settings).every(count)) throw Error('Invalid ladder counts');
  for (const key of ['test.moveShare','test.pctInOneArea','test.handoffOverrunPct']) {
    if (!Number.isFinite(p[key]) || p[key] < 0) throw Error('Invalid ' + key);
  }
  if (p['test.moveShare'] >= 1 || p['test.pctInOneArea'] > p.percentScale) throw Error('Invalid ladder share');
  return p;
}
module.exports = {loadSettings};
