'use strict';

const STUDY_STATES = {
  dang_hoc: 'Đang học', bao_luu: 'Bảo lưu', thoi_hoc: 'Thôi học', tot_nghiep: 'Đã tốt nghiệp', ngung_hoc: 'Ngừng học',
};

function fmtDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = String(iso).slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

async function renderStudents(route) {
  const q = route.query.get('q') || '';
  const major = route.query.get('major') || '';
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (major) params.set('major', major);
  const data = await api('/api/students' + (params.toString() ? '?' + params.toString() : ''));

  const search = textInput({ name: 'q', value: q, placeholder: 'Tìm theo họ tên hoặc mã sinh viên', maxlength: '100' });
  const majorSelect = selectBox(data.majors.map(g => ({ id: g.id, text: g.ma + ' · ' + g.ten })), major || null, { placeholder: 'Tất cả ngành' });

  const filterForm = h('form', {
    class: 'filters',
    onSubmit: event => {
      event.preventDefault();
      const next = new URLSearchParams();
      if (search.value.trim()) next.set('q', search.value.trim());
      if (majorSelect.value) next.set('major', majorSelect.value);
      const query = next.toString();
      goHash('#/students' + (query ? '?' + query : ''));
    },
  },
    field('Tìm kiếm', search),
    field('Ngành', majorSelect),
    h('button', { class: 'btn primary', type: 'submit' }, 'Tìm'),
    h('a', { class: 'btn', href: '#/students' }, 'Xóa lọc'));

  const rows = data.rows.length
    ? data.rows.map(sv => h('tr', null,
        h('td', null, h('code', null, sv.maSinhVien)),
        h('td', null, sv.hoTen),
        h('td', null, sv.email),
        h('td', null, fmtDate(sv.ngaySinh)),
        h('td', { class: 'major' }, sv.nganh),
        h('td', null, h('span', { class: sv.dangHoc ? 'badge ok' : 'badge muted' }, STUDY_STATES[sv.trangThaiHocTap])),
        h('td', { class: 'right' }, linkButton('Sửa', '#/student/' + sv.id, 'btn small'))))
    : emptyRow(7, 'Không tìm thấy sinh viên phù hợp.');

  return h('div', null,
    pageHead('Hồ sơ sinh viên', `Tổng cộng ${data.rows.length} sinh viên. Thêm, cập nhật thông tin và trạng thái học tập.`,
      linkButton('+ Thêm sinh viên', '#/student/new', 'btn primary')),
    h('div', { class: 'card' }, filterForm),
    h('div', { class: 'table-wrap' },
      h('table', null,
        h('thead', null, h('tr', null,
          h('th', null, 'Mã SV'), h('th', null, 'Họ tên'), h('th', null, 'Email'),
          h('th', null, 'Ngày sinh'), h('th', null, 'Ngành'), h('th', null, 'Trạng thái'), h('th', { class: 'right' }, ''))),
        h('tbody', null, rows))));
}

async function renderStudentForm(route) {
  const editing = route.id !== null;
  const [majorsRes, studentRes] = await Promise.all([
    api('/api/majors'),
    editing ? api('/api/students/' + route.id) : Promise.resolve({ student: null }),
  ]);
  const sv = studentRes.student;
  if (editing && !sv) throw new Error('Không tìm thấy sinh viên.');

  const maInput = textInput({ name: 'maSinhVien', value: sv ? sv.maSinhVien : '', placeholder: 'Ví dụ: SV240001', required: true, maxlength: '20' });
  const tenInput = textInput({ name: 'hoTen', value: sv ? sv.hoTen : '', required: true, maxlength: '120' });
  const emailInput = h('input', { type: 'email', name: 'email', value: sv ? sv.email : '', required: true, maxlength: '200' });
  const ngayInput = h('input', { type: 'date', name: 'ngaySinh', value: sv ? sv.ngaySinh : '', required: true });
  const majorSelect = selectBox(majorsRes.rows.map(g => ({ id: g.id, text: g.ma + ' · ' + g.ten })), sv ? sv.nganhId : null, { placeholder: 'Chọn ngành' });
  const statusInput = selectBox(Object.entries(STUDY_STATES).map(([id, text]) => ({ id, text })),
    sv?.trangThaiHocTap ?? 'dang_hoc');
  const submit = h('button', { class: 'btn primary', type: 'submit' }, editing ? 'Lưu thay đổi' : 'Thêm sinh viên');

  const form = h('form', {
    onSubmit: async event => {
      event.preventDefault();
      submit.disabled = true;
      try {
        const body = {
          maSinhVien: maInput.value,
          hoTen: tenInput.value,
          email: emailInput.value,
          ngaySinh: ngayInput.value,
          nganhId: majorSelect.value,
          trangThaiHocTap: statusInput.value,
        };
        if (editing) await api('/api/students/' + route.id, { method: 'PUT', body });
        else await api('/api/students', { method: 'POST', body });
        notify(editing ? 'Đã cập nhật hồ sơ sinh viên.' : 'Đã thêm sinh viên.');
        goHash('#/students');
      } catch (err) {
        notify(err.message || 'Không lưu được hồ sơ.', 'error');
        submit.disabled = false;
      }
    },
  },
    h('div', { class: 'card' },
      h('div', { class: 'form-grid' },
        field('Mã sinh viên', maInput),
        field('Họ tên', tenInput),
        field('Email', emailInput),
        field('Ngày sinh', ngayInput),
        field('Ngành', majorSelect),
        field('Trạng thái học tập', statusInput)),
      h('div', { class: 'actions' }, submit, linkButton('Quay lại', '#/students'))));

  return h('div', null,
    pageHead(editing ? 'Sửa hồ sơ sinh viên' : 'Thêm sinh viên', editing ? sv.maSinhVien + ' · ' + sv.hoTen : 'Nhập thông tin sinh viên mới.'),
    form);
}

async function renderMyStudents(route) {
  const section = route.query.get('section') || '';
  const q = route.query.get('q') || '';
  const params = new URLSearchParams();
  if (section) params.set('section', section);
  if (q) params.set('q', q);
  const data = await api('/api/my-students' + (params.toString() ? '?' + params.toString() : ''));

  const classSelect = selectBox(data.classes, data.section, { placeholder: 'Tất cả lớp tôi dạy' });
  const search = textInput({ name: 'q', value: data.q, placeholder: 'Tìm theo họ tên hoặc mã sinh viên', maxlength: '100' });

  const filterForm = h('form', {
    class: 'filters',
    onSubmit: event => {
      event.preventDefault();
      const next = new URLSearchParams();
      if (classSelect.value) next.set('section', classSelect.value);
      if (search.value.trim()) next.set('q', search.value.trim());
      const query = next.toString();
      goHash('#/my-students' + (query ? '?' + query : ''));
    },
  },
    field('Lớp học phần', classSelect),
    field('Tìm kiếm', search),
    h('button', { class: 'btn primary', type: 'submit' }, 'Lọc'),
    h('a', { class: 'btn', href: '#/my-students' }, 'Xóa lọc'));

  const rows = data.rows.length
    ? data.rows.map(sv => h('tr', null,
        h('td', null, h('code', null, sv.maSinhVien)),
        h('td', null, sv.hoTen),
        h('td', { class: 'major' }, sv.nganh)))
    : emptyRow(3, data.classes.length ? 'Không có sinh viên phù hợp.' : 'Bạn chưa được phân công lớp học phần nào.');

  return h('div', null,
    pageHead('Sinh viên của tôi', `${data.rows.length} sinh viên trong các lớp bạn phụ trách.`),
    h('div', { class: 'card' }, filterForm),
    h('div', { class: 'table-wrap' },
      h('table', null,
        h('thead', null, h('tr', null, h('th', null, 'Mã SV'), h('th', null, 'Họ tên'), h('th', null, 'Ngành'))),
        h('tbody', null, rows))));
}
