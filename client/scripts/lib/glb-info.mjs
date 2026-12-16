import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

// Kiểm tra nhanh GLB nhúng dữ liệu. Không giải mã texture hoặc tự chạy bộ nén.
export function glbInfo(file) {
  const bytes = readFileSync(file);
  const fail = (reason) => { throw new Error(file + ' — ' + reason); };
  if (bytes.length < 20 || bytes.toString('ascii', 0, 4) !== 'glTF' ||
      bytes.readUInt32LE(4) !== 2 || bytes.readUInt32LE(8) !== bytes.length ||
      bytes.toString('ascii', 16, 20) !== 'JSON') fail('Sai đầu tệp hoặc độ dài GLB 2.0');
  const end = 20 + bytes.readUInt32LE(12);
  if (end + 8 > bytes.length || bytes.toString('ascii', end + 4, end + 8) !== 'BIN\0' ||
      end + 8 + bytes.readUInt32LE(end) !== bytes.length) fail('Thiếu hoặc sai kích thước khối BIN');
  const doc = JSON.parse(bytes.subarray(20, end));
  if (doc.asset?.version !== '2.0' || !doc.meshes?.length || !doc.nodes?.length) fail('Thiếu mô hình glTF 2.0');
  if ([...(doc.images ?? []), ...(doc.buffers ?? [])].some((v) => v.uri && !v.uri.startsWith('data:'))) {
    fail('Tệp cần dữ liệu ngoài GLB');
  }

  // Tính mỗi lần mesh được dùng bởi một node, kể cả khi nhiều node dùng chung mesh.
  const counts = doc.meshes.map((mesh) => mesh.primitives.reduce((sum, p) => {
    const n = doc.accessors[p.indices ?? p.attributes.POSITION]?.count;
    if (!Number.isInteger(n) || n < 1) fail('Thiếu dữ liệu đỉnh');
    const mode = p.mode ?? 4;
    return sum + (mode === 4 ? n / 3 : mode === 5 || mode === 6 ? n - 2 : 0);
  }, 0));
  const triangles = doc.nodes.reduce((n, node) => n + (node.mesh == null ? 0 : counts[node.mesh]), 0);
  if (!Number.isInteger(triangles) || triangles <= 0) fail('Số tam giác không hợp lệ');
  return {
    sha256: createHash('sha256').update(bytes).digest('hex'),
    bytes: bytes.length, triangles,
    materials: doc.materials?.length ?? 0,
    animations: (doc.animations || []).map((a) => a.name),
  };
}
