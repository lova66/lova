import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const worker=readFileSync(new URL("../photoreal-render-worker.mjs",import.meta.url),"utf8");
test("Render worker imports the path tracer and transfers pixel buffers",()=>{assert.match(worker,/photoreal-path-tracer\.mjs/);assert.match(worker,/addEventListener\("message"/);assert.match(worker,/postMessage/);assert.match(worker,/result\.pixels\.buffer/);assert.match(worker,/\[result\.pixels\.buffer\]/)});
test("Render worker returns structured errors instead of failing silently",()=>{assert.match(worker,/catch\(error\)/);assert.match(worker,/ok:false/);assert.match(worker,/error\?\.message/)});

test("Worker reconstructs transferred panorama data before rendering",()=>{assert.match(worker,/options\.environmentMap\?\.pixels instanceof ArrayBuffer/);assert.match(worker,/new Uint8ClampedArray\(options\.environmentMap\.pixels\)/)});
