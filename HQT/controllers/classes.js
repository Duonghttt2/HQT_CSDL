'use strict';

const classes = require('../models/classes');
const { parseScore } = require('../db');
const { HttpError, bad, positiveInt, sectionKey, parseCode, optionalCode, code, staff, teacher, academic, termLabel, gradeLabel, formatClass } = require('./common');

async function save(req, res) {
  const body = req.body ?? {};
  const id = req.params.id ? sectionKey(req.params.id) : null;
  if (body.trangThai !== undefined && !['dang_mo', 'da_khoa', 'ket_thuc', 'da_huy'].includes(body.trangThai)) {
    throw bad('Trạng thái lớp học phần không hợp lệ.');
  }
  const savedId = await classes.save(req.queryDb, {
    id, trangThai: body.trangThai ?? null, ma: code(body.ma, 'Mã lớp'), mon: parseCode(body.maMonHoc, 'Hãy chọn môn học.'),
    ky: parseCode(body.maHocKy, 'Hãy chọn học kỳ.'), gv: parseCode(body.maGiangVien, 'Hãy chọn giảng viên.'),
    sucChua: positiveInt(body.sucChua, 'Sức chứa phải là số nguyên dương.'),
  });
  res.status(id ? 200 : 201).json({ ok: true, id: savedId });
}

module.exports = function registerClasses(app) {
  app.get('/api/classes', academic, async (req, res) => {
    const term = optionalCode(req.query.term);
    const all = (await classes.list(req.queryDb)).map(formatClass);
    const terms = new Map(all.map(row => [row.maHocKy, row.hocKy]));
    res.json({ rows: all.filter(row => !term || row.maHocKy === term), terms: Array.from(terms, ([id, text]) => ({ id, text })) });
  });

  app.get('/api/classes/options', staff, async (req, res) => {
    const { subjects, terms, teachers } = await classes.options(req.queryDb);
    res.json({ subjects, teachers, terms: terms.map(row => ({ id: row.id, text: termLabel(row) })) });
  });

  app.get('/api/classes/:id/history', academic, async (req, res) => {
    const id = sectionKey(req.params.id);
    const [cls] = await classes.list(req.queryDb, id);
    if (!cls) throw new HttpError(403, 'Bạn không có quyền xem lịch sử của lớp này.');
    res.json({ rows: await classes.history(req.queryDb, id) });
  });

  app.get('/api/classes/:id', academic, async (req, res) => {
    const id = sectionKey(req.params.id);
    const canManage = req.user.role === 'daotao';
    const [cls] = await classes.list(req.queryDb, id);
    if (!cls && !canManage) throw new HttpError(403, 'Bạn không phụ trách lớp học phần này.');
    if (!cls) throw new HttpError(404, 'Không tìm thấy lớp học phần.');
    const roster = await classes.roster(req.queryDb, id);
    const canEnroll = canManage && cls.trangThai === 'dang_mo';
    const choices = canEnroll ? await classes.candidates(req.queryDb, cls) : { availableStudents: [], transferClasses: [] };
    res.json({
      class: { ...formatClass(cls), siSo: roster.length }, canManage, canEnroll, canGrade: !canManage && cls.moNhapDiem, ...choices,
      roster: roster.map(row => ({ ...row, ketQua: gradeLabel(row.tongKet) })),
    });
  });
  app.post('/api/classes', staff, save);
  app.put('/api/classes/:id', staff, save);
  app.post('/api/classes/:id/enroll', staff, async (req, res) => {
    await classes.enroll(req.queryDb, sectionKey(req.params.id), parseCode(req.body?.maSinhVien, 'Hãy chọn sinh viên.'));
    res.status(201).json({ ok: true });
  });
  app.delete('/api/classes/:id/enroll/:maSinhVien', staff, async (req, res) => {
    await classes.remove(req.queryDb, sectionKey(req.params.id), parseCode(req.params.maSinhVien));
    res.json({ ok: true });
  });
  app.post('/api/classes/:id/transfer', staff, async (req, res) => {
    const source = sectionKey(req.params.id);
    const target = sectionKey(req.body?.lopMoi);
    if (source.split('~')[0] !== target.split('~')[0]) throw new HttpError(409, 'Hai lớp phải cùng học kỳ.');
    await classes.transfer(req.queryDb, source, parseCode(req.body?.maSinhVien), target.split('~')[1]);
    res.json({ ok: true });
  });
  app.put('/api/classes/:id/grade', teacher, async (req, res) => {
    const body = req.body ?? {};
    const qt = parseScore(body.quaTrinh);
    const thi = parseScore(body.thi);
    if (!qt.ok || !thi.ok) throw bad('Điểm phải từ 0 đến 10, tối đa hai chữ số thập phân.');
    if (qt.value === null && thi.value === null) throw bad('Nhập ít nhất một điểm quá trình hoặc điểm thi.');
    const grade = await classes.grade(req.queryDb, {
      id: sectionKey(req.params.id), maSinhVien: parseCode(body.maSinhVien), qt: qt.value, thi: thi.value,
    });
    res.json({ ok: true, ...grade, ketQua: gradeLabel(grade.tongKet) });
  });
};

