// Rechnung des Temperaturlogs: node tests/wp-temperaturlog.test.cjs
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const quelle = fs.readFileSync(path.join(__dirname, '../custom_components/warmwasser/frontend/wp-temperaturlog.js'), 'utf8');
const teil = quelle.slice(quelle.indexOf('const VERSION'), quelle.indexOf('const STIL'));
const { punkte, mittel, laeufe, zeilen } = new Function(`${teil}; return { punkte, mittel, laeufe, zeilen };`)();

const M = 60000;
const p = (...paare) => paare.map(([min, w]) => ({ t: min * M, w: String(w) }));

// zeitgewichtet, Ausfälle zählen nicht
assert.equal(mittel(p([0, 30], [5, 40]), 0, 10 * M), 35);
assert.equal(mittel(p([0, 30], [5, 'unavailable']), 0, 10 * M), 30);
assert.equal(mittel(p([0, 'unavailable']), 0, 10 * M), null);
assert.deepEqual(punkte([{ s: '1', lu: 2 }, { s: '0', lu: 1 }]).map((x) => x.w), ['0', '1']);

const daten = {
  vorlauf: p([0, 40], [60, 50]),
  ruecklauf: p([0, 37], [30, 45], [34, 37], [60, 46]),
  // Neustart (3 min) teilt den Lauf nicht, 1 min Umschalten auf Heizung teilt das Warmwasser nicht
  heizung: p([0, 'on'], [10, 'unavailable'], [13, 'on'], [60, 'off'], [80, 'on'], [81, 'off']),
  warmwasser: p([0, 'off'], [60, 'on'], [80, 'off'], [81, 'on'], [100, 'off']),
  abtauen: p([0, 'off'], [30, 'on'], [34, 'off']),
  puffer: p([0, 35]),
  speicher: p([0, 44]),
};
const l = laeufe(daten, 0, 120 * M);
assert.deepEqual(l.map((x) => [x.art, x.a / M, x.b / M]), [['heizung', 0, 60], ['warmwasser', 60, 100]]);
assert.equal(l[0].vor, 40);
assert.equal(l[0].rueck, 37); // Abtauen (45°) zählt nicht mit
assert.equal(l[1].rueck, 46);

const z = zeilen(l[0], daten, 0, 10);
assert.deepEqual(z.map((x) => x.t / M), [0, 10, 20, 30, 40, 50]);
assert.deepEqual(z.map((x) => x.abtauen), [false, false, false, true, false, false]);
assert.equal(z[0].behaelter, 35);
assert.equal(zeilen(l[1], daten, 0, 30)[0].behaelter, 44);
console.log('ok');
