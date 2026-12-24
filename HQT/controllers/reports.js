'use strict';

const reports = require('../models/reports');
const classes = require('../models/classes');
const { HttpError, academic, optionalCode, sectionKey, gradeLabel, termLabel, formatClass } = require('./common');

module.exports = function registerReports(app) {
  app.get('/api/dashboard', academic, async (req, res) => {
    const sections = await classes.list(req.queryDb);
    const { stats, majors } = await reports.dashboard(req.queryDb, req.user.role === 'daotao');
    res.json({ classes: sections.map(formatClass), stats: { ...stats, classes: sections.length }, majors });
  });

  app.get('/api/reports', academic, async (req, res) => {
    const filters = {
      term: optionalCode(req.query.term), section: req.query.section ? sectionKey(req.query.section) : null, student: optionalCode(req.query.student),
    };
    const { rows, summary, terms, sections, students } = await reports.report(req.queryDb, filters, req.user.role === 'daotao');
    if (filters.section && !sections.some(s => s.id === filters.section)) throw new HttpError(403, 'Bạn không có quyền xem lớp học phần này.');
    if (filters.student && !students.some(s => s.id === filters.student)) throw new HttpError(403, 'Bạn không có quyền xem sinh viên này.');
    const { passed, failed, pending, average } = summary;
    res.json({
      rows: rows.map(r => ({
        maSinhVien: r.MaSinhVien, hoTen: r.HoTen, nganh: r.Nganh, lopHocPhan: r.MaLopHocPhan,
        monHoc: r.MonHoc, hocKy: termLabel(r), quaTrinh: r.DiemQuaTrinh, thi: r.DiemThi,
        tongKet: r.TongKet, ketQua: r.XepLoai ?? gradeLabel(r.TongKet),
      })),
      summary: { passed, failed, pending, average },
      filters: { ...filters, sections, students, terms: terms.map(row => ({ id: row.id, text: termLabel(row) })) },
    });
  });
};
