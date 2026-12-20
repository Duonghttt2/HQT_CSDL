'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { hashPassword, verifyPassword, parseScore } = require('../db');

test('băm và kiểm tra mật khẩu bằng scrypt', () => {
  const hash = hashPassword('MatKhau123');
  assert.match(hash, /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
  assert.equal(verifyPassword('MatKhau123', hash), true);
  assert.equal(verifyPassword('MatKhau124', hash), false);
  assert.notEqual(hashPassword('MatKhau123'), hash);
  for (const bad of ['', null, undefined, 'scrypt$abc$def', 'plaintext']) {
    assert.equal(verifyPassword('MatKhau123', bad), false);
  }
});

test('chuẩn hóa và kiểm tra điểm 0..10', () => {
  assert.deepEqual(parseScore(null), { ok: true, value: null });
  assert.deepEqual(parseScore(''), { ok: true, value: null });
  assert.deepEqual(parseScore('  '), { ok: true, value: null });
  assert.deepEqual(parseScore('8'), { ok: true, value: 8 });
  assert.deepEqual(parseScore('8,5'), { ok: true, value: 8.5 });
  assert.deepEqual(parseScore(' 6.75 '), { ok: true, value: 6.75 });
  assert.deepEqual(parseScore('0'), { ok: true, value: 0 });
  assert.deepEqual(parseScore('10'), { ok: true, value: 10 });
  for (const bad of ['10.01', '10,5', '-1', '11', 'abc', '7.123', '8.', '.5', '1e1', '7 5', [7], {}]) {
    assert.equal(parseScore(bad).ok, false, `phải từ chối "${bad}"`);
  }
});

