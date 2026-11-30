#!/usr/bin/env node
// Train the Splat Yourself 3D scene once and save the blobs the page opens with.
// Same code the page's "Train from scratch" button runs; fixed seed, so the output is reproducible.
//   node execution/build_splat3d.mjs
import { writeFileSync } from 'node:fs';
import { createFit3D, step3D, render } from '../experiments/splat-yourself/splat3d.mjs';
import { trainingCameras, heldOutCamera, photograph, PAPER } from '../experiments/splat-yourself/scene3d.mjs';
import { mse, psnr } from '../experiments/splat-yourself/splat-core.mjs';
import { SCENE3D } from '../experiments/splat-yourself/scene3d-config.mjs';

const { size, blobs, steps, seed } = SCENE3D;
const cams = trainingCameras(size, size);
const photos = cams.map((c) => photograph(c, 2));
const held = heldOutCamera(size, size);
const truth = photograph(held, 2).rgb;
const fit = createFit3D(photos, cams, PAPER, blobs, { steps, seed });
const started = performance.now();
for (let s = 0; s < steps; s++) step3D(fit);
const score = psnr(mse(render(fit.p, fit.n, held, PAPER).color, truth));
const out = new URL('../experiments/splat-yourself/scene3d-splats.bin', import.meta.url);
writeFileSync(out, Buffer.from(fit.p.buffer));
console.log(`Trained ${blobs} blobs for ${steps} steps in ${((performance.now() - started) / 1000).toFixed(1)} s; held-out view ${score.toFixed(2)} dB -> ${out.pathname}`);
