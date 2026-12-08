// The example project (templates/postcodes-to-electorates): a postcode table (2021 Census rented homes by postal area,
// ABS) aligned onto the 2021 federal electorates by Plotlay's connector (align_areas: postcodes only, ladder L3 then L4,
// residential mesh blocks, apportioned), the electorates from Use boundaries with the ABS's own count for each seat and
// how close four ways of aligning come (scripts/02_align.mjs, the same engine), and the charts.
//   node scripts/03_project.mjs <plotlay repo> <build dir>
import fs from 'node:fs';
import path from 'node:path';
import { setup } from '../common/lib.mjs';
const [PL, B] = process.argv.slice(2);
const L = await setup(PL);
const A = await L.core('agent.js');
const p = A.newProject({ name: 'Postcode tables onto electorates, checked', lat: -28, lng: 134, basemap: 'quiet' });
p.id = 'p_postcodes_to_electorates';
const pid = L.add(p);
const R = (f) => fs.readFileSync(path.join(B, f), 'utf8');
const csv = (t) => { const [h, ...rs] = t.trim().split(/\r?\n/).map((l) => l.split(',')); return rs.map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]]))); };
// the postcode table, as anyone might hold one: a postcode and a count
const poa = csv(R('raw/au_census2021-housing_poa.csv')).filter((r) => /^\d{4}$/.test(r.code));
await L.call(pid, 'add_table', { name: 'Rented homes by postcode, 2021', csv: ['postcode,rented_homes', ...poa.map((r) => `${r.code},${r.rented}`)].join('\n'), source: 'ABS 2021 Census of Population and Housing by Postal Area (POA): occupied private dwellings rented, CC BY 4.0' });
const LAYER = 'Federal electorates, 2021 boundaries';
await L.call(pid, 'use_boundaries', { set: 'au-ced-2021', extent: { view: [112, -44, 154, -10] }, name: LAYER });
const al = await L.call(pid, 'align_areas', { source: 'Rented homes by postcode, 2021', to: 'au-ced-2021', postcode_column: 'postcode', value_columns: ['rented_homes'], ladder: ['L3', 'L4'], weight: 'residential', mode: 'apportion', period: 2021, name: 'Rented homes by electorate', link_to: LAYER });
fs.writeFileSync(path.join(B, 'data/align_answer.json'), JSON.stringify(al, null, 1));
console.log(JSON.stringify(al).slice(0, 900));
// the check: each seat's difference from the ABS's own count, for the two ends of the range
const chk = csv(R('data/seat_check.csv'));
const by = (m) => Object.fromEntries(chk.filter((r) => r.method === m).map((r) => [r.code, r]));
const ra = by('residential_apportion'), pw = by('persons_winner');
const rows = Object.keys(ra).map((k) => ({ key: k, rented_abs: +ra[k].rented_abs, rented_aligned: Math.round(+ra[k].rented_aligned), err_apportion_pct: +ra[k].rented_err_pct, err_winner_pct: +pw[k].rented_err_pct, share_by_fact: +ra[k].share_by_fact, confidence: ra[k].confidence }));
await L.call(pid, 'edit_data_table', { layer: LAYER, add_fields: [{ name: 'rented_abs', type: 'number' }, { name: 'rented_aligned', type: 'number' }, { name: 'err_apportion_pct', type: 'number' }, { name: 'err_winner_pct', type: 'number' }, { name: 'share_by_fact', type: 'number' }, { name: 'confidence', type: 'text' }], rows });
const WIN = 'Given whole: difference by seat';
await L.call(pid, 'use_boundaries', { set: 'au-ced-2021', extent: { view: [112, -44, 154, -10] }, name: WIN });
await L.call(pid, 'edit_data_table', { layer: WIN, add_fields: [{ name: 'err_winner_pct', type: 'number' }, { name: 'confidence', type: 'text' }], rows: rows.map((r) => ({ key: r.key, err_winner_pct: r.err_winner_pct, confidence: r.confidence })) });
// labels for the Map key and tables (the app's field labels)
const LBL = { rented_abs: 'Rented homes, ABS count', rented_aligned: 'Rented homes, Plotlay estimate (shared by homes)', err_apportion_pct: 'Difference from the ABS count, shared by homes, %', err_winner_pct: 'Difference from the ABS count, given whole, %', share_by_fact: 'Share resolved by fact', confidence: 'Confidence' };
for (const dl of L.get(pid).dataLayers) for (const f of dl.fields || []) if (LBL[f.name]) f.label = LBL[f.name];
const BRK = [-10, -5, -1, 1, 5, 10];
await L.call(pid, 'style_data_layer', { layer: LAYER, by: 'err_apportion_pct', method: 'manual', breaks: BRK, palette: 'puor', mid: 0 });
await L.call(pid, 'style_data_layer', { layer: WIN, by: 'err_winner_pct', method: 'manual', breaks: BRK, palette: 'puor', mid: 0 });
const CR = 'Checked against ABS 2021 Census counts by Commonwealth Electoral Division (2021), CC BY 4.0';
const SYD = { view: { center: [-33.84, 151.03], zoom: 9 }, label: 'Sydney' }, MEL = { view: { center: [-37.86, 145.05], zoom: 9 }, label: 'Melbourne' };
const wide = { insets: [{ ...SYD, at: [0.979, 0.04] }, { ...MEL, at: [0.979, 0.83] }] };
const sq = { view: { center: [-37, 137], zoom: 2.7 }, insets: [{ ...SYD, view: { ...SYD.view, zoom: 8.6 }, at: [0.98, 0.3] }, { ...MEL, view: { ...MEL.view, zoom: 8.6 }, at: [0.98, 0.76] }] };
const chart = async (a) => { await L.call(pid, 'make_chart', a); return L.get(pid).charts.at(-1); };
const mA = { source: LAYER, type: 'map', title: 'Shared out: half the seats within 1.3%', subtitle: 'Rented homes by postcode put on the 2021 federal seats, shared by residential mesh blocks; each seat against the ABS&rsquo;s own count'.replace('&rsquo;', '’'), credit: CR, legendTitle: 'Difference from the ABS count, %', map: { noData: 'No data' } };
await chart({ ...mA, size: '16:9', map: { ...wide } });
await chart({ ...mA, size: '1:1', title: 'Shared out: half within 1.3%', subtitle: 'How close each seat comes to the ABS count', map: { ...sq } });
const mW = { ...mA, source: WIN, title: 'Winner takes all: a third of seats off by 5% or more', subtitle: 'The same postcodes, each given whole to the seat holding most of its homes' };
const pw5 = rows.filter((r) => Math.abs(r.err_winner_pct) >= 5).length, pa5 = rows.filter((r) => Math.abs(r.err_apportion_pct) >= 5).length;
console.log('seats off by 5%+: winner', pw5, 'apportion', pa5, 'of', rows.length);
mW.title = `Given whole: ${pw5} seats off by 5% or more`;
await chart({ ...mW, size: '16:9', map: { ...wide } });
await chart({ ...mW, size: '1:1', title: `Given whole: ${pw5} seats 5% out`, subtitle: 'Each postcode to one seat', map: { ...sq } });
// the four ways, nine measures pooled
const runs = JSON.parse(R('data/runs.json')).runs;
const NAMES = { persons_winner: 'Whole by people', residential_winner: 'Whole by homes', persons_apportion: 'Shared by people', residential_apportion: 'Shared by homes' };
await L.call(pid, 'add_table', { name: 'Accuracy of four ways', csv: ['method,median_difference_pct,p90_difference_pct,seats_within_5pct', ...Object.entries(NAMES).map(([k, n]) => { const x = runs[k].per._pooled; return `${n},${x.median_abs_pct},${x.p90_abs_pct},${(x.within_5pct / x.seats * 100).toFixed(1)}`; })].join('\n'), source: 'Nine 2021 Census counts by postcode aligned to the 151 seats of 2021 and checked against the ABS seat counts; persons left out (circular when shared by people)' });
const acc = { source: 'Accuracy of four ways', type: 'bar', x: 'method', y: ['median_difference_pct'], title: 'Shared out, the median seat comes within 1 to 1.4%', subtitle: 'How close the median seat comes to the ABS’s own count, nine Census counts by postcode, 151 seats', highlight: ['Shared by homes', 'Shared by people'], sort: 'asc', format: { decimals: 2, suffix: '%' }, yLabel: 'Median difference from the ABS count', xLabel: 'Median difference from the ABS count', credit: CR };
await chart({ ...acc, size: '16:9' });
await chart({ ...acc, size: '1:1' });
// confidence tracks how close the seats come
const conf = {};
for (const k of ['persons_winner', 'residential_apportion']) for (const c of ['High', 'Medium', 'Low']) {
    const errs = chk.filter((r) => r.method === k && r.confidence === c).flatMap((r) => ['occupied_dwellings', 'rented', 'social_housing', 'flat', 'public_transport', 'worked_at_home', 'bachelor', 'postgraduate', 'unemployed'].map((m) => Math.abs(+r[m + '_err_pct']))).sort((a, b) => a - b);
    conf[`${k}|${c}`] = { n: errs.length / 9, med: errs.length ? +(errs[Math.floor((errs.length - 1) / 2)] + errs[Math.ceil((errs.length - 1) / 2)]).toFixed(2) / 2 : null };
}
fs.writeFileSync(path.join(B, 'data/confidence.json'), JSON.stringify(conf, null, 1));
await L.call(pid, 'add_table', { name: 'Difference by confidence', csv: ['confidence,Whole by people,Shared by homes', ...['High', 'Medium', 'Low'].map((c) => `${c},${conf['persons_winner|' + c].med.toFixed(2)},${conf['residential_apportion|' + c].med.toFixed(2)}`)].join('\n'), source: 'Median difference from the ABS count over nine Census counts, seats grouped by the confidence Plotlay gives them' });
const cb = { source: 'Difference by confidence', type: 'column', x: 'confidence', y: ['Whole by people', 'Shared by homes'], title: 'Low confidence seats are the ones to check', subtitle: 'Median difference from the ABS count by the confidence Plotlay gives each seat, two ways of aligning', format: { decimals: 1, suffix: '%' }, yLabel: 'Median difference from the ABS count', credit: CR, sort: 'none', yMax: 8 };
await chart({ ...cb, size: '16:9' });
await chart({ ...cb, size: '1:1' });
const q = L.get(pid); q.view = { center: [-28, 134], zoom: 4 };
const w = q.dataLayers.find((d) => d.name === WIN); q.layers.find((l) => l.id === w.layerId).visible = false;
console.log(JSON.stringify(conf));
console.log(L.saveTemplate(pid, 'postcodes-to-electorates'));
