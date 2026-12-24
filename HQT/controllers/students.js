'use strict';

const students = require('../models/students');
const { HttpError, bad, text, parseCode, optionalCode, sectionKey, code, person, staff, teacher } = require('./common');

function keyword(req) {
  const q = text(req.query.q);
  if (q.length > 100) throw bad('Từ khóa tìm kiếm quá dài.');
  return q;
}

function birthDate(value) {
  const iso = text(value);
  const date = new Date(iso + 'T00:00:00Z');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || !(date.getTime() >= Date.UTC(1900, 0, 1)) ||
      date.toISOString().slice(0, 10) !== iso || new Date(iso + 'T00:00:00') >= today) {
    throw bad('Ngày sinh phải hợp lệ, từ năm 1900 và trước hôm nay.');
  }
  return iso;
}

async function save(req, res) {
  const body = req.body ?? {};
  const id = req.params.id ? parseCode(req.params.id) : null;
  const trangThaiHocTap = body.trangThaiHocTap ?? (typeof body.dangHoc === 'boolean'
    ? (body.dangHoc ? 'dang_hoc' : 'ngung_hoc') : null);
  if (!['dang_hoc', 'bao_luu', 'thoi_hoc', 'tot_nghiep', 'ngung_hoc'].includes(trangThaiHocTap)) {
    throw bad('Trạng thái học tập không hợp lệ.');
  }
  const savedId = await students.save(req.queryDb, {
    id, ma: code(body.maSinhVien, 'Mã sinh viên'), ...person(body), ngaySinh: birthDate(body.ngaySinh),
    maNganh: parseCode(body.maNganh, 'Hãy chọn ngành.'), trangThaiHocTap,
  });
  if (!savedId) throw new HttpError(404, 'Không tìm thấy sinh viên.');
  res.status(id ? 200 : 201).json({ ok: true, id: savedId });
}

module.exports = function registerStudents(app) {
  app.get('/api/majors', staff, async (req, res) => res.json({ rows: await students.majors(req.queryDb) }));
  app.get('/api/students', staff, async (req, res) => {
    const rows = await students.find(req.queryDb, { q: keyword(req), major: optionalCode(req.query.major) });
    res.json({ rows, majors: await students.majors(req.queryDb) });
  });
  app.get('/api/students/:id', staff, async (req, res) => {
    const [student] = await students.find(req.queryDb, { id: parseCode(req.params.id) });
    if (!student) throw new HttpError(404, 'Không tìm thấy sinh viên.');
    res.json({ student });
  });
  app.post('/api/students', staff, save);
  app.put('/api/students/:id', staff, save);
  app.get('/api/my-students', teacher, async (req, res) => {
    const section = req.query.section ? sectionKey(req.query.section) : null;
    const q = keyword(req);
    const { classes, rows } = await students.mine(req.queryDb, section, q);
    if (section && !classes.some(c => c.id === section)) throw new HttpError(403, 'Bạn không phụ trách lớp này.');
    res.json({ classes, rows, section, q });
  });
};
