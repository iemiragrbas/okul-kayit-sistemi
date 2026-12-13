import { createId } from '../db.js';
import { store } from '../store.js';
import { escapeHtml, showToast } from '../utils.js';
import { alertBox, options, tableEmptyRow, teacherOptions } from '../ui.js';

var root = null;
var editingId = null;
var formMessage = null;

document.addEventListener('route:change', function () {
  editingId = null;
  formMessage = null;
});

function updateAlert() {
  var host = root && root.querySelector('#classFormAlert');
  if (!host) return;
  host.innerHTML = formMessage ? alertBox(formMessage.text, formMessage.type) : '';
}

function submitClass(event) {
  event.preventDefault();
  var form = event.currentTarget;
  form.classList.add('was-validated');
  formMessage = null;
  updateAlert();

  var gradeLevel = root.querySelector('#classLevel').value;
  var branchInput = root.querySelector('#classBranch');
  var branch = branchInput.value.trim().toLocaleUpperCase('tr');
  var room = root.querySelector('#classRoom').value.trim();
  var advisorTeacherId = root.querySelector('#classAdvisor').value;

  if (!gradeLevel || !branch || !/^[A-Z0-9]{1,3}$/.test(branch)) {
    branchInput.classList.add('is-invalid');
    formMessage = { type: 'danger', text: 'Şube 1-3 karakter olmalıdır (ör. A, B, 12A).' };
    updateAlert();
    return;
  }

  var name = gradeLevel + '-' + branch;
  var duplicate = store.state.classes.some(function (item) {
    return item.id !== editingId && item.name.toLocaleUpperCase('tr') === name.toLocaleUpperCase('tr');
  });

  if (duplicate) {
    formMessage = { type: 'danger', text: 'Bu isimde bir sınıf zaten var.' };
    updateAlert();
    return;
  }

  var payload = {
    name: name,
    gradeLevel: Number(gradeLevel),
    branch: branch,
    room: room,
    advisorTeacherId: advisorTeacherId
  };

  if (editingId) {
    var classItem = store.getClass(editingId);
    if (!classItem) {
      formMessage = { type: 'danger', text: 'Düzenlenen sınıf bulunamadı.' };
      updateAlert();
      return;
    }
    Object.assign(classItem, payload);
    store.save();
    showToast('Sınıf güncellendi.', 'success');
    editingId = null;
    render(root);
    return;
  }

  store.state.classes.push(Object.assign({ id: createId('cls') }, payload));
  store.save();
  showToast('Sınıf eklendi.', 'success');
  render(root);
}

function startEdit(id) {
  if (!store.getClass(id)) return;
  editingId = id;
  formMessage = null;
  render(root);
}

function deleteClass(id) {
  var classItem = store.getClass(id);
  if (!classItem) return;

  var studentCount = store.classStudentCount(id);
  if (studentCount > 0) {
    showToast('Bu sınıfta ' + studentCount + ' öğrenci var. Önce öğrencileri başka sınıfa taşıyın.', 'danger');
    return;
  }

  var assignments = store.assignmentsForClass(id);
  if (assignments.length > 0) {
    showToast('Bu sınıfa bağlı ders atamaları var. Önce atamaları silin.', 'danger');
    return;
  }

  var scheduleCount = store.scheduleHoursForClass(id);
  if (scheduleCount > 0) {
    showToast('Bu sınıfın ders programında kayıtlar var. Önce programı temizleyin.', 'danger');
    return;
  }

  if (!window.confirm(classItem.name + ' sınıfını silmek istediğinize emin misiniz?')) return;

  store.state.classes = store.state.classes.filter(function (item) { return item.id !== id; });
  store.save();
  if (editingId === id) editingId = null;
  showToast('Sınıf silindi.', 'success');
  render(root);
}

function tableHtml() {
  var classes = store.sortedClasses();

  if (!classes.length) {
    return '<div class="table-responsive"><table class="table mb-0"><thead>' + tableHead() + '</thead><tbody>' +
      tableEmptyRow(7, 'Henüz sınıf yok', 'Soldaki formdan ilk sınıfı oluşturun.') +
      '</tbody></table></div>';
  }

  var body = classes.map(function (item) {
    var advisor = item.advisorTeacherId ? store.teacherName(item.advisorTeacherId) : '—';
    var assignments = store.assignmentsForClass(item.id).length;

    return '' +
      '<tr' + (editingId === item.id ? ' class="table-warning"' : '') + '>' +
        '<td class="ps-3 fw-semibold">' + escapeHtml(item.name) + '</td>' +
        '<td>' + escapeHtml(item.gradeLevel) + '. sınıf</td>' +
        '<td><span class="badge badge-soft-primary">' + store.classStudentCount(item.id) + ' öğrenci</span></td>' +
        '<td>' + assignments + ' ders</td>' +
        '<td>' + escapeHtml(advisor) + '</td>' +
        '<td>' + escapeHtml(item.room || '—') + '</td>' +
        '<td class="text-end pe-3">' +
          '<div class="d-inline-flex gap-1">' +
            '<button type="button" class="btn btn-sm btn-outline-primary" data-edit-id="' + escapeHtml(item.id) + '">Düzenle</button>' +
            '<button type="button" class="btn btn-sm btn-outline-danger" data-delete-id="' + escapeHtml(item.id) + '">Sil</button>' +
          '</div>' +
        '</td>' +
      '</tr>';
  }).join('');

  return '<div class="table-responsive"><table class="table table-hover mb-0"><thead>' + tableHead() + '</thead><tbody>' + body + '</tbody></table></div>';
}

function tableHead() {
  return '' +
    '<tr>' +
      '<th class="ps-3">Sınıf</th>' +
      '<th>Seviye</th>' +
      '<th>Öğrenci</th>' +
      '<th>Ders Ataması</th>' +
      '<th>Danışman</th>' +
      '<th>Derslik</th>' +
      '<th class="text-end pe-3">İşlem</th>' +
    '</tr>';
}

export function render(container) {
  root = container;
  if (editingId && !store.getClass(editingId)) editingId = null;

  var editingClass = editingId ? store.getClass(editingId) : null;
  var data = editingClass || { gradeLevel: '', branch: '', room: '', advisorTeacherId: '' };
  var teachers = store.sortedTeachers();

  container.innerHTML = '<div id="classPage">' + '' +
    '<div class="row g-3 g-xl-4">' +
      '<div class="col-12 col-lg-4">' +
        '<div class="card" id="classFormCard">' +
          '<div class="card-header d-flex justify-content-between align-items-center">' +
            '<span>' + (editingClass ? 'Sınıf Düzenle' : 'Yeni Sınıf') + '</span>' +
            (editingClass ? '<span class="badge badge-soft-warning">Düzenleme</span>' : '') +
          '</div>' +
          '<div class="card-body">' +
            '<form id="classForm" class="row g-3" novalidate>' +
              '<div class="col-6">' +
                '<label class="form-label" for="classLevel">Seviye <span class="text-danger">*</span></label>' +
                '<select class="form-select" id="classLevel" required>' +
                  options([
                    { value: '9', label: '9. Sınıf' },
                    { value: '10', label: '10. Sınıf' },
                    { value: '11', label: '11. Sınıf' },
                    { value: '12', label: '12. Sınıf' }
                  ], data.gradeLevel, 'Seçin') +
                '</select>' +
                '<div class="invalid-feedback">Seviye seçin.</div>' +
              '</div>' +
              '<div class="col-6">' +
                '<label class="form-label" for="classBranch">Şube <span class="text-danger">*</span></label>' +
                '<input type="text" class="form-control" id="classBranch" value="' + escapeHtml(data.branch) + '" placeholder="A" maxlength="3" pattern="[A-Za-z0-9]{1,3}" required autocomplete="off">' +
                '<div class="invalid-feedback">Şube girin (A, B, 12A gibi).</div>' +
              '</div>' +
              '<div class="col-12">' +
                '<label class="form-label" for="classAdvisor">Danışman Öğretmen</label>' +
                '<select class="form-select" id="classAdvisor">' +
                  teacherOptions(teachers, data.advisorTeacherId, 'Danışman yok') +
                '</select>' +
              '</div>' +
              '<div class="col-12">' +
                '<label class="form-label" for="classRoom">Derslik</label>' +
                '<input type="text" class="form-control" id="classRoom" value="' + escapeHtml(data.room) + '" placeholder="Örn. B-201" autocomplete="off">' +
              '</div>' +
              '<div class="col-12 d-flex flex-wrap gap-2 pt-1">' +
                '<button type="submit" class="btn btn-primary">' + (editingClass ? 'Güncelle' : 'Sınıf Ekle') + '</button>' +
                (editingClass ? '<button type="button" class="btn btn-outline-secondary" id="cancelClassEdit">İptal</button>' : '') +
              '</div>' +
              '<div class="col-12" id="classFormAlert"></div>' +
              '<div class="col-12"><div class="hint-box">Sınıf adı <strong>seviye-şube</strong> biçiminde otomatik oluşur (ör. 10-A).</div></div>' +
            '</form>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="col-12 col-lg-8">' +
        '<div class="card h-100">' +
          '<div class="card-header d-flex justify-content-between align-items-center">' +
            '<span>Sınıf Listesi</span>' +
            '<span class="badge text-bg-light border">' + store.state.classes.length + ' sınıf</span>' +
          '</div>' +
          tableHtml() +
          '<div class="card-footer text-secondary small">' +
            'Bir sınıfı silmeden önce öğrencilerini başka sınıfa taşımalısınız.' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</div>';

  var page = root.querySelector('#classPage');

  var form = root.querySelector('#classForm');
  if (form) form.addEventListener('submit', submitClass);

  var cancel = root.querySelector('#cancelClassEdit');
  if (cancel) {
    cancel.addEventListener('click', function () {
      editingId = null;
      formMessage = null;
      render(root);
    });
  }

  var branch = root.querySelector('#classBranch');
  if (branch) {
    branch.addEventListener('input', function () {
      branch.classList.remove('is-invalid');
      branch.value = branch.value.toLocaleUpperCase('tr');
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
        deleteClass(deleteButton.getAttribute('data-delete-id'));
      }
    });
  }

  if (editingClass) {
    window.requestAnimationFrame(function () {
      var card = root.querySelector('#classFormCard');
      if (card && card.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
}
