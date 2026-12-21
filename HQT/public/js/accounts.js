'use strict';

async function renderAccounts() {
  const { rows, currentUserId, faculties } = await api('/api/accounts');
  const faculty = selectBox(faculties, null, { placeholder: 'Chọn khoa' });
  faculty.name = 'khoaId';
  faculty.required = true;
  const submit = h('button', { class: 'btn primary', type: 'submit' }, 'Tạo tài khoản');
  const form = h('form', { onSubmit: async event => {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    submit.disabled = true;
    try {
      await api('/api/accounts', { method: 'POST', body });
      notify('Đã tạo tài khoản ' + body.username.trim() + '.');
      render();
    } catch (err) {
      notify(err.message, 'error');
      submit.disabled = false;
    }
  } },
  h('div', { class: 'form-grid' },
    field('Tên đăng nhập', textInput({ name: 'username', required: true, maxlength: 50 })),
    field('Mật khẩu ban đầu', h('input', { type: 'password', name: 'password', placeholder: 'Từ 8 ký tự, có chữ và số',
      required: true, minlength: 8, maxlength: 128, autocomplete: 'new-password' })),
    field('Vai trò', h('select', { name: 'role' },
      h('option', { value: 'giangvien' }, 'Giảng viên'),
      h('option', { value: 'daotao' }, 'Giảng viên phụ trách đào tạo'),
      h('option', { value: 'admin' }, 'Giảng viên quản trị'))),
    field('Khoa công tác', faculty),
    field('Mã giảng viên', textInput({ name: 'maGiangVien', required: true, maxlength: 20 })),
    field('Họ tên giảng viên', textInput({ name: 'hoTen', required: true, maxlength: 120 })),
    field('Email', h('input', { type: 'email', name: 'email', required: true, maxlength: 200 }))),
  h('div', { class: 'actions' }, submit));

  const accounts = rows.map(row => {
    const locked = row.locked || row.tempLocked;
    const action = locked ? 'Mở khóa' : 'Khóa';
    const department = selectBox(faculties, row.khoaId, { placeholder: 'Chưa có khoa' });
    department.setAttribute('aria-label', 'Khoa công tác của ' + row.hoTen);
    department.options[0].disabled = true;
    const save = actionButton('Lưu khoa', async () => {
      await api(`/api/accounts/${row.id}/faculty`, { method: 'PUT', body: { khoaId: department.value } });
      row.khoaId = Number(department.value);
      save.hidden = true;
      notify('Đã cập nhật khoa của ' + row.hoTen + '.');
    }, { className: 'btn small' });
    save.hidden = true;
    department.addEventListener('change', () => { save.hidden = Number(department.value) === row.khoaId; });
    return h('tr', null,
      h('td', null, h('code', null, row.username)),
      h('td', null, row.maGiangVien + ' · ' + row.hoTen),
      h('td', null, h('div', { class: 'faculty' }, department, save)),
      h('td', null, row.roleName),
      h('td', null, h('span', { class: locked ? 'badge danger' : 'badge ok' },
        row.locked ? 'Đã khóa' : row.tempLocked ? 'Tạm khóa' : 'Đang hoạt động')),
      h('td', { class: 'right' }, row.id === currentUserId ? h('span', { class: 'muted' }, 'Bạn')
        : actionButton(action, async () => {
          await api(`/api/accounts/${row.id}/lock`, { method: 'POST', body: { locked: !locked } });
          notify(`Đã ${action.toLowerCase()} tài khoản ${row.username}.`);
          render();
        }, { className: locked ? 'btn small' : 'btn small danger' })));
  });

  return h('div', null,
    pageHead('Tài khoản', 'Cấp tài khoản và quản lý quyền truy cập của giảng viên.'),
    h('details', { class: 'card' }, h('summary', null, 'Tạo tài khoản giảng viên'), form),
    h('div', { class: 'table-wrap' }, h('table', null,
      h('thead', null, h('tr', null,
        h('th', null, 'Tên đăng nhập'), h('th', null, 'Giảng viên'), h('th', null, 'Khoa công tác'), h('th', null, 'Vai trò'),
        h('th', null, 'Trạng thái'), h('th', { class: 'right' }, 'Thao tác'))),
      h('tbody', null, accounts))));
}
