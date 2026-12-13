import { STORAGE_KEY, normalizeState } from '../db.js';
import { buildDemoState } from '../demo.js';
import { store } from '../store.js';
import { downloadFile, escapeHtml, showToast, todayISO } from '../utils.js';

var root = null;

function storageBytes() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY) || '';
    return new Blob([raw]).size;
  } catch (error) {
    return 0;
  }
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

function refreshChrome() {
  var settings = store.getSettings();
  var schoolElement = document.getElementById('sidebarSchool');
  var sidebarYear = document.getElementById('sidebarYear');
  var topbarYear = document.getElementById('topbarYear');
  if (schoolElement) schoolElement.textContent = settings.schoolName;
  if (sidebarYear) sidebarYear.textContent = settings.academicYear;
  if (topbarYear) topbarYear.textContent = settings.academicYear;
}

function exportBackup() {
  var content = JSON.stringify(store.state, null, 2);
  downloadFile('okul-kayit-yedek-' + todayISO() + '.json', content, 'application/json;charset=utf-8');
  showToast('JSON yedeği indirildi.', 'success');
}

function importBackup(event) {
  var input = event.currentTarget;
  var file = input.files && input.files[0];
  if (!file) return;

  var reader = new FileReader();
  reader.onload = function () {
    try {
      var parsed = JSON.parse(String(reader.result));
      var knownKeys = ['students', 'classes', 'courses', 'teachers', 'assignments', 'schedule', 'grades', 'attendance', 'users'];
      var hasKnownArray = knownKeys.some(function (key) { return Array.isArray(parsed[key]); });

      if (!parsed || typeof parsed !== 'object' || !hasKnownArray) {
        throw new Error('Beklenen veri yapısı bulunamadı.');
      }

      var next = normalizeState(parsed);
      var summary = next.students.length + ' öğrenci, ' + next.classes.length + ' sınıf, ' +
        next.teachers.length + ' öğretmen, ' + next.assignments.length + ' ders ataması';

      if (!window.confirm('Bu yedek mevcut verilerin üzerine yazılacak.\n\n' + summary + '\n\nDevam edilsin mi?')) {
        input.value = '';
        return;
      }

      store.replace(next);
      showToast('Yedek geri yüklendi. Sayfa yenileniyor...', 'success');
      window.setTimeout(function () { window.location.reload(); }, 800);
    } catch (error) {
      console.error('Yedek okunamadı:', error);
      showToast('Geçersiz yedek dosyası. JSON dosyasını kontrol edin.', 'danger');
      input.value = '';
    }
  };
  reader.onerror = function () {
    showToast('Dosya okunamadı.', 'danger');
    input.value = '';
  };
  reader.readAsText(file);
}

function loadDemo() {
  if (!window.confirm('Örnek okul verileri yüklenecek ve mevcut kayıtların üzerine yazılacak. Devam edilsin mi?')) return;
  store.replace(buildDemoState());
  showToast('Örnek veriler yüklendi. Sayfa yenileniyor...', 'success');
  window.setTimeout(function () { window.location.reload(); }, 800);
}

function resetAll() {
  if (!window.confirm('TÜM veriler silinecek. Bu işlem geri alınamaz. Devam edilsin mi?')) return;
  if (!window.confirm('Son onay: tüm öğrenci, not, devamsızlık ve program kayıtları silinsin mi?')) return;
  store.reset();
  showToast('Tüm veriler silindi. Sayfa yenileniyor...', 'success');
  window.setTimeout(function () { window.location.reload(); }, 800);
}

export function render(container) {
  root = container;
  var settings = store.getSettings();
  var state = store.state;
  var bytes = storageBytes();

  container.innerHTML = '' +
    '<div id="settingsPage">' +
      '<div class="row g-3 g-xl-4 mb-3 mb-xl-4">' +
        '<div class="col-12 col-lg-6">' +
          '<div class="card h-100">' +
            '<div class="card-header">Okul Bilgileri</div>' +
            '<div class="card-body">' +
              '<form id="settingsForm" class="row g-3" novalidate>' +
                '<div class="col-12">' +
                  '<label class="form-label" for="schoolName">Okul Adı <span class="text-danger">*</span></label>' +
                  '<input type="text" class="form-control" id="schoolName" value="' + escapeHtml(settings.schoolName) + '" required autocomplete="off">' +
                  '<div class="invalid-feedback">Okul adı zorunludur.</div>' +
                '</div>' +
                '<div class="col-12 col-md-6">' +
                  '<label class="form-label" for="academicYear">Eğitim-Öğretim Yılı <span class="text-danger">*</span></label>' +
                  '<input type="text" class="form-control" id="academicYear" value="' + escapeHtml(settings.academicYear) + '" pattern="[0-9]{4}-[0-9]{4}" placeholder="2026-2027" required autocomplete="off">' +
                  '<div class="invalid-feedback">2026-2027 biçiminde girin.</div>' +
                '</div>' +
                '<div class="col-6 col-md-3">' +
                  '<label class="form-label" for="term">Dönem</label>' +
                  '<select class="form-select" id="term">' +
                    '<option value="1"' + (Number(settings.term) === 1 ? ' selected' : '') + '>1. Dönem</option>' +
                    '<option value="2"' + (Number(settings.term) === 2 ? ' selected' : '') + '>2. Dönem</option>' +
                  '</select>' +
                '</div>' +
                '<div class="col-6 col-md-3">' +
                  '<label class="form-label" for="passGrade">Geçme Notu</label>' +
                  '<input type="number" class="form-control" id="passGrade" value="' + escapeHtml(settings.passGrade) + '" min="0" max="100" step="1" required>' +
                  '<div class="invalid-feedback">0-100 arası girin.</div>' +
                '</div>' +
                '<div class="col-12">' +
                  '<button type="submit" class="btn btn-primary">' +
                    '<i class="bi bi-check2 me-1"></i>Ayarları Kaydet</button>' +
                '</div>' +
                '<div class="col-12"><div class="hint-box">Geçme notu; öğrenci durum rozetlerinde ve raporlarda kullanılır.</div></div>' +
              '</form>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="col-12 col-lg-6">' +
          '<div class="card h-100">' +
            '<div class="card-header">Veri Yönetimi</div>' +
            '<div class="card-body">' +
              '<div class="row g-2 mb-3">' +
                '<div class="col-4">' + miniStat(state.students.length, 'Öğrenci') + '</div>' +
                '<div class="col-4">' + miniStat(state.classes.length, 'Sınıf') + '</div>' +
                '<div class="col-4">' + miniStat(state.teachers.length, 'Öğretmen') + '</div>' +
                '<div class="col-4">' + miniStat(state.schedule.length, 'Ders saati') + '</div>' +
                '<div class="col-4">' + miniStat(state.grades.length, 'Not kaydı') + '</div>' +
                '<div class="col-4">' + miniStat(state.attendance.length, 'Yoklama') + '</div>' +
              '</div>' +
              '<div class="d-flex flex-wrap gap-2">' +
                '<button type="button" class="btn btn-outline-primary" id="exportBackupBtn">' +
                  '<i class="bi bi-download me-1"></i>JSON Yedek İndir</button>' +
                '<label class="btn btn-outline-secondary mb-0" for="importBackupInput">' +
                  '<i class="bi bi-upload me-1"></i>Yedeği Geri Yükle</label>' +
                '<input type="file" class="d-none" id="importBackupInput" accept="application/json,.json">' +
              '</div>' +
              '<hr>' +
              '<div class="d-flex flex-wrap gap-2">' +
                '<button type="button" class="btn btn-outline-success" id="loadDemoBtn">' +
                  '<i class="bi bi-stars me-1"></i>Örnek Verileri Yükle</button>' +
                '<button type="button" class="btn btn-outline-danger" id="resetDataBtn">' +
                  '<i class="bi bi-trash3 me-1"></i>Tüm Verileri Sil</button>' +
              '</div>' +
              '<div class="hint-box mt-3">Tarayıcı depolama kullanımı: <strong>' + escapeHtml(formatBytes(bytes)) + '</strong>. ' +
                'Veriler yalnızca bu tarayıcıda saklanır; düzenli yedek almanız önerilir.</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-header">Sistem Bilgisi</div>' +
        '<div class="card-body">' +
          '<div class="row g-3">' +
            '<div class="col-12 col-md-8">' +
              '<p class="mb-2 small">Bu uygulama sunucusuz (frontend-only) çalışır; veriler <code>localStorage</code> üzerinde tutulur. ' +
                'Giriş/şifre doğrulaması yoktur, bu nedenle ortak kullanılan bilgisayarlarda veri gizliliğine dikkat edin.</p>' +
              '<p class="mb-0 small text-secondary">Sürüm 2.0 • Modüller: öğrenci, sınıf, ders, öğretmen, ders ataması, haftalık program, not, devamsızlık, rapor.</p>' +
            '</div>' +
            '<div class="col-12 col-md-4 text-md-end">' +
              '<a class="btn btn-sm btn-outline-secondary" href="https://github.com/iemiragrbas/okul-kayit-sistemi" target="_blank" rel="noopener">' +
                '<i class="bi bi-github me-1"></i>Kaynak Kodu</a>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';

  function miniStat(value, label) {
    return '<div class="mini-stat border rounded-3 p-2"><span class="value">' + escapeHtml(value) + '</span><span class="label">' + escapeHtml(label) + '</span></div>';
  }

  var form = root.querySelector('#settingsForm');
  if (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      form.classList.add('was-validated');

      if (!form.checkValidity()) {
        showToast('Lütfen ayarları kontrol edin.', 'danger');
        return;
      }

      var passGrade = Number(root.querySelector('#passGrade').value);
      if (!Number.isFinite(passGrade) || passGrade < 0 || passGrade > 100) {
        showToast('Geçme notu 0 ile 100 arasında olmalıdır.', 'danger');
        return;
      }

      settings.schoolName = root.querySelector('#schoolName').value.trim();
      settings.academicYear = root.querySelector('#academicYear').value.trim();
      settings.term = Number(root.querySelector('#term').value);
      settings.passGrade = passGrade;

      if (!store.save()) return;
      refreshChrome();
      showToast('Okul bilgileri kaydedildi.', 'success');
      render(root);
    });
  }

  var exportButton = root.querySelector('#exportBackupBtn');
  if (exportButton) exportButton.addEventListener('click', exportBackup);

  var importInput = root.querySelector('#importBackupInput');
  if (importInput) importInput.addEventListener('change', importBackup);

  var demoButton = root.querySelector('#loadDemoBtn');
  if (demoButton) demoButton.addEventListener('click', loadDemo);

  var resetButton = root.querySelector('#resetDataBtn');
  if (resetButton) resetButton.addEventListener('click', resetAll);
}
