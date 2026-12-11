// Weather data stays in the owner process. Sim consumes modifiers and continues
// to own movement, energy, hit resolution and rewards.
'use strict';

const AMC = require('../shared/constants.js');
const AmannSettings = require('../shared/setting-defaults.js');
const Wx = require('../shared/wx/agents.js');
const Equipment = require('./modules/fleet-equipment.js');
const { ROOT, ZONES, clamp, readInt } = require('../shared/wx/geo/model.js');
const { shipWeather } = require('../shared/wx/geo/ship-client.js');

const neutral = { speed: 1, range: 1, quality: 1, energy: 1 };
const profiles = Object.fromEntries([...ZONES].map(zone => {
  const sensor = Equipment.SCANNERS.survey.affinity[zone];
  const drive = Equipment.ENGINES.sealed.affinity[zone];
  return [zone, { speed: 1 + (drive - 1) * 0.35, range: 1 + (sensor - 1) * 0.65,
    quality: sensor, energy: 1 / sensor }];
}));

function combatWeather(bus, world, sim) {
  const legacy = Wx.createWeatherClient(bus, { res: 16 });
  const wxOut = new Float64Array(12);
  const geo = process.env.WX_GEO === '0' ? null : shipWeather(bus, world, {
    radius: readInt(process.env.WX_INTEREST_RADIUS, 1, 0, 2),
    simulationRate: sim.dt / (world.interval / 1000),
  });
  // Build 70: weather.model 'geo' turns the geo effect on from the start, like WX_GEO=1 (WX_GEO=0 still switches geo off).
  let enabled = process.env.WX_GEO === '1' || (process.env.WX_GEO !== '0' && AmannSettings.get('weather.model') === 'geo'), combatActive = false, legacyAvailable = false, legacyReady = false;
  let legacyAt = -Infinity, geoSamples = 0, fallbackSamples = 0, hadWeather = false;
  const offLegacy = bus.subscribe('wx.stats', m => {
    legacyAvailable = !!m?.active;
    legacyAt = Date.now();
  });
  function weatherAt(x, y) {
    const sample = geo?.sample(x, y);
    if (sample) { geoSamples++; return { zone: sample.zone, source: 'geo' }; }
    if (!legacyReady) return null;
    legacy.sampleLocal(x + world.grid.height / 2, y + world.grid.height / 2, wxOut);
    fallbackSamples++;
    return { zone: ZONES[wxOut[0]], source: 'compatibility' };
  }
  function effectAt(x, y) { return enabled && combatActive ? weatherAt(x, y) : null; }

  const hooks = {
    begin(active) {
      combatActive = active;
      const localReady = geo?.status().ready === true;
      if (localReady) enabled = true;
      geoSamples = fallbackSamples = 0;
      legacyReady = legacyAvailable && Date.now() - legacyAt < 1800 && legacy.setTime(sim.tick / AMC.WX_PER_TICK);
      const hasWeather = combatActive && (localReady || legacyReady);
      if (!hasWeather && !hadWeather) return;
      hadWeather = hasWeather;
      for (const ship of sim.units) {
        if (ship.state !== 'alive' || !sim.shardOwns(ship.id)) continue;
        const sample = hasWeather && weatherAt(ship.x, ship.y);
        ship.zone = sample ? ZONES.indexOf(sample.zone) : undefined;
        const profile = enabled && sample ? profiles[sample.zone] : neutral;
        ship.weather = profile;
      }
    },
    end(additionalShips) {
      if (!geo) return;
      const units = combatActive ? (additionalShips.length ? sim.units.concat(additionalShips) : sim.units) : additionalShips;
      geo.observe(units, id => id < 0 || sim.shardOwns(id));
    },
    sample: weatherAt,
    disturb(x, y, amount) { geo?.disturb(x, y, amount); },
    launch(p, weapon) {
      const local = effectAt(p.x, p.y);
      p.weather = local ? { weapon: Equipment.WEAPONS[weapon], launch: local.zone,
        crossing: 1 } : null;
    },
    traverse(p, x, y) {
      if (!p.weather) return;
      const before = effectAt(x, y), after = effectAt(p.x, p.y);
      // Compare the two ends of the same movement in the same weather frame.
      // A front moving over an unmoving projectile cannot award a crossing.
      if (!before || !after || before.source !== after.source || before.zone === after.zone) return;
      const bonus = p.weather.weapon.cross[before.zone + '>' + after.zone] || 1;
      p.weather.crossing = Math.max(p.weather.crossing, bonus);
    },
    impact(p) {
      if (!p.weather) return 1;
      const impact = effectAt(p.x, p.y)?.zone;
      const { weapon, launch, crossing } = p.weather;
      const factor = weapon.launch[launch] * (weapon.impact[impact] || 1);
      return clamp(factor * (impact && impact !== launch ? crossing : 1), 0.45, 2.1);
    },
    detonation(p) {
      if (combatActive && p.damage >= 25) geo?.disturb(p.x, p.y, Math.min(0.24, p.damage / 240));
    },
    status() {
      return { ...geo?.status(), geoSamples, fallbackSamples };
    },
    stop() { geo?.stop(); offLegacy(); legacy.stop(); },
  };
  return hooks;
}

module.exports = { combatWeather };
