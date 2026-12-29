'use strict';

const ROUTES = {
  dashboard: { roles: ['daotao', 'giangvien'], nav: 'dashboard', render: renderDashboard },
  students: { roles: ['daotao'], nav: 'students', render: renderStudents },
  'student-form': { roles: ['daotao'], nav: 'students', render: renderStudentForm },
  'my-students': { roles: ['giangvien'], nav: 'my-students', render: renderMyStudents },
  catalog: { roles: ['daotao'], nav: 'catalog', render: renderCatalog },
  classes: { roles: ['daotao', 'giangvien'], nav: 'classes', render: renderClasses },
  'class-form': { roles: ['daotao'], nav: 'classes', render: renderClassForm },
  class: { roles: ['daotao', 'giangvien'], nav: 'classes', render: renderClass },
  schedule: { roles: ['giangvien'], nav: 'schedule', render: renderSchedule },
  history: { roles: ['daotao'], nav: 'history', render: renderHistory },
  reports: { roles: ['daotao'], nav: 'reports', render: renderReports },
  accounts: { roles: ['admin'], nav: 'accounts', render: () => renderAccounts() },
};

function currentRoute() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, queryString] = raw.split('?');
  const parts = path.split('/').filter(Boolean);
  const query = new URLSearchParams(queryString || '');
  const first = parts[0] || '';

  if (first === 'student') {
    if (parts[1] === 'new') return { name: 'student-form', id: null, query, valid: true };
    const id = parts[1] || '';
    return { name: 'student-form', id, query, valid: /^[A-Za-z0-9._-]{1,20}$/.test(id) };
  }
  if (first === 'class-new') return { name: 'class-form', id: null, query, valid: true };
  if (first === 'class') {
    const id = parts[1] || '';
    const valid = /^[A-Za-z0-9._-]+~[A-Za-z0-9._-]{1,20}$/i.test(id);
    if (parts[2] === 'edit') return { name: 'class-form', id, query, valid };
    return { name: 'class', id, query, valid };
  }
  return { name: first, query, valid: true };
}

async function render() {
  const seq = ++renderSeq;
  const root = document.getElementById('app');
  const route = currentRoute();

  if (!state.user) {
    if (location.hash !== '#/login') {
      location.replace('#/login');
      return;
    }
    root.removeAttribute('aria-busy');
    root.replaceChildren(renderLogin());
    return;
  }
  if (route.name === 'login') {
    location.replace(homeHash());
    return;
  }

  const def = Object.hasOwn(ROUTES, route.name) && ROUTES[route.name];
  if (!def || !route.valid || !def.roles.includes(state.user.role)) {
    location.replace(homeHash());
    return;
  }

  root.setAttribute('aria-busy', 'true');
  try {
    const data = ['accounts', 'students'].includes(def.nav) ? null : await api('/api/workspace');
    if (seq !== renderSeq || !state.user) return;
    const content = await def.render(route, data);
    if (seq !== renderSeq || !state.user) return;
    mount(def.nav, content);
  } catch (err) {
    if (seq !== renderSeq || !state.user) return;
    notify(err.message || 'Có lỗi xảy ra.', 'error');
    if (location.hash === homeHash()) {
      mount(def.nav, h('div', { class: 'card' }, h('p', { class: 'alert' }, err.message || 'Có lỗi xảy ra.')));
    } else {
      location.replace(homeHash());
    }
  } finally {
    if (seq === renderSeq) root.removeAttribute('aria-busy');
  }
}

async function start() {
  try {
    const data = await api('/api/me');
    state.user = data.user;
  } catch {
    state.user = null;
  }
  window.addEventListener('hashchange', () => render());
  if (!location.hash || location.hash === '#/' || location.hash === '#') {
    history.replaceState(null, '', state.user ? homeHash() : '#/login');
  }
  render();
}

start();
