import { store } from './store.js';
import { render as dashboard } from './modules/dashboard.js';
import { render as students } from './modules/students.js';
import { render as classes } from './modules/classes.js';
import { render as courses } from './modules/courses.js';
import { render as teachers } from './modules/teachers.js';
import { render as schedule } from './modules/schedule.js';
import { render as grades } from './modules/grades.js';
import { render as attendance } from './modules/attendance.js';
import { render as reports } from './modules/reports.js';
import { render as users } from './modules/users.js';
import { render as settings } from './modules/settings.js';

var ROUTES = {
  dashboard: {
    title: 'Panel',
    subtitle: 'Okulun genel durumu ve günlük özet',
    render: dashboard
  },
  students: {
    title: 'Öğrenciler',
    subtitle: 'Kayıt, arama, filtreleme ve düzenleme',
    render: students
  },
  classes: {
    title: 'Sınıflar',
    subtitle: 'Şube, danışman öğretmen ve derslik yönetimi',
    render: classes
  },
  courses: {
    title: 'Dersler',
    subtitle: 'Ders tanımları ve haftalık ders saatleri',
    render: courses
  },
  teachers: {
    title: 'Öğretmenler',
    subtitle: 'Kadro ve ders atamaları',
    render: teachers
  },
  schedule: {
    title: 'Ders Programı',
    subtitle: 'Sınıf ve öğretmen bazlı haftalık program',
    render: schedule
  },
  grades: {
    title: 'Notlar',
    subtitle: 'Ders bazlı not girişi ve başarı durumu',
    render: grades
  },
  attendance: {
    title: 'Devamsızlık',
    subtitle: 'Günlük yoklama ve devam oranları',
    render: attendance
  },
  reports: {
    title: 'Raporlar',
    subtitle: 'Sınıf, not ve devamsızlık raporları',
    render: reports
  },
  users: {
    title: 'Kullanıcılar',
    subtitle: 'Görev ve sorumluluk kayıtları',
    render: users
  },
  settings: {
    title: 'Ayarlar',
    subtitle: 'Okul bilgileri, yedekleme ve veri yönetimi',
    render: settings
  }
};

var app = document.getElementById('app');

function parseRoute() {
  var raw = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  return Object.prototype.hasOwnProperty.call(ROUTES, raw) ? raw : 'dashboard';
}

function updateChrome(route) {
  var meta = ROUTES[route];
  var settings = store.getSettings();

  document.title = meta.title + ' • Okul Kayıt Sistemi';

  var title = document.getElementById('pageTitle');
  var subtitle = document.getElementById('pageSubtitle');
  if (title) title.textContent = meta.title;
  if (subtitle) subtitle.textContent = meta.subtitle;

  var school = document.getElementById('sidebarSchool');
  var sidebarYear = document.getElementById('sidebarYear');
  var topbarYear = document.getElementById('topbarYear');
  if (school) school.textContent = settings.schoolName || 'Yönetim Sistemi';
  if (sidebarYear) sidebarYear.textContent = settings.academicYear;
  if (topbarYear) topbarYear.textContent = settings.academicYear;

  document.querySelectorAll('[data-route]').forEach(function (link) {
    link.classList.toggle('active', link.getAttribute('data-route') === route);
  });
}

function closeMobileSidebar() {
  if (window.innerWidth >= 992) return;
  var sidebar = document.getElementById('sidebar');
  if (!sidebar || typeof bootstrap === 'undefined') return;
  var instance = bootstrap.Offcanvas.getInstance(sidebar);
  if (instance) instance.hide();
}

function renderApp() {
  var route = parseRoute();
  updateChrome(route);

  document.dispatchEvent(new CustomEvent('route:change', { detail: { route: route } }));

  if (!app) return;
  app.innerHTML = '';

  try {
    ROUTES[route].render(app);
  } catch (error) {
    console.error('Sayfa yüklenemedi:', error);
    app.innerHTML = '<div class="card"><div class="card-body">' +
      '<h2 class="h6 fw-bold">Sayfa yüklenirken hata oluştu</h2>' +
      '<p class="small text-secondary mb-3">Tarayıcı konsolunda ayrıntıyı kontrol edin. Sayfayı yenilemeyi deneyin.</p>' +
      '<button type="button" class="btn btn-sm btn-primary" onclick="window.location.reload()">Yenile</button>' +
      '</div></div>';
  }

  closeMobileSidebar();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function navigateFromSidebar(event) {
  var link = event.target.closest('a[data-route]');
  if (!link) return;
  closeMobileSidebar();
}

window.addEventListener('hashchange', renderApp);

var sidebarNav = document.getElementById('sidebarNav');
if (sidebarNav) sidebarNav.addEventListener('click', navigateFromSidebar);

if (!window.location.hash) {
  window.history.replaceState(null, '', '#/dashboard');
}

renderApp();
