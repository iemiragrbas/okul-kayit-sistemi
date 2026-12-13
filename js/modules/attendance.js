import { createId } from '../db.js';
import { store } from '../store.js';
import {
  ATTENDANCE_STATUSES,
  escapeHtml,
  formatPercent,
  showToast,
  todayISO
} from '../utils.js';
import { classOptions, emptyState, tableEmptyRow } from '../ui.js';

var root = null;
var selectedClassId = '';
var selectedDate = todayISO();

document.addEventListener('route:change', function () {
  // Selections intentionally persist between visits.
});

function statusSelect(studentId, current) {
  return '<select class="form-select form-select-sm attendance-select" data-attendance-student="' + escapeHtml(studentId) + '">' +
    ATTENDANCE_STATUSES.map(function (status) {
      return '<option value="' + status.key + '"' + (status.key === current ? ' selected' : '') + '>' + escapeHtml(status.label) + '</option>';
    }).join('') +
    '</select>';
}

function dayCounts(students) {
  var counts = { present: 0, absent: 0, late: 0, excused: 0, entered: 0 };
  students.forEach(function (student) {
    var record = store.attendanceFor(student.id, selectedDate);
    if (!record) return;
    counts.entered += 1;
    if (Object.prototype.hasOwnProperty.call(counts, record.status)) counts[record.status] += 1;
  });
  return counts;
}

function tableHtml(students) {
  if (!students.length) {
    return '<div class="table-responsive"><table class="table mb-0"><thead>' + tableHead() + '</thead><tbody>' +
      tableEmptyRow(6, 'Bu sınıfta öğrenci yok', 'Yoklama almak için sınıfa öğrenci ekleyin.') +
      '</tbody></table></div>';
  }

  var body = students.map(function (student, index) {
    var record = store.attendanceFor(student.id, selectedDate);
    var summary = store.attendanceSummary(student.id);

    return '' +
      '<tr>' +
        '<td class="ps-3 text-secondary">' + (index + 1) + '</td>' +
        '<td>' + escapeHtml(student.studentNo) + '</td>' +
        '<td class="fw-semibold">' + escapeHtml(store.studentName(student)) + '</td>' +
        '<td>' + statusSelect(student.id, record ? record.status : 'present') + '</td>' +
        '<td><input type="text" class="form-control form-control-sm" data-attendance-note="' + escapeHtml(student.id) + '" value="' + escapeHtml(record ? record.note : '') + '" placeholder="Açıklama (opsiyonel)" autocomplete="off"></td>' +
        '<td>' +
          (summary.total
            ? '<span class="fw-semibold">' + summary.absent + '</span> <span class="small text-secondary">gün yok</span>' +
              '<div class="small text-secondary">' + formatPercent(summary.rate) + ' devam</div>'
            : '<span class="text-secondary small">Kayıt yok</span>') +
        '</td>' +
      '</tr>';
  }).join('');

  return '<div class="table-responsive"><table class="table table-hover mb-0"><thead>' + tableHead() + '</thead><tbody>' + body + '</tbody></table></div>';
}

function tableHead() {
  return '' +
    '<tr>' +
      '<th class="ps-3">#</th>' +
      '<th>Numara</th>' +
      '<th>Ad Soyad</th>' +
      '<th>Durum</th>' +
      '<th>Açıklama</th>' +
      '<th>Genel Devam</th>' +
    '</tr>';
}

function saveAttendance() {
  var students = store.classStudents(selectedClassId);
  var selects = Array.prototype.slice.call(root.querySelectorAll('select[data-attendance-student]'));

  selects.forEach(function (select) {
    var studentId = select.getAttribute('data-attendance-student');
    var noteInput = root.querySelector('input[data-attendance-note="' + studentId.replace(/"/g, '\\"') + '"]');
    var note = noteInput ? noteInput.value.trim() : '';
    var status = select.value;
    var record = store.attendanceFor(studentId, selectedDate);

    if (record) {
      record.status = status;
      record.note = note;
    } else {
      store.state.attendance.push({
        id: createId('att'),
        studentId: studentId,
        date: selectedDate,
        status: status,
        note: note
      });
    }
  });

  if (!store.save()) return;

  showToast(students.length + ' öğrencinin yoklaması kaydedildi.', 'success');
  render(root);
}

function markAllPresent() {
  root.querySelectorAll('select[data-attendance-student]').forEach(function (select) {
    select.value = 'present';
  });
}

function clearDay() {
  var students = store.classStudents(selectedClassId);
  var studentIds = students.map(function (student) { return student.id; });

  var count = store.state.attendance.filter(function (item) {
    return item.date === selectedDate && studentIds.indexOf(item.studentId) !== -1;
  }).length;

  if (!count) {
    showToast('Bu tarih için silinecek yoklama kaydı yok.', 'info');
    return;
  }

  if (!window.confirm(selectedDate + ' tarihli yoklama kayıtları silinsin mi?')) return;

  store.state.attendance = store.state.attendance.filter(function (item) {
    return !(item.date === selectedDate && studentIds.indexOf(item.studentId) !== -1);
  });

  if (!store.save()) return;
  showToast('Yoklama kayıtları temizlendi.', 'success');
  render(root);
}

export function render(container) {
  root = container;

  var classes = store.sortedClasses();
  if (!classes.some(function (item) { return item.id === selectedClassId; })) {
    selectedClassId = classes.length ? classes[0].id : '';
  }

  if (!selectedDate) selectedDate = todayISO();

  if (!classes.length) {
    container.innerHTML = '<div class="card"><div class="card-body">' +
      emptyState('bi-door-open', 'Önce sınıf oluşturun', 'Yoklama almak için en az bir sınıf gerekir.',
        '<a class="btn btn-primary btn-sm" href="#/classes">Sınıf Ekle</a>') +
      '</div></div>';
    return;
  }

  var students = store.classStudents(selectedClassId);
  var counts = dayCounts(students);

  container.innerHTML = '' +
    '<div id="attendancePage">' +
      '<div class="card mb-3 mb-xl-4">' +
        '<div class="card-body">' +
          '<div class="row g-3 align-items-end">' +
            '<div class="col-12 col-md-4">' +
              '<label class="form-label" for="attendanceClass">Sınıf</label>' +
              '<select class="form-select" id="attendanceClass">' + classOptions(classes, selectedClassId) + '</select>' +
            '</div>' +
            '<div class="col-12 col-md-4">' +
              '<label class="form-label" for="attendanceDate">Tarih</label>' +
              '<input type="date" class="form-control" id="attendanceDate" value="' + escapeHtml(selectedDate) + '" max="' + escapeHtml(todayISO()) + '">' +
            '</div>' +
            '<div class="col-12 col-md-4 d-flex flex-wrap gap-2 justify-content-md-end">' +
              '<button type="button" class="btn btn-outline-secondary" id="markAllPresentBtn">Tümünü Var</button>' +
              '<button type="button" class="btn btn-outline-danger" id="clearAttendanceBtn">Temizle</button>' +
              '<button type="button" class="btn btn-primary" id="saveAttendanceBtn">' +
                '<i class="bi bi-check2 me-1"></i>Kaydet</button>' +
            '</div>' +
          '</div>' +

          '<div class="d-flex flex-wrap gap-2 mt-3 pt-3 border-top">' +
            '<span class="badge badge-soft-success">Var ' + counts.present + '</span>' +
            '<span class="badge badge-soft-danger">Yok ' + counts.absent + '</span>' +
            '<span class="badge badge-soft-warning">Geç ' + counts.late + '</span>' +
            '<span class="badge badge-soft-info">İzinli ' + counts.excused + '</span>' +
            '<span class="badge badge-soft-secondary">Girilen ' + counts.entered + ' / ' + students.length + '</span>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">' +
          '<span>Yoklama • ' + escapeHtml(store.className(selectedClassId)) + '</span>' +
          '<span class="badge text-bg-light border">' + escapeHtml(selectedDate) + '</span>' +
        '</div>' +
        '<div id="attendanceTableWrap">' + tableHtml(students) + '</div>' +
        '<div class="card-footer text-secondary small">' +
          'Kaydedilmemiş satırlar varsayılan olarak "Var" kabul edilir. Genel devam, tüm kayıtlı günlerin ortalamasıdır.' +
        '</div>' +
      '</div>' +
    '</div>';

  var classSelect = root.querySelector('#attendanceClass');
  if (classSelect) {
    classSelect.addEventListener('change', function () {
      selectedClassId = classSelect.value;
      render(root);
    });
  }

  var dateInput = root.querySelector('#attendanceDate');
  if (dateInput) {
    dateInput.addEventListener('change', function () {
      selectedDate = dateInput.value || todayISO();
      render(root);
    });
  }

  var saveButton = root.querySelector('#saveAttendanceBtn');
  if (saveButton) saveButton.addEventListener('click', saveAttendance);

  var markAllButton = root.querySelector('#markAllPresentBtn');
  if (markAllButton) markAllButton.addEventListener('click', markAllPresent);

  var clearButton = root.querySelector('#clearAttendanceBtn');
  if (clearButton) clearButton.addEventListener('click', clearDay);
}
