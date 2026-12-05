// Shared set-up for the electorate showcases (Dec 2026): Plotlay's connector (supabase/functions/mcp: boundaries.ts,
// publicdata.ts, analysis.ts) run in Node against in-memory projects, reading the real boundary and public data files on
// R2 (the plotlay-data Worker) and the box indexes from the checkout's assets/boundaries/v1. PNGs by the connector's own
// resvg path with the bundled fonts. Every figure on the pages comes out of these calls or the engine they use.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

export async function setup(REPO) {
    const imp = (f) => import(pathToFileURL(path.join(REPO, f)).href);
    const AN = await imp('supabase/functions/mcp/analysis.ts'), BD = await imp('supabase/functions/mcp/boundaries.ts'), PDc = await imp('supabase/functions/mcp/publicdata.ts');
    const PNG = await imp('supabase/functions/mcp/chartpng.ts'), DL = await imp('supabase/functions/mcp/datalayers.ts');
    const { sturdy } = await imp('src/core/sturdyclip.js');
    const req = createRequire(path.join(REPO, 'package.json'));
    const pc = sturdy(req('polygon-clipping'));
    const WASM = process.env.RESVG_WASM || path.join(path.dirname(new URL(import.meta.url).pathname), 'resvg_index_bg.wasm');
    const fonts = fs.readdirSync(path.join(REPO, 'assets/fonts')).filter((f) => f.endsWith('.ttf')).map((f) => new Uint8Array(fs.readFileSync(path.join(REPO, 'assets/fonts', f))));
    await PNG.useLocal(fs.readFileSync(WASM), fonts);
    const files = new Map(), projects = new Map(), published = [];
    const APP = 'https://app.local';
    const realFetch = globalThis.fetch;
    const fetchx = async (url, init) => {
        if (typeof url === 'string' && url.startsWith(APP + '/')) {
            const f = path.join(REPO, url.slice(APP.length + 1));
            return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response('missing', { status: 404 });
        }
        return realFetch(url, { ...(init || {}), headers: { ...((init && init.headers) || {}), Origin: 'http://localhost:8090' } });
    };
    const ctx = {
        ToolError: Error, appUrl: () => APP, fetch: fetchx, pc,
        png: (svg, w) => PNG.svgToPng(svg, w),
        db: { storage: { from: () => ({
            upload: async (pth, blob) => { files.set(pth, new Uint8Array(await blob.arrayBuffer())); return { error: null }; },
            download: async (pth) => (files.has(pth) ? { data: new Blob([files.get(pth)]), error: null } : { data: null, error: { message: 'missing ' + pth } }),
            remove: async () => ({ error: null }),
        }) } },
        load: async (_u, id) => ({ p: structuredClone(projects.get(id)), version: 1 }),
        edit: async (_u, id, fn) => { const q = structuredClone(projects.get(id)); const out = await fn(q); projects.set(id, q); return out; },
        publish: async (_u, _p, name, bytes, type, meta) => { published.push({ name, bytes, type, meta }); return { file: name, ...meta }; },
    };
    const U = { id: 'me' };
    const B_TOOLS = new Set(BD.BOUNDARY_TOOLS), P_TOOLS = new Set(['list_public_data', 'add_public_data']), D_TOOLS = new Set(DL.DATA_TOOLS);
    const call = async (pid, name, a = {}) => {
        const args = { project: pid, ...a };
        if (B_TOOLS.has(name)) return BD.boundaryCall(ctx, U, name, args);
        if (P_TOOLS.has(name)) return PDc.publicDataCall(ctx, U, name, args);
        if (D_TOOLS.has(name)) return DL.dataLayerCall(ctx, U, name, args);
        return AN.analysisCall(ctx, U, name, args);
    };
    const add = (p) => { projects.set(p.id, p); return p.id; };
    const get = (pid) => projects.get(pid);
    const loadTemplate = (slug) => {
        const dir = path.join(REPO, 'templates', slug), j = JSON.parse(fs.readFileSync(path.join(dir, 'project.json'), 'utf8'));
        for (const [k, f] of Object.entries(j.blobs || {})) files.set(`${j.project.id}/${k}`, new Uint8Array(fs.readFileSync(path.join(dir, f))));
        projects.set(j.project.id, j.project);
        return j.project;
    };
    // the project's blobs (tables, datasets) written beside project.json as templates/<slug>/<key>.txt
    const saveTemplate = (pid, slug) => {
        const p = structuredClone(projects.get(pid)); delete p.cloud;
        const out = path.join(REPO, 'templates', slug); fs.mkdirSync(out, { recursive: true });
        const blobs = {};
        for (const [k, v] of files) if (k.startsWith(pid + '/')) { const key = k.slice(pid.length + 1), fn = key.replace(/[^\w.-]+/g, '_') + (key.endsWith('.txt') ? '' : '.txt'); fs.writeFileSync(path.join(out, fn), v); blobs[key] = fn; }
        fs.writeFileSync(path.join(out, 'project.json'), JSON.stringify({ format: 'map-overlay-project', version: 1, project: p, blobs }));
        return { bytes: fs.statSync(path.join(out, 'project.json')).size, blobs: Object.keys(blobs).length };
    };
    const exportPng = async (pid, chart, scale = 2) => { await call(pid, 'export_chart', { chart, format: 'png', scale }); return published.pop(); };
    const exportSvg = async (pid, chart) => { await call(pid, 'export_chart', { chart, format: 'svg' }); return published.pop(); };
    const core = (f) => imp(`src/core/${f}`);
    return { ctx, call, add, get, files, projects, published, loadTemplate, saveTemplate, exportPng, exportSvg, core, imp };
}
