import { createId } from '../db.js';
import { EXAM_TYPES, store } from '../store.js';
import { escapeHtml, formatNumber, round, showToast } from '../utils.js';
import { alertBox, classOptions, courseOptions, emptyState, statusBadge, tableEmptyRow } from '../ui.js';

var root = null;
var selectedClassId = '';
var selectedCourseId = '';
var message = null;

document.addEventListener('route:change', function () {
  message = null;
});

function updateAlert() {
  var host = root && root.querySelector('#gradeAlert');
  if (!host) return;
  host.innerHTML = message ? alertBox(message.text, message.type) : '';
}

function gradeStats(students, courseId) {
  var passGrade = store.getSettings().passGrade;
  var values = students.map(function (student) {
    return store.courseAverage(student.id, courseId);
  }).filter(function (value) { return value !== null; });

  var total = values.reduce(function (sum, value) { return sum + value; }, 0);
  var average = values.length ? round(total / values.length, 2) : null;
  var passed = values.filter(function (value) { return value >= passGrade; }).length;

  return {
    average: average,
    entered: values.length,
    passed: passed,
    failed: values.length - passed
  };
}

function tableHtml(students, courseId) {
  if (!students.length) {
    return '<div class="table-responsive"><table class="table mb-0"><thead>' + tableHead() + '</thead><tbody>' +
      tableEmptyRow(9, 'Bu sınıfta öğrenci yok', 'Not girmek için önce sınıfa öğrenci ekleyin.') +
      '</tbody></table></div>';
  }

  var passGrade = store.getSettings().passGrade;

  var body = students.map(function (student, index) {
    var entry = store.gradeEntry(student.id, courseId);
    var scores = entry ? entry.scores : {};
    var average = store.courseAverage(student.id, courseId);

    var scoreInputs = EXAM_TYPES.map(function (type) {
      var value = scores[type.key];
      return '<td class="text-center">' +
        '<input type="number" class="form-control form-control-sm score-input mx-auto" ' +
          'min="0" max="100" step="0.5" inputmode="decimal" ' +
          'data-student-id="' + escapeHtml(student.id) + '" data-score-key="' + escapeHtml(type.key) + '" ' +
          'value="' + (value === undefined ? '' : escapeHtml(value)) + '" ' +
          'aria-label="' + escapeHtml(student.firstName + ' ' + type.label) + '">' +
      '</td>';
    }).join('');

    return '' +
      '<tr>' +
        '<td class="ps-3 text-secondary">' + (index + 1) + '</td>' +
        '<td>' + escapeHtml(student.studentNo) + '</td>' +
        '<td class="fw-semibold">' + escapeHtml(store.studentName(student)) + '</td>' +
        scoreInputs +
        '<td class="fw-semibold">' + (average === null ? '<span class="text-secondary">—</span>' : escapeHtml(formatNumber(average))) + '</td>' +
        '<td>' + statusBadge(average, passGrade) + '</td>' +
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
      EXAM_TYPES.map(function (type) { return '<th class="text-center">' + escapeHtml(type.label) + '</th>'; }).join('') +
      '<th>Ortalama</th>' +
      '<th>Durum</th>' +
    '</tr>';
}

function saveScores() {
  var students = store.classStudents(selectedClassId);
  var inputs = Array.prototype.slice.call(root.querySelectorAll('#gradeTableBody input[data-student-id]'));
  var invalid = 0;

  inputs.forEach(function (input) {
    input.classList.remove('is-invalid');
    var raw = input.value.trim().replace(',', '.');
    if (raw === '') return;
    var value = Number(raw);
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      input.classList.add('is-invalid');
      invalid += 1;
    }
  });

  if (invalid) {
    message = { type: 'danger', text: 'Notlar 0 ile 100 arasında olmalıdır. Hatalı alanları kontrol edin.' };
    updateAlert();
    return;
  }

  var byStudent = {};

  inputs.forEach(function (input) {
    var studentId = input.getAttribute('data-student-id');
    var key = input.getAttribute('data-score-key');
    var raw = input.value.trim().replace(',', '.');
    if (raw === '') return;

    if (!byStudent[studentId]) byStudent[studentId] = {};
    byStudent[studentId][key] = Number(raw);
  });

  students.forEach(function (student) {
    var scores = byStudent[student.id] || {};
    var entry = store.gradeEntry(student.id, selectedCourseId);

    if (!Object.keys(scores).length) {
      if (entry) {
        store.state.grades = store.state.grades.filter(function (item) { return item.id !== entry.id; });
      }
      return;
    }

    if (entry) {
      entry.scores = scores;
    } else {
      store.state.grades.push({
        id: createId('grd'),
        studentId: student.id,
        courseId: selectedCourseId,
        scores: scores
      });
    }
  });

  if (!store.save()) return;

  showToast('Notlar kaydedildi.', 'success');
  message = null;
  render(root);
}

function clearScores() {
  var students = store.classStudents(selectedClassId);
  var studentIds = students.map(function (student) { return student.id; });

  var count = store.state.grades.filter(function (entry) {
    return entry.courseId === selectedCourseId && studentIds.indexOf(entry.studentId) !== -1;
  }).length;

  if (!count) {
    showToast('Bu ders için silinecek not kaydı yok.', 'info');
    return;
  }

  if (!window.confirm('Bu sınıfın ' + store.courseName(selectedCourseId) + ' dersine ait tüm notları silmek istediğinize emin misiniz?')) {
    return;
  }

  store.state.grades = store.state.grades.filter(function (entry) {
    return !(entry.courseId === selectedCourseId && studentIds.indexOf(entry.studentId) !== -1);
  });

  if (!store.save()) return;
  showToast('Notlar temizlendi.', 'success');
  message = null;
  render(root);
}

export function render(container) {
  root = container;

  var classes = store.sortedClasses();
  if (!classes.some(function (item) { return item.id === selectedClassId; })) {
    selectedClassId = classes.length ? classes[0].id : '';
  }

  if (!classes.length) {
    container.innerHTML = '<div class="card"><div class="card-body">' +
      emptyState('bi-door-open', 'Önce sınıf oluşturun', 'Not girmek için en az bir sınıf ve öğrenci gerekir.',
        '<a class="btn btn-primary btn-sm" href="#/classes">Sınıf Ekle</a>') +
      '</div></div>';
    return;
  }

  var courses = selectedClassId ? store.coursesForClass(selectedClassId) : [];
  if (!courses.some(function (item) { return item.id === selectedCourseId; })) {
    selectedCourseId = courses.length ? courses[0].id : '';
  }

  if (!courses.length) {
    container.innerHTML = '' +
      '<div class="card mb-3"><div class="card-body">' +
        '<div class="row g-2 align-items-end">' +
          '<div class="col-12 col-md-5">' +
            '<label class="form-label" for="gradeClassEmpty">Sınıf</label>' +
            '<select class="form-select" id="gradeClassEmpty">' + classOptions(classes, selectedClassId) + '</select>' +
          '</div>' +
        '</div>' +
      '</div></div>' +
      '<div class="card"><div class="card-body">' +
        emptyState('bi-journal-bookmark', 'Bu sınıf için ders yok',
          'Ders oluşturup sınıfa atadıktan sonra not girebilirsiniz.',
          '<a class="btn btn-primary btn-sm" href="#/courses">Ders Ekle</a> ' +
          '<a class="btn btn-outline-primary btn-sm" href="#/teachers">Ders Ata</a>') +
      '</div></div>';

    var emptyClass = root.querySelector('#gradeClassEmpty');
    if (emptyClass) {
      emptyClass.addEventListener('change', function () {
        selectedClassId = emptyClass.value;
        selectedCourseId = '';
        render(root);
      });
    }
    return;
  }

  var students = store.classStudents(selectedClassId);
  var stats = gradeStats(students, selectedCourseId);

  container.innerHTML = '' +
    '<div id="gradesPage">' +
      '<div class="card mb-3 mb-xl-4">' +
        '<div class="card-body">' +
          '<div class="row g-3 align-items-end">' +
            '<div class="col-12 col-md-4">' +
              '<label class="form-label" for="gradeClass">Sınıf</label>' +
              '<select class="form-select" id="gradeClass">' + classOptions(classes, selectedClassId) + '</select>' +
            '</div>' +
            '<div class="col-12 col-md-4">' +
              '<label class="form-label" for="gradeCourse">Ders</label>' +
              '<select class="form-select" id="gradeCourse">' + courseOptions(courses, selectedCourseId) + '</select>' +
            '</div>' +
            '<div class="col-12 col-md-4">' +
              '<div class="grade-summary justify-content-md-end">' +
                '<div class="summary-item"><strong>' + (stats.average === null ? '—' : formatNumber(stats.average)) + '</strong>Ders ortalaması</div>' +
                '<div class="summary-item"><strong class="text-success">' + stats.passed + '</strong>Geçen</div>' +
                '<div class="summary-item"><strong class="text-danger">' + stats.failed + '</strong>Kalan</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">' +
          '<span>Not Girişi • ' + escapeHtml(store.className(selectedClassId)) + ' / ' + escapeHtml(store.courseName(selectedCourseId)) + '</span>' +
          '<div class="d-flex gap-2">' +
            '<button type="button" class="btn btn-sm btn-outline-danger" id="clearGradesBtn">Temizle</button>' +
            '<button type="button" class="btn btn-sm btn-primary" id="saveGradesBtn">' +
              '<i class="bi bi-check2 me-1"></i>Notları Kaydet</button>' +
          '</div>' +
        '</div>' +
        '<div class="px-3 pt-3" id="gradeAlert"></div>' +
        '<div id="gradeTableBody">' + tableHtml(students, selectedCourseId) + '</div>' +
        '<div class="card-footer d-flex flex-wrap justify-content-between align-items-center gap-2">' +
          '<small class="text-secondary">' + stats.entered + ' / ' + students.length + ' öğrenciye not girildi.</small>' +
          '<small class="text-secondary">Boş bırakılan alanlar kaydedilmez. Geçme notu: ' + store.getSettings().passGrade + '</small>' +
        '</div>' +
      '</div>' +
    '</div>';

  updateAlert();

  var classSelect = root.querySelector('#gradeClass');
  if (classSelect) {
    classSelect.addEventListener('change', function () {
      selectedClassId = classSelect.value;
      selectedCourseId = '';
      message = null;
      render(root);
    });
  }

  var courseSelect = root.querySelector('#gradeCourse');
  if (courseSelect) {
    courseSelect.addEventListener('change', function () {
      selectedCourseId = courseSelect.value;
      message = null;
      render(root);
    });
  }

  var saveButton = root.querySelector('#saveGradesBtn');
  if (saveButton) saveButton.addEventListener('click', saveScores);

  var clearButton = root.querySelector('#clearGradesBtn');
  if (clearButton) clearButton.addEventListener('click', clearScores);

  root.querySelectorAll('#gradeTableBody input[data-student-id]').forEach(function (input) {
    input.addEventListener('input', function () { input.classList.remove('is-invalid'); });
  });
}
