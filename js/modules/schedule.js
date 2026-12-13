import { createId } from '../db.js';
import { store } from '../store.js';
import {
  LESSON_SLOTS,
  WEEKDAYS,
  downloadCsv,
  escapeHtml,
  printHtml,
  showToast,
  slugify,
  weekdayLabel
} from '../utils.js';
import { classOptions, emptyState, teacherOptions } from '../ui.js';

var root = null;
var mode = 'class';
var selectedClassId = '';
var selectedTeacherId = '';
var currentCell = null;

document.addEventListener('route:change', function () {
  currentCell = null;
});

function selectedEntityId() {
  return mode === 'class' ? selectedClassId : selectedTeacherId;
}

function selectedName() {
  if (mode === 'class') return store.className(selectedClassId);
  return store.teacherName(selectedTeacherId);
}

function entriesForSelection() {
  if (mode === 'class') return store.scheduleForClass(selectedClassId);
  return store.scheduleForTeacher(selectedTeacherId);
}

function assignmentHoursForSelection() {
  if (mode === 'class') {
    return store.assignmentsForClass(selectedClassId).reduce(function (total, item) {
      return total + (Number(item.weeklyHours) || 0);
    }, 0);
  }
  return store.teacherWorkload(selectedTeacherId);
}

function gridHtml() {
  var readonly = mode !== 'class';

  var header = '<tr><th class="schedule-slot">Saat</th>' + WEEKDAYS.map(function (day) {
    return '<th>' + escapeHtml(day.label) + '</th>';
  }).join('') + '</tr>';

  var body = LESSON_SLOTS.map(function (slot) {
    var cells = WEEKDAYS.map(function (day) {
      var entry = mode === 'class'
        ? store.scheduleEntry(selectedClassId, day.value, slot.no)
        : store.teacherScheduleEntry(selectedTeacherId, day.value, slot.no);

      if (entry) {
        var course = store.getCourse(entry.courseId);
        var color = course ? course.color : '#3b82f6';
        var title = mode === 'class' ? store.courseName(entry.courseId) : store.className(entry.classId);
        var subtitle = mode === 'class' ? store.teacherName(entry.teacherId) : store.courseName(entry.courseId);

        return '<td class="schedule-cell' + (readonly ? ' is-readonly' : '') + '" data-day="' + day.value + '" data-slot="' + slot.no + '">' +
          '<div class="schedule-item" style="border-left-color:' + escapeHtml(color) + '">' +
            '<strong title="' + escapeHtml(title) + '">' + escapeHtml(title) + '</strong>' +
            '<span title="' + escapeHtml(subtitle) + '">' + escapeHtml(subtitle) + '</span>' +
          '</div>' +
        '</td>';
      }

      return '<td class="schedule-cell is-empty' + (readonly ? ' is-readonly' : '') + '" data-day="' + day.value + '" data-slot="' + slot.no + '"></td>';
    }).join('');

    return '<tr>' +
      '<th class="schedule-slot">' + slot.no + '. Ders<small>' + slot.start + '–' + slot.end + '</small></th>' +
      cells +
    '</tr>';
  }).join('');

  return '<div class="table-responsive"><table class="schedule-table table mb-0">' +
    '<thead>' + header + '</thead><tbody>' + body + '</tbody></table></div>';
}

function legendHtml() {
  var entries = entriesForSelection();
  var seen = {};
  var items = [];

  entries.forEach(function (entry) {
    if (seen[entry.courseId]) return;
    seen[entry.courseId] = true;
    var course = store.getCourse(entry.courseId);
    if (!course) return;
    items.push('<span class="legend-item"><span class="swatch" style="background:' + escapeHtml(course.color) + '"></span>' + escapeHtml(course.name) + '</span>');
  });

  if (!items.length) return '';
  return '<div class="schedule-legend mt-3">' + items.join('') + '</div>';
}

function controlsHtml() {
  var classes = store.sortedClasses();
  var teachers = store.sortedTeachers();
  var planned = entriesForSelection().length;
  var assigned = assignmentHoursForSelection();
  var hasSelection = mode === 'class' ? !!selectedClassId : !!selectedTeacherId;

  return '' +
    '<div class="card mb-3 mb-xl-4">' +
      '<div class="card-body">' +
        '<div class="schedule-toolbar">' +
          '<div>' +
            '<label class="form-label" for="scheduleMode">Görünüm</label>' +
            '<select class="form-select" id="scheduleMode">' +
              '<option value="class"' + (mode === 'class' ? ' selected' : '') + '>Sınıf Programı</option>' +
              '<option value="teacher"' + (mode === 'teacher' ? ' selected' : '') + '>Öğretmen Programı</option>' +
            '</select>' +
          '</div>' +
          '<div>' +
            '<label class="form-label" for="scheduleEntity">' + (mode === 'class' ? 'Sınıf' : 'Öğretmen') + '</label>' +
            '<select class="form-select" id="scheduleEntity"' + (!hasSelection ? ' disabled' : '') + '>' +
              (mode === 'class'
                ? classOptions(classes, selectedClassId, 'Sınıf seçin')
                : teacherOptions(teachers, selectedTeacherId, 'Öğretmen seçin')) +
            '</select>' +
          '</div>' +
          '<div class="ms-lg-auto d-flex flex-wrap gap-2">' +
            '<button type="button" class="btn btn-outline-primary" id="scheduleCsvBtn"' + (!hasSelection ? ' disabled' : '') + '>' +
              '<i class="bi bi-filetype-csv me-1"></i>CSV İndir</button>' +
            '<button type="button" class="btn btn-outline-secondary" id="schedulePrintBtn"' + (!hasSelection ? ' disabled' : '') + '>' +
              '<i class="bi bi-printer me-1"></i>Yazdır / PDF</button>' +
            (mode === 'class'
              ? '<button type="button" class="btn btn-outline-danger" id="scheduleClearBtn"' + (!hasSelection ? ' disabled' : '') + '>' +
                '<i class="bi bi-trash3 me-1"></i>Temizle</button>'
              : '') +
          '</div>' +
        '</div>' +
        (hasSelection
          ? '<div class="d-flex flex-wrap gap-3 mt-3 pt-3 border-top">' +
              '<span class="mini-stat"><span class="value">' + planned + ' / 40</span><span class="label">Planlanan ders saati</span></span>' +
              '<span class="mini-stat"><span class="value">' + assigned + ' saat</span><span class="label">' + (mode === 'class' ? 'Atanan ders yükü' : 'Toplam ders yükü') + '</span></span>' +
              '<span class="mini-stat"><span class="value">' + Math.max(0, assigned - planned) + ' saat</span><span class="label">Programa eklenecek</span></span>' +
            '</div>'
          : '') +
      '</div>' +
    '</div>';
}

function contentHtml() {
  var classes = store.sortedClasses();
  var teachers = store.sortedTeachers();

  if (mode === 'class' && !classes.length) {
    return '<div class="card"><div class="card-body">' + emptyState('bi-door-open', 'Önce sınıf oluşturun',
      'Ders programı hazırlamak için en az bir sınıf gerekir.',
      '<a class="btn btn-primary btn-sm" href="#/classes">Sınıf Ekle</a>') + '</div></div>';
  }

  if (mode === 'teacher' && !teachers.length) {
    return '<div class="card"><div class="card-body">' + emptyState('bi-person-badge', 'Önce öğretmen ekleyin',
      'Öğretmen programı görmek için en az bir öğretmen gerekir.',
      '<a class="btn btn-primary btn-sm" href="#/teachers">Öğretmen Ekle</a>') + '</div></div>';
  }

  if (!selectedEntityId()) {
    return '<div class="card"><div class="card-body">' + emptyState('bi-calendar3', 'Seçim yapın',
      'Programı görüntülemek için bir ' + (mode === 'class' ? 'sınıf' : 'öğretmen') + ' seçin.') + '</div></div>';
  }

  var planned = entriesForSelection().length;
  var assignments = mode === 'class' ? store.assignmentsForClass(selectedClassId) : [];

  var hint = '';
  if (mode === 'class' && !assignments.length) {
    hint = '<div class="alert alert-warning m-3 mb-0 py-2 small">' +
      'Bu sınıfa henüz ders ataması yapılmamış. Ders programına ders eklemek için ' +
      '<a href="#/teachers" class="alert-link">Ders Atamaları</a> bölümünü kullanın.</div>';
  }

  return '' +
    '<div class="card">' +
      '<div class="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">' +
        '<span>' + escapeHtml(selectedName()) + ' • Haftalık Ders Programı</span>' +
        '<span class="badge text-bg-light border">' + planned + ' ders saati</span>' +
      '</div>' +
      hint +
      '<div id="scheduleGrid">' + gridHtml() + '</div>' +
      '<div class="card-footer">' + legendHtml() +
        (mode === 'class' ? '<div class="small text-secondary mt-2">Boş bir hücreye tıklayarak ders ekleyebilirsiniz.</div>' : '') +
      '</div>' +
    '</div>';
}

function modalHtml() {
  return '' +
    '<div class="modal fade" id="slotModal" tabindex="-1" aria-hidden="true">' +
      '<div class="modal-dialog modal-dialog-centered">' +
        '<div class="modal-content">' +
          '<div class="modal-header">' +
            '<h2 class="modal-title fs-6" id="slotModalTitle">Ders Ekle</h2>' +
            '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Kapat"></button>' +
          '</div>' +
          '<div class="modal-body">' +
            '<div id="slotModalAlert" class="mb-2"></div>' +
            '<form id="slotForm" class="row g-3" novalidate>' +
              '<div class="col-12">' +
                '<label class="form-label" for="slotCourse">Ders</label>' +
                '<select class="form-select" id="slotCourse"></select>' +
              '</div>' +
              '<div class="col-12">' +
                '<div class="hint-box" id="slotInfo"></div>' +
              '</div>' +
            '</form>' +
          '</div>' +
          '<div class="modal-footer">' +
            '<button type="button" class="btn btn-outline-danger me-auto d-none" id="slotRemoveBtn">Dersi Kaldır</button>' +
            '<button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Vazgeç</button>' +
            '<button type="submit" form="slotForm" class="btn btn-primary" id="slotSaveBtn">Kaydet</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
}

function updateSlotInfo() {
  var select = root.querySelector('#slotCourse');
  var info = root.querySelector('#slotInfo');
  if (!select || !info) return;

  var courseId = select.value;
  if (!courseId) {
    info.innerHTML = '<span class="text-secondary">Bir ders seçin.</span>';
    return;
  }

  var assignment = store.assignmentForClassCourse(selectedClassId, courseId);
  if (!assignment) {
    info.innerHTML = '<span class="text-danger">Bu ders için atama bulunamadı.</span>';
    return;
  }

  var planned = store.scheduledCountForAssignment(assignment);
  var teacher = store.teacherName(assignment.teacherId);
  var over = planned > assignment.weeklyHours;

  info.innerHTML = '' +
    '<div class="d-flex justify-content-between gap-2"><span>Öğretmen</span><strong>' + escapeHtml(teacher) + '</strong></div>' +
    '<div class="d-flex justify-content-between gap-2 mt-1"><span>Atanan / planlanan</span>' +
      '<strong class="' + (over ? 'text-danger' : '') + '">' + planned + ' / ' + assignment.weeklyHours + ' saat</strong></div>' +
    (over ? '<div class="small text-danger mt-1">Bu ders atanan saatten fazla planlanmış.</div>' : '');
}

function openSlotModal(day, slot) {
  if (mode !== 'class' || !selectedClassId) return;

  var entry = store.scheduleEntry(selectedClassId, day, slot);
  currentCell = { day: day, slot: slot, entry: entry };

  var modalElement = root.querySelector('#slotModal');
  if (!modalElement) return;

  var assignments = store.assignmentsForClass(selectedClassId).slice().sort(function (a, b) {
    return String(store.courseName(a.courseId)).localeCompare(String(store.courseName(b.courseId)), 'tr');
  });

  var select = root.querySelector('#slotCourse');
  var optionsHtml = '<option value="">Ders seçin</option>';
  assignments.forEach(function (assignment) {
    optionsHtml += '<option value="' + escapeHtml(assignment.courseId) + '">' +
      escapeHtml(store.courseName(assignment.courseId)) + ' — ' + escapeHtml(store.teacherName(assignment.teacherId)) +
      '</option>';
  });

  if (entry && !assignments.some(function (item) { return item.courseId === entry.courseId; })) {
    optionsHtml += '<option value="' + escapeHtml(entry.courseId) + '">' +
      escapeHtml(store.courseName(entry.courseId)) + ' — ' + escapeHtml(store.teacherName(entry.teacherId)) +
      '</option>';
  }

  select.innerHTML = optionsHtml;
  select.value = entry ? entry.courseId : '';
  select.disabled = !assignments.length;

  var title = root.querySelector('#slotModalTitle');
  title.textContent = store.className(selectedClassId) + ' • ' + weekdayLabel(day) + ' ' + slot + '. Ders';

  var alertHost = root.querySelector('#slotModalAlert');
  alertHost.innerHTML = assignments.length
    ? ''
    : '<div class="alert alert-warning py-2 small mb-0">Bu sınıfa ders ataması yapılmamış. <a href="#/teachers" class="alert-link">Ders Atamaları</a> bölümünden atama ekleyin.</div>';

  var removeButton = root.querySelector('#slotRemoveBtn');
  removeButton.classList.toggle('d-none', !entry);

  var saveButton = root.querySelector('#slotSaveBtn');
  saveButton.disabled = !assignments.length;

  updateSlotInfo();

  var modal = bootstrap.Modal.getOrCreateInstance(modalElement);
  modal.show();
}

function closeModalAnd(modalElement, callback) {
  var modal = bootstrap.Modal.getOrCreateInstance(modalElement);
  var done = false;
  function finish() {
    if (done) return;
    done = true;
    callback();
  }
  modalElement.addEventListener('hidden.bs.modal', finish, { once: true });
  modal.hide();
  window.setTimeout(finish, 400);
}

function saveSlot(event) {
  event.preventDefault();
  if (!currentCell || mode !== 'class') return;

  var select = root.querySelector('#slotCourse');
  var courseId = select ? select.value : '';
  var alertHost = root.querySelector('#slotModalAlert');
  if (!courseId) {
    if (alertHost) alertHost.innerHTML = '<div class="alert alert-danger py-2 small mb-0">Bir ders seçin.</div>';
    return;
  }

  var assignment = store.assignmentForClassCourse(selectedClassId, courseId);
  if (!assignment) {
    if (alertHost) alertHost.innerHTML = '<div class="alert alert-danger py-2 small mb-0">Bu ders için öğretmen ataması bulunamadı.</div>';
    return;
  }

  var entry = currentCell.entry;
  var conflict = store.teacherConflict(assignment.teacherId, currentCell.day, currentCell.slot, entry ? entry.id : null);

  if (conflict) {
    if (alertHost) {
      alertHost.innerHTML = '<div class="alert alert-danger py-2 small mb-0">' +
        escapeHtml(store.teacherName(assignment.teacherId)) + ' bu saatte ' +
        escapeHtml(store.className(conflict.classId)) + ' sınıfında ders veriyor. Lütfen başka bir saat seçin.</div>';
    }
    return;
  }

  if (entry) {
    entry.courseId = courseId;
    entry.teacherId = assignment.teacherId;
  } else {
    store.state.schedule.push({
      id: createId('sch'),
      classId: selectedClassId,
      courseId: courseId,
      teacherId: assignment.teacherId,
      day: currentCell.day,
      slot: currentCell.slot
    });
  }

  store.save();
  showToast(entry ? 'Ders güncellendi.' : 'Ders programa eklendi.', 'success');
  var modalElement = root.querySelector('#slotModal');
  closeModalAnd(modalElement, function () { currentCell = null; render(root); });
}

function removeSlot() {
  if (!currentCell || !currentCell.entry) return;
  if (!window.confirm('Bu dersi programdan kaldırmak istediğinize emin misiniz?')) return;

  var entryId = currentCell.entry.id;
  store.state.schedule = store.state.schedule.filter(function (item) { return item.id !== entryId; });
  store.save();
  showToast('Ders programdan kaldırıldı.', 'success');

  var modalElement = root.querySelector('#slotModal');
  closeModalAnd(modalElement, function () { currentCell = null; render(root); });
}

function scheduleRows() {
  var entries = entriesForSelection();
  return entries.slice().sort(function (a, b) {
    if (Number(a.day) !== Number(b.day)) return Number(a.day) - Number(b.day);
    return Number(a.slot) - Number(b.slot);
  }).map(function (entry) {
    if (mode === 'class') {
      return [weekdayLabel(entry.day), entry.slot + '. ders', store.className(entry.classId), store.courseName(entry.courseId), store.teacherName(entry.teacherId)];
    }
    return [weekdayLabel(entry.day), entry.slot + '. ders', store.className(entry.classId), store.courseName(entry.courseId)];
  });
}

function downloadSchedule() {
  if (!selectedEntityId()) return;
  var rows = scheduleRows();
  if (!rows.length) {
    showToast('İndirilecek ders kaydı yok. Önce programa ders ekleyin.', 'info');
    return;
  }

  var headers = mode === 'class'
    ? ['Gün', 'Saat', 'Sınıf', 'Ders', 'Öğretmen']
    : ['Gün', 'Saat', 'Sınıf', 'Ders'];
  var name = slugify((mode === 'class' ? 'ders-programi-' : 'ogretmen-programi-') + selectedName());
  downloadCsv(name + '.csv', headers, rows);
  showToast('Ders programı CSV olarak indirildi.', 'success');
}

function printableGrid() {
  var header = '<tr><th>Saat</th>' + WEEKDAYS.map(function (day) {
    return '<th>' + escapeHtml(day.label) + '</th>';
  }).join('') + '</tr>';

  var body = LESSON_SLOTS.map(function (slot) {
    var cells = WEEKDAYS.map(function (day) {
      var entry = mode === 'class'
        ? store.scheduleEntry(selectedClassId, day.value, slot.no)
        : store.teacherScheduleEntry(selectedTeacherId, day.value, slot.no);

      if (!entry) return '<td></td>';
      var first = mode === 'class' ? store.courseName(entry.courseId) : store.className(entry.classId);
      var second = mode === 'class' ? store.teacherName(entry.teacherId) : store.courseName(entry.courseId);
      return '<td><div><strong>' + escapeHtml(first) + '</strong></div><div class="muted">' + escapeHtml(second) + '</div></td>';
    }).join('');

    return '<tr><th>' + slot.no + '. Ders<br><span class="muted">' + slot.start + '–' + slot.end + '</span></th>' + cells + '</tr>';
  }).join('');

  return '<table class="schedule-table"><thead>' + header + '</thead><tbody>' + body + '</tbody></table>';
}

function printSchedule() {
  if (!selectedEntityId()) return;

  var settings = store.getSettings();
  var title = selectedName() + ' Haftalık Ders Programı';
  var subtitle = '<span>' + escapeHtml(settings.schoolName) + '</span>' +
    '<span>' + escapeHtml(settings.academicYear) + ' • ' + settings.term + '. dönem</span>';

  printHtml(title, subtitle, printableGrid());
}

function clearSchedule() {
  if (mode !== 'class' || !selectedClassId) return;
  var count = store.scheduleHoursForClass(selectedClassId);
  if (!count) {
    showToast('Bu sınıfın programında silinecek ders yok.', 'info');
    return;
  }

  if (!window.confirm(store.className(selectedClassId) + ' sınıfının tüm ders programı silinsin mi?')) return;

  store.state.schedule = store.state.schedule.filter(function (item) { return item.classId !== selectedClassId; });
  store.save();
  showToast('Sınıfın ders programı temizlendi.', 'success');
  render(root);
}

export function render(container) {
  root = container;

  var classes = store.sortedClasses();
  var teachers = store.sortedTeachers();

  if (!classes.some(function (item) { return item.id === selectedClassId; })) {
    selectedClassId = classes.length ? classes[0].id : '';
  }
  if (!teachers.some(function (item) { return item.id === selectedTeacherId; })) {
    selectedTeacherId = teachers.length ? teachers[0].id : '';
  }

  container.innerHTML = '' +
    '<div id="schedulePage">' +
      controlsHtml() +
      contentHtml() +
      modalHtml() +
    '</div>';

  var modeSelect = root.querySelector('#scheduleMode');
  if (modeSelect) {
    modeSelect.addEventListener('change', function () {
      mode = modeSelect.value;
      currentCell = null;
      render(root);
    });
  }

  var entitySelect = root.querySelector('#scheduleEntity');
  if (entitySelect) {
    entitySelect.addEventListener('change', function () {
      if (mode === 'class') selectedClassId = entitySelect.value;
      else selectedTeacherId = entitySelect.value;
      render(root);
    });
  }

  var csvButton = root.querySelector('#scheduleCsvBtn');
  if (csvButton) csvButton.addEventListener('click', downloadSchedule);

  var printButton = root.querySelector('#schedulePrintBtn');
  if (printButton) printButton.addEventListener('click', printSchedule);

  var clearButton = root.querySelector('#scheduleClearBtn');
  if (clearButton) clearButton.addEventListener('click', clearSchedule);

  var grid = root.querySelector('#scheduleGrid');
  if (grid) {
    grid.addEventListener('click', function (event) {
      if (mode !== 'class') return;
      var cell = event.target.closest('.schedule-cell[data-day]');
      if (!cell) return;
      openSlotModal(Number(cell.getAttribute('data-day')), Number(cell.getAttribute('data-slot')));
    });
  }

  var slotForm = root.querySelector('#slotForm');
  if (slotForm) slotForm.addEventListener('submit', saveSlot);

  var slotCourse = root.querySelector('#slotCourse');
  if (slotCourse) slotCourse.addEventListener('change', updateSlotInfo);

  var removeButton = root.querySelector('#slotRemoveBtn');
  if (removeButton) removeButton.addEventListener('click', removeSlot);
}
