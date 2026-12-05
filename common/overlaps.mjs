// Population-weighted overlaps between consecutive boundary sets, with Plotlay's own engine (src/core/correspond.js,
// the code behind compare_boundaries and the precomputed pairs on R2; this follows scripts/boundaries/correspond.mjs):
// people counted where they live, 2021 Census persons by SA1 (Australia) and ACS 2020-2024 persons by tract (US), each
// area counted at its inside point. Federal seats 2011 to 2024; congressional districts 113th to 119th in NC and PA.
//   node overlaps.mjs <plotlay repo> <src dir> <out dir>
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const [PL, SRC, OUT] = process.argv.slice(2);
const imp = (f) => import(pathToFileURL(path.join(PL, f)).href);
const { readFgb } = await imp('src/io/fgb.js');
const { featurePoint } = await imp('src/core/boundaries.js');
const { areasOfFeatures, correspondence, corrToCsv, sinusoidal } = await imp('src/core/correspond.js');
const pc = createRequire(path.join(PL, 'package.json'))('polygon-clipping');
const read = (f, keep = null) => readFgb(new Uint8Array(fs.readFileSync(path.join(SRC, f))), { limit: 1e7 }).features.filter((x) => !keep || keep(x));
function weightsOf(fgbs, csv) {
    const n = new Map();
    const lines = fs.readFileSync(path.join(SRC, csv), 'utf8').trim().split('\n'), head = lines[0].split(','), ci = head.indexOf('code'), pi = head.indexOf('persons');
    for (const l of lines.slice(1)) { const v = l.split(','); const x = Number(v[pi]); if (x > 0) n.set(v[ci], x); }
    const w = [];
    for (const f of fgbs.flatMap((g) => read(g))) { const k = String(f.properties?.code ?? ''), x = n.get(k), pt = x && featurePoint(f.geometry); if (pt) w.push({ pt: sinusoidal(pt), n: x }); }
    return w;
}
fs.mkdirSync(OUT, { recursive: true });
const run = (tag, sets, keep, w, wsrc) => {
    const A = sets.map((s) => areasOfFeatures(read(s.file, keep)));
    for (let i = 0; i + 1 < sets.length; i++) {
        const t = Date.now();
        const r = correspondence(A[i], A[i + 1], { pc, weights: w, weightSource: wsrc });
        const f = `${tag}_${sets[i].id}__${sets[i + 1].id}.csv`;
        fs.writeFileSync(path.join(OUT, f), corrToCsv(r.rows));
        console.log(f, r.rows.length, 'rows', Math.round(r.weights_outside || 0), 'outside', ((Date.now() - t) / 1000).toFixed(0) + ' s');
    }
};
const which = process.argv[5] || 'all';
if (which === 'all' || which === 'au') {
    const w = weightsOf(['au/asgs3/sa1.fgb'], 'au/census2021/sa1.csv');
    console.log('AU weights', w.length);
    run('au', [2011, 2016, 2018, 2021, 2024].map((y) => ({ id: `ced${y}`, file: `au/ced/${y}.fgb` })), null, w, '2021 Census persons by SA1, ABS, each SA1 counted at its middle');
}
if (which === 'all' || which === 'us') {
    const w = weightsOf(['us/cb2025/tract/NC.fgb', 'us/cb2025/tract/PA.fgb', 'us/cb2025/tract/TX.fgb'], 'us/acs2024/tract.csv');
    console.log('US weights', w.length);
    for (const [st, fips] of [['nc', '37'], ['pa', '42'], ['tx', '48']]) run(`us-${st}`, [113, 114, 115, 116, 118, 119].map((c) => ({ id: `cd${c}`, file: `us/cd/${c}.fgb` })), (f) => String(f.properties.code).startsWith(fips), w, 'ACS 2020-2024 persons by census tract, U.S. Census Bureau, each tract counted at its middle');
}
