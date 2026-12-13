import { todayISO } from './utils.js';

export var STORAGE_KEY = 'okulKayit.v2';
export var LEGACY_KEY = 'studentRegistry.students';

export function createId(prefix) {
  var base = prefix || 'id';
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return base + '-' + window.crypto.randomUUID();
  }
  return base + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
}

export function defaultSettings() {
  return {
    schoolName: 'Okulumuz',
    academicYear: '2026-2027',
    term: 1,
    passGrade: 50
  };
}

export function defaultState() {
  return {
    version: 2,
    settings: defaultSettings(),
    classes: [],
    courses: [],
    teachers: [],
    students: [],
    assignments: [],
    schedule: [],
    grades: [],
    attendance: [],
    users: []
  };
}

function text(value) {
  return value == null ? '' : String(value);
}

function finiteNumber(value, fallback) {
  var number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function normalizeScores(raw) {
  var scores = {};
  if (!raw || typeof raw !== 'object') return scores;
  ['exam1', 'exam2', 'oral', 'project'].forEach(function (key) {
    var value = raw[key];
    if (value === null || value === undefined || value === '') return;
    var number = Number(value);
    if (Number.isFinite(number) && number >= 0 && number <= 100) {
      scores[key] = number;
    }
  });
  return scores;
}

export function normalizeState(raw) {
  var base = defaultState();
  var source = raw && typeof raw === 'object' ? raw : {};
  var state = Object.assign({}, base, source);

  state.settings = Object.assign({}, base.settings, source.settings || {});
  state.settings.schoolName = text(state.settings.schoolName) || base.settings.schoolName;
  state.settings.academicYear = text(state.settings.academicYear) || base.settings.academicYear;
  state.settings.term = finiteNumber(state.settings.term, 1);
  state.settings.passGrade = Math.min(100, Math.max(0, finiteNumber(state.settings.passGrade, 50)));

  ['classes', 'courses', 'teachers', 'students', 'assignments', 'schedule', 'grades', 'attendance', 'users'].forEach(function (key) {
    if (!Array.isArray(state[key])) state[key] = [];
  });

  state.classes = state.classes.map(function (item) {
    var name = text(item.name || item.className);
    return {
      id: text(item.id) || createId('cls'),
      name: name,
      gradeLevel: finiteNumber(item.gradeLevel, parseInt(name, 10) || ''),
      branch: text(item.branch || (name.indexOf('-') !== -1 ? name.split('-').slice(1).join('-') : '')),
      advisorTeacherId: text(item.advisorTeacherId),
      room: text(item.room)
    };
  });

  state.courses = state.courses.map(function (item) {
    return {
      id: text(item.id) || createId('crs'),
      name: text(item.name),
      code: text(item.code),
      weeklyHours: Math.max(1, finiteNumber(item.weeklyHours, 2)),
      color: /^#[0-9a-fA-F]{6}$/.test(text(item.color)) ? text(item.color) : '#3b82f6'
    };
  });

  state.teachers = state.teachers.map(function (item) {
    return {
      id: text(item.id) || createId('tch'),
      firstName: text(item.firstName),
      lastName: text(item.lastName),
      branch: text(item.branch),
      phone: text(item.phone),
      email: text(item.email)
    };
  });

  state.students = state.students.map(function (item) {
    return {
      id: text(item.id) || createId('std'),
      firstName: text(item.firstName),
      lastName: text(item.lastName),
      studentNo: text(item.studentNo),
      classId: text(item.classId),
      guardianName: text(item.guardianName),
      guardianPhone: text(item.guardianPhone),
      createdAt: text(item.createdAt) || todayISO()
    };
  });

  state.assignments = state.assignments.map(function (item) {
    return {
      id: text(item.id) || createId('asg'),
      teacherId: text(item.teacherId),
      classId: text(item.classId),
      courseId: text(item.courseId),
      weeklyHours: Math.max(1, finiteNumber(item.weeklyHours, 1))
    };
  });

  state.schedule = state.schedule.map(function (item) {
    return {
      id: text(item.id) || createId('sch'),
      classId: text(item.classId),
      courseId: text(item.courseId),
      teacherId: text(item.teacherId),
      day: finiteNumber(item.day, 0),
      slot: finiteNumber(item.slot, 0)
    };
  }).filter(function (item) {
    return item.classId && item.courseId && item.day >= 1 && item.day <= 5 && item.slot >= 1 && item.slot <= 8;
  });

  state.grades = state.grades.map(function (item) {
    return {
      id: text(item.id) || createId('grd'),
      studentId: text(item.studentId),
      courseId: text(item.courseId),
      scores: normalizeScores(item.scores)
    };
  }).filter(function (item) {
    return item.studentId && item.courseId;
  });

  state.attendance = state.attendance.map(function (item) {
    return {
      id: text(item.id) || createId('att'),
      studentId: text(item.studentId),
      date: text(item.date),
      status: ['present', 'absent', 'late', 'excused'].indexOf(item.status) !== -1 ? item.status : 'present',
      note: text(item.note)
    };
  }).filter(function (item) {
    return item.studentId && /^\d{4}-\d{2}-\d{2}$/.test(item.date);
  });

  state.users = state.users.map(function (item) {
    return {
      id: text(item.id) || createId('usr'),
      name: text(item.name),
      role: ['admin', 'teacher', 'viewer'].indexOf(item.role) !== -1 ? item.role : 'viewer',
      teacherId: text(item.teacherId),
      active: item.active !== false
    };
  });

  return state;
}

export function migrateLegacy(raw) {
  var state = defaultState();
  if (!Array.isArray(raw)) return state;

  var classesByName = {};

  raw.forEach(function (item) {
    if (!item || typeof item !== 'object') return;

    var grade = text(item.grade).trim();
    var classId = '';

    if (grade) {
      if (!classesByName[grade]) {
        var branch = grade.indexOf('-') !== -1 ? grade.split('-').slice(1).join('-') : '';
        var classItem = {
          id: createId('cls'),
          name: grade,
          gradeLevel: parseInt(grade, 10) || '',
          branch: branch,
          advisorTeacherId: '',
          room: ''
        };
        classesByName[grade] = classItem;
        state.classes.push(classItem);
      }
      classId = classesByName[grade].id;
    }

    state.students.push({
      id: text(item.id) || createId('std'),
      firstName: text(item.firstName),
      lastName: text(item.lastName),
      studentNo: text(item.studentNo),
      classId: classId,
      guardianName: '',
      guardianPhone: '',
      createdAt: todayISO()
    });
  });

  return state;
}

export function loadState() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return normalizeState(JSON.parse(raw));
    }

    var legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      var migrated = migrateLegacy(JSON.parse(legacy));
      saveState(migrated);
      localStorage.removeItem(LEGACY_KEY);
      return migrated;
    }
  } catch (error) {
    console.error('Kayıtlar okunamadı:', error);
  }

  return defaultState();
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
