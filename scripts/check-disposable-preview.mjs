// Regress the bug where an observer waited for display:none canvases.
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const { outputFiles } = await build({
  entryPoints: ['src/disposablePreviews.ts'], bundle: true, write: false, format: 'esm',
  plugins: [{name: 'mock-renderer', setup(build) {
    build.onResolve({filter: /utils\/canvasRenderer$/}, () => ({path: 'renderer', namespace: 'test'}));
    build.onLoad({filter: /.*/, namespace: 'test'}, () => ({contents:
      'export async function renderPolaroidToCanvas(card, width, ratio, photoOnly) { globalThis.rendered.push({card,width,ratio,photoOnly}); return {width,height:width}; }'
    }));
  }}]
});
const presets = ['disposable-daylight','disposable-daylight','disposable-night','disposable-expired'];
const statuses = presets.map(() => ({textContent: '', hidden: false}));
const canvases = presets.map((preset,i) => ({
  dataset: {preset, photo: '/samples/photo-0.webp'}, width:480, height:480, hidden:true,
  parentElement: {querySelector: () => statuses[i]},
  getContext: () => ({drawImage: () => {}})
}));
globalThis.rendered = [];
globalThis.document = {querySelectorAll: () => canvases};
globalThis.IntersectionObserver = class { observe() { throw new Error('Do not observe hidden canvases'); } };
globalThis.window = {IntersectionObserver: globalThis.IntersectionObserver};

await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
await new Promise(resolve => setTimeout(resolve,0));
assert.equal(rendered.length, 4);
assert.ok(rendered.every(x => x.photoOnly && x.ratio === 1));
assert.ok(canvases.every(c => !c.hidden));
assert.ok(statuses.every(s => s.hidden));
console.log('PASS all four hidden preview canvases render without an intersection observer');
