'use strict';

async function renderCatalog() {
  const { majors, courses, terms } = await api('/api/catalog');

  function table(headers, rows, empty) {
    return h('div', { class: 'table-wrap' }, h('table', null,
      h('thead', null, h('tr', null, headers.map(label => h('th', null, label)))),
      h('tbody', null, rows.length ? rows : emptyRow(headers.length, empty))));
  }

  return h('div', null,
    pageHead('Danh mục đào tạo', 'Tra cứu ngành, môn học và lịch học kỳ toàn trường.'),
    h('section', null, h('h2', null, 'Ngành đào tạo'),
      table(['Ngành', 'Khoa quản lý'],
        majors.map(m => h('tr', null, h('td', null, m.text), h('td', null, m.khoa))),
        'Chưa có ngành đào tạo.')),
    h('section', { class: 'term-list' }, h('h2', null, 'Môn học'),
      table(['Mã môn', 'Tên môn học', 'Số tín chỉ', 'Khoa phụ trách'],
        courses.map(c => h('tr', null, h('td', null, c.ma), h('td', null, c.ten),
          h('td', null, c.tinChi), h('td', null, c.khoa || 'Chưa phân công'))),
        'Chưa có môn học.')),
    h('section', { class: 'term-list' }, h('h2', null, 'Lịch học kỳ toàn trường'),
      table(['Học kỳ', 'Ngày bắt đầu', 'Ngày kết thúc', 'Hạn nhập điểm'],
        terms.map(t => h('tr', null, h('td', null, t.hocKy), h('td', null, fmtDate(t.ngayBatDau)),
          h('td', null, fmtDate(t.ngayKetThuc)), h('td', null, t.hanNhapDiem ? fmtDate(t.hanNhapDiem) : 'Chưa ấn định'))),
        'Chưa có lịch học kỳ.')));
}
