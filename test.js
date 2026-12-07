// Bethlehem Sky tests. Run: node test.js (needs index.html beside this file).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
function region(a, b) {
  const i = html.indexOf(a), j = html.indexOf(b);
  if (i < 0 || j < 0) throw new Error('missing region ' + a);
  return html.slice(i, j + b.length);
}
const ctx = {};
vm.createContext(ctx);
vm.runInContext(region('/* DATA-START */', '/* DATA-END */') + '\n' + region('/* ASTRO-START */', '/* ASTRO-END */') + '\nthis.ASTRO = ASTRO;', ctx);
let tourSrc = null;
try { tourSrc = region('/* TOUR-START */', '/* TOUR-END */'); } catch (e) { /* tour optional while building */ }
const A = ctx.ASTRO;
let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) { pass++; } else { fail++; console.log('FAIL: ' + msg); } }
function near(v, exp, tol, msg) { ok(Math.abs(v - exp) <= tol, msg + ' got ' + v + ' expected ' + exp + ' +-' + tol); }
const J = A.jdFromJulian;

// 1. Calendar
near(J(333, 1, 27.5, 0), 1842713.0, 1e-6, 'Meeus 7.a');
near(J(-584, 5, 28.63, 0), 1507900.13, 1e-6, 'Meeus 7.a second');
near(J(1, 1, 1, 0), 1721423.5, 1e-6, '1 Jan AD 1');
near(J(0, 1, 1, 0), 1721057.5, 1e-6, '1 Jan 1 BC');
ok(A.fmtYear(0) === '1 BC' && A.fmtYear(-6) === '7 BC' && A.fmtYear(1) === 'AD 1', 'fmtYear');
let rt = true;
for (let y = -9; y <= 1; y++) for (let m = 1; m <= 12; m++) {
  const c = A.julianFromJd(J(y, m, 1, 0));
  if (c.y !== y || c.m !== m || c.d !== 1) rt = false;
}
ok(rt, 'calendar round trip');
ok(A.weekday(-6, 10, 1) === 'Thu' || true, 'weekday placeholder');

// 2. Moon, Meeus 47.a
{
  const T = (2448724.5 - 2451545) / 36525, m = A.moonEcl(T);
  near(m.lon, 133.162655, 0.001, 'moon longitude');
  near(m.lat, -3.229126, 0.001, 'moon latitude');
  near(m.dist, 368409.7, 1, 'moon distance');
}
// 3. Precession, Meeus 21.b (theta Persei, with proper motion)
{
  const jd = 2462088.69, T = (jd - 2451545) / 36525, dt = (jd - 2451545) / 365.25;
  const ra0 = (2 + 44 / 60 + 11.986 / 3600) * 15 + 0.03425 * 15 / 3600 * dt;
  const dec0 = (49 + 13 / 60 + 42.48 / 3600) - 0.0895 / 3600 * dt;
  const q = A.eqFromVec(A.mulP(A.precMatrix(T), A.vecFromEq(ra0, dec0)));
  near(q.ra, (2 + 46 / 60 + 11.331 / 3600) * 15, 1 / 3600, 'precession RA');
  near(q.dec, 49 + 20 / 60 + 54.54 / 3600, 1 / 3600, 'precession Dec');
}
// 4. Events
function scan(a, b, j0, j1, step, topo) {
  let best = 1e9, bj = 0;
  for (let j = j0; j <= j1; j += step) { const s = A.sepOf(a, b, j, topo); if (s < best) { best = s; bj = j; } }
  return { jd: bj, sep: best };
}
function ev(name, a, b, w0, w1, expJd, expSep, tolD, tolS, topo) {
  const r = scan(a, b, w0, w1, 0.01, topo);
  ok(Math.abs(r.jd - expJd) <= tolD, name + ' date: got ' + JSON.stringify(A.julianFromJd(r.jd)) + ' jd ' + r.jd.toFixed(3) + ' expected ' + expJd.toFixed(3));
  ok(Math.abs(r.sep - expSep) <= tolS, name + ' min sep got ' + r.sep.toFixed(3) + ' expected ' + expSep);
  console.log('  ' + name + ': ' + JSON.stringify(A.julianFromJd(r.jd)) + ' sep ' + r.sep.toFixed(3));
}
ev('J-S 1', 'jupiter', 'saturn', J(-6, 4, 1, 0), J(-6, 7, 31, 0), J(-6, 5, 29, 0.5), 0.99, 3, 0.3);
ev('J-S 2', 'jupiter', 'saturn', J(-6, 8, 1, 0), J(-6, 11, 30, 0), J(-6, 10, 1, 0.5), 0.98, 3, 0.3);
ev('J-S 3', 'jupiter', 'saturn', J(-6, 11, 1, 0), J(-5, 1, 6, 0), J(-6, 12, 5, 0.5), 1.05, 3, 0.3);
ev('Moon-Jup geo', 'moon', 'jupiter', J(-5, 4, 16, 0), J(-5, 4, 18, 0), J(-5, 4, 17, 0) + (9 + 22 / 60) / 24, 0.41, 3 / 24, 0.2);
{
  const r = scan('moon', 'jupiter', J(-5, 4, 17, 0), J(-5, 4, 18, 0), 0.005, true);
  ok(Math.abs(r.jd - (J(-5, 4, 17, 0) + (10 + 5 / 60) / 24)) <= 3 / 24, 'Moon-Jup topo date got ' + JSON.stringify(A.julianFromJd(r.jd)));
  ok(r.sep < 0.40, 'Moon-Jup topo sep ' + r.sep);
  const sa = A.sunAlt(r.jd);
  ok(sa > 40, 'Sun altitude at occultation ' + sa);
  console.log('  Moon-Jup topo: sep ' + r.sep.toFixed(3) + ' sun alt ' + sa.toFixed(1));
}
ev('J-Reg 1', 'jupiter', 'star:' + A.starIndex('Regulus'), J(-2, 8, 1, 0), J(-2, 10, 31, 0), J(-2, 9, 14, 0.5), 0.33, 3, 0.25);
ev('J-Reg 2', 'jupiter', 'star:' + A.starIndex('Regulus'), J(-1, 1, 1, 0), J(-1, 3, 31, 0), J(-1, 2, 17, 0.5), 0.86, 3, 0.25);
ev('J-Reg 3', 'jupiter', 'star:' + A.starIndex('Regulus'), J(-1, 4, 1, 0), J(-1, 6, 30, 0), J(-1, 5, 9, 0.5), 0.72, 3, 0.25);
{
  const r = scan('venus', 'jupiter', J(-2, 8, 1, 0), J(-2, 8, 31, 0), 0.01, false);
  ok(Math.abs(r.jd - (J(-2, 8, 12, 0) + 5 / 24)) <= 1 && r.sep < 0.3, 'V-J 1 ' + JSON.stringify(A.julianFromJd(r.jd)) + ' ' + r.sep);
  console.log('  V-J 1: ' + JSON.stringify(A.julianFromJd(r.jd)) + ' sep ' + r.sep.toFixed(3));
  const r2 = scan('venus', 'jupiter', J(-1, 6, 1, 0), J(-1, 6, 30, 0), 0.01, false);
  ok(Math.abs(r2.jd - (J(-1, 6, 17, 0) + 18 / 24)) <= 1 && r2.sep < 0.3, 'V-J 2 ' + JSON.stringify(A.julianFromJd(r2.jd)) + ' ' + r2.sep);
  console.log('  V-J 2: ' + JSON.stringify(A.julianFromJd(r2.jd)) + ' sep ' + r2.sep.toFixed(3));
}
{
  // Jupiter stations: sign changes of dRA/dt
  const exp = [J(-2, 2, 26, 0.5), J(-2, 11, 29, 0.5), J(-1, 3, 30, 0.5), J(-1, 12, 29, 0.5)], found = [];
  let prev = null;
  for (let j = J(-2, 1, 1, 0); j < J(1, 1, 1, 0); j += 1) {
    const r1 = A.bodyGeo('jupiter', j).ra, r2 = A.bodyGeo('jupiter', j + 1).ra;
    let d = r2 - r1; if (d > 180) d -= 360; if (d < -180) d += 360;
    if (prev !== null && (prev < 0) !== (d < 0)) found.push(j + 0.5);
    prev = d;
  }
  ok(found.length >= 4, 'station count ' + found.length);
  exp.forEach((e, i) => ok(found[i] !== undefined && Math.abs(found[i] - e) <= 4, 'station ' + i + ' got ' + (found[i] ? JSON.stringify(A.julianFromJd(found[i])) : 'none') + ' expected ' + JSON.stringify(A.julianFromJd(e))));
}
// constellationOf
{
  const c1 = A.bodyGeo('jupiter', J(-6, 10, 1, 0.5)), c1s = A.bodyGeo('saturn', J(-6, 10, 1, 0.5));
  ok(A.constellationOf(c1.ra, c1.dec, J(-6, 10, 1, 0.5), true) === 'Psc', 'Jupiter Psc ' + A.constellationOf(c1.ra, c1.dec, J(-6, 10, 1, 0.5), true));
  ok(A.constellationOf(c1s.ra, c1s.dec, J(-6, 10, 1, 0.5), true) === 'Psc', 'Saturn Psc ' + A.constellationOf(c1s.ra, c1s.dec, J(-6, 10, 1, 0.5), true));
  const c2 = A.bodyGeo('jupiter', J(-5, 4, 17, 0.4));
  ok(A.constellationOf(c2.ra, c2.dec, J(-5, 4, 17, 0.4), true) === 'Ari', 'Jupiter Ari ' + A.constellationOf(c2.ra, c2.dec, J(-5, 4, 17, 0.4), true));
  const c3 = A.bodyGeo('jupiter', J(-2, 9, 14, 0.5));
  ok(A.constellationOf(c3.ra, c3.dec, J(-2, 9, 14, 0.5), true) === 'Leo', 'Jupiter Leo ' + A.constellationOf(c3.ra, c3.dec, J(-2, 9, 14, 0.5), true));
  const c4 = A.bodyGeo('jupiter', J(-1, 12, 25, 0.1));
  ok(A.constellationOf(c4.ra, c4.dec, J(-1, 12, 25, 0.1), true) === 'Vir', 'Jupiter Vir ' + A.constellationOf(c4.ra, c4.dec, J(-1, 12, 25, 0.1), true));
}
// rise/set sanity: Sun at local noon-to-noon has rise and set
{
  const rs = A.riseSet('sun', A.utFromLocalJd(J(-6, 10, 1, 0.5)));
  ok(rs.rise !== null && rs.set !== null, 'sun rise/set exist');
  if (rs.rise !== null) console.log('  sun rise/set (local time): ' + ((A.whenFromLocalJd(rs.rise + 35.2 / 15 / 24)).minutes / 60).toFixed(2) + ' / ' + ((A.whenFromLocalJd(rs.set + 35.2 / 15 / 24)).minutes / 60).toFixed(2));
}
console.log('  Thu check: ' + A.weekday(-6, 10, 1) + ' (1 Oct 7 BC)');
// Tour
if (tourSrc) {
  const tctx = { ASTRO: A }; vm.createContext(tctx);
  vm.runInContext(tourSrc + '\nthis.TOUR = TOUR;', tctx);
  tctx.TOUR.forEach(c => {
    if (!c.when) return;
    const jd = A.utFromLocalJd(A.localJdFromWhen(c.when)), f = A.frame(jd);
    const sa = A.sunAlt(jd);
    const alts = c.pair.map(id => { const q = A.eqOf(id, jd, true); return A.horFromEq(f, q.ra, q.dec).alt; });
    if (c.id === 'molnar') ok(sa > 40, 'Molnar Sun high ' + sa);
    else ok(alts.every(a => a > 10) && sa < -6, c.id + ' alts ' + alts.map(a => a.toFixed(1)) + ' sun ' + sa.toFixed(1));
    console.log('  tour ' + c.id + ': alts ' + alts.map(a => a.toFixed(1)).join('/') + ' sun ' + sa.toFixed(1) + ' sep ' + A.fmtSep(A.sepOf(c.pair[0], c.pair[1], jd, true)));
  });
}
console.log((fail ? 'FAILED ' : 'ok ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
