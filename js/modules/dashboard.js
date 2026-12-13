import { store } from '../store.js';
import {
  escapeHtml,
  formatNumber,
  formatPercent,
  initials,
  todayISO,
  weekdayIndex,
  weekdayLabel
} from '../utils.js';
import { statCard, statusBadge, emptyState } from '../ui.js';

function classDistribution() {
  var classes = store.sortedClasses();
  if (!classes.length) {
    return emptyState('bi-door-open', 'Henüz sınıf yok', 'Sınıf oluşturduğunuzda dağılım burada görünür.',
      '<a class="btn btn-sm btn-primary" href="#/classes">Sınıf Ekle</a>');
  }

  var counts = classes.map(function (item) {
    return { name: item.name, count: store.classStudentCount(item.id) };
  });
  var max = Math.max.apply(null, counts.map(function (item) { return item.count; }).concat([1]));

  return counts.map(function (item) {
    var width = Math.max(2, Math.round((item.count / max) * 100));
    return '' +
      '<div class="dist-row">' +
        '<div class="dist-name">' + escapeHtml(item.name) + '</div>' +
        '<div class="dist-bar"><div class="dist-fill" style="width:' + width + '%"></div></div>' +
        '<div class="dist-count">' + item.count + '</div>' +
      '</div>';
  }).join('');
}

function todaySchedule() {
  var day = weekdayIndex();
  if (!day) {
    return emptyState('bi-calendar-x', 'Hafta sonu', 'Bugün ders programı bulunmuyor.');
  }

  var entries = store.state.schedule
    .filter(function (item) { return Number(item.day) === day; })
    .sort(function (a, b) {
      if (Number(a.slot) !== Number(b.slot)) return Number(a.slot) - Number(b.slot);
      return String(store.className(a.classId)).localeCompare(String(store.className(b.classId)), 'tr');
    });

  if (!entries.length) {
    return emptyState('bi-calendar3', weekdayLabel(day) + ' için ders yok',
      'Ders programına kayıt eklediğinizde burada görünür.',
      '<a class="btn btn-sm btn-outline-primary" href="#/schedule">Ders Programı</a>');
  }

  var list = entries.slice(0, 14).map(function (item) {
    return '' +
      '<div class="timeline-item">' +
        '<div class="timeline-slot">' + Number(item.slot) + '. ders</div>' +
        '<div class="timeline-main">' +
          '<strong>' + escapeHtml(store.className(item.classId)) + ' • ' + escapeHtml(store.courseName(item.courseId)) + '</strong>' +
          '<span>' + escapeHtml(store.teacherName(item.teacherId)) + '</span>' +
        '</div>' +
      '</div>';
  }).join('');

  return '<div class="timeline">' + list + '</div>' +
    (entries.length > 14 ? '<div class="small text-secondary mt-2">+ ' + (entries.length - 14) + ' ders daha</div>' : '');
}

function topStudents() {
  var students = store.state.students.map(function (student) {
    return { student: student, average: store.studentAverage(student.id) };
  }).filter(function (item) {
    return item.average !== null;
  }).sort(function (a, b) {
    return b.average - a.average;
  }).slice(0, 5);

  if (!students.length) {
    return emptyState('bi-clipboard-data', 'Henüz not girilmedi', 'Not girdikçe başarı sıralaması burada oluşur.',
      '<a class="btn btn-sm btn-outline-primary" href="#/grades">Not Gir</a>');
  }

  return students.map(function (item, index) {
    return '' +
      '<div class="d-flex align-items-center gap-2 py-2' + (index ? ' border-top' : '') + '">' +
        '<span class="avatar-initials">' + escapeHtml(initials(item.student.firstName, item.student.lastName)) + '</span>' +
        '<div class="min-w-0 flex-grow-1">' +
          '<div class="fw-semibold text-truncate">' + escapeHtml(store.studentName(item.student)) + '</div>' +
          '<div class="small text-secondary">' + escapeHtml(store.className(item.student.classId)) + ' • ' + escapeHtml(item.student.studentNo) + '</div>' +
        '</div>' +
        '<div class="text-end">' +
          '<div class="fw-bold">' + escapeHtml(formatNumber(item.average)) + '</div>' +
          '<div class="mt-1">' + statusBadge(item.average, store.getSettings().passGrade) + '</div>' +
        '</div>' +
      '</div>';
  }).join('');
}

function todayAttendance() {
  var today = todayISO();
  var counts = store.attendanceDayCounts(today);

  if (!counts.total) {
    return emptyState('bi-calendar-check', 'Bugün yoklama alınmadı', 'Devamsızlık sayfasından hızlıca yoklama girebilirsiniz.',
      '<a class="btn btn-sm btn-primary" href="#/attendance">Yoklama Al</a>');
  }

  var rate = counts.total ? Math.round(((counts.present + counts.late) / counts.total) * 1000) / 10 : 0;

  return '' +
    '<div class="d-flex align-items-end justify-content-between mb-3">' +
      '<div><div class="stat-value">' + escapeHtml(formatPercent(rate)) + '</div><div class="stat-label">Katılım oranı</div></div>' +
      '<span class="badge text-bg-light border">' + counts.total + ' kayıt</span>' +
    '</div>' +
    '<div class="row g-2 text-center">' +
      '<div class="col-3"><div class="summary-pill w-100 justify-content-center badge-soft-success">Var <strong>' + counts.present + '</strong></div></div>' +
      '<div class="col-3"><div class="summary-pill w-100 justify-content-center badge-soft-danger">Yok <strong>' + counts.absent + '</strong></div></div>' +
      '<div class="col-3"><div class="summary-pill w-100 justify-content-center badge-soft-warning">Geç <strong>' + counts.late + '</strong></div></div>' +
      '<div class="col-3"><div class="summary-pill w-100 justify-content-center badge-soft-info">İzinli <strong>' + counts.excused + '</strong></div></div>' +
    '</div>';
}

export function render(container) {
  var settings = store.getSettings();
  var students = store.state.students.length;
  var classes = store.state.classes.length;
  var teachers = store.state.teachers.length;
  var courses = store.state.courses.length;
  var totalScheduled = store.state.schedule.length;

  container.innerHTML = '' +
    '<div class="row g-3 g-xl-4 mb-3 mb-xl-4">' +
      '<div class="col-6 col-xl-3">' + statCard({ label: 'Öğrenci', value: students, icon: 'bi-people', tone: 'blue', hint: classes + ' sınıfta' }) + '</div>' +
      '<div class="col-6 col-xl-3">' + statCard({ label: 'Sınıf', value: classes, icon: 'bi-door-open', tone: 'violet', hint: 'Aktif şube' }) + '</div>' +
      '<div class="col-6 col-xl-3">' + statCard({ label: 'Öğretmen', value: teachers, icon: 'bi-person-badge', tone: 'green', hint: courses + ' ders' }) + '</div>' +
      '<div class="col-6 col-xl-3">' + statCard({ label: 'Haftalık Ders', value: totalScheduled, icon: 'bi-calendar3', tone: 'amber', hint: 'Planlanan saat' }) + '</div>' +
    '</div>' +

    '<div class="row g-3 g-xl-4 mb-3 mb-xl-4">' +
      '<div class="col-12 col-xl-7">' +
        '<div class="card h-100">' +
          '<div class="card-header d-flex justify-content-between align-items-center">' +
            '<span>Sınıf Dağılımı</span>' +
            '<a class="btn btn-sm btn-link text-decoration-none p-0" href="#/classes">Sınıflar <i class="bi bi-arrow-right"></i></a>' +
          '</div>' +
          '<div class="card-body">' + classDistribution() + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="col-12 col-xl-5">' +
        '<div class="card h-100">' +
          '<div class="card-header d-flex justify-content-between align-items-center">' +
            '<span>Bugünün Dersleri</span>' +
            '<a class="btn btn-sm btn-link text-decoration-none p-0" href="#/schedule">Program <i class="bi bi-arrow-right"></i></a>' +
          '</div>' +
          '<div class="card-body">' + todaySchedule() + '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +

    '<div class="row g-3 g-xl-4">' +
      '<div class="col-12 col-xl-7">' +
        '<div class="card h-100">' +
          '<div class="card-header d-flex justify-content-between align-items-center">' +
            '<span>Başarı Sıralaması</span>' +
            '<span class="badge text-bg-light border">İlk 5</span>' +
          '</div>' +
          '<div class="card-body">' + topStudents() + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="col-12 col-xl-5">' +
        '<div class="card h-100">' +
          '<div class="card-header d-flex justify-content-between align-items-center">' +
            '<span>Bugünkü Yoklama</span>' +
            '<a class="btn btn-sm btn-link text-decoration-none p-0" href="#/attendance">Giriş <i class="bi bi-arrow-right"></i></a>' +
          '</div>' +
          '<div class="card-body">' + todayAttendance() + '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +

    '<div class="hint-box mt-4 d-flex flex-wrap align-items-center gap-2">' +
      '<i class="bi bi-info-circle"></i>' +
      '<span><strong>' + escapeHtml(settings.academicYear) + '</strong> eğitim-öğretim yılı, ' + settings.term + '. dönem. Veriler bu tarayıcıda saklanır;</span>' +
      '<a href="#/settings" class="ms-auto">Yedek al</a>' +
    '</div>';
}
