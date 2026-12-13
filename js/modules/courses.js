import { createId } from '../db.js';
import { store } from '../store.js';
import { escapeHtml, showToast } from '../utils.js';
import { alertBox, tableEmptyRow } from '../ui.js';

var root = null;
var editingId = null;
var formMessage = null;

document.addEventListener('route:change', function () {
  editingId = null;
  formMessage = null;
});

function updateAlert() {
  var host = root && root.querySelector('#courseFormAlert');
  if (!host) return;
  host.innerHTML = formMessage ? alertBox(formMessage.text, formMessage.type) : '';
}

function submitCourse(event) {
  event.preventDefault();
  var form = event.currentTarget;
  form.classList.add('was-validated');
  formMessage = null;
  updateAlert();

  var nameInput = root.querySelector('#courseName');
  var codeInput = root.querySelector('#courseCode');
  var hoursInput = root.querySelector('#courseHours');
  var colorInput = root.querySelector('#courseColor');

  var name = nameInput.value.trim();
  var code = codeInput.value.trim().toLocaleUpperCase('tr');
  var weeklyHours = Number(hoursInput.value);
  var color = colorInput.value;

  if (!name || !code) {
    formMessage = { type: 'danger', text: 'Ders adı ve kodu zorunludur.' };
    updateAlert();
    return;
  }

  if (!Number.isFinite(weeklyHours) || weeklyHours < 1 || weeklyHours > 40) {
    hoursInput.classList.add('is-invalid');
    formMessage = { type: 'danger', text: 'Haftalık saat 1 ile 40 arasında olmalıdır.' };
    updateAlert();
    return;
  }

  var duplicate = store.state.courses.some(function (item) {
    if (item.id === editingId) return false;
    return item.name.toLocaleLowerCase('tr') === name.toLocaleLowerCase('tr') ||
      item.code.toLocaleUpperCase('tr') === code;
  });

  if (duplicate) {
    formMessage = { type: 'danger', text: 'Bu ders adı veya kodu zaten kullanılıyor.' };
    updateAlert();
    return;
  }

  var payload = {
    name: name,
    code: code,
    weeklyHours: Math.round(weeklyHours),
    color: color
  };

  if (editingId) {
    var course = store.getCourse(editingId);
    if (!course) {
      formMessage = { type: 'danger', text: 'Düzenlenen ders bulunamadı.' };
      updateAlert();
      return;
    }
    Object.assign(course, payload);
    store.save();
    showToast('Ders güncellendi.', 'success');
    editingId = null;
    render(root);
    return;
  }

  store.state.courses.push(Object.assign({ id: createId('crs') }, payload));
  store.save();
  showToast('Ders eklendi.', 'success');
  render(root);
}

function startEdit(id) {
  if (!store.getCourse(id)) return;
  editingId = id;
  formMessage = null;
  render(root);
}

function deleteCourse(id) {
  var course = store.getCourse(id);
  if (!course) return;

  var assignments = store.state.assignments.filter(function (item) { return item.courseId === id; });
  if (assignments.length) {
    showToast('Bu derse bağlı öğretmen atamaları var. Önce atamaları silin.', 'danger');
    return;
  }

  var schedule = store.state.schedule.filter(function (item) { return item.courseId === id; });
  if (schedule.length) {
    showToast('Bu ders ders programında kullanılıyor. Önce programdan kaldırın.', 'danger');
    return;
  }

  var grades = store.state.grades.filter(function (item) { return item.courseId === id; });
  if (grades.length) {
    showToast('Bu derse ait not kayıtları var. Önce notları silin.', 'danger');
    return;
  }

  if (!window.confirm(course.name + ' dersini silmek istediğinize emin misiniz?')) return;

  store.state.courses = store.state.courses.filter(function (item) { return item.id !== id; });
  store.save();
  if (editingId === id) editingId = null;
  showToast('Ders silindi.', 'success');
  render(root);
}

function tableHtml() {
  var courses = store.sortedCourses();

  if (!courses.length) {
    return '<div class="table-responsive"><table class="table mb-0"><thead>' + tableHead() + '</thead><tbody>' +
      tableEmptyRow(7, 'Henüz ders yok', 'Soldaki formdan ilk dersi ekleyin.') +
      '</tbody></table></div>';
  }

  var body = courses.map(function (course) {
    var assignments = store.state.assignments.filter(function (item) { return item.courseId === course.id; }).length;
    var scheduled = store.state.schedule.filter(function (item) { return item.courseId === course.id; }).length;

    return '' +
      '<tr' + (editingId === course.id ? ' class="table-warning"' : '') + '>' +
        '<td class="ps-3">' +
          '<div class="d-flex align-items-center gap-2">' +
            '<span class="d-inline-block rounded" style="width:10px;height:10px;background:' + escapeHtml(course.color) + '"></span>' +
            '<span class="fw-semibold">' + escapeHtml(course.name) + '</span>' +
          '</div>' +
        '</td>' +
        '<td><span class="badge badge-soft-secondary">' + escapeHtml(course.code) + '</span></td>' +
        '<td>' + escapeHtml(course.weeklyHours) + ' saat</td>' +
        '<td>' + assignments + ' sınıf</td>' +
        '<td>' + scheduled + ' saat</td>' +
        '<td class="text-end pe-3">' +
          '<div class="d-inline-flex gap-1">' +
            '<button type="button" class="btn btn-sm btn-outline-primary" data-edit-id="' + escapeHtml(course.id) + '">Düzenle</button>' +
            '<button type="button" class="btn btn-sm btn-outline-danger" data-delete-id="' + escapeHtml(course.id) + '">Sil</button>' +
          '</div>' +
        '</td>' +
      '</tr>';
  }).join('');

  return '<div class="table-responsive"><table class="table table-hover mb-0"><thead>' + tableHead() + '</thead><tbody>' + body + '</tbody></table></div>';
}

function tableHead() {
  return '' +
    '<tr>' +
      '<th class="ps-3">Ders</th>' +
      '<th>Kod</th>' +
      '<th>Haftalık</th>' +
      '<th>Atama</th>' +
      '<th>Planlanan</th>' +
      '<th class="text-end pe-3">İşlem</th>' +
    '</tr>';
}

export function render(container) {
  root = container;
  if (editingId && !store.getCourse(editingId)) editingId = null;

  var editingCourse = editingId ? store.getCourse(editingId) : null;
  var data = editingCourse || { name: '', code: '', weeklyHours: 2, color: '#3b82f6' };

  container.innerHTML = '' +
    '<div id="coursePage">' +
      '<div class="row g-3 g-xl-4">' +
        '<div class="col-12 col-lg-4">' +
          '<div class="card" id="courseFormCard">' +
            '<div class="card-header d-flex justify-content-between align-items-center">' +
              '<span>' + (editingCourse ? 'Ders Düzenle' : 'Yeni Ders') + '</span>' +
              (editingCourse ? '<span class="badge badge-soft-warning">Düzenleme</span>' : '') +
            '</div>' +
            '<div class="card-body">' +
              '<form id="courseForm" class="row g-3" novalidate>' +
                '<div class="col-12">' +
                  '<label class="form-label" for="courseName">Ders Adı <span class="text-danger">*</span></label>' +
                  '<input type="text" class="form-control" id="courseName" value="' + escapeHtml(data.name) + '" placeholder="Örn. Matematik" required autocomplete="off">' +
                  '<div class="invalid-feedback">Ders adı zorunludur.</div>' +
                '</div>' +
                '<div class="col-6">' +
                  '<label class="form-label" for="courseCode">Kod <span class="text-danger">*</span></label>' +
                  '<input type="text" class="form-control" id="courseCode" value="' + escapeHtml(data.code) + '" placeholder="MAT" maxlength="8" required autocomplete="off">' +
                  '<div class="invalid-feedback">Ders kodu zorunludur.</div>' +
                '</div>' +
                '<div class="col-6">' +
                  '<label class="form-label" for="courseHours">Haftalık Saat <span class="text-danger">*</span></label>' +
                  '<input type="number" class="form-control" id="courseHours" value="' + escapeHtml(data.weeklyHours) + '" min="1" max="40" step="1" required>' +
                  '<div class="invalid-feedback">1-40 arası bir değer girin.</div>' +
                '</div>' +
                '<div class="col-12">' +
                  '<label class="form-label" for="courseColor">Renk</label>' +
                  '<input type="color" class="form-control form-control-color" id="courseColor" value="' + escapeHtml(data.color) + '" title="Ders rengi">' +
                '</div>' +
                '<div class="col-12 d-flex flex-wrap gap-2 pt-1">' +
                  '<button type="submit" class="btn btn-primary">' + (editingCourse ? 'Güncelle' : 'Ders Ekle') + '</button>' +
                  (editingCourse ? '<button type="button" class="btn btn-outline-secondary" id="cancelCourseEdit">İptal</button>' : '') +
                '</div>' +
                '<div class="col-12" id="courseFormAlert"></div>' +
                '<div class="col-12"><div class="hint-box">Haftalık saat, ders programında önerilen ders yükünü belirler.</div></div>' +
              '</form>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="col-12 col-lg-8">' +
          '<div class="card h-100">' +
            '<div class="card-header d-flex justify-content-between align-items-center">' +
              '<span>Ders Listesi</span>' +
              '<span class="badge text-bg-light border">' + store.state.courses.length + ' ders</span>' +
            '</div>' +
            tableHtml() +
            '<div class="card-footer text-secondary small">Ders programında kullanılan dersler silinemez.</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';

  var page = root.querySelector('#coursePage');

  var form = root.querySelector('#courseForm');
  if (form) form.addEventListener('submit', submitCourse);

  var cancel = root.querySelector('#cancelCourseEdit');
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
        deleteCourse(deleteButton.getAttribute('data-delete-id'));
      }
    });
  }
}
