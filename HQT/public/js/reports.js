'use strict';

function metric(value, label, symbol, href) {
  return h(href ? 'a' : 'div', { href }, h('span', null, icon(symbol)), h('div', null, label, h('strong', null, value)));
}

async function renderDashboard() {
  const { stats: s, classes, majors } = await api('/api/dashboard');
  const isStaff = state.user.role === 'daotao';
  const metrics = h('div', { class: 'metrics' },
    metric(s.students, 'Sinh viên', 'people', isStaff ? '#/students' : '#/my-students'),
    isStaff ? metric(s.teachers, 'Giảng viên', 'person-badge') : metric(s.entries, 'Lượt ghi danh', 'journal-check', '#/reports'),
    metric(s.classes, 'Lớp học phần', 'journal-bookmark', '#/classes'),
    isStaff ? metric(s.subjects, 'Môn học', 'book', '#/catalog') : metric(s.graded, 'Đã có điểm', 'book', '#/reports'));
  const bars = majors.map(m => h('div', null, h('span', null, m.name),
    h('progress', { value: m.count, max: majors[0].count, 'aria-hidden': 'true' }), h('b', null, m.count)));
  const ring = h('div', { class: 'ring' }, h('div', null, h('strong', null, s.entries), 'Ghi danh'));
  ring.style.setProperty('--pass', 100 * s.passed / (s.entries || 1) + '%');
  ring.style.setProperty('--graded', 100 * s.graded / (s.entries || 1) + '%');
  const legend = h('div', { class: 'legend' },
    h('div', null, 'Đạt', h('b', null, s.passed)),
    h('div', null, 'Chưa đạt', h('b', null, s.failed)),
    h('div', null, 'Chưa đủ điểm', h('b', null, s.pending)));

  return h('div', null,
    pageHead('Tổng quan', isStaff ? 'Thống kê sinh viên và hoạt động đào tạo toàn trường.' : 'Thống kê các lớp học phần được phân công.',
      isStaff ? h('a', { class: 'btn primary', href: '#/student/new' }, icon('plus-lg'), 'Thêm sinh viên')
        : h('a', { class: 'btn primary', href: '#/classes' }, icon('grid'), 'Chọn lớp')),
    metrics,
    h('div', { class: 'charts' },
      h('section', null, h('h2', null, 'Sinh viên theo ngành'),
        h('div', { class: 'bars' }, bars.length ? bars : h('p', null, 'Chưa có sinh viên.'))),
      h('section', null,
        h('h2', null, 'Kết quả học tập', h('a', { href: '#/reports' }, 'Chi tiết ', icon('arrow-right'))),
        h('div', { class: 'breakdown' }, ring, legend))),
    h('section', null,
      h('h2', null, 'Lớp học phần', h('a', { href: '#/classes' }, 'Xem tất cả ', icon('arrow-right'))),
      classTable(classes.slice(0, 6), isStaff ? 'Chưa có lớp học phần.' : 'Bạn chưa được phân công lớp học phần nào.')));
}

async function renderReports(route) {
  const selected = {
    term: route.query.get('term') || '',
    section: route.query.get('section') || '',
    student: route.query.get('student') || '',
  };
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(selected)) if (value) params.set(key, value);
  const data = await api('/api/reports' + (params.toString() ? '?' + params.toString() : ''));

  const termSelect = selectBox(data.filters.terms, data.filters.term, { placeholder: 'Tất cả học kỳ' });
  const sectionSelect = selectBox(data.filters.sections, data.filters.section, { placeholder: 'Tất cả lớp học phần' });
  const studentSelect = selectBox(data.filters.students, data.filters.student, { placeholder: 'Tất cả sinh viên' });

  const filterForm = h('form', {
    class: 'filters',
    onSubmit: event => {
      event.preventDefault();
      const next = new URLSearchParams();
      if (termSelect.value) next.set('term', termSelect.value);
      if (sectionSelect.value) next.set('section', sectionSelect.value);
      if (studentSelect.value) next.set('student', studentSelect.value);
      goHash('#/reports' + (next.toString() ? '?' + next.toString() : ''));
    },
  },
    field('Học kỳ', termSelect),
    field('Lớp học phần', sectionSelect),
    field('Sinh viên', studentSelect),
    h('button', { class: 'btn primary', type: 'submit' }, 'Lọc'),
    h('a', { class: 'btn', href: '#/reports' }, 'Xóa lọc'));

  const rows = data.rows.length
    ? data.rows.map(row => h('tr', null,
        h('td', null, h('code', null, row.maSinhVien)),
        h('td', null, row.hoTen),
        h('td', { class: 'major' }, row.nganh),
        h('td', null, row.monHoc + ' · ' + row.lopHocPhan),
        h('td', null, row.hocKy),
        h('td', { class: 'num' }, fmtScore(row.quaTrinh)),
        h('td', { class: 'num' }, fmtScore(row.thi)),
        h('td', { class: 'num' }, h('strong', null, fmtScore(row.tongKet))),
        h('td', null, ketQuaBadge(row.ketQua))))
    : emptyRow(9, 'Không có kết quả phù hợp bộ lọc.');

  return h('div', null,
    pageHead('Kết quả học tập', 'Theo dõi điểm quá trình, điểm thi và tổng kết theo lớp học phần, sinh viên hoặc học kỳ.'),
    h('div', { class: 'card' }, filterForm),
    h('div', { class: 'summary' },
      h('span', null, 'Lượt ghi danh ', h('b', null, data.rows.length)),
      h('span', null, 'Đạt ', h('b', null, data.summary.passed)),
      h('span', null, 'Chưa đạt ', h('b', null, data.summary.failed)),
      h('span', null, 'Chưa đủ điểm ', h('b', null, data.summary.pending)),
      h('span', null, 'Điểm trung bình ', h('b', null, fmtScore(data.summary.average)))),
    h('div', { class: 'table-wrap' },
      h('table', null,
        h('thead', null, h('tr', null,
          h('th', null, 'Mã SV'), h('th', null, 'Họ tên'), h('th', null, 'Ngành'),
          h('th', null, 'Lớp học phần'), h('th', null, 'Học kỳ'),
          h('th', { class: 'num' }, 'Quá trình'), h('th', { class: 'num' }, 'Thi'),
          h('th', { class: 'num' }, 'Tổng kết'), h('th', null, 'Kết quả'))),
        h('tbody', null, rows))));
}
