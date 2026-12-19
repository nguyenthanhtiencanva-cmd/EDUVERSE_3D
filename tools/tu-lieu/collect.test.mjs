import {test} from 'node:test';
import assert from 'node:assert/strict';
import {asset,extract,locate} from './extract.mjs';
import {sources,pages} from './fetch.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {docs} from './fetch.mjs';
const page='https://baoquangninh.vn/tin.html';

test('phân loại địa điểm bằng chú thích, tránh nhầm địa đầu Đông Bắc',()=>{
  assert.equal(locate('Bãi Bến Hèn – Vĩnh Trung'),'hen');
  assert.equal(locate('Hải đăng ở địa đầu Đông Bắc'),'light');
  assert.equal(locate('Bãi Đầu Đông - đảo Vĩnh Thực'),'dong');
  assert.equal(locate('Bến Hèn và Đầu Đông'),'island');
  assert.equal(locate('Cảng Vạn Gia'),'port');
  assert.equal(locate('Quang cảnh đảo'),'island');
});
test('chỉ lấy tệp trong bài từ máy chủ công khai đã chọn',()=>{
  for(const r of ['http://dbnd.1cdn.vn/anh.jpg','https://dbnd.1cdn.vn.fake/anh.jpg','data:image/jpeg;base64,AA','https://127.0.0.1/a.mp4','https://dbnd.1cdn.vn/logo.svg','https://vansudia.net/a.gif.mp4'])assert.equal(asset(r,page),null);
});
test('chọn ảnh gốc, bỏ menu, không gán tên bài cho ảnh thiếu chú thích',()=>{
  const h='<title>Bãi Bến Hèn</title><img src="https://dbnd.1cdn.vn/logo.jpg"><article class="entry"><figure><img src="a" data-original="https://dbnd.1cdn.vn/photo.jpg"><figcaption>Đầu Đông</figcaption></figure><img src="https://dbnd.1cdn.vn/b.jpg"></article>';
  assert.deepEqual(extract(h,page).map(r=>r.place),['dong','island']);
});
test('nhận phim MP4 trực tiếp, không tải iframe hay đếm hai lần',()=>{
  const h='<title>Vĩnh Thực</title><iframe src="https://www.youtube.com/watch?v=d_yrkxtkae8"></iframe><video><source src="https://vansudia.net/film.mp4"><source src="https://vansudia.net/film.mp4"></video>';
  const rows=extract(h,page);
  assert.equal(rows.length,1);
  assert.equal(rows[0].kind,'video');
});
test('tệp Commons đã lưu khớp mã nguồn trong CSV',()=>{
  const local=sources.filter(r=>r[8]);
  assert.ok(local.length>=6);
  for(const r of local)assert.equal(createHash('sha1').update(readFileSync(resolve(docs,r[7]))).digest('hex'),r[8]);
  assert.equal(pages.length,new Set(pages).size);
});
