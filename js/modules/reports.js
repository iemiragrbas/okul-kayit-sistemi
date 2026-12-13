import { EXAM_TYPES, store } from '../store.js';
import {
  addDaysISO,
  downloadCsv,
  escapeHtml,
  formatDate,
  formatNumber,
  formatPercent,
  printHtml,
  round,
  slugify,
  statusInfo,
  todayISO
} from '../utils.js';
import { classOptions, courseOptions, emptyState, statusBadge, tableEmptyRow } from '../ui.js';

var root = null;
var activeTab = 'class';
var selectedClassId = '';
var selectedCourseId = '';
var fromDate = addDaysISO(todayISO(), -30);
var toDate = todayISO();
var reportActions = {};

function settingsSubtitle(extra) {
  var settings = store.getSettings();
  return '<span>' + escapeHtml(settings.schoolName) + '</span>' +
    '<span>' + escapeHtml(settings.academicYear) + ' • ' + settings.term + '. dönem</span>' +
    (extra ? '<span>' + escapeHtml(extra) + '</span>' : '');
}

function printTable(headers, rows) {
  return '<table><thead><tr>' + headers.map(function (header) {
    return '<th>' + escapeHtml(header) + '</th>';
  }).join('') + '</tr></thead><tbody>' +
    rows.map(function (row) {
      return '<tr>' + row.map(function (cell) {
        return '<td>' + escapeHtml(cell) + '</td>';
      }).join('') + '</tr>';
    }).join('') +
    '</tbody></table>';
}

function tabsHtml() {
  var tabs = [
    { key: 'class', label: 'Sınıf Raporu', icon: 'bi-people' },
    { key: 'grades', label: 'Not Raporu', icon: 'bi-clipboard-data' },
    { key: 'attendance', label: 'Devamsızlık Raporu', icon: 'bi-calendar-check' }
  ];

  return '<div class="card mb-3 mb-xl-4"><div class="card-body py-2">' +
    '<ul class="nav nav-pills gap-2">' +
      tabs.map(function (tab) {
        return '<li class="nav-item"><button type="button" class="nav-link' + (activeTab === tab.key ? ' active' : '') + '" data-report-tab="' + tab.key + '">' +
          '<i class="bi ' + tab.icon + ' me-1"></i>' + tab.label + '</button></li>';
      }).join('') +
    '</ul>' +
  '</div></div>';
}

function classReport() {
  var classes = store.sortedClasses();
  if (!classes.some(function (item) { return item.id === selectedClassId; })) {
    selectedClassId = classes.length ? classes[0].id : '';
  }

  if (!classes.length) {
    return '<div class="card"><div class="card-body">' +
      emptyState('bi-door-open', 'Önce sınıf oluşturun', 'Sınıf raporu için en az bir sınıf gerekir.',
        '<a class="btn btn-primary btn-sm" href="#/classes">Sınıf Ekle</a>') + '</div></div>';
  }

  var passGrade = store.getSettings().passGrade;
  var students = store.classStudents(selectedClassId);
  var rows = students.map(function (student, index) {
    var average = store.studentAverage(student.id);
    var attendance = store.attendanceSummary(student.id);
    var status = statusInfo(average, passGrade);
    return { student: student, average: average, attendance: attendance, status: status, index: index };
  });

  var averages = rows.map(function (row) { return row.average; }).filter(function (value) { return value !== null; });
  var classAverage = averages.length
    ? round(averages.reduce(function (sum, value) { return sum + value; }, 0) / averages.length, 2)
    : null;
  var passed = rows.filter(function (row) { return row.average !== null && row.average >= passGrade; }).length;

  var preview = '<div class="table-responsive"><table class="table table-hover mb-0"><thead><tr>' +
    '<th class="ps-3">#</th><th>Ad Soyad</th><th>Numara</th><th>Ortalama</th><th>Devamsızlık</th><th>Devam Oranı</th><th>Durum</th>' +
    '</tr></thead><tbody>' +
    (rows.length
      ? rows.map(function (row) {
          return '<tr>' +
            '<td class="ps-3 text-secondary">' + (row.index + 1) + '</td>' +
            '<td class="fw-semibold">' + escapeHtml(store.studentName(row.student)) + '</td>' +
            '<td>' + escapeHtml(row.student.studentNo) + '</td>' +
            '<td>' + (row.average === null ? '—' : escapeHtml(formatNumber(row.average))) + '</td>' +
            '<td>' + row.attendance.absent + ' gün</td>' +
            '<td>' + (row.attendance.rate === null ? '—' : escapeHtml(formatPercent(row.attendance.rate))) + '</td>' +
            '<td>' + statusBadge(row.average, passGrade) + '</td>' +
          '</tr>';
        }).join('')
      : tableEmptyRow(7, 'Bu sınıfta öğrenci yok', 'Rapor oluşturmak için sınıfa öğrenci ekleyin.')) +
    '</tbody></table></div>';

  var csvHeaders = ['#', 'Ad Soyad', 'Numara', 'Ortalama', 'Devamsızlık (gün)', 'Devam Oranı (%)', 'Durum'];
  var csvRows = rows.map(function (row) {
    return [
      row.index + 1,
      store.studentName(row.student),
      row.student.studentNo,
      row.average === null ? '' : formatNumber(row.average),
      row.attendance.absent,
      row.attendance.rate === null ? '' : formatNumber(row.attendance.rate, 1),
      row.status.label
    ];
  });

  function download() {
    downloadCsv('sinif-raporu-' + slugify(store.className(selectedClassId)) + '.csv', csvHeaders, csvRows);
  }

  function print() {
    printHtml(
      'Sınıf Raporu • ' + store.className(selectedClassId),
      settingsSubtitle(store.className(selectedClassId) + ' • ' + rows.length + ' öğrenci'),
      printTable(csvHeaders, csvRows)
    );
  }

  reportActions = { download: download, print: print };

  return '' +
    '<div class="card mb-3 mb-xl-4"><div class="card-body">' +
      '<div class="row g-3 align-items-end">' +
        '<div class="col-12 col-md-5">' +
          '<label class="form-label" for="reportClass">Sınıf</label>' +
          '<select class="form-select" id="reportClass">' + classOptions(classes, selectedClassId) + '</select>' +
        '</div>' +
        '<div class="col-12 col-md-7 d-flex flex-wrap gap-2 justify-content-md-end">' +
          '<button type="button" class="btn btn-outline-primary" id="reportClassCsv"><i class="bi bi-filetype-csv me-1"></i>CSV İndir</button>' +
          '<button type="button" class="btn btn-outline-secondary" id="reportClassPrint"><i class="bi bi-printer me-1"></i>Yazdır / PDF</button>' +
        '</div>' +
      '</div>' +
      '<div class="grade-summary mt-3 pt-3 border-top">' +
        '<div class="summary-item"><strong>' + rows.length + '</strong>Öğrenci</div>' +
        '<div class="summary-item"><strong>' + (classAverage === null ? '—' : formatNumber(classAverage)) + '</strong>Sınıf ortalaması</div>' +
        '<div class="summary-item"><strong class="text-success">' + passed + '</strong>Geçen</div>' +
        '<div class="summary-item"><strong class="text-danger">' + (rows.filter(function (row) { return row.average !== null; }).length - passed) + '</strong>Kalan</div>' +
      '</div>' +
    '</div></div>' +
    '<div class="card">' +
      '<div class="card-header">Rapor Önizleme</div>' +
      preview +
    '</div>';
}

function gradeReport() {
  var classes = store.sortedClasses();
  if (!classes.some(function (item) { return item.id === selectedClassId; })) {
    selectedClassId = classes.length ? classes[0].id : '';
  }

  if (!classes.length) {
    return '<div class="card"><div class="card-body">' +
      emptyState('bi-clipboard-data', 'Önce sınıf oluşturun', 'Not raporu için en az bir sınıf gerekir.',
        '<a class="btn btn-primary btn-sm" href="#/classes">Sınıf Ekle</a>') + '</div></div>';
  }

  var courses = store.coursesForClass(selectedClassId);
  if (!courses.some(function (item) { return item.id === selectedCourseId; })) {
    selectedCourseId = courses.length ? courses[0].id : '';
  }

  if (!courses.length) {
    return '<div class="card mb-3"><div class="card-body">' +
      '<label class="form-label" for="reportGradeClassEmpty">Sınıf</label>' +
      '<select class="form-select" id="reportGradeClassEmpty">' + classOptions(classes, selectedClassId) + '</select>' +
      '</div></div>' +
      '<div class="card"><div class="card-body">' +
      emptyState('bi-journal-bookmark', 'Bu sınıf için ders yok', 'Ders atadıktan sonra not raporu alabilirsiniz.',
        '<a class="btn btn-primary btn-sm" href="#/teachers">Ders Ata</a>') + '</div></div>';
  }

  var passGrade = store.getSettings().passGrade;
  var students = store.classStudents(selectedClassId);

  var rows = students.map(function (student) {
    var entry = store.gradeEntry(student.id, selectedCourseId);
    var scores = EXAM_TYPES.map(function (type) { return entry ? entry.scores[type.key] : undefined; });
    var average = store.courseAverage(student.id, selectedCourseId);
    return { student: student, scores: scores, average: average, status: statusInfo(average, passGrade) };
  });

  var averages = rows.map(function (row) { return row.average; }).filter(function (value) { return value !== null; });
  var courseAverage = averages.length
    ? round(averages.reduce(function (sum, value) { return sum + value; }, 0) / averages.length, 2)
    : null;

  var headers = ['#', 'Ad Soyad', 'Numara'].concat(EXAM_TYPES.map(function (type) { return type.label; })).concat(['Ortalama', 'Durum']);

  var preview = '<div class="table-responsive"><table class="table table-hover mb-0"><thead><tr>' +
    '<th class="ps-3">#</th><th>Ad Soyad</th><th>Numara</th>' +
    EXAM_TYPES.map(function (type) { return '<th class="text-center">' + escapeHtml(type.label) + '</th>'; }).join('') +
    '<th>Ortalama</th><th>Durum</th></tr></thead><tbody>' +
    (rows.length
      ? rows.map(function (row, index) {
          return '<tr>' +
            '<td class="ps-3 text-secondary">' + (index + 1) + '</td>' +
            '<td class="fw-semibold">' + escapeHtml(store.studentName(row.student)) + '</td>' +
            '<td>' + escapeHtml(row.student.studentNo) + '</td>' +
            row.scores.map(function (score) {
              return '<td class="text-center">' + (score === undefined ? '—' : escapeHtml(formatNumber(score))) + '</td>';
            }).join('') +
            '<td class="fw-semibold">' + (row.average === null ? '—' : escapeHtml(formatNumber(row.average))) + '</td>' +
            '<td>' + statusBadge(row.average, passGrade) + '</td>' +
          '</tr>';
        }).join('')
      : tableEmptyRow(3 + EXAM_TYPES.length + 2, 'Bu sınıfta öğrenci yok', 'Not raporu için önce öğrenci ekleyin.')) +
    '</tbody></table></div>';

  var csvRows = rows.map(function (row, index) {
    return [index + 1, store.studentName(row.student), row.student.studentNo]
      .concat(row.scores.map(function (score) { return score === undefined ? '' : formatNumber(score); }))
      .concat([row.average === null ? '' : formatNumber(row.average), row.status.label]);
  });

  function download() {
    downloadCsv('not-raporu-' + slugify(store.className(selectedClassId) + '-' + store.courseName(selectedCourseId)) + '.csv', headers, csvRows);
  }

  function print() {
    printHtml(
      'Not Raporu • ' + store.className(selectedClassId) + ' / ' + store.courseName(selectedCourseId),
      settingsSubtitle(store.className(selectedClassId) + ' • ' + store.courseName(selectedCourseId)),
      printTable(headers, csvRows)
    );
  }

  reportActions = { download: download, print: print };

  return '' +
    '<div class="card mb-3 mb-xl-4"><div class="card-body">' +
      '<div class="row g-3 align-items-end">' +
        '<div class="col-12 col-md-4">' +
          '<label class="form-label" for="reportGradeClass">Sınıf</label>' +
          '<select class="form-select" id="reportGradeClass">' + classOptions(classes, selectedClassId) + '</select>' +
        '</div>' +
        '<div class="col-12 col-md-4">' +
          '<label class="form-label" for="reportGradeCourse">Ders</label>' +
          '<select class="form-select" id="reportGradeCourse">' + courseOptions(courses, selectedCourseId) + '</select>' +
        '</div>' +
        '<div class="col-12 col-md-4 d-flex flex-wrap gap-2 justify-content-md-end">' +
          '<button type="button" class="btn btn-outline-primary" id="reportGradeCsv"><i class="bi bi-filetype-csv me-1"></i>CSV İndir</button>' +
          '<button type="button" class="btn btn-outline-secondary" id="reportGradePrint"><i class="bi bi-printer me-1"></i>Yazdır / PDF</button>' +
        '</div>' +
      '</div>' +
      '<div class="grade-summary mt-3 pt-3 border-top">' +
        '<div class="summary-item"><strong>' + rows.length + '</strong>Öğrenci</div>' +
        '<div class="summary-item"><strong>' + (courseAverage === null ? '—' : formatNumber(courseAverage)) + '</strong>Ders ortalaması</div>' +
        '<div class="summary-item"><strong>' + averages.length + '</strong>Not girilen</div>' +
      '</div>' +
    '</div></div>' +
    '<div class="card">' +
      '<div class="card-header">Rapor Önizleme</div>' +
      preview +
    '</div>';
}

function attendanceReport() {
  var classes = store.sortedClasses();
  if (!classes.some(function (item) { return item.id === selectedClassId; })) {
    selectedClassId = classes.length ? classes[0].id : '';
  }

  if (!classes.length) {
    return '<div class="card"><div class="card-body">' +
      emptyState('bi-calendar-check', 'Önce sınıf oluşturun', 'Devamsızlık raporu için en az bir sınıf gerekir.',
        '<a class="btn btn-primary btn-sm" href="#/classes">Sınıf Ekle</a>') + '</div></div>';
  }

  if (!fromDate) fromDate = addDaysISO(todayISO(), -30);
  if (!toDate) toDate = todayISO();

  var start = fromDate < toDate ? fromDate : toDate;
  var end = fromDate < toDate ? toDate : fromDate;
  var students = store.classStudents(selectedClassId);

  var rows = students.map(function (student) {
    var records = store.state.attendance.filter(function (item) {
      return item.studentId === student.id && item.date >= start && item.date <= end;
    });

    var counts = { present: 0, absent: 0, late: 0, excused: 0, total: records.length };
    records.forEach(function (record) {
      if (Object.prototype.hasOwnProperty.call(counts, record.status)) counts[record.status] += 1;
    });
    counts.rate = counts.total ? round(((counts.present + counts.late) / counts.total) * 100, 1) : null;
    return { student: student, counts: counts };
  });

  var totalRecords = rows.reduce(function (sum, row) { return sum + row.counts.total; }, 0);

  var headers = ['#', 'Ad Soyad', 'Numara', 'Var', 'Yok', 'Geç', 'İzinli', 'Toplam', 'Devam Oranı (%)'];

  var preview = '<div class="table-responsive"><table class="table table-hover mb-0"><thead><tr>' +
    '<th class="ps-3">#</th><th>Ad Soyad</th><th>Numara</th>' +
    '<th class="text-center">Var</th><th class="text-center">Yok</th><th class="text-center">Geç</th><th class="text-center">İzinli</th><th class="text-center">Toplam</th><th>Devam Oranı</th>' +
    '</tr></thead><tbody>' +
    (rows.length
      ? rows.map(function (row, index) {
          return '<tr>' +
            '<td class="ps-3 text-secondary">' + (index + 1) + '</td>' +
            '<td class="fw-semibold">' + escapeHtml(store.studentName(row.student)) + '</td>' +
            '<td>' + escapeHtml(row.student.studentNo) + '</td>' +
            '<td class="text-center">' + row.counts.present + '</td>' +
            '<td class="text-center text-danger">' + row.counts.absent + '</td>' +
            '<td class="text-center">' + row.counts.late + '</td>' +
            '<td class="text-center">' + row.counts.excused + '</td>' +
            '<td class="text-center">' + row.counts.total + '</td>' +
            '<td>' + (row.counts.rate === null ? '—' : escapeHtml(formatPercent(row.counts.rate))) + '</td>' +
          '</tr>';
        }).join('')
      : tableEmptyRow(9, 'Bu sınıfta öğrenci yok', 'Devamsızlık raporu için önce öğrenci ekleyin.')) +
    '</tbody></table></div>';

  var csvRows = rows.map(function (row, index) {
    return [
      index + 1,
      store.studentName(row.student),
      row.student.studentNo,
      row.counts.present,
      row.counts.absent,
      row.counts.late,
      row.counts.excused,
      row.counts.total,
      row.counts.rate === null ? '' : formatNumber(row.counts.rate, 1)
    ];
  });

  function download() {
    downloadCsv('devamsizlik-raporu-' + slugify(store.className(selectedClassId)) + '-' + start + '-' + end + '.csv', headers, csvRows);
  }

  function print() {
    printHtml(
      'Devamsızlık Raporu • ' + store.className(selectedClassId),
      settingsSubtitle(formatDate(start) + ' – ' + formatDate(end)),
      printTable(headers, csvRows)
    );
  }

  reportActions = { download: download, print: print };

  return '' +
    '<div class="card mb-3 mb-xl-4"><div class="card-body">' +
      '<div class="row g-3 align-items-end">' +
        '<div class="col-12 col-md-3">' +
          '<label class="form-label" for="reportAttendanceClass">Sınıf</label>' +
          '<select class="form-select" id="reportAttendanceClass">' + classOptions(classes, selectedClassId) + '</select>' +
        '</div>' +
        '<div class="col-6 col-md-2">' +
          '<label class="form-label" for="reportFrom">Başlangıç</label>' +
          '<input type="date" class="form-control" id="reportFrom" value="' + escapeHtml(fromDate) + '">' +
        '</div>' +
        '<div class="col-6 col-md-2">' +
          '<label class="form-label" for="reportTo">Bitiş</label>' +
          '<input type="date" class="form-control" id="reportTo" value="' + escapeHtml(toDate) + '">' +
        '</div>' +
        '<div class="col-12 col-md-5 d-flex flex-wrap gap-2 justify-content-md-end">' +
          '<button type="button" class="btn btn-outline-primary" id="reportAttendanceCsv"><i class="bi bi-filetype-csv me-1"></i>CSV İndir</button>' +
          '<button type="button" class="btn btn-outline-secondary" id="reportAttendancePrint"><i class="bi bi-printer me-1"></i>Yazdır / PDF</button>' +
        '</div>' +
      '</div>' +
      '<div class="grade-summary mt-3 pt-3 border-top">' +
        '<div class="summary-item"><strong>' + rows.length + '</strong>Öğrenci</div>' +
        '<div class="summary-item"><strong>' + totalRecords + '</strong>Yoklama kaydı</div>' +
        '<div class="summary-item"><strong>' + formatDate(start) + ' – ' + formatDate(end) + '</strong>Tarih aralığı</div>' +
      '</div>' +
    '</div></div>' +
    '<div class="card">' +
      '<div class="card-header">Rapor Önizleme</div>' +
      preview +
    '</div>';
}

export function render(container) {
  root = container;

  var content = activeTab === 'class' ? classReport() : activeTab === 'grades' ? gradeReport() : attendanceReport();

  container.innerHTML = '<div id="reportsPage">' + tabsHtml() + content + '</div>';

  var page = root.querySelector('#reportsPage');

  var actions = reportActions;

  if (page) {
    page.addEventListener('click', function (event) {
      var tabButton = event.target.closest('[data-report-tab]');
      if (tabButton) {
        activeTab = tabButton.getAttribute('data-report-tab');
        render(root);
        return;
      }

      if (event.target.closest('#reportClassCsv') || event.target.closest('#reportGradeCsv') || event.target.closest('#reportAttendanceCsv')) {
        if (actions.download) actions.download();
        return;
      }

      if (event.target.closest('#reportClassPrint') || event.target.closest('#reportGradePrint') || event.target.closest('#reportAttendancePrint')) {
        if (actions.print) actions.print();
      }
    });
  }

  var reportClass = root.querySelector('#reportClass');
  if (reportClass) {
    reportClass.addEventListener('change', function () {
      selectedClassId = reportClass.value;
      render(root);
    });
  }

  var emptyGradeClass = root.querySelector('#reportGradeClassEmpty');
  if (emptyGradeClass) {
    emptyGradeClass.addEventListener('change', function () {
      selectedClassId = emptyGradeClass.value;
      selectedCourseId = '';
      render(root);
    });
  }

  var reportGradeClass = root.querySelector('#reportGradeClass');
  if (reportGradeClass) {
    reportGradeClass.addEventListener('change', function () {
      selectedClassId = reportGradeClass.value;
      selectedCourseId = '';
      render(root);
    });
  }

  var reportGradeCourse = root.querySelector('#reportGradeCourse');
  if (reportGradeCourse) {
    reportGradeCourse.addEventListener('change', function () {
      selectedCourseId = reportGradeCourse.value;
      render(root);
    });
  }

  var reportAttendanceClass = root.querySelector('#reportAttendanceClass');
  if (reportAttendanceClass) {
    reportAttendanceClass.addEventListener('change', function () {
      selectedClassId = reportAttendanceClass.value;
      render(root);
    });
  }

  var reportFrom = root.querySelector('#reportFrom');
  if (reportFrom) {
    reportFrom.addEventListener('change', function () {
      fromDate = reportFrom.value || addDaysISO(todayISO(), -30);
      render(root);
    });
  }

  var reportTo = root.querySelector('#reportTo');
  if (reportTo) {
    reportTo.addEventListener('change', function () {
      toDate = reportTo.value || todayISO();
      render(root);
    });
  }
}
