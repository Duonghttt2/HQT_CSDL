'use strict';

function metric(value, label, symbol, href) {
  return h(href ? 'a' : 'div', { href }, h('span', null, icon(symbol)), h('div', null, label, h('strong', null, value)));
}

function renderDashboard(route, data) {
  const { classes, enrollments, schedules } = data;
  const staff = state.user.role === 'daotao';
  const metrics = h('div', { class: 'metrics' },
    metric(staff ? data.students.length : new Set(enrollments.map(r => r.MaSinhVien)).size,
      'Sinh viên', 'people', staff ? '#/students' : '#/my-students'),
    metric(enrollments.length, 'Lượt ghi danh', 'journal-check', staff ? '#/reports' : '#/my-students'),
    metric(classes.length, 'Lớp học phần', 'journal-bookmark', '#/classes'),
    staff ? metric(data.teachers.length, 'Giảng viên', 'person-badge', '#/catalog')
      : metric(schedules.length, 'Lịch giảng dạy', 'book', '#/schedule'));
  const bars = classes.slice().sort((a, b) => b.SiSo - a.SiSo).slice(0, 5).map(c =>
    h('div', null, h('span', null, classLink(c), h('small', null, c.MaHocKy)),
      h('progress', { value: c.SiSo, max: c.SiSoToiDa, 'aria-label': 'Sĩ số ' + c.MaLopHocPhan }),
      h('b', null, c.SiSo)));
  const open = classes.filter(c => c.TrangThai === 'dang_mo');
  const full = open.filter(c => c.SiSo >= c.SiSoToiDa).length;
  const ring = h('div', { class: 'ring' }, h('div', null, h('strong', null, classes.length), 'Lớp học phần'));
  ring.style.setProperty('--open', 100 * (open.length - full) / (classes.length || 1) + '%');
  ring.style.setProperty('--occupied', 100 * open.length / (classes.length || 1) + '%');
  const legend = h('div', { class: 'legend' },
    h('div', null, 'Còn chỗ', h('b', null, open.length - full)),
    h('div', null, 'Đã đầy', h('b', null, full)),
    h('div', null, 'Đóng ghi danh', h('b', null, classes.length - open.length)));
  return h('div', null, pageHead('Tổng quan',
    staff ? 'Hoạt động đào tạo toàn trường.' : 'Các lớp học phần bạn được phân công.',
    staff ? linkButton('+ Mở lớp học phần', '#/class-new', 'btn primary')
      : linkButton('Xem lịch giảng dạy', '#/schedule', 'btn primary')),
    metrics, h('div', { class: 'charts' },
      h('section', null, h('h2', null, 'Sĩ số theo lớp'),
        h('div', { class: 'bars' }, bars.length ? bars : h('p', null, 'Chưa có lớp học phần.'))),
      h('section', null, h('h2', null, 'Tình trạng ghi danh'), h('div', { class: 'breakdown' }, ring, legend))),
    h('section', null, h('h2', null, 'Lớp học phần', h('a', { href: '#/classes' }, 'Xem tất cả ', icon('arrow-right'))),
      classTable(classes.slice(0, 6))));
}

function renderReports(route, data) {
  const term = termFilter(data.classes);
  const subject = selectBox(data.subjects.map(s => ({ id: s.MaMonHoc, text: s.TenMonHoc })),
    null, { placeholder: 'Tất cả môn học' });
  return h('div', null, pageHead('Báo cáo ghi danh', 'Đối chiếu sĩ số với giới hạn của từng lớp.'),
    filteredView([['Học kỳ', term], ['Môn học', subject]], () => {
      const classes = data.classes.filter(c => (!term.value || c.MaHocKy === term.value) &&
        (!subject.value || c.MaMonHoc === subject.value));
      const below = c => c.SiSo < c.SiSoToiThieu && c.TrangThai === 'dang_mo';
      return h('div', null, h('div', { class: 'summary' },
        h('span', null, 'Lớp học phần', h('b', null, classes.length)),
        h('span', null, 'Lượt ghi danh', h('b', null, classes.reduce((sum, c) => sum + c.SiSo, 0))),
        h('span', null, 'Lớp mở dưới mức tối thiểu', h('b', null, classes.filter(below).length))),
      table(['Lớp', 'Học kỳ', 'Môn học', 'Trạng thái', 'Tối thiểu', 'Sĩ số', 'Tối đa', 'Chờ'],
        classes.map(c => [classLink(c), c.MaHocKy, c.TenMonHoc, CLASS_STATES[c.TrangThai], c.SiSoToiThieu,
          below(c) ? h('span', { class: 'badge muted' }, c.SiSo) : c.SiSo,
          c.SiSoToiDa, waitingFor(data, classId(c)).length])));
    }));
}

function renderHistory(route, { history, students }) {
  const actions = { ghi_danh: 'Ghi danh', go: 'Gỡ', chuyen: 'Chuyển lớp', cho: 'Thêm vào danh sách chờ', huy_cho: 'Hủy chờ' };
  const names = new Map(students.map(s => [s.MaSinhVien, s.HoTen]));
  const term = termFilter(history);
  const action = selectBox(Object.entries(actions).map(([id, text]) => ({ id, text })), null, { placeholder: 'Tất cả thao tác' });
  const search = textInput({ placeholder: 'Mã lớp, mã SV hoặc họ tên' });
  return h('div', null, pageHead('Lịch sử ghi danh', 'Theo dõi thay đổi danh sách sinh viên và danh sách chờ.'),
    filteredView([['Học kỳ', term], ['Thao tác', action], ['Tìm kiếm', search]], () =>
      table(['Thời gian', 'Sinh viên', 'Học kỳ', 'Thao tác', 'Lớp cũ', 'Lớp mới', 'Tài khoản', 'Lý do'],
        history.filter(r => (!term.value || term.value === r.MaHocKy) && (!action.value || action.value === r.HanhDong) &&
          [r.MaSinhVien, names.get(r.MaSinhVien), r.MaLopCu, r.MaLopMoi].join(' ').toLowerCase().includes(search.value.trim().toLowerCase()))
          .map(r => [timestamp(r.ThoiGian), [r.MaSinhVien, h('small', null, names.get(r.MaSinhVien))],
            r.MaHocKy, actions[r.HanhDong], r.MaLopCu, r.MaLopMoi, r.MaTaiKhoan, r.LyDo]))));
}
