// A showcase's charts drawn by Plotlay's connector (export_chart: the app's chartSVG and mapChartSVG, PNG through resvg
// with the bundled fonts) from its example project, into <build>/charts/<n>_<type>_<size>.png and .svg, n the chart's
// place in the project. Names: optional list of base names in chart order (e.g. seats seats swing swing ...).
//   node render.mjs <plotlay repo> <build dir> <template slug> [name ...]
import fs from 'node:fs';
import path from 'node:path';
import { setup } from './lib.mjs';
const [PL, B, slug, ...names] = process.argv.slice(2);
const L = await setup(PL);
const p = L.loadTemplate(slug);
const out = path.join(B, 'charts'); fs.mkdirSync(out, { recursive: true });
let i = 0;
for (const ch of p.charts) {
    const base = (names[i] || `${i}_${ch.type}`) + '_' + ch.size.replace(':', 'x'); i++;
    const png = await L.exportPng(p.id, ch.id, 2), svg = await L.exportSvg(p.id, ch.id);
    fs.writeFileSync(path.join(out, base + '.png'), png.bytes); fs.writeFileSync(path.join(out, base + '.svg'), svg.bytes);
    console.log(base, png.bytes.length, JSON.stringify(png.meta?.notes || ''));
}
