'use strict';

const state = { user: null };
let renderSeq = 0;

function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', '/assets/icons.svg#' + name);
  svg.setAttribute('aria-hidden', 'true');
  svg.append(use);
  return svg;
}

// Tạo phần tử DOM an toàn: mọi chuỗi đều đi qua textContent, không chèn HTML thô.
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (value === null || value === undefined || value === false) continue;
      if (key === 'class') el.className = value;
      else if (key === 'value') el.value = value;
      else if (key === 'checked') el.checked = !!value;
      else if (key === 'disabled') el.disabled = !!value;
      else if (key === 'selected') el.selected = !!value;
      else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2).toLowerCase(), value);
      else el.setAttribute(key, value === true ? '' : value);
    }
  }
  append(el, kids);
  return el;
}

function append(el, kids) {
  for (const kid of kids) {
    if (kid === null || kid === undefined || kid === false) continue;
    if (Array.isArray(kid)) append(el, kid);
    else if (kid instanceof Node) el.appendChild(kid);
    else el.appendChild(document.createTextNode(String(kid)));
  }
}

function goHash(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

function emptyRow(colspan, text) {
  return h('tr', null, h('td', { colspan, class: 'empty' }, text));
}

function table(headers, rows, empty = 'Không có dữ liệu phù hợp.') {
  return h('div', { class: 'table-wrap' }, h('table', null,
    h('thead', null, h('tr', null, headers.map(label => h('th', { scope: 'col' }, label)))),
    h('tbody', null, rows.length ? rows.map(cells => h('tr', null,
      cells.map(value => h('td', null, value ?? '—')))) : emptyRow(headers.length, empty))));
}

function filteredView(controls, draw) {
  const results = h('div');
  const update = () => results.replaceChildren(draw());
  const form = h('form', { class: 'card filters', onInput: update,
    onSubmit: e => { e.preventDefault(); update(); } },
    controls.map(([label, control]) => field(label, control)),
    actionButton('Xóa lọc', () => { form.reset(); update(); }));
  update();
  return h('div', null, form, results);
}

function linkButton(label, hash, className = 'btn') {
  return h('a', { class: className, href: hash }, label);
}

async function api(path, options = {}) {
  const init = { method: options.method || 'GET', headers: {}, credentials: 'same-origin' };
  if (options.body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(options.body);
  }
  let res;
  try {
    res = await fetch(path, init);
  } catch {
    throw new Error('Không kết nối được máy chủ. Kiểm tra cửa sổ chạy web còn mở không.');
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (res.status === 401 && path !== '/api/login' && path !== '/api/me') {
    state.user = null;
    location.hash = '#/login';
    throw new Error('Phiên đăng nhập đã hết hoặc tài khoản vừa bị khóa. Vui lòng đăng nhập lại.');
  }
  if (!res.ok || data?.error) throw new Error(data?.error || 'Yêu cầu không thành công.');
  return data;
}

function notify(message, kind = 'ok') {
  let host = document.getElementById('toasts');
  if (!host) {
    host = h('div', { id: 'toasts', class: 'toasts' });
    document.body.appendChild(host);
  }
  const box = h('div', { class: 'toast' + (kind === 'error' ? ' error' : ''), role: 'status' }, message);
  host.replaceChildren(box);
  setTimeout(() => {
    box.remove();
    if (!host.children.length) host.remove();
  }, kind === 'error' ? 5000 : 3000);
}

// Trả về phần tử <select>. options: [{ id, text }]; value: id đang chọn (hoặc null).
function selectBox(options, value, { placeholder = null } = {}) {
  const el = h('select');
  if (placeholder !== null) el.appendChild(h('option', { value: '' }, placeholder));
  for (const opt of options) {
    el.appendChild(h('option', { value: String(opt.id), selected: value !== null && String(opt.id) === String(value) }, opt.text));
  }
  if (value === null && placeholder !== null) el.value = '';
  return el;
}

function field(label, control) {
  return h('label', { class: 'field' }, h('span', null, label), control);
}

function textInput(props) {
  return h('input', { type: 'text', autocomplete: 'off', ...props });
}

// Nút bấm có trạng thái đang xử lý để tránh bấm lặp.
function actionButton(label, handler, { className = 'btn', confirmText = null } = {}) {
  const btn = h('button', { type: 'button', class: className }, label);
  btn.addEventListener('click', async () => {
    if (confirmText && !window.confirm(confirmText)) return;
    btn.disabled = true;
    try {
      await handler();
    } catch (err) {
      notify(err.message || 'Có lỗi xảy ra.', 'error');
    } finally {
      btn.disabled = false;
    }
  });
  return btn;
}

function homeHash() {
  return state.user && state.user.role === 'admin' ? '#/accounts' : '#/dashboard';
}

function navItems() {
  return [
    ['dashboard', 'Tổng quan', 'grid'],
    ['my-students', 'Sinh viên của tôi', 'people'],
    ['students', 'Hồ sơ sinh viên', 'person-vcard'],
    ['catalog', 'Danh mục đào tạo', 'book'],
    ['classes', 'Lớp học phần', 'journal-bookmark'],
    ['schedule', 'Lịch giảng dạy', 'journal-check'],
    ['reports', 'Báo cáo ghi danh', 'bar-chart-line'],
    ['history', 'Lịch sử ghi danh', 'journal-check'],
    ['accounts', 'Tài khoản', 'person-gear'],
  ].filter(([key]) => ROUTES[key].roles.includes(state.user.role));
}

async function logout() {
  try {
    await api('/api/logout', { method: 'POST' });
  } catch {
    // Phiên đã hết thì vẫn đưa về trang đăng nhập.
  }
  state.user = null;
  goHash('#/login');
}

function brand() {
  return h('a', { class: 'brand', href: homeHash() }, h('img', { src: '/assets/mark.svg', alt: '' }), 'UniDesk');
}

function mount(navKey, content) {
  const root = document.getElementById('app');
  const u = state.user;
  const items = navItems();
  const title = items.find(([key]) => key === navKey)[1];
  document.title = title + ' · UniDesk';
  const menu = h('aside', { id: 'menu' }, brand(),
    h('nav', { class: 'nav', 'aria-label': 'Điều hướng chính' },
      h('small', null, { admin: 'Hệ thống', daotao: 'Đào tạo', giangvien: 'Giảng dạy' }[u.role]),
      items.map(([key, label, symbol]) => h('a', {
        href: '#/' + key, 'aria-current': key === navKey ? 'page' : null,
      }, icon(symbol), label))),
    h('div', { class: 'logout' }, h('button', { type: 'button', onClick: logout }, icon('box-arrow-left'), 'Đăng xuất')));
  const drawer = h('dialog', { class: 'drawer', 'aria-label': 'Điều hướng chính',
    onClick: e => { if (e.target === drawer || e.target.closest('a')) drawer.close(); },
    onClose: () => { if (drawer.isConnected && drawer.contains(menu)) root.prepend(menu); },
  });
  const toggle = h('button', { id: 'toggle', 'aria-label': 'Mở menu', 'aria-haspopup': 'dialog',
    onClick: () => { drawer.append(menu); drawer.showModal(); },
  }, icon('list'));
  const header = h('header', null, toggle,
    h('div', { class: 'crumb' }, icon('bank'), 'Tổ chức lớp học phần', h('span', null, '/'), h('b', null, title)),
    h('div', { class: 'account' },
      h('span', { class: 'avatar', 'aria-hidden': 'true' }, u.hoTen.trim().split(/\s+/).pop()[0].toUpperCase()),
      h('div', null, h('strong', null, u.hoTen), h('small', null, u.roleName))));
  const main = h('main', { tabindex: '-1' }, content);
  root.replaceChildren(menu, drawer, h('div', { class: 'desk' }, header, main));
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function pageHead(title, subtitle, ...actions) {
  return h('div', { class: 'page-head' },
    h('div', null, h('h1', null, title), subtitle ? h('p', null, subtitle) : null),
    actions.length ? h('div', { class: 'actions' }, actions) : null);
}

function renderLogin() {
  document.title = 'Đăng nhập · UniDesk';
  const username = textInput({ id: 'username', name: 'username', autocomplete: 'username', placeholder: 'Nhập tên đăng nhập', maxlength: 50, required: true });
  const password = h('input', { type: 'password', id: 'password', name: 'password', placeholder: 'Nhập mật khẩu', autocomplete: 'current-password', maxlength: 128, required: true });
  const reveal = h('button', { type: 'button', 'aria-label': 'Hiện mật khẩu', onClick: () => {
    const visible = password.type === 'text';
    password.type = visible ? 'password' : 'text';
    reveal.setAttribute('aria-label', visible ? 'Hiện mật khẩu' : 'Ẩn mật khẩu');
    reveal.replaceChildren(icon(visible ? 'eye' : 'eye-slash'));
  } }, icon('eye'));
  const alert = h('div', { class: 'alert', role: 'alert', hidden: true });
  const submit = h('button', { class: 'btn primary', type: 'submit' }, 'Đăng nhập', icon('arrow-right'));

  const form = h('form', {
    onSubmit: async event => {
      event.preventDefault();
      alert.hidden = true;
      submit.disabled = true;
      submit.textContent = 'Đang kiểm tra...';
      try {
        const data = await api('/api/login', { method: 'POST', body: { username: username.value, password: password.value } });
        state.user = data.user;
        goHash(homeHash());
      } catch (err) {
        alert.textContent = err.message || 'Đăng nhập không thành công.';
        alert.hidden = false;
      } finally {
        submit.disabled = false;
        submit.replaceChildren('Đăng nhập', icon('arrow-right'));
      }
    },
  },
    h('h1', null, 'Đăng nhập'),
    h('p', null, 'Sử dụng tài khoản do nhà trường cấp để tiếp tục.'),
    alert,
    h('label', { for: 'username' }, 'Tên đăng nhập'),
    h('div', { class: 'input-icon' }, icon('person'), username),
    h('label', { for: 'password' }, 'Mật khẩu'),
    h('div', { class: 'input-icon' }, icon('lock'), password, reveal),
    submit,
    h('div', { class: 'help' }, icon('shield-check'), 'Dành cho cán bộ và giảng viên nhà trường'));

  return h('main', { class: 'login' },
    h('div', { class: 'campus' }, brand(),
      h('div', { class: 'intro' }, 'Hệ thống quản lý', h('strong', null, 'Sinh viên đại học')),
      h('img', { class: 'art', src: '/assets/campus.svg', alt: '' })),
    h('div', { class: 'signin' }, form));
}
