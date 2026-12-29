'use strict';

const CLASS_STATES = {
  dang_mo: 'Đang mở', da_khoa: 'Đã khóa ghi danh', ket_thuc: 'Đã kết thúc', da_huy: 'Đã hủy',
};

const DAYS = Array.from({ length: 7 }, (_, i) => ({ id: i + 2, text: i === 6 ? 'Chủ nhật' : `Thứ ${i + 2}` }));
const classId = c => `${c.MaHocKy}~${c.MaLopHocPhan}`;
const classLink = c => h('a', { href: '#/class/' + classId(c) }, c.MaLopHocPhan);
const dateOnly = value => value?.slice(0, 10) || '';
const timestamp = value => value ? new Date(value).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : '—';

function termFilter(rows) {
  return selectBox([...new Set(rows.map(r => r.MaHocKy))].map(id => ({ id, text: id })),
    null, { placeholder: 'Tất cả học kỳ' });
}

function sectionFilter(classes) {
  return selectBox(classes.map(c => ({ id: classId(c), text: `${c.MaLopHocPhan} · ${c.MaHocKy}` })),
    null, { placeholder: 'Tất cả lớp' });
}

function classTable(classes) {
  return table(['Mã lớp', 'Môn học', 'Giảng viên', 'Học kỳ', 'Sĩ số', 'Trạng thái'],
    classes.map(c => [classLink(c), c.TenMonHoc, c.TenGiangVien, c.MaHocKy, `${c.SiSo} / ${c.SiSoToiDa}`,
      h('span', { class: c.TrangThai === 'dang_mo' ? 'badge' : 'badge muted' }, CLASS_STATES[c.TrangThai])]),
    'Không có lớp học phần phù hợp.');
}

function renderClasses(route, { classes }) {
  const staff = state.user.role === 'daotao';
  const term = termFilter(classes);
  const q = textInput({ placeholder: 'Mã lớp, môn học, giảng viên' });
  return h('div', null, pageHead('Lớp học phần',
    staff ? 'Mở lớp, phân công giảng viên và quản lý ghi danh.' : 'Chọn mã lớp để xem lịch và danh sách sinh viên.',
    staff && linkButton('+ Mở lớp học phần', '#/class-new', 'btn primary')),
    filteredView([['Học kỳ', term], ['Tìm kiếm', q]], () => classTable(classes.filter(c =>
      (!term.value || c.MaHocKy === term.value) &&
      [c.MaLopHocPhan, c.TenMonHoc, c.TenGiangVien].join(' ').toLowerCase().includes(q.value.trim().toLowerCase())))));
}

function scheduleTable(rows) {
  return table(['Lớp', 'Học kỳ', 'Thứ', 'Tiết', 'Phòng', 'Từ ngày', 'Đến ngày'],
    rows.sort((a, b) => a.Thu - b.Thu || a.TietBatDau - b.TietBatDau).map(s =>
      [classLink(s), s.MaHocKy, DAYS[s.Thu - 2].text, `${s.TietBatDau} – ${s.TietKetThuc}`,
        s.MaPhong, fmtDate(s.TuNgay), fmtDate(s.DenNgay)]), 'Không có lịch phù hợp.');
}

function renderSchedule(route, { classes, schedules }) {
  const term = termFilter(classes);
  const section = sectionFilter(classes);
  const day = selectBox(DAYS, null, { placeholder: 'Cả tuần' });
  const date = h('input', { type: 'date' });
  return h('div', null, pageHead('Lịch giảng dạy', 'Xem lịch hằng tuần hoặc chọn một ngày cụ thể.'),
    filteredView([['Học kỳ', term], ['Lớp học phần', section], ['Thứ', day], ['Ngày dạy', date]], () =>
      scheduleTable(schedules.filter(s => (!term.value || s.MaHocKy === term.value) &&
        (!section.value || classId(s) === section.value) && (!day.value || +day.value === +s.Thu) &&
        (!date.value || (date.value >= dateOnly(s.TuNgay) && date.value <= dateOnly(s.DenNgay) &&
          (date.valueAsDate.getUTCDay() || 7) + 1 === +s.Thu))))));
}

function renderMyStudents(route, { classes, enrollments }) {
  const section = sectionFilter(classes);
  const q = textInput({ placeholder: 'Họ tên hoặc mã sinh viên' });
  return h('div', null, pageHead('Sinh viên của tôi', 'Danh sách ghi danh theo lớp được phân công.'),
    filteredView([['Lớp học phần', section], ['Tìm kiếm', q]], () =>
      table(['Mã SV', 'Họ tên', 'Lớp', 'Học kỳ'], enrollments.filter(r =>
        (!section.value || section.value === classId(r)) &&
        `${r.MaSinhVien} ${r.HoTen}`.toLowerCase().includes(q.value.trim().toLowerCase()))
        .map(r => [r.MaSinhVien, r.HoTen, classLink(r), r.MaHocKy]))));
}

function transferDialog(cls, row, choices) {
  const select = selectBox(choices.map(c => ({
    id: c.MaLopHocPhan, text: `${c.MaLopHocPhan} · Còn ${c.SiSoToiDa - c.SiSo} chỗ`,
  })), null, { placeholder: 'Chọn lớp cùng môn và học kỳ' });
  select.required = true;
  const error = h('div', { class: 'alert', role: 'alert', hidden: true });
  const submit = h('button', { type: 'submit', class: 'btn primary' }, 'Xác nhận chuyển');
  const dialog = h('dialog', { class: 'transfer', 'aria-labelledby': 'transfer-title', onClose: () => dialog.remove() },
    h('h2', { id: 'transfer-title' }, 'Chuyển lớp học phần'),
    h('p', null, `${row.MaSinhVien} · ${row.HoTen} · ${cls.MaLopHocPhan}`),
    h('form', { onSubmit: async event => {
      event.preventDefault();
      submit.disabled = true;
      try {
        await enroll(cls, 'chuyen', row.MaSinhVien, select.value);
        dialog.close();
      } catch (err) {
        error.textContent = err.message;
        error.hidden = false;
        submit.disabled = false;
      }
    } }, field('Lớp mới', select), error, h('div', { class: 'actions' },
      submit, h('button', { type: 'button', class: 'btn', onClick: () => dialog.close() }, 'Hủy'))));
  document.querySelector('main').append(dialog);
  dialog.showModal();
}

async function enroll({ MaHocKy, MaLopHocPhan }, HanhDong, MaSinhVien, MaLopMoi) {
  await api('/api/enroll', { method: 'POST', body: { HanhDong, MaHocKy, MaLopHocPhan, MaSinhVien, MaLopMoi } });
  notify('Đã cập nhật danh sách của lớp ' + MaLopHocPhan + '.');
  render();
}

function waitingFor(data, id) {
  return data.waiting.filter(w => classId(w) === id && w.TrangThai === 'dang_cho');
}

function renderClassForm({ id }, data) {
  const cls = data.classes.find(c => classId(c) === id);
  if (id && !cls) throw new Error('Không tìm thấy lớp học phần.');
  const schedule = data.schedules.find(s => classId(s) === id);
  const term = selectBox(data.terms.map(t => ({ id: t.MaHocKy, text: t.MaHocKy })), cls?.MaHocKy);
  term.disabled = !!cls;
  const subject = selectBox(data.subjects.map(s => ({ id: s.MaMonHoc, text: `${s.MaMonHoc} · ${s.TenMonHoc}` })),
    cls?.MaMonHoc, { placeholder: 'Chọn môn học' });
  const teacher = h('select');
  function updateTeachers() {
    const qualified = new Set(data.expertise.filter(e => e.MaMonHoc === subject.value).map(e => e.MaGiangVien));
    const teachers = data.teachers.filter(t => qualified.has(t.MaGiangVien) && (!t.TrangThai || t.TrangThai === 'dang_day'));
    teacher.replaceChildren(h('option', { value: '' }, subject.value && !teachers.length
      ? 'Chưa có giảng viên đúng chuyên môn' : 'Chọn giảng viên'),
      ...teachers.map(t => h('option', { value: t.MaGiangVien, selected: t.MaGiangVien === cls?.MaGiangVien },
        `${t.MaGiangVien} · ${t.HoTen}`)));
  }
  subject.onchange = updateTeachers;
  updateTeachers();
  const room = selectBox(data.rooms.filter(r => !r.TrangThai || r.TrangThai === 'hoat_dong')
    .map(r => ({ id: r.MaPhong, text: `${r.MaPhong} · ${r.TenPhong} · ${r.SucChua} chỗ` })),
    schedule?.MaPhong, { placeholder: 'Chọn phòng học' });
  const from = h('input', { type: 'date', value: dateOnly(schedule?.TuNgay) });
  const to = h('input', { type: 'date', value: dateOnly(schedule?.DenNgay) });
  term.onchange = () => {
    const t = data.terms.find(t => t.MaHocKy === term.value);
    from.value = dateOnly(t?.NgayBatDau);
    to.value = dateOnly(t?.NgayKetThuc);
  };
  if (!schedule) term.onchange();
  const number = (value, max) => h('input', { type: 'number', value, min: 1, max });
  const statuses = Object.entries(CLASS_STATES).filter(([key]) => cls
    ? key !== 'ket_thuc' || cls.TrangThai === 'da_khoa' : key === 'dang_mo');
  const inputs = {
    MaHocKy: term, MaLopHocPhan: textInput({ value: cls?.MaLopHocPhan, readonly: !!cls, maxlength: 20 }),
    MaMonHoc: subject, MaGiangVien: teacher,
    SiSoToiThieu: number(cls?.SiSoToiThieu ?? 1), SiSoToiDa: number(cls?.SiSoToiDa ?? 40),
    TrangThai: selectBox(statuses.map(([id, text]) => ({ id, text })), cls?.TrangThai),
    MaPhong: room, Thu: selectBox(DAYS, schedule?.Thu),
    TietBatDau: number(schedule?.TietBatDau ?? 1, 24), TietKetThuc: number(schedule?.TietKetThuc ?? 3, 24),
    TuNgay: from, DenNgay: to,
  };
  for (const [name, input] of Object.entries(inputs)) {
    input.name = name;
    input.required = true;
  }
  const submit = h('button', { class: 'btn primary' }, cls ? 'Lưu thay đổi' : 'Mở lớp học phần');
  const form = h('form', { class: 'card', onSubmit: async e => {
    e.preventDefault();
    const body = { TaoMoi: !cls };
    for (const [key, input] of Object.entries(inputs)) {
      body[key] = input.type === 'number' || key === 'Thu' ? Number(input.value) : input.value.trim();
    }
    body.MaLopHocPhan = body.MaLopHocPhan.toUpperCase();
    submit.disabled = true;
    try {
      await api('/api/classes', { method: 'POST', body });
      notify(cls ? 'Đã cập nhật lớp học phần.' : 'Đã mở lớp học phần.');
      goHash('#/class/' + classId(body));
    } catch (err) {
      notify(err.message, 'error');
      submit.disabled = false;
    }
  } },
  h('div', { class: 'form-grid' }, field('Học kỳ', term), field('Mã lớp học phần', inputs.MaLopHocPhan),
    field('Môn học', subject), field('Giảng viên đúng chuyên môn', teacher),
    field('Sĩ số tối thiểu', inputs.SiSoToiThieu), field('Sĩ số tối đa', inputs.SiSoToiDa),
    field('Trạng thái lớp', inputs.TrangThai)),
  h('h2', null, schedule ? 'Lịch học đầu tiên' : 'Lịch học'),
  h('div', { class: 'form-grid' }, field('Phòng học', room), field('Thứ', inputs.Thu),
    field('Tiết bắt đầu', inputs.TietBatDau), field('Tiết kết thúc', inputs.TietKetThuc),
    field('Từ ngày', from), field('Đến ngày', to)),
  h('div', { class: 'actions' }, submit, linkButton('Quay lại', cls ? '#/class/' + id : '#/classes')));
  return h('div', null, pageHead(cls ? 'Sửa lớp học phần' : 'Mở lớp học phần',
    'Chọn môn học để xem giảng viên phù hợp.'), form);
}

function enrollmentForm(cls, students) {
  const select = selectBox(students.map(s => ({ id: s.MaSinhVien, text: `${s.MaSinhVien} · ${s.HoTen}` })),
    null, { placeholder: 'Chọn sinh viên' });
  select.required = true;
  const full = cls.SiSo >= cls.SiSoToiDa;
  const submit = h('button', { class: 'btn primary' }, full ? 'Thêm vào danh sách chờ' : 'Ghi danh');
  return h('div', { class: 'card term-list' }, h('h2', null, full ? 'Lớp đã đủ sĩ số' : 'Ghi danh sinh viên'),
    students.length ? h('form', { class: 'filters', onSubmit: async e => {
      e.preventDefault();
      submit.disabled = true;
      try {
        await enroll(cls, full ? 'cho' : 'ghi_danh', select.value);
      } catch (err) {
        notify(err.message, 'error');
        submit.disabled = false;
      }
    } }, field('Sinh viên', select), submit) : h('p', null, 'Không còn sinh viên để chọn.'));
}

function renderClass({ id }, data) {
  const cls = data.classes.find(c => classId(c) === id);
  if (!cls) throw new Error('Không tìm thấy lớp học phần.');
  const staff = state.user.role === 'daotao';
  const open = staff && cls.TrangThai === 'dang_mo';
  const roster = data.enrollments.filter(r => classId(r) === id);
  const waiting = waitingFor(data, id).sort((a, b) => new Date(a.ThoiDiemDangKy) - new Date(b.ThoiDiemDangKy));
  const taken = new Set([...roster, ...waiting].map(r => r.MaSinhVien));
  const choices = data.classes.filter(c => c !== cls && c.MaHocKy === cls.MaHocKy &&
    c.MaMonHoc === cls.MaMonHoc && c.TrangThai === 'dang_mo' && c.SiSo < c.SiSoToiDa);
  function remove(r, label, action) {
    return actionButton(label, () => enroll(cls, action, r.MaSinhVien), {
      className: 'btn small danger', confirmText: `${label} ${r.HoTen} (${r.MaSinhVien}) tại lớp ${cls.MaLopHocPhan}?`,
    });
  }
  return h('div', null, pageHead(`${cls.MaLopHocPhan} · ${cls.TenMonHoc}`,
    `${cls.MaHocKy} · ${cls.TenGiangVien || 'Chưa phân công'} · Sĩ số ${cls.SiSo}/${cls.SiSoToiDa} · ${CLASS_STATES[cls.TrangThai]}`,
    staff && ['dang_mo', 'da_khoa'].includes(cls.TrangThai) && linkButton('Sửa lớp', '#/class/' + id + '/edit'),
    linkButton('Về danh sách lớp', '#/classes')),
    h('section', null, h('h2', null, 'Lịch học'), scheduleTable(data.schedules.filter(s => classId(s) === id))),
    open && enrollmentForm(cls, data.students.filter(s => !taken.has(s.MaSinhVien) &&
      (!s.TrangThaiHocTap || s.TrangThaiHocTap === 'dang_hoc'))),
    h('section', null, h('h2', null, 'Danh sách sinh viên'),
      table(['Mã SV', 'Họ tên', 'Ngày ghi danh', ...(open ? ['Thao tác'] : [])],
        roster.map(r => [r.MaSinhVien, r.HoTen, fmtDate(r.ThoiDiemGhiDanh), ...(open ? [[
          choices.length > 0 && actionButton('Chuyển lớp', () => transferDialog(cls, r, choices), { className: 'btn small' }),
          remove(r, 'Gỡ', 'go')]] : [])]), 'Lớp chưa có sinh viên.')),
    staff && h('section', null, h('h2', null, `Danh sách chờ (${waiting.length})`),
      table(['Mã SV', 'Họ tên', 'Đăng ký lúc', 'Thao tác'], waiting.map(r => [r.MaSinhVien, r.HoTen,
        timestamp(r.ThoiDiemDangKy), [
          open && cls.SiSo < cls.SiSoToiDa && actionButton('Ghi danh', () => enroll(cls, 'ghi_danh', r.MaSinhVien),
            { className: 'btn small primary', confirmText: `Ghi danh ${r.HoTen} vào lớp ${cls.MaLopHocPhan}?` }),
          open ? remove(r, 'Hủy chờ', 'huy_cho') : 'Đã khóa ghi danh']]), 'Chưa có sinh viên chờ.')));
}
