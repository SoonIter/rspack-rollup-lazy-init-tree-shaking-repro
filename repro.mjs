import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { gzipSync } from 'node:zlib';
import { rspack, rspackVersion } from '@rspack/core';
import { rollup, VERSION as rollupVersion } from 'rollup';

const context = fileURLToPath(new URL('.', import.meta.url));
const outputPath = fileURLToPath(new URL('./dist/', import.meta.url));
const entry = fileURLToPath(new URL('./input.js', import.meta.url));
await mkdir(outputPath, { recursive: true });

const compiler = rspack({
  context,
  entry,
  mode: 'production',
  devtool: false,
  output: { path: outputPath, filename: 'rspack.js' },
});
try {
  const stats = await new Promise((resolve, reject) => {
    compiler.run((error, result) => (error ? reject(error) : resolve(result)));
  });
  assert.ok(!stats.hasErrors(), stats.toString({ all: false, errors: true }));
} finally {
  await new Promise((resolve, reject) => {
    compiler.close((error) => (error ? reject(error) : resolve()));
  });
}

async function buildRollup(filename, treeshake) {
  const bundle = await rollup({ input: entry, treeshake });
  try {
    const { output } = await bundle.generate({ format: 'es' });
    await writeFile(new URL(`./dist/${filename}`, import.meta.url), output[0].code);
  } finally {
    await bundle.close();
  }
}

await buildRollup('rollup.js', true);
await buildRollup('rollup-no-treeshake.js', false);

const results = [];
for (const [builder, filename] of [
  [`Rspack ${rspackVersion} (production)`, 'rspack.js'],
  [`Rollup ${rollupVersion} (no minifier)`, 'rollup.js'],
  [`Rollup ${rollupVersion} (treeshake: false)`, 'rollup-no-treeshake.js'],
]) {
  const bundle = await readFile(new URL(`./dist/${filename}`, import.meta.url));
  const logs = [];
  runInNewContext(bundle.toString(), { console: { log: (...args) => logs.push(args) } });
  assert.deepEqual(logs, [['online']], `${filename} should only print "online"`);
  results.push({
    builder,
    bytes: bundle.length,
    gzip: gzipSync(bundle).length,
    offlinePayload: bundle.includes('OFFLINE_PAYLOAD'),
  });
}
console.table(results);
