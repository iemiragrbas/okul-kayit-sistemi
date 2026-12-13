import { createId } from '../db.js';
import { store } from '../store.js';
import {
  compareNumberWithEmptyLast,
  compareStudentNo,
  compareText,
  escapeHtml,
  formatNumber,
  formatPercent,
  showToast,
  todayISO
} from '../utils.js';
import { alertBox, classOptions, sortHeader, statusBadge, tableEmptyRow } from '../ui.js';

var root = null;
var query = '';
var classFilter = '';
var sortKey = 'lastName';
var sortDir = 'asc';
var editingId = null;
var formMessage = null;

document.addEventListener('route:change', function () {
  editingId = null;
  formMessage = null;
});

function decorateStudents() {
  var textQuery = query.trim().toLocaleLowerCase('tr');

  var list = store.state.students.filter(function (student) {
    if (classFilter && student.classId !== classFilter) return false;
    if (!textQuery) return true;

    var haystack = [
      student.firstName,
      student.lastName,
      student.studentNo,
      student.guardianName,
      student.firstName + ' ' + student.lastName,
      student.lastName + ' ' + student.firstName
    ].join(' ').toLocaleLowerCase('tr');

    return haystack.indexOf(textQuery) !== -1;
  }).map(function (student) {
    return {
      student: student,
      average: store.studentAverage(student.id),
      className: store.className(student.classId),
      attendance: store.attendanceSummary(student.id)
    };
  });

  list.sort(function (a, b) {
    var cmp = 0;

    if (sortKey === 'studentNo') {
      cmp = compareStudentNo(a.student.studentNo, b.student.studentNo);
    } else if (sortKey === 'class') {
      cmp = compareText(a.className, b.className);
    } else if (sortKey === 'average') {
      cmp = compareNumberWithEmptyLast(a.average, b.average);
    } else if (sortKey === 'firstName') {
      cmp = compareText(a.student.firstName, b.student.firstName);
    } else {
      cmp = compareText(a.student.lastName, b.student.lastName);
    }

    if (cmp === 0) cmp = compareText(a.student.lastName, b.student.lastName);
    if (cmp === 0) cmp = compareText(a.student.firstName, b.student.firstName);
    if (cmp === 0) cmp = compareStudentNo(a.student.studentNo, b.student.studentNo);

    return sortDir === 'desc' ? -cmp : cmp;
  });

  return list;
}

function tableHtml() {
  var rows = decorateStudents();
  var passGrade = store.getSettings().passGrade;

  if (!store.state.students.length) {
    return '<table class="table table-hover mb-0"><thead>' + tableHead() + '</thead><tbody>' +
      tableEmptyRow(9, 'Henüz öğrenci yok', 'Soldaki formdan ilk öğrenciyi ekleyebilirsiniz.') +
      '</tbody></table>';
  }

  if (!rows.length) {
    return '<table class="table table-hover mb-0"><thead>' + tableHead() + '</thead><tbody>' +
      tableEmptyRow(9, 'Sonuç bulunamadı', 'Arama veya sınıf filtresini değiştirmeyi deneyin.') +
      '</tbody></table>';
  }

  var body = rows.map(function (item, index) {
    var student = item.student;
    var attendanceText = item.attendance.total
      ? item.attendance.absent + ' gün <span class="small text-secondary">(' + formatPercent(item.attendance.rate) + ' devam)</span>'
      : '<span class="text-secondary">Kayıt yok</span>';

    return '' +
      '<tr' + (editingId === student.id ? ' class="table-warning"' : '') + '>' +
        '<td class="ps-3 text-secondary">' + (index + 1) + '</td>' +
        '<td class="fw-semibold">' + escapeHtml(student.firstName) + '</td>' +
        '<td class="fw-semibold">' + escapeHtml(student.lastName) + '</td>' +
        '<td>' + escapeHtml(student.studentNo) + '</td>' +
        '<td><span class="badge badge-soft-primary">' + escapeHtml(item.className) + '</span></td>' +
        '<td>' + (item.average === null ? '<span class="text-secondary">—</span>' : '<span class="fw-semibold">' + escapeHtml(formatNumber(item.average)) + '</span>') + '</td>' +
        '<td>' + attendanceText + '</td>' +
        '<td>' + statusBadge(item.average, passGrade) + '</td>' +
        '<td class="text-end pe-3">' +
          '<div class="d-inline-flex gap-1">' +
            '<button type="button" class="btn btn-sm btn-outline-primary" data-edit-id="' + escapeHtml(student.id) + '">Düzenle</button>' +
            '<button type="button" class="btn btn-sm btn-outline-danger" data-delete-id="' + escapeHtml(student.id) + '">Sil</button>' +
          '</div>' +
        '</td>' +
      '</tr>';
  }).join('');

  return '<table class="table table-hover mb-0"><thead>' + tableHead() + '</thead><tbody>' + body + '</tbody></table>';
}

function tableHead() {
  return '' +
    '<tr>' +
      '<th scope="col" class="ps-3">#</th>' +
      '<th scope="col">' + sortHeader('firstName', 'Ad', sortKey, sortDir) + '</th>' +
      '<th scope="col">' + sortHeader('lastName', 'Soyad', sortKey, sortDir) + '</th>' +
      '<th scope="col">' + sortHeader('studentNo', 'Numara', sortKey, sortDir) + '</th>' +
      '<th scope="col">' + sortHeader('class', 'Sınıf', sortKey, sortDir) + '</th>' +
      '<th scope="col">' + sortHeader('average', 'Ortalama', sortKey, sortDir) + '</th>' +
      '<th scope="col">Devamsızlık</th>' +
      '<th scope="col">Durum</th>' +
      '<th scope="col" class="text-end pe-3">İşlem</th>' +
    '</tr>';
}

function updateTableArea() {
  if (!root) return;
  var rows = decorateStudents();
  var wrapper = root.querySelector('#studentTableWrap');
  var badge = root.querySelector('#studentCountBadge');
  var visible = root.querySelector('#studentVisibleCount');
  var clear = root.querySelector('#clearFilterBtn');

  if (wrapper) wrapper.innerHTML = tableHtml();
  if (badge) badge.textContent = store.state.students.length + ' kayıt';
  if (visible) visible.textContent = rows.length + ' / ' + store.state.students.length + ' kayıt gösteriliyor';
  if (clear) clear.classList.toggle('d-none', !query && !classFilter);
}

function updateFormAlert() {
  var host = root && root.querySelector('#studentFormAlert');
  if (!host) return;
  host.innerHTML = formMessage ? alertBox(formMessage.text, formMessage.type) : '';
}

function submitStudent(event) {
  event.preventDefault();
  var form = event.currentTarget;

  form.classList.add('was-validated');
  formMessage = null;
  updateFormAlert();

  if (!form.checkValidity()) {
    formMessage = { type: 'danger', text: 'Lütfen zorunlu alanları doldurun.' };
    updateFormAlert();
    return;
  }

  if (!store.state.classes.length) {
    formMessage = { type: 'danger', text: 'Öğrenci eklemeden önce bir sınıf oluşturmalısınız.' };
    updateFormAlert();
    return;
  }

  var studentNoInput = root.querySelector('#studentNo');
  var firstName = root.querySelector('#firstName').value.trim();
  var lastName = root.querySelector('#lastName').value.trim();
  var studentNo = studentNoInput.value.trim();
  var classId = root.querySelector('#classId').value;
  var guardianName = root.querySelector('#guardianName').value.trim();
  var guardianPhone = root.querySelector('#guardianPhone').value.trim();

  var duplicate = store.state.students.some(function (student) {
    return student.id !== editingId &&
      String(student.studentNo).toLocaleLowerCase('tr') === studentNo.toLocaleLowerCase('tr');
  });

  if (duplicate) {
    studentNoInput.classList.add('is-invalid');
    formMessage = { type: 'danger', text: 'Bu numaraya sahip başka bir öğrenci zaten kayıtlı.' };
    updateFormAlert();
    return;
  }

  var payload = {
    firstName: firstName,
    lastName: lastName,
    studentNo: studentNo,
    classId: classId,
    guardianName: guardianName,
    guardianPhone: guardianPhone
  };

  if (editingId) {
    var student = store.getStudent(editingId);
    if (!student) {
      formMessage = { type: 'danger', text: 'Düzenlenen öğrenci bulunamadı.' };
      updateFormAlert();
      return;
    }
    Object.assign(student, payload);
    store.save();
    showToast('Öğrenci bilgileri güncellendi.', 'success');
    editingId = null;
    render(root);
    return;
  }

  store.state.students.push(Object.assign({
    id: createId('std'),
    createdAt: todayISO()
  }, payload));

  store.save();
  showToast('Öğrenci başarıyla eklendi.', 'success');
  render(root);
}

function startEdit(id) {
  if (!store.getStudent(id)) return;
  editingId = id;
  formMessage = null;
  render(root);
  window.requestAnimationFrame(function () {
    var card = root.querySelector('#studentFormCard');
    if (card && card.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    var input = root.querySelector('#firstName');
    if (input) input.focus({ preventScroll: true });
  });
}

function deleteStudent(id) {
  var student = store.getStudent(id);
  if (!student) return;

  var label = store.studentName(student);
  if (!window.confirm(label + ' adlı öğrenciyi silmek istediğinize emin misiniz? Not ve devamsızlık kayıtları da silinir.')) {
    return;
  }

  store.state.students = store.state.students.filter(function (item) { return item.id !== id; });
  store.state.grades = store.state.grades.filter(function (item) { return item.studentId !== id; });
  store.state.attendance = store.state.attendance.filter(function (item) { return item.studentId !== id; });
  store.save();

  if (editingId === id) editingId = null;
  showToast('Öğrenci silindi.', 'success');
  render(root);
}

export function render(container) {
  root = container;

  if (editingId && !store.getStudent(editingId)) editingId = null;

  var classes = store.sortedClasses();
  if (classFilter && !classes.some(function (item) { return item.id === classFilter; })) {
    classFilter = '';
  }

  var editingStudent = editingId ? store.getStudent(editingId) : null;
  var formData = editingStudent || {
    firstName: '',
    lastName: '',
    studentNo: '',
    classId: '',
    guardianName: '',
    guardianPhone: ''
  };
  var noClasses = classes.length === 0;

  container.innerHTML = '' +
    '<div class="row g-3 g-xl-4">' +
      '<div class="col-12 col-xl-4">' +
        '<div class="card" id="studentFormCard">' +
          '<div class="card-header d-flex justify-content-between align-items-center gap-2">' +
            '<span>' + (editingStudent ? 'Öğrenci Düzenle' : 'Yeni Öğrenci') + '</span>' +
            (editingStudent ? '<span class="badge badge-soft-warning">Düzenleme modu</span>' : '') +
          '</div>' +
          '<div class="card-body">' +
            (noClasses
              ? '<div class="alert alert-warning py-2 small">Öğrenci eklemek için önce <a href="#/classes" class="alert-link">bir sınıf oluşturun</a>.</div>'
              : '') +
            '<form id="studentForm" class="row g-3" novalidate>' +
              '<div class="col-6">' +
                '<label class="form-label" for="firstName">Ad <span class="text-danger">*</span></label>' +
                '<input type="text" class="form-control" id="firstName" value="' + escapeHtml(formData.firstName) + '" placeholder="Ayşe" required autocomplete="off">' +
                '<div class="invalid-feedback">Ad zorunludur.</div>' +
              '</div>' +
              '<div class="col-6">' +
                '<label class="form-label" for="lastName">Soyad <span class="text-danger">*</span></label>' +
                '<input type="text" class="form-control" id="lastName" value="' + escapeHtml(formData.lastName) + '" placeholder="Yılmaz" required autocomplete="off">' +
                '<div class="invalid-feedback">Soyad zorunludur.</div>' +
              '</div>' +
              '<div class="col-6">' +
                '<label class="form-label" for="studentNo">Okul Numarası <span class="text-danger">*</span></label>' +
                '<input type="text" class="form-control" id="studentNo" value="' + escapeHtml(formData.studentNo) + '" placeholder="101" required inputmode="numeric" autocomplete="off">' +
                '<div class="invalid-feedback">Numara zorunludur.</div>' +
              '</div>' +
              '<div class="col-6">' +
                '<label class="form-label" for="classId">Sınıf <span class="text-danger">*</span></label>' +
                '<select class="form-select" id="classId" required' + (noClasses ? ' disabled' : '') + '>' +
                  classOptions(classes, formData.classId, 'Sınıf seçin') +
                '</select>' +
                '<div class="invalid-feedback">Sınıf seçimi zorunludur.</div>' +
              '</div>' +
              '<div class="col-12">' +
                '<label class="form-label" for="guardianName">Veli Adı Soyadı</label>' +
                '<input type="text" class="form-control" id="guardianName" value="' + escapeHtml(formData.guardianName) + '" placeholder="Opsiyonel" autocomplete="off">' +
              '</div>' +
              '<div class="col-12">' +
                '<label class="form-label" for="guardianPhone">Veli Telefonu</label>' +
                '<input type="tel" class="form-control" id="guardianPhone" value="' + escapeHtml(formData.guardianPhone) + '" placeholder="05xx xxx xx xx" autocomplete="off">' +
              '</div>' +
              '<div class="col-12 d-flex flex-wrap gap-2 pt-1">' +
                '<button type="submit" class="btn btn-primary" id="studentSubmitBtn"' + (noClasses ? ' disabled' : '') + '>' +
                  (editingStudent ? 'Güncelle' : 'Öğrenci Ekle') +
                '</button>' +
                (editingStudent ? '<button type="button" class="btn btn-outline-secondary" id="cancelEditBtn">İptal</button>' : '') +
              '</div>' +
              '<div class="col-12" id="studentFormAlert"></div>' +
            '</form>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="col-12 col-xl-8">' +
        '<div class="card h-100">' +
          '<div class="card-header">' +
            '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2">' +
              '<span>Öğrenci Listesi</span>' +
              '<span class="badge text-bg-light border" id="studentCountBadge">' + store.state.students.length + ' kayıt</span>' +
            '</div>' +
            '<div class="row g-2 mt-2">' +
              '<div class="col-12 col-md-7">' +
                '<input type="search" class="form-control form-control-sm" id="studentSearch" value="' + escapeHtml(query) + '" placeholder="Ad, soyad, numara veya veli ara..." autocomplete="off" aria-label="Öğrenci ara">' +
              '</div>' +
              '<div class="col-12 col-md-5">' +
                '<select class="form-select form-select-sm" id="studentClassFilter" aria-label="Sınıf filtresi">' +
                  classOptions(classes, classFilter, 'Tüm sınıflar') +
                '</select>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="table-responsive" id="studentTableWrap"></div>' +
          '<div class="card-footer d-flex flex-wrap justify-content-between align-items-center gap-2">' +
            '<small class="text-secondary" id="studentVisibleCount">0 / 0 kayıt gösteriliyor</small>' +
            '<button type="button" class="btn btn-sm btn-outline-secondary d-none" id="clearFilterBtn">Filtreyi temizle</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';

  updateTableArea();

  var form = root.querySelector('#studentForm');
  if (form) form.addEventListener('submit', submitStudent);

  var cancel = root.querySelector('#cancelEditBtn');
  if (cancel) {
    cancel.addEventListener('click', function () {
      editingId = null;
      formMessage = null;
      render(root);
    });
  }

  var search = root.querySelector('#studentSearch');
  if (search) {
    search.addEventListener('input', function () {
      query = search.value;
      updateTableArea();
    });
  }

  var filter = root.querySelector('#studentClassFilter');
  if (filter) {
    filter.addEventListener('change', function () {
      classFilter = filter.value;
      updateTableArea();
    });
  }

  var clear = root.querySelector('#clearFilterBtn');
  if (clear) {
    clear.addEventListener('click', function () {
      query = '';
      classFilter = '';
      if (search) search.value = '';
      if (filter) filter.value = '';
      updateTableArea();
    });
  }

  var wrapper = root.querySelector('#studentTableWrap');
  if (wrapper) {
    wrapper.addEventListener('click', function (event) {
      var sortTarget = event.target.closest('button[data-sort]');
      if (sortTarget) {
        var key = sortTarget.getAttribute('data-sort');
        if (sortKey === key) {
          sortDir = sortDir === 'asc' ? 'desc' : 'asc';
        } else {
          sortKey = key;
          sortDir = 'asc';
        }
        updateTableArea();
        return;
      }

      var editButton = event.target.closest('button[data-edit-id]');
      if (editButton) {
        startEdit(editButton.getAttribute('data-edit-id'));
        return;
      }

      var deleteButton = event.target.closest('button[data-delete-id]');
      if (deleteButton) {
        deleteStudent(deleteButton.getAttribute('data-delete-id'));
      }
    });
  }

  var studentNo = root.querySelector('#studentNo');
  if (studentNo) {
    studentNo.addEventListener('input', function () { studentNo.classList.remove('is-invalid'); });
  }
}
