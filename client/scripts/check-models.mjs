import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, relative } from 'node:path';
import catalog from '../../assets/3dlabtools.json' with { type: 'json' };
import { glbInfo } from './lib/glb-info.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const models = resolve(root, 'client/src/assets/models');
const known = new Map();
const inventory = [];
const json = process.argv.includes('--json');
const report = (message) => { if (!json) console.log(message); };
function register(file, meta) {
  const duplicate = known.get(meta.sha256);
  assert.ok(!duplicate || duplicate === file, 'Tệp trùng nội dung: ' + file + ' và ' + duplicate);
  known.set(meta.sha256, file);
}

const names = new Set(readdirSync(models).filter((file) => file.endsWith('.glb')));
for (const module of ['models.js', 'GeoRoads.jsx']) {
  const code = readFileSync(resolve(root, 'client/src/world', module), 'utf8');
  for (const [, file] of code.matchAll(/assets\/models\/([^'"/]+\.glb)\?url/g)) {
    assert.ok(names.has(file), module + ' thiếu ' + file);
  }
}
for (const name of [...names].sort()) {
  const file = resolve(models, name);
  const info = glbInfo(file);
  const path = relative(root, file);
  register(path, info);
  inventory.push({ file: path, ...info });
}
assert.ok(inventory.length > 0);
report(inventory.length + ' GLB web · ' + (inventory.reduce((n, i) => n + i.bytes, 0) / 1048576).toFixed(2) + ' MiB');
const ids = new Set();
for (const asset of catalog) {
  assert.ok(asset.id && !ids.has(asset.id), 'Mã mô hình trùng hoặc trống');
  ids.add(asset.id);
  assert.ok(asset.scene && asset.license && /^https:\/\/3dlabtools\.com\/resources\//.test(asset.url));
  assert.ok(readFileSync(resolve(root, asset.licenseRecord), 'utf8').includes(asset.url), asset.id + ' chưa có hồ sơ nguồn');
  assert.equal(asset.web.file, 'client/src/assets/models/' + asset.id + '.glb');
  for (const stage of ['original', 'source', 'web']) {
    const { file, ...recorded } = asset[stage];
    const path = resolve(root, file);
    register(file, recorded);
    if (stage === 'original' && !existsSync(path)) {
      report('Không có bản gốc cục bộ để đối chiếu ' + file);
      continue;
    }
    assert.deepEqual(glbInfo(path), recorded, file + ' khác bảng kê, hãy kiểm tra bản thay đổi');
  }
  report(asset.id + ' · ' + asset.original.triangles + ' → ' + asset.web.triangles + ' tam giác');
}
const candidates = [];
for (const arg of process.argv.slice(2).filter((s) => s !== '--json')) {
  const files = statSync(arg).isDirectory()
    ? readdirSync(arg).filter((f) => /\.glb$/i.test(f)).map((f) => resolve(arg, f)) : [resolve(arg)];
  for (const file of files) {
    const info = glbInfo(file);
    const duplicate = known.get(info.sha256) ?? null;
    candidates.push({ file, ...info, duplicate });
    report(file + ' · ' + info.triangles + ' tam giác · ' + (duplicate ? 'Trùng ' + duplicate : 'Chưa có trong bảng kê'));
    if (!duplicate) known.set(info.sha256, file);
  }
}
if (json) console.log(JSON.stringify({ inventory, catalog, candidates }, null, 2));
