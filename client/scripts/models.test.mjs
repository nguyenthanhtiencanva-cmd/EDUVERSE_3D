import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { glbInfo } from './lib/glb-info.mjs';

test('Kiểm kê nhận ra GLB trùng nội dung và giữ nguyên tệp gốc', () => {
  const file = 'src/assets/models/cay_tre.glb';
  const output = execFileSync(process.execPath, ['scripts/check-models.mjs', '--json', file], {
    cwd: new URL('../', import.meta.url), encoding: 'utf8',
  });
  const { inventory, catalog, candidates } = JSON.parse(output);
  const tree = catalog.find((asset) => asset.id === 'cay_tre');
  assert.equal(candidates[0].duplicate, tree.web.file);
  assert.equal(candidates[0].sha256, tree.web.sha256);
  assert.notEqual(tree.web.sha256, tree.original.sha256);
  assert.deepEqual(inventory.find((entry) => entry.file === tree.web.file), tree.web);
});

test('Kiểm kê từ chối tệp sai định dạng ngay khi đọc đầu GLB', () => {
  assert.throws(() => glbInfo(new URL('../package.json', import.meta.url)), /Sai đầu tệp/);
});
