'use strict';

function classTable(classes, empty) {
  const rows = classes.length ? classes.map(cls => h('tr', null,
    h('td', null, cls.ma),
    h('td', null, h('a', { href: '#/class/' + cls.id }, cls.monHoc)),
    h('td', null, cls.giangVien),
    h('td', null, cls.hocKy),
    h('td', null, cls.siSo + ' / ' + cls.sucChua),
    h('td', null, h('a', { href: '#/class/' + cls.id, 'aria-label': 'Xem lớp ' + cls.ma }, icon('chevron-right')))))
    : emptyRow(6, empty);
  return h('div', { class: 'table-wrap' },
    h('table', null, h('thead', null, h('tr', null,
      h('th', null, 'Mã lớp'), h('th', null, 'Môn học'), h('th', null, 'Giảng viên'),
      h('th', null, 'Học kỳ'), h('th', null, 'Sĩ số'), h('th', { 'aria-label': 'Xem lớp' }))),
    h('tbody', null, rows)));
}

async function renderClasses(route) {
  const term = route.query.get('term') || '';
  const data = await api('/api/classes' + (term ? '?term=' + encodeURIComponent(term) : ''));
  const isStaff = state.user.role === 'daotao';

  const termSelect = selectBox(data.terms, term || null, { placeholder: 'Tất cả học kỳ' });
  const filterForm = h('form', {
    class: 'filters',
    onSubmit: event => {
      event.preventDefault();
      goHash('#/classes' + (termSelect.value ? '?term=' + encodeURIComponent(termSelect.value) : ''));
    },
  },
    field('Học kỳ', termSelect),
    h('button', { class: 'btn primary', type: 'submit' }, 'Lọc'),
    h('a', { class: 'btn', href: '#/classes' }, 'Xóa lọc'));

  return h('div', null,
    pageHead('Lớp học phần',
      isStaff ? 'Mở lớp, phân công giảng viên và quản lý ghi danh.' : 'Các lớp học phần bạn được phân công giảng dạy.',
      isStaff ? linkButton('+ Mở lớp học phần', '#/class-new', 'btn primary') : null),
    h('div', { class: 'card' }, filterForm),
    classTable(data.rows, isStaff ? 'Chưa có lớp học phần trong học kỳ này.' : 'Bạn chưa được phân công lớp học phần nào.'));
}

function transferDialog(cls, row, choices) {
  const select = selectBox(choices.map(c => ({
    id: c.id, text: c.ma + (c.conTrong ? ` · Còn ${c.conTrong} chỗ` : ' · Đã đầy'),
  })), null, { placeholder: 'Chọn lớp cùng môn và học kỳ' });
  select.required = true;
  const error = h('div', { class: 'alert', role: 'alert', hidden: true });
  const submit = h('button', { type: 'submit', class: 'btn primary' }, 'Xác nhận chuyển');
  const dialog = h('dialog', { class: 'transfer', 'aria-labelledby': 'transfer-title', onClose: () => dialog.remove() },
    h('h2', { id: 'transfer-title' }, 'Chuyển lớp học phần'),
    h('p', null, `${row.maSinhVien} · ${row.hoTen} · ${cls.ma}`),
    h('form', { onSubmit: async event => {
      event.preventDefault();
      submit.disabled = true;
      try {
        await api(`/api/classes/${cls.id}/transfer`, { method: 'POST',
          body: { enrollmentId: row.ghiDanhId, targetClassId: select.value } });
        dialog.close();
        notify('Đã chuyển ' + row.maSinhVien + ' sang lớp ' + choices.find(c => c.id === Number(select.value)).ma + '.');
        render();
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

async function renderClass(route) {
  const data = await api('/api/classes/' + route.id);
  const cls = data.class;
  const canManage = data.canManage;
  const canGrade = data.canGrade;

  const enrollCard = canManage
    ? h('div', { class: 'card' },
        h('h2', null, 'Ghi danh sinh viên'),
        cls.siSo >= cls.sucChua ? h('p', { class: 'muted' }, 'Lớp đã hết chỗ.') : data.availableStudents.length
          ? h('form', {
              class: 'filters',
              onSubmit: async event => {
                event.preventDefault();
                const select = event.target.querySelector('select');
                const btn = event.target.querySelector('button');
                if (!select.value) return notify('Hãy chọn sinh viên.', 'error');
                btn.disabled = true;
                try {
                  await api('/api/classes/' + route.id + '/enroll', { method: 'POST', body: { studentId: select.value } });
                  notify('Đã ghi danh sinh viên.');
                  render();
                } catch (err) {
                  notify(err.message || 'Không ghi danh được.', 'error');
                  btn.disabled = false;
                }
              },
            },
              field('Sinh viên đủ điều kiện',
                selectBox(data.availableStudents.map(sv => ({ id: sv.id, text: sv.maSinhVien + ' · ' + sv.hoTen + ' · ' + sv.lopHanhChinh })), null, { placeholder: 'Chọn sinh viên' })),
              h('button', { class: 'btn primary', type: 'submit' }, 'Ghi danh'))
          : h('p', { class: 'muted' }, 'Không còn sinh viên đang học phù hợp để ghi danh vào lớp này.'))
    : null;

  // Ô number có thể bỏ dấu phẩy khi trình duyệt dùng ngôn ngữ Anh.
  function scoreCell(value, label) {
    return h('td', null, canGrade ? textInput({
      class: 'score-input', inputmode: 'decimal', value: scoreInputValue(value), 'aria-label': label,
    }) : fmtScore(value));
  }

  const rosterRows = data.roster.length
    ? data.roster.map(row => {
        const hasScore = row.quaTrinh !== null || row.thi !== null;
        const resultCell = h('td', null, ketQuaBadge(row.ketQua));

        const qtCell = scoreCell(row.quaTrinh, 'Điểm quá trình của ' + row.maSinhVien);
        const thiCell = scoreCell(row.thi, 'Điểm thi của ' + row.maSinhVien);
        const totalCell = h('td', { class: 'num' }, fmtScore(row.tongKet));

        const actionCell = h('td', { class: 'right' });
        if (canGrade) {
          const qtInput = qtCell.querySelector('input');
          const thiInput = thiCell.querySelector('input');
          const save = actionButton('Lưu', async () => {
            const res = await api('/api/classes/' + route.id + '/grade', {
              method: 'PUT',
              body: { enrollmentId: row.ghiDanhId, quaTrinh: qtInput.value, thi: thiInput.value },
            });
            totalCell.textContent = fmtScore(res.tongKet);
            resultCell.replaceChildren(ketQuaBadge(res.ketQua));
            qtInput.value = scoreInputValue(res.quaTrinh);
            thiInput.value = scoreInputValue(res.thi);
            notify('Đã lưu điểm ' + row.maSinhVien + '.');
          }, { className: 'btn small primary' });
          for (const input of [qtInput, thiInput]) {
            input.addEventListener('keydown', event => {
              if (event.key === 'Enter') { event.preventDefault(); save.click(); }
            });
          }
          actionCell.appendChild(save);
        } else if (canManage && !hasScore) {
          if (data.transferClasses.length) actionCell.append(actionButton('Chuyển lớp',
            () => transferDialog(cls, row, data.transferClasses), { className: 'btn small' }));
          actionCell.appendChild(actionButton('Gỡ', async () => {
            await api('/api/classes/' + route.id + '/enroll/' + row.ghiDanhId, { method: 'DELETE' });
            notify('Đã gỡ ' + row.maSinhVien + ' khỏi lớp.');
            render();
          }, { className: 'btn small danger', confirmText: 'Gỡ ' + row.hoTen + ' (' + row.maSinhVien + ') khỏi lớp học phần?' }));
        }

        return h('tr', null,
          h('td', null, h('code', null, row.maSinhVien)),
          h('td', null, row.hoTen),
          h('td', null, row.lopHanhChinh),
          qtCell, thiCell, totalCell, resultCell, actionCell);
      })
    : emptyRow(8, 'Lớp chưa có sinh viên. ' + (canManage ? 'Dùng ô ghi danh phía trên để thêm.' : ''));

  const gradeHint = canGrade
    ? 'Nhập điểm từ 0 đến 10 (tối đa 2 chữ số thập phân). Để trống ô chưa có điểm; điểm đã lưu chỉ được sửa, không được xóa về trống. Tổng kết = 40% quá trình + 60% thi, làm tròn 1 chữ số; từ 5,0 là Đạt.'
    : 'Chỉ sinh viên chưa có điểm mới được gỡ hoặc chuyển sang lớp khác cùng môn, cùng học kỳ.';

  return h('div', null,
    pageHead(cls.ma + ' · ' + cls.monHoc,
      cls.hocKy + ' · GV ' + cls.giangVien + ' · Sĩ số ' + cls.siSo + '/' + cls.sucChua,
      canManage ? linkButton('Sửa lớp', '#/class/' + route.id + '/edit') : null,
      linkButton('Về danh sách lớp', '#/classes')),
    enrollCard,
    h('div', { class: 'card' },
      h('h2', null, 'Danh sách sinh viên và điểm'),
      h('p', { class: 'muted small' }, gradeHint),
      h('div', { class: 'table-wrap' },
        h('table', null,
          h('thead', null, h('tr', null,
            h('th', null, 'Mã SV'), h('th', null, 'Họ tên'), h('th', null, 'Lớp HC'),
            h('th', null, 'Quá trình'), h('th', null, 'Thi'), h('th', { class: 'num' }, 'Tổng kết'),
            h('th', null, 'Kết quả'), h('th', { class: 'right' }, 'Thao tác'))),
          h('tbody', null, rosterRows)))));
}

async function renderClassForm(route) {
  const editing = route.id !== null;
  const [options, classRes] = await Promise.all([
    api('/api/classes/options'),
    editing ? api('/api/classes/' + route.id) : Promise.resolve({ class: null }),
  ]);
  const cls = classRes.class;
  if (editing && !cls) throw new Error('Không tìm thấy lớp học phần.');

  const maInput = textInput({ name: 'ma', value: cls ? cls.ma : '', placeholder: 'Ví dụ: CSDL-01', required: true, maxlength: '20' });
  const monSelect = selectBox(options.subjects, cls ? cls.monHocId : null, { placeholder: 'Chọn môn học' });
  const kySelect = selectBox(options.terms, cls ? cls.hocKyId : null, { placeholder: 'Chọn học kỳ' });
  const gvSelect = selectBox(options.teachers, cls ? cls.giangVienId : null, { placeholder: 'Chọn giảng viên' });
  const sucChuaInput = h('input', { type: 'number', name: 'sucChua', min: '1', step: '1', value: cls ? String(cls.sucChua) : '40', required: true });
  const submit = h('button', { class: 'btn primary', type: 'submit' }, editing ? 'Lưu thay đổi' : 'Mở lớp học phần');

  const form = h('form', {
    onSubmit: async event => {
      event.preventDefault();
      submit.disabled = true;
      try {
        const body = {
          ma: maInput.value,
          monHocId: monSelect.value,
          hocKyId: kySelect.value,
          giangVienId: gvSelect.value,
          sucChua: sucChuaInput.value,
        };
        if (editing) {
          await api('/api/classes/' + route.id, { method: 'PUT', body });
          notify('Đã cập nhật lớp học phần.');
          goHash('#/class/' + route.id);
        } else {
          const created = await api('/api/classes', { method: 'POST', body });
          notify('Đã mở lớp học phần.');
          goHash('#/class/' + created.id);
        }
      } catch (err) {
        notify(err.message || 'Không lưu được lớp học phần.', 'error');
        submit.disabled = false;
      }
    },
  },
    h('div', { class: 'card' },
      h('div', { class: 'form-grid' },
        field('Mã lớp học phần', maInput),
        field('Môn học', monSelect),
        field('Học kỳ', kySelect),
        field('Giảng viên phụ trách', gvSelect),
        field('Sức chứa', sucChuaInput)),
      editing ? h('p', { class: 'muted small' }, 'Sức chứa không được nhỏ hơn sĩ số hiện tại (' + cls.siSo + '). Không thể đổi môn học hoặc học kỳ khi lớp đã có sinh viên.') : null,
      h('div', { class: 'actions' }, submit, linkButton('Quay lại', editing ? '#/class/' + route.id : '#/classes'))));

  return h('div', null,
    pageHead(editing ? 'Sửa lớp học phần' : 'Mở lớp học phần', editing ? cls.ma + ' · ' + cls.monHoc : 'Chọn môn học, học kỳ, giảng viên và sức chứa.'),
    form);
}
