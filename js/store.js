import { defaultState, loadState, saveState } from './db.js';
import { compareText, compareStudentNo, round, showToast, statusInfo } from './utils.js';

export var EXAM_TYPES = [
  { key: 'exam1', label: '1. Yazılı' },
  { key: 'exam2', label: '2. Yazılı' },
  { key: 'oral', label: 'Sözlü' },
  { key: 'project', label: 'Proje' }
];

export var USER_ROLES = [
  { key: 'admin', label: 'Yönetici', className: 'badge-soft-primary' },
  { key: 'teacher', label: 'Öğretmen', className: 'badge-soft-info' },
  { key: 'viewer', label: 'Görüntüleyici', className: 'badge-soft-secondary' }
];

export var store = {
  state: loadState(),

  save: function () {
    try {
      saveState(this.state);
      return true;
    } catch (error) {
      console.error('Kayıtlar kaydedilemedi:', error);
      showToast('Kayıtlar tarayıcıya yazılamadı. Depolama alanınız dolu olabilir.', 'danger');
      return false;
    }
  },

  reset: function () {
    this.state = defaultState();
    return this.save();
  },

  replace: function (nextState) {
    this.state = nextState;
    return this.save();
  },

  getSettings: function () {
    return this.state.settings;
  },

  getClass: function (id) {
    return this.state.classes.find(function (item) { return item.id === id; }) || null;
  },

  getCourse: function (id) {
    return this.state.courses.find(function (item) { return item.id === id; }) || null;
  },

  getTeacher: function (id) {
    return this.state.teachers.find(function (item) { return item.id === id; }) || null;
  },

  getStudent: function (id) {
    return this.state.students.find(function (item) { return item.id === id; }) || null;
  },

  getUser: function (id) {
    return this.state.users.find(function (item) { return item.id === id; }) || null;
  },

  className: function (id) {
    var item = this.getClass(id);
    return item ? item.name : '—';
  },

  courseName: function (id) {
    var item = this.getCourse(id);
    return item ? item.name : '—';
  },

  teacherName: function (id) {
    var item = this.getTeacher(id);
    return item ? (item.firstName + ' ' + item.lastName).trim() : '—';
  },

  studentName: function (studentOrId) {
    var student = typeof studentOrId === 'string' ? this.getStudent(studentOrId) : studentOrId;
    if (!student) return '—';
    return (student.firstName + ' ' + student.lastName).trim() || '—';
  },

  sortedClasses: function () {
    return this.state.classes.slice().sort(function (a, b) {
      var levelA = Number(a.gradeLevel) || 0;
      var levelB = Number(b.gradeLevel) || 0;
      if (levelA !== levelB) return levelA - levelB;
      return compareText(a.name, b.name);
    });
  },

  sortedCourses: function () {
    return this.state.courses.slice().sort(function (a, b) {
      return compareText(a.name, b.name);
    });
  },

  sortedTeachers: function () {
    return this.state.teachers.slice().sort(function (a, b) {
      var cmp = compareText(a.lastName, b.lastName);
      if (cmp !== 0) return cmp;
      return compareText(a.firstName, b.firstName);
    });
  },

  classStudents: function (classId) {
    return this.state.students.filter(function (item) {
      return item.classId === classId;
    }).sort(function (a, b) {
      var cmp = compareText(a.lastName, b.lastName);
      if (cmp !== 0) return cmp;
      cmp = compareText(a.firstName, b.firstName);
      if (cmp !== 0) return cmp;
      return compareStudentNo(a.studentNo, b.studentNo);
    });
  },

  classStudentCount: function (classId) {
    return this.state.students.filter(function (item) { return item.classId === classId; }).length;
  },

  assignmentsForClass: function (classId) {
    return this.state.assignments.filter(function (item) { return item.classId === classId; });
  },

  assignmentsForTeacher: function (teacherId) {
    return this.state.assignments.filter(function (item) { return item.teacherId === teacherId; });
  },

  assignmentForClassCourse: function (classId, courseId) {
    return this.state.assignments.find(function (item) {
      return item.classId === classId && item.courseId === courseId;
    }) || null;
  },

  teacherWorkload: function (teacherId) {
    return this.assignmentsForTeacher(teacherId).reduce(function (total, item) {
      return total + (Number(item.weeklyHours) || 0);
    }, 0);
  },

  teacherScheduledHours: function (teacherId) {
    return this.state.schedule.filter(function (item) { return item.teacherId === teacherId; }).length;
  },

  scheduledCountForAssignment: function (assignment) {
    return this.state.schedule.filter(function (item) {
      return item.classId === assignment.classId &&
        item.courseId === assignment.courseId &&
        item.teacherId === assignment.teacherId;
    }).length;
  },

  coursesForClass: function (classId) {
    var assignments = this.assignmentsForClass(classId);
    if (!assignments.length) return this.sortedCourses();
    var seen = {};
    var courses = [];
    assignments.forEach(function (assignment) {
      if (seen[assignment.courseId]) return;
      seen[assignment.courseId] = true;
      var course = store.getCourse(assignment.courseId);
      if (course) courses.push(course);
    });
    return courses.sort(function (a, b) { return compareText(a.name, b.name); });
  },

  gradeEntry: function (studentId, courseId) {
    return this.state.grades.find(function (item) {
      return item.studentId === studentId && item.courseId === courseId;
    }) || null;
  },

  courseAverage: function (studentId, courseId) {
    var entry = this.gradeEntry(studentId, courseId);
    if (!entry || !entry.scores) return null;
    var values = EXAM_TYPES
      .map(function (type) { return entry.scores[type.key]; })
      .filter(function (value) { return typeof value === 'number' && Number.isFinite(value); });
    if (!values.length) return null;
    var total = values.reduce(function (sum, value) { return sum + value; }, 0);
    return round(total / values.length, 2);
  },

  studentAverage: function (studentId) {
    var student = this.getStudent(studentId);
    if (!student) return null;

    var weights = {};
    this.assignmentsForClass(student.classId).forEach(function (assignment) {
      if (!assignment.courseId) return;
      weights[assignment.courseId] = Math.max(1, Number(assignment.weeklyHours) || 1);
    });

    var courseIds = {};
    this.state.grades.forEach(function (entry) {
      if (entry.studentId === studentId) courseIds[entry.courseId] = true;
    });
    Object.keys(weights).forEach(function (courseId) { courseIds[courseId] = true; });

    var total = 0;
    var weightTotal = 0;
    var count = 0;

    Object.keys(courseIds).forEach(function (courseId) {
      var average = store.courseAverage(studentId, courseId);
      if (average === null) return;
      var course = store.getCourse(courseId);
      var weight = weights[courseId] || (course ? Math.max(1, Number(course.weeklyHours) || 1) : 1);
      total += average * weight;
      weightTotal += weight;
      count += 1;
    });

    if (!count || !weightTotal) return null;
    return round(total / weightTotal, 2);
  },

  studentStatus: function (studentId) {
    return statusInfo(this.studentAverage(studentId), this.state.settings.passGrade);
  },

  attendanceFor: function (studentId, date) {
    return this.state.attendance.find(function (item) {
      return item.studentId === studentId && item.date === date;
    }) || null;
  },

  attendanceRecords: function (studentId) {
    return this.state.attendance.filter(function (item) { return item.studentId === studentId; });
  },

  attendanceSummary: function (studentId) {
    var records = this.attendanceRecords(studentId);
    var summary = { total: records.length, present: 0, absent: 0, late: 0, excused: 0, rate: null };
    records.forEach(function (item) {
      if (Object.prototype.hasOwnProperty.call(summary, item.status)) {
        summary[item.status] += 1;
      }
    });
    if (summary.total > 0) {
      summary.rate = round(((summary.present + summary.late) / summary.total) * 100, 1);
    }
    return summary;
  },

  attendanceDayCounts: function (date) {
    var counts = { present: 0, absent: 0, late: 0, excused: 0, total: 0 };
    this.state.attendance.forEach(function (item) {
      if (item.date !== date) return;
      counts.total += 1;
      if (Object.prototype.hasOwnProperty.call(counts, item.status)) counts[item.status] += 1;
    });
    return counts;
  },

  scheduleEntry: function (classId, day, slot) {
    return this.state.schedule.find(function (item) {
      return item.classId === classId && Number(item.day) === Number(day) && Number(item.slot) === Number(slot);
    }) || null;
  },

  teacherScheduleEntry: function (teacherId, day, slot) {
    return this.state.schedule.find(function (item) {
      return item.teacherId === teacherId && Number(item.day) === Number(day) && Number(item.slot) === Number(slot);
    }) || null;
  },

  scheduleForClass: function (classId) {
    return this.state.schedule.filter(function (item) { return item.classId === classId; });
  },

  scheduleForTeacher: function (teacherId) {
    return this.state.schedule.filter(function (item) { return item.teacherId === teacherId; });
  },

  teacherConflict: function (teacherId, day, slot, ignoreId) {
    return this.state.schedule.find(function (item) {
      return item.teacherId === teacherId &&
        Number(item.day) === Number(day) &&
        Number(item.slot) === Number(slot) &&
        item.id !== ignoreId;
    }) || null;
  },

  scheduleHoursForClass: function (classId) {
    return this.scheduleForClass(classId).length;
  },

  scheduleHoursForTeacher: function (teacherId) {
    return this.scheduleForTeacher(teacherId).length;
  }
};
