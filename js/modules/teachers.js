import { createId } from '../db.js';
import { store } from '../store.js';
import { escapeHtml, showToast } from '../utils.js';
import { alertBox, classOptions, courseOptions, tableEmptyRow, teacherOptions } from '../ui.js';

var root = null;
var activeTab = 'teachers';
var editingId = null;
var formMessage = null;
var assignmentMessage = null;

document.addEventListener('route:change', function () {
  editingId = null;
  formMessage = null;
  assignmentMessage = null;
});

function updateTeacherAlert() {
  var host = root && root.querySelector('#teacherFormAlert');
  if (!host) return;
  host.innerHTML = formMessage ? alertBox(formMessage.text, formMessage.type) : '';
}

function updateAssignmentAlert() {
  var host = root && root.querySelector('#assignmentFormAlert');
  if (!host) return;
  host.innerHTML = assignmentMessage ? alertBox(assignmentMessage.text, assignmentMessage.type) : '';
}

function submitTeacher(event) {
  event.preventDefault();
  var form = event.currentTarget;
  form.classList.add('was-validated');
  formMessage = null;
  updateTeacherAlert();

  if (!form.checkValidity()) {
    formMessage = { type: 'danger', text: 'Lütfen zorunlu alanları doldurun.' };
    updateTeacherAlert();
    return;
  }

  var payload = {
    firstName: root.querySelector('#teacherFirstName').value.trim(),
    lastName: root.querySelector('#teacherLastName').value.trim(),
    branch: root.querySelector('#teacherBranch').value.trim(),
    phone: root.querySelector('#teacherPhone').value.trim(),
    email: root.querySelector('#teacherEmail').value.trim()
  };

  if (editingId) {
    var teacher = store.getTeacher(editingId);
    if (!teacher) {
      formMessage = { type: 'danger', text: 'Düzenlenen öğretmen bulunamadı.' };
      updateTeacherAlert();
      return;
    }
    Object.assign(teacher, payload);
    store.save();
    showToast('Öğretmen güncellendi.', 'success');
    editingId = null;
    render(root);
    return;
  }

  store.state.teachers.push(Object.assign({ id: createId('tch') }, payload));
  store.save();
  showToast('Öğretmen eklendi.', 'success');
  render(root);
}

function startEdit(id) {
  if (!store.getTeacher(id)) return;
  editingId = id;
  formMessage = null;
  activeTab = 'teachers';
  render(root);
}

function deleteTeacher(id) {
  var teacher = store.getTeacher(id);
  if (!teacher) return;

  if (store.assignmentsForTeacher(id).length) {
    showToast('Bu öğretmenin ders atamaları var. Önce atamaları silin.', 'danger');
    return;
  }

  if (store.teacherScheduledHours(id)) {
    showToast('Bu öğretmenin ders programında kayıtları var. Önce programı temizleyin.', 'danger');
    return;
  }

  var advisorOf = store.state.classes.filter(function (item) { return item.advisorTeacherId === id; });
  if (advisorOf.length) {
    showToast('Bu öğretmen şu sınıfların danışmanı: ' + advisorOf.map(function (item) { return item.name; }).join(', ') + '. Önce danışmanlığı kaldırın.', 'danger');
    return;
  }

  if (!window.confirm((teacher.firstName + ' ' + teacher.lastName).trim() + ' adlı öğretmeni silmek istediğinize emin misiniz?')) return;

  store.state.teachers = store.state.teachers.filter(function (item) { return item.id !== id; });
  store.state.users.forEach(function (user) {
    if (user.teacherId === id) user.teacherId = '';
  });
  store.save();
  if (editingId === id) editingId = null;
  showToast('Öğretmen silindi.', 'success');
  render(root);
}

function submitAssignment(event) {
  event.preventDefault();
  var form = event.currentTarget;
  form.classList.add('was-validated');
  assignmentMessage = null;
  updateAssignmentAlert();

  if (!form.checkValidity()) {
    assignmentMessage = { type: 'danger', text: 'Lütfen öğretmen, sınıf, ders ve saat bilgilerini doldurun.' };
    updateAssignmentAlert();
    return;
  }

  var teacherId = root.querySelector('#assignmentTeacher').value;
  var classId = root.querySelector('#assignmentClass').value;
  var courseId = root.querySelector('#assignmentCourse').value;
  var weeklyHours = Number(root.querySelector('#assignmentHours').value);

  if (!teacherId || !classId || !courseId) {
    assignmentMessage = { type: 'danger', text: 'Tüm alanları seçin.' };
    updateAssignmentAlert();
    return;
  }

  if (!Number.isFinite(weeklyHours) || weeklyHours < 1 || weeklyHours > 40) {
    assignmentMessage = { type: 'danger', text: 'Haftalık saat 1 ile 40 arasında olmalıdır.' };
    updateAssignmentAlert();
    return;
  }

  var duplicate = store.state.assignments.some(function (item) {
    return item.classId === classId && item.courseId === courseId;
  });

  if (duplicate) {
    assignmentMessage = { type: 'danger', text: 'Bu sınıfta bu ders zaten bir öğretmene atanmış.' };
    updateAssignmentAlert();
    return;
  }

  store.state.assignments.push({
    id: createId('asg'),
    teacherId: teacherId,
    classId: classId,
    courseId: courseId,
    weeklyHours: Math.round(weeklyHours)
  });
  store.save();
  showToast('Ders ataması eklendi.', 'success');
  render(root);
}

function deleteAssignment(id) {
  var assignment = store.state.assignments.find(function (item) { return item.id === id; });
  if (!assignment) return;

  var scheduled = store.scheduledCountForAssignment(assignment);
  if (scheduled > 0) {
    showToast('Bu atama ders programında ' + scheduled + ' saat kullanılıyor. Önce programdan kaldırın.', 'danger');
    return;
  }

  if (!window.confirm('Ders atamasını silmek istediğinize emin misiniz?')) return;

  store.state.assignments = store.state.assignments.filter(function (item) { return item.id !== id; });
  store.save();
  showToast('Ders ataması silindi.', 'success');
  render(root);
}

function teacherFormHtml(editingTeacher) {
  var data = editingTeacher || { firstName: '', lastName: '', branch: '', phone: '', email: '' };

  return '' +
    '<div class="card" id="teacherFormCard">' +
      '<div class="card-header d-flex justify-content-between align-items-center">' +
        '<span>' + (editingTeacher ? 'Öğretmen Düzenle' : 'Yeni Öğretmen') + '</span>' +
        (editingTeacher ? '<span class="badge badge-soft-warning">Düzenleme</span>' : '') +
      '</div>' +
      '<div class="card-body">' +
        '<form id="teacherForm" class="row g-3" novalidate>' +
          '<div class="col-6">' +
            '<label class="form-label" for="teacherFirstName">Ad <span class="text-danger">*</span></label>' +
            '<input type="text" class="form-control" id="teacherFirstName" value="' + escapeHtml(data.firstName) + '" required autocomplete="off">' +
            '<div class="invalid-feedback">Ad zorunludur.</div>' +
          '</div>' +
          '<div class="col-6">' +
            '<label class="form-label" for="teacherLastName">Soyad <span class="text-danger">*</span></label>' +
            '<input type="text" class="form-control" id="teacherLastName" value="' + escapeHtml(data.lastName) + '" required autocomplete="off">' +
            '<div class="invalid-feedback">Soyad zorunludur.</div>' +
          '</div>' +
          '<div class="col-12">' +
            '<label class="form-label" for="teacherBranch">Branş <span class="text-danger">*</span></label>' +
            '<input type="text" class="form-control" id="teacherBranch" value="' + escapeHtml(data.branch) + '" placeholder="Örn. Matematik" required autocomplete="off">' +
            '<div class="invalid-feedback">Branş zorunludur.</div>' +
          '</div>' +
          '<div class="col-12">' +
            '<label class="form-label" for="teacherPhone">Telefon</label>' +
            '<input type="tel" class="form-control" id="teacherPhone" value="' + escapeHtml(data.phone) + '" placeholder="05xx xxx xx xx" autocomplete="off">' +
          '</div>' +
          '<div class="col-12">' +
            '<label class="form-label" for="teacherEmail">E-posta</label>' +
            '<input type="email" class="form-control" id="teacherEmail" value="' + escapeHtml(data.email) + '" placeholder="ornek@okul.edu.tr" autocomplete="off">' +
            '<div class="invalid-feedback">Geçerli bir e-posta girin.</div>' +
          '</div>' +
          '<div class="col-12 d-flex flex-wrap gap-2 pt-1">' +
            '<button type="submit" class="btn btn-primary">' + (editingTeacher ? 'Güncelle' : 'Öğretmen Ekle') + '</button>' +
            (editingTeacher ? '<button type="button" class="btn btn-outline-secondary" id="cancelTeacherEdit">İptal</button>' : '') +
          '</div>' +
          '<div class="col-12" id="teacherFormAlert"></div>' +
        '</form>' +
      '</div>' +
    '</div>';
}

function teachersTableHtml() {
  var teachers = store.sortedTeachers();

  if (!teachers.length) {
    return '<div class="table-responsive"><table class="table mb-0"><thead>' + teachersTableHead() + '</thead><tbody>' +
      tableEmptyRow(6, 'Henüz öğretmen yok', 'Soldaki formdan ilk öğretmeni ekleyin.') +
      '</tbody></table></div>';
  }

  var body = teachers.map(function (teacher) {
    var workload = store.teacherWorkload(teacher.id);
    var scheduled = store.teacherScheduledHours(teacher.id);
    var contact = [
      teacher.phone ? '<div>' + escapeHtml(teacher.phone) + '</div>' : '',
      teacher.email ? '<div class="small text-secondary">' + escapeHtml(teacher.email) + '</div>' : ''
    ].join('') || '<span class="text-secondary">—</span>';

    return '' +
      '<tr' + (editingId === teacher.id ? ' class="table-warning"' : '') + '>' +
        '<td class="ps-3 fw-semibold">' + escapeHtml((teacher.firstName + ' ' + teacher.lastName).trim()) + '</td>' +
        '<td>' + escapeHtml(teacher.branch || '—') + '</td>' +
        '<td>' + contact + '</td>' +
        '<td><span class="badge badge-soft-primary">' + workload + ' saat</span></td>' +
        '<td><span class="badge badge-soft-secondary">' + scheduled + ' saat</span></td>' +
        '<td class="text-end pe-3">' +
          '<div class="d-inline-flex gap-1">' +
            '<button type="button" class="btn btn-sm btn-outline-primary" data-edit-id="' + escapeHtml(teacher.id) + '">Düzenle</button>' +
            '<button type="button" class="btn btn-sm btn-outline-danger" data-delete-id="' + escapeHtml(teacher.id) + '">Sil</button>' +
          '</div>' +
        '</td>' +
      '</tr>';
  }).join('');

  return '<div class="table-responsive"><table class="table table-hover mb-0"><thead>' + teachersTableHead() + '</thead><tbody>' + body + '</tbody></table></div>';
}

function teachersTableHead() {
  return '' +
    '<tr>' +
      '<th class="ps-3">Öğretmen</th>' +
      '<th>Branş</th>' +
      '<th>İletişim</th>' +
      '<th>Atanan Ders</th>' +
      '<th>Planlanan</th>' +
      '<th class="text-end pe-3">İşlem</th>' +
    '</tr>';
}

function assignmentFormHtml() {
  var teachers = store.sortedTeachers();
  var classes = store.sortedClasses();
  var courses = store.sortedCourses();
  var disabled = !teachers.length || !classes.length || !courses.length;

  var hint = '';
  if (disabled) {
    hint = '<div class="col-12"><div class="alert alert-warning py-2 small mb-0">' +
      'Ders ataması için en az bir öğretmen, sınıf ve ders gerekir. ' +
      (!teachers.length ? '<a href="#/teachers" class="alert-link">Öğretmen ekleyin</a>. ' : '') +
      (!classes.length ? '<a href="#/classes" class="alert-link">Sınıf ekleyin</a>. ' : '') +
      (!courses.length ? '<a href="#/courses" class="alert-link">Ders ekleyin</a>.' : '') +
      '</div></div>';
  }

  return '' +
    '<div class="card" id="assignmentFormCard">' +
      '<div class="card-header">Yeni Ders Ataması</div>' +
      '<div class="card-body">' +
        '<form id="assignmentForm" class="row g-3" novalidate>' +
          hint +
          '<div class="col-12">' +
            '<label class="form-label" for="assignmentTeacher">Öğretmen <span class="text-danger">*</span></label>' +
            '<select class="form-select" id="assignmentTeacher" required' + (disabled ? ' disabled' : '') + '>' +
              teacherOptions(teachers, '', 'Öğretmen seçin') +
            '</select>' +
            '<div class="invalid-feedback">Öğretmen seçin.</div>' +
          '</div>' +
          '<div class="col-12 col-md-6">' +
            '<label class="form-label" for="assignmentClass">Sınıf <span class="text-danger">*</span></label>' +
            '<select class="form-select" id="assignmentClass" required' + (disabled ? ' disabled' : '') + '>' +
              classOptions(classes, '', 'Sınıf seçin') +
            '</select>' +
            '<div class="invalid-feedback">Sınıf seçin.</div>' +
          '</div>' +
          '<div class="col-12 col-md-6">' +
            '<label class="form-label" for="assignmentCourse">Ders <span class="text-danger">*</span></label>' +
            '<select class="form-select" id="assignmentCourse" required' + (disabled ? ' disabled' : '') + '>' +
              courseOptions(courses, '', 'Ders seçin') +
            '</select>' +
            '<div class="invalid-feedback">Ders seçin.</div>' +
          '</div>' +
          '<div class="col-12 col-md-6">' +
            '<label class="form-label" for="assignmentHours">Haftalık Saat <span class="text-danger">*</span></label>' +
            '<input type="number" class="form-control" id="assignmentHours" value="2" min="1" max="40" step="1" required' + (disabled ? ' disabled' : '') + '>' +
            '<div class="invalid-feedback">1-40 arası bir değer girin.</div>' +
          '</div>' +
          '<div class="col-12 col-md-6 d-flex align-items-end">' +
            '<button type="submit" class="btn btn-primary w-100" id="assignmentSubmit"' + (disabled ? ' disabled' : '') + '>Ders Ata</button>' +
          '</div>' +
          '<div class="col-12" id="assignmentFormAlert"></div>' +
          '<div class="col-12"><div class="hint-box">Bir sınıfta aynı ders yalnızca bir öğretmene atanabilir. Atama, ders programında ders seçeneklerini oluşturur.</div></div>' +
        '</form>' +
      '</div>' +
    '</div>';
}

function assignmentsTableHtml() {
  var assignments = store.state.assignments.slice().sort(function (a, b) {
    var cmp = String(store.teacherName(a.teacherId)).localeCompare(String(store.teacherName(b.teacherId)), 'tr');
    if (cmp !== 0) return cmp;
    return String(store.className(a.classId)).localeCompare(String(store.className(b.classId)), 'tr');
  });

  if (!assignments.length) {
    return '<div class="table-responsive"><table class="table mb-0"><thead>' + assignmentsTableHead() + '</thead><tbody>' +
      tableEmptyRow(6, 'Henüz ders ataması yok', 'Soldaki formdan öğretmen, sınıf ve ders eşleştirin.') +
      '</tbody></table></div>';
  }

  var body = assignments.map(function (assignment) {
    var scheduled = store.scheduledCountForAssignment(assignment);
    var over = scheduled > assignment.weeklyHours;

    return '' +
      '<tr>' +
        '<td class="ps-3 fw-semibold">' + escapeHtml(store.teacherName(assignment.teacherId)) + '</td>' +
        '<td><span class="badge badge-soft-primary">' + escapeHtml(store.className(assignment.classId)) + '</span></td>' +
        '<td>' + escapeHtml(store.courseName(assignment.courseId)) + '</td>' +
        '<td>' + escapeHtml(assignment.weeklyHours) + ' saat</td>' +
        '<td><span class="badge ' + (over ? 'badge-soft-danger' : 'badge-soft-secondary') + '">' + scheduled + ' saat</span></td>' +
        '<td class="text-end pe-3">' +
          '<button type="button" class="btn btn-sm btn-outline-danger" data-delete-assignment="' + escapeHtml(assignment.id) + '">Sil</button>' +
        '</td>' +
      '</tr>';
  }).join('');

  return '<div class="table-responsive"><table class="table table-hover mb-0"><thead>' + assignmentsTableHead() + '</thead><tbody>' + body + '</tbody></table></div>';
}

function assignmentsTableHead() {
  return '' +
    '<tr>' +
      '<th class="ps-3">Öğretmen</th>' +
      '<th>Sınıf</th>' +
      '<th>Ders</th>' +
      '<th>Haftalık</th>' +
      '<th>Planlanan</th>' +
      '<th class="text-end pe-3">İşlem</th>' +
    '</tr>';
}

export function render(container) {
  root = container;
  if (editingId && !store.getTeacher(editingId)) editingId = null;

  var editingTeacher = editingId ? store.getTeacher(editingId) : null;

  container.innerHTML = '' +
    '<div id="teachersPage">' +
      '<div class="card mb-3 mb-xl-4">' +
        '<div class="card-body py-2">' +
          '<ul class="nav nav-pills gap-2">' +
            '<li class="nav-item"><button type="button" class="nav-link' + (activeTab === 'teachers' ? ' active' : '') + '" data-tab="teachers">' +
              '<i class="bi bi-person-badge me-1"></i>Öğretmenler <span class="badge text-bg-light border ms-1">' + store.state.teachers.length + '</span></button></li>' +
            '<li class="nav-item"><button type="button" class="nav-link' + (activeTab === 'assignments' ? ' active' : '') + '" data-tab="assignments">' +
              '<i class="bi bi-diagram-3 me-1"></i>Ders Atamaları <span class="badge text-bg-light border ms-1">' + store.state.assignments.length + '</span></button></li>' +
          '</ul>' +
        '</div>' +
      '</div>' +

      (activeTab === 'assignments'
        ? '<div class="row g-3 g-xl-4">' +
            '<div class="col-12 col-lg-4">' + assignmentFormHtml() + '</div>' +
            '<div class="col-12 col-lg-8">' +
              '<div class="card h-100">' +
                '<div class="card-header d-flex justify-content-between align-items-center">' +
                  '<span>Ders Atamaları</span>' +
                  '<span class="badge text-bg-light border">' + store.state.assignments.length + ' kayıt</span>' +
                '</div>' +
                assignmentsTableHtml() +
                '<div class="card-footer text-secondary small">Planlanan saat, ders programına yerleştirilen ders saatidir.</div>' +
              '</div>' +
            '</div>' +
          '</div>'
        : '<div class="row g-3 g-xl-4">' +
            '<div class="col-12 col-lg-4">' + teacherFormHtml(editingTeacher) + '</div>' +
            '<div class="col-12 col-lg-8">' +
              '<div class="card h-100">' +
                '<div class="card-header d-flex justify-content-between align-items-center">' +
                  '<span>Öğretmen Listesi</span>' +
                  '<span class="badge text-bg-light border">' + store.state.teachers.length + ' öğretmen</span>' +
                '</div>' +
                teachersTableHtml() +
                '<div class="card-footer text-secondary small">Öğretmenin haftalık yükü, ders atamalarındaki saatlerin toplamıdır.</div>' +
              '</div>' +
            '</div>' +
          '</div>') +
    '</div>';

  var page = root.querySelector('#teachersPage');

  var teacherForm = root.querySelector('#teacherForm');
  if (teacherForm) teacherForm.addEventListener('submit', submitTeacher);

  var cancelTeacher = root.querySelector('#cancelTeacherEdit');
  if (cancelTeacher) {
    cancelTeacher.addEventListener('click', function () {
      editingId = null;
      formMessage = null;
      render(root);
    });
  }

  var assignmentForm = root.querySelector('#assignmentForm');
  if (assignmentForm) assignmentForm.addEventListener('submit', submitAssignment);

  var assignmentCourse = root.querySelector('#assignmentCourse');
  if (assignmentCourse) {
    assignmentCourse.addEventListener('change', function () {
      var course = store.getCourse(assignmentCourse.value);
      var hours = root.querySelector('#assignmentHours');
      if (course && hours) hours.value = course.weeklyHours;
    });
  }

  if (page) {
    page.addEventListener('click', function (event) {
      var tabButton = event.target.closest('[data-tab]');
      if (tabButton) {
        activeTab = tabButton.getAttribute('data-tab');
        editingId = null;
        formMessage = null;
        assignmentMessage = null;
        render(root);
        return;
      }

      var editButton = event.target.closest('button[data-edit-id]');
      if (editButton) {
        startEdit(editButton.getAttribute('data-edit-id'));
        return;
      }

      var deleteButton = event.target.closest('button[data-delete-id]');
      if (deleteButton) {
        deleteTeacher(deleteButton.getAttribute('data-delete-id'));
        return;
      }

      var deleteAssignmentButton = event.target.closest('button[data-delete-assignment]');
      if (deleteAssignmentButton) {
        deleteAssignment(deleteAssignmentButton.getAttribute('data-delete-assignment'));
      }
    });
  }

  if (editingTeacher) {
    window.requestAnimationFrame(function () {
      var card = root.querySelector('#teacherFormCard');
      if (card && card.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
}
