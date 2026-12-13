import { createId } from '../db.js';
import { store, USER_ROLES } from '../store.js';
import { escapeHtml, showToast } from '../utils.js';
import { alertBox, options, tableEmptyRow, teacherOptions } from '../ui.js';

var root = null;
var editingId = null;
var formMessage = null;

document.addEventListener('route:change', function () {
  editingId = null;
  formMessage = null;
});

function roleMeta(role) {
  return USER_ROLES.find(function (item) { return item.key === role; }) || USER_ROLES[2];
}

function updateAlert() {
  var host = root && root.querySelector('#userFormAlert');
  if (!host) return;
  host.innerHTML = formMessage ? alertBox(formMessage.text, formMessage.type) : '';
}

function submitUser(event) {
  event.preventDefault();
  var form = event.currentTarget;
  form.classList.add('was-validated');
  formMessage = null;
  updateAlert();

  var nameInput = root.querySelector('#userName');
  var name = nameInput.value.trim();
  var role = root.querySelector('#userRole').value;
  var teacherId = root.querySelector('#userTeacher').value;
  var active = root.querySelector('#userActive').checked;

  if (!name || !role) {
    formMessage = { type: 'danger', text: 'Ad ve rol zorunludur.' };
    updateAlert();
    return;
  }

  var duplicate = store.state.users.some(function (item) {
    return item.id !== editingId && item.name.toLocaleLowerCase('tr') === name.toLocaleLowerCase('tr');
  });

  if (duplicate) {
    formMessage = { type: 'danger', text: 'Bu isimde bir kullanıcı zaten var.' };
    updateAlert();
    return;
  }

  var payload = { name: name, role: role, teacherId: teacherId, active: active };

  if (editingId) {
    var user = store.getUser(editingId);
    if (!user) {
      formMessage = { type: 'danger', text: 'Düzenlenen kullanıcı bulunamadı.' };
      updateAlert();
      return;
    }
    Object.assign(user, payload);
    store.save();
    showToast('Kullanıcı güncellendi.', 'success');
    editingId = null;
    render(root);
    return;
  }

  store.state.users.push(Object.assign({ id: createId('usr') }, payload));
  store.save();
  showToast('Kullanıcı eklendi.', 'success');
  render(root);
}

function startEdit(id) {
  if (!store.getUser(id)) return;
  editingId = id;
  formMessage = null;
  render(root);
}

function deleteUser(id) {
  var user = store.getUser(id);
  if (!user) return;
  if (!window.confirm(user.name + ' kullanıcısını silmek istediğinize emin misiniz?')) return;

  store.state.users = store.state.users.filter(function (item) { return item.id !== id; });
  store.save();
  if (editingId === id) editingId = null;
  showToast('Kullanıcı silindi.', 'success');
  render(root);
}

function tableHtml() {
  var users = store.state.users.slice().sort(function (a, b) {
    return String(a.name).localeCompare(String(b.name), 'tr');
  });

  if (!users.length) {
    return '<div class="table-responsive"><table class="table mb-0"><thead>' + tableHead() + '</thead><tbody>' +
      tableEmptyRow(5, 'Henüz kullanıcı yok', 'Soldaki formdan görevli ekleyebilirsiniz.') +
      '</tbody></table></div>';
  }

  var body = users.map(function (user) {
    var role = roleMeta(user.role);
    var teacher = user.teacherId ? store.teacherName(user.teacherId) : '—';

    return '' +
      '<tr' + (editingId === user.id ? ' class="table-warning"' : '') + '>' +
        '<td class="ps-3 fw-semibold">' + escapeHtml(user.name) + '</td>' +
        '<td><span class="badge ' + role.className + '">' + escapeHtml(role.label) + '</span></td>' +
        '<td>' + escapeHtml(teacher) + '</td>' +
        '<td>' + (user.active
          ? '<span class="badge badge-soft-success">Aktif</span>'
          : '<span class="badge badge-soft-secondary">Pasif</span>') + '</td>' +
        '<td class="text-end pe-3">' +
          '<div class="d-inline-flex gap-1">' +
            '<button type="button" class="btn btn-sm btn-outline-primary" data-edit-id="' + escapeHtml(user.id) + '">Düzenle</button>' +
            '<button type="button" class="btn btn-sm btn-outline-danger" data-delete-id="' + escapeHtml(user.id) + '">Sil</button>' +
          '</div>' +
        '</td>' +
      '</tr>';
  }).join('');

  return '<div class="table-responsive"><table class="table table-hover mb-0"><thead>' + tableHead() + '</thead><tbody>' + body + '</tbody></table></div>';
}

function tableHead() {
  return '' +
    '<tr>' +
      '<th class="ps-3">Kullanıcı</th>' +
      '<th>Rol</th>' +
      '<th>Bağlı Öğretmen</th>' +
      '<th>Durum</th>' +
      '<th class="text-end pe-3">İşlem</th>' +
    '</tr>';
}

export function render(container) {
  root = container;
  if (editingId && !store.getUser(editingId)) editingId = null;

  var editingUser = editingId ? store.getUser(editingId) : null;
  var data = editingUser || { name: '', role: 'teacher', teacherId: '', active: true };

  container.innerHTML = '' +
    '<div id="usersPage">' +
      '<div class="alert alert-info d-flex gap-2 align-items-start small">' +
        '<i class="bi bi-info-circle mt-1"></i>' +
        '<div>Bu sürüm tarayıcı tabanlıdır ve giriş/şifre doğrulaması içermez. Kullanıcı kayıtları yalnızca görev ve sorumluluk bilgisini tutar.</div>' +
      '</div>' +

      '<div class="row g-3 g-xl-4">' +
        '<div class="col-12 col-lg-4">' +
          '<div class="card" id="userFormCard">' +
            '<div class="card-header d-flex justify-content-between align-items-center">' +
              '<span>' + (editingUser ? 'Kullanıcı Düzenle' : 'Yeni Kullanıcı') + '</span>' +
              (editingUser ? '<span class="badge badge-soft-warning">Düzenleme</span>' : '') +
            '</div>' +
            '<div class="card-body">' +
              '<form id="userForm" class="row g-3" novalidate>' +
                '<div class="col-12">' +
                  '<label class="form-label" for="userName">Ad Soyad <span class="text-danger">*</span></label>' +
                  '<input type="text" class="form-control" id="userName" value="' + escapeHtml(data.name) + '" required autocomplete="off">' +
                  '<div class="invalid-feedback">Ad soyad zorunludur.</div>' +
                '</div>' +
                '<div class="col-12">' +
                  '<label class="form-label" for="userRole">Rol <span class="text-danger">*</span></label>' +
                  '<select class="form-select" id="userRole" required>' +
                    options(USER_ROLES.map(function (item) { return { value: item.key, label: item.label }; }), data.role) +
                  '</select>' +
                '</div>' +
                '<div class="col-12">' +
                  '<label class="form-label" for="userTeacher">Bağlı Öğretmen</label>' +
                  '<select class="form-select" id="userTeacher">' +
                    teacherOptions(store.sortedTeachers(), data.teacherId, 'Bağlantı yok') +
                  '</select>' +
                '</div>' +
                '<div class="col-12">' +
                  '<div class="form-check form-switch">' +
                    '<input class="form-check-input" type="checkbox" role="switch" id="userActive"' + (data.active ? ' checked' : '') + '>' +
                    '<label class="form-check-label" for="userActive">Aktif kullanıcı</label>' +
                  '</div>' +
                '</div>' +
                '<div class="col-12 d-flex flex-wrap gap-2 pt-1">' +
                  '<button type="submit" class="btn btn-primary">' + (editingUser ? 'Güncelle' : 'Kullanıcı Ekle') + '</button>' +
                  (editingUser ? '<button type="button" class="btn btn-outline-secondary" id="cancelUserEdit">İptal</button>' : '') +
                '</div>' +
                '<div class="col-12" id="userFormAlert"></div>' +
              '</form>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="col-12 col-lg-8">' +
          '<div class="card h-100">' +
            '<div class="card-header d-flex justify-content-between align-items-center">' +
              '<span>Kullanıcı Listesi</span>' +
              '<span class="badge text-bg-light border">' + store.state.users.length + ' kullanıcı</span>' +
            '</div>' +
            tableHtml() +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';

  var page = root.querySelector('#usersPage');

  var form = root.querySelector('#userForm');
  if (form) form.addEventListener('submit', submitUser);

  var cancel = root.querySelector('#cancelUserEdit');
  if (cancel) {
    cancel.addEventListener('click', function () {
      editingId = null;
      formMessage = null;
      render(root);
    });
  }

  if (page) {
    page.addEventListener('click', function (event) {
      var editButton = event.target.closest('button[data-edit-id]');
      if (editButton) {
        startEdit(editButton.getAttribute('data-edit-id'));
        return;
      }

      var deleteButton = event.target.closest('button[data-delete-id]');
      if (deleteButton) {
        deleteUser(deleteButton.getAttribute('data-delete-id'));
      }
    });
  }
}
