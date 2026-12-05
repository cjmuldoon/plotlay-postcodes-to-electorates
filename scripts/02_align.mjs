// Align ABS 2021 Census counts by postal area (POA) onto the 2021 federal electorates with Plotlay's own alignment
// engine (src/core/align.js: alignTable, the code behind the app's "Align to electorates" and the connector's
// align_areas), then check each seat against the ABS's own counts for the same electorates. Two weights (2021 Census
// persons, residential mesh blocks) x two modes (winner takes all, apportioned).
//   node scripts/02_align.mjs <plotlay repo> <build dir>
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [PL, B] = process.argv.slice(2);
const AL = await import(pathToFileURL(path.join(PL, 'src/core/align.js')).href);
const R = (f) => fs.readFileSync(path.join(B, 'raw', f), 'utf8');
const csv = (t) => { const [h, ...rs] = t.trim().split(/\r?\n/).map((l) => l.split(',')); return rs.map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]]))); };
const MEASURES = {
    persons: ['au_census2021', 'Persons'], occupied_dwellings: ['au_census2021-housing', 'Occupied private dwellings'],
    rented: ['au_census2021-housing', 'Rented homes'], social_housing: ['au_census2021-housing', 'Social housing'],
    flat: ['au_census2021-housing', 'Flats and apartments'], public_transport: ['au_census2021-travel', 'Went to work by public transport'],
    worked_at_home: ['au_census2021-travel', 'Worked at home'], bachelor: ['au_census2021-education', 'Bachelor degree'],
    postgraduate: ['au_census2021-education', 'Postgraduate degree'], unemployed: ['au_census2021-work', 'Unemployed'],
};
// one row per postcode with every measure; the ABS's seat figures the same way
const join = (lvl) => { const out = new Map(); for (const [m, [f]] of Object.entries(MEASURES)) for (const r of csv(R(`${f}_${lvl}.csv`))) { if (!out.has(r.code)) out.set(r.code, { code: r.code }); out.get(r.code)[m] = +r[m]; } return out; };
const poa = join('poa'), ced = join('ced');
const names21 = AL.namesFromCsv(R('au_ced_names_2021.csv'));
const shaped = new Set(csv(R('au_ced_names_2021.csv')).filter((r) => r.has_shape === '1').map((r) => r.code));
const seatCodes = new Set(names21.map((x) => x.code).filter((c) => shaped.has(c)));
const rows = [...poa.values()].filter((r) => /^\d{4}$/.test(r.code) && r.code !== '9494' && r.code !== '9797').map((r) => ({ postcode: r.code, ...r }));
const texts = { postcode: R('align_au-asgs3-poa__au-ced-2021.csv'), pairs: R('align_au-asgs3-poa__au-asgs3-sal.csv') };
const names = { prev: R('au_ced_names_2018.csv'), cur: R('au_ced_names_2021.csv'), next: R('au_ced_names_2024.csv') };
const values = Object.keys(MEASURES);
const runs = {};
const stats = (errs) => { const a = errs.map(Math.abs).sort((x, y) => x - y); const q = (p) => a[Math.min(a.length - 1, Math.floor(p * a.length))]; return { median_abs_pct: +(q(0.5)).toFixed(2), p90_abs_pct: +(q(0.9)).toFixed(2), max_abs_pct: +a[a.length - 1].toFixed(2), within_1pct: a.filter((x) => x <= 1).length, within_5pct: a.filter((x) => x <= 5).length, seats: a.length }; };
const seatRows = [];
for (const weight of ['persons', 'residential']) for (const mode of ['winner', 'apportion']) {
    const res = AL.alignTable(rows, { cols: { postcode: 'postcode', values }, texts, names, to: 'au-ced-2021', ladder: ['L3', 'L4'], weight, mode, period: 2021 });
    const key = `${weight}_${mode}`, by = new Map(res.targets.map((t) => [t.code, t]));
    const per = {};
    for (const m of values) {
        const errs = [], misplaced = [];
        let tot = 0, absdiff = 0;
        for (const code of seatCodes) {
            const truth = ced.get(code)?.[m]; if (!(truth > 0)) continue;
            const got = by.get(code)?.[m] || 0;
            errs.push((got - truth) / truth * 100); tot += truth; absdiff += Math.abs(got - truth);
        }
        per[m] = { ...stats(errs), misplaced_pct: +(absdiff / 2 / tot * 100).toFixed(2), total_abs: tot };
    }
    // pooled over the nine measures that are not the weight itself (persons is the weight, so apportioning by it returns it)
    const pool = values.filter((m) => m !== 'persons').flatMap((m) => [...seatCodes].map((c) => { const truth = ced.get(c)?.[m]; return truth > 0 ? ((by.get(c)?.[m] || 0) - truth) / truth * 100 : null; }).filter((x) => x != null));
    per._pooled = stats(pool);
    for (const code of seatCodes) {
        const t = by.get(code) || {}, n = names21.find((x) => x.code === code);
        const r = { method: key, code, seat: n.name, state: n.state, share_by_fact: t.share_by_fact ?? null, confidence: t.confidence ?? null, postcodes: t.records ?? 0 };
        for (const m of values) { const truth = ced.get(code)?.[m] ?? null; r[`${m}_aligned`] = t[m] != null ? Math.round(t[m]) : 0; r[`${m}_abs`] = truth; r[`${m}_err_pct`] = truth ? +(((t[m] || 0) - truth) / truth * 100).toFixed(2) : null; }
        seatRows.push(r);
    }
    const lv = Object.fromEntries(res.levels.map((l) => [l.level, { postcodes: l.records, persons: l.sums.persons }]));
    const totalPersons = rows.reduce((a, r) => a + r.persons, 0);
    runs[key] = { weight, mode, per, levels: lv, persons_by_fact_pct: +((lv.L3?.persons || 0) / totalPersons * 100).toFixed(2), reconciliation: res.reconciliation.find((x) => x.column === 'persons'), exceptions: res.exceptions.length, seat_changes_next: res.seat_changes_next || null, method_words: res.method,
        seat_fact: Object.fromEntries(res.targets.map((t) => [t.code, t.share_by_fact])), conf_counts: res.targets.reduce((a, t) => { a[t.confidence] = (a[t.confidence] || 0) + 1; return a; }, {}) };
    console.log(key, 'pooled', JSON.stringify(per._pooled), 'persons', JSON.stringify(per.persons), 'rented', JSON.stringify(per.rented), 'pt', JSON.stringify(per.public_transport));
}
// the seats on postcodes: how many postcodes each seat touches, the share of each seat's people in postcodes wholly within it
const ev = AL.evidenceFromCsv(texts.postcode);
const look = AL.buildLookup(ev, { weight: 'persons', kind: 'postcode' });
const ws = AL.whollyShare(look);
fs.mkdirSync(path.join(B, 'data'), { recursive: true });
const cols = Object.keys(seatRows[0]);
fs.writeFileSync(path.join(B, 'data', 'seat_check.csv'), [cols.join(','), ...seatRows.map((r) => cols.map((c) => (r[c] == null ? '' : /[,"]/.test(String(r[c])) ? `"${String(r[c]).replace(/"/g, '""')}"` : r[c])).join(','))].join('\n') + '\n');
fs.writeFileSync(path.join(B, 'data', 'runs.json'), JSON.stringify({ measures: Object.fromEntries(Object.entries(MEASURES).map(([k, v]) => [k, v[1]])), postcodes: rows.length, wholly_2021: ws, runs }, null, 1));
console.log('postcodes', rows.length, 'wholly', JSON.stringify(ws));
for (const k of Object.keys(runs)) console.log(k, 'fact persons', runs[k].persons_by_fact_pct, 'levels', JSON.stringify(runs[k].levels), 'conf', JSON.stringify(runs[k].conf_counts), 'exc', runs[k].exceptions);
