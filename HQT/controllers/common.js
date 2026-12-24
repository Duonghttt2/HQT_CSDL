'use strict';

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const bad = message => new HttpError(400, message);
const text = value => typeof value === 'string' ? value.trim() : '';

function positiveInt(value, message = 'Mã không hợp lệ.') {
  const raw = typeof value === 'number' ? String(value) : text(value);
  if (!/^\d{1,10}$/.test(raw) || Number(raw) < 1 || Number(raw) > 2147483647) throw bad(message);
  return Number(raw);
}

function parseCode(value, message = 'Mã không hợp lệ.') {
  const raw = text(value);
  if (!/^[A-Za-z0-9._-]{1,20}$/.test(raw) || raw === '.' || raw === '..') throw bad(message);
  return raw;
}

function sectionKey(value) {
  const raw = text(value);
  if (!/^\d{4}-HK[123]~[A-Za-z0-9._-]{1,20}$/i.test(raw)) throw bad('Mã học kỳ hoặc lớp không hợp lệ.');
  return raw;
}

function optionalCode(value) {
  return value == null || value === '' ? null : parseCode(value);
}

function code(value, label) {
  return parseCode(value, `${label} gồm 1–20 chữ, số, dấu chấm, gạch dưới hoặc gạch ngang.`).toUpperCase();
}

function person(body) {
  const hoTen = text(body.hoTen);
  const email = text(body.email);
  if (!hoTen || hoTen.length > 120) throw bad('Họ tên từ 1–120 ký tự.');
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw bad('Email không hợp lệ.');
  return { hoTen, email };
}

function allow(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) throw new HttpError(403, 'Bạn không có quyền truy cập chức năng này.');
    next();
  };
}

const staff = allow('daotao');
const teacher = allow('giangvien');
const academic = allow('daotao', 'giangvien');
const termLabel = row => `Học kỳ ${row.SoHocKy} · ${row.NamBatDau}–${row.NamBatDau + 1}`;
const gradeLabel = score => score === null ? 'chuaDu' : score < 5 ? 'chuaDat' : 'dat';

function formatClass(row) {
  const { NamBatDau, SoHocKy, ...cls } = row;
  return { ...cls, hocKy: termLabel(row) };
}

module.exports = { HttpError, bad, text, positiveInt, sectionKey, parseCode, optionalCode, code, person, allow, staff, teacher, academic, termLabel, gradeLabel, formatClass };
