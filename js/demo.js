import { createId, defaultState } from './db.js';
import { addDaysISO, todayISO } from './utils.js';

function lastWeekdays(count) {
  var dates = [];
  var cursor = todayISO();
  var guard = 0;
  while (dates.length < count && guard < 60) {
    var day = new Date(cursor + 'T00:00:00').getDay();
    if (day >= 1 && day <= 5) dates.push(cursor);
    cursor = addDaysISO(cursor, -1);
    guard += 1;
  }
  return dates.reverse();
}

function randomScore(base) {
  var value = base + Math.random() * 30 - 12;
  value = Math.max(0, Math.min(100, value));
  return Math.round(value * 2) / 2;
}

export function buildDemoState() {
  var state = defaultState();

  state.settings = {
    schoolName: 'Atatürk Anadolu Lisesi',
    academicYear: '2026-2027',
    term: 1,
    passGrade: 50
  };

  var teacherSeeds = [
    ['Ayşe', 'Yılmaz', 'Matematik', 'ayse.yilmaz@okul.edu.tr'],
    ['Mehmet', 'Demir', 'Türk Dili ve Edebiyatı', 'mehmet.demir@okul.edu.tr'],
    ['Zeynep', 'Kaya', 'Fizik', 'zeynep.kaya@okul.edu.tr'],
    ['Ali', 'Çelik', 'Kimya', 'ali.celik@okul.edu.tr'],
    ['Elif', 'Şahin', 'Biyoloji', 'elif.sahin@okul.edu.tr'],
    ['Mustafa', 'Aydın', 'Tarih', 'mustafa.aydin@okul.edu.tr'],
    ['Fatma', 'Özkan', 'Coğrafya', 'fatma.ozkan@okul.edu.tr'],
    ['Emre', 'Koç', 'İngilizce', 'emre.koc@okul.edu.tr'],
    ['Selin', 'Arslan', 'Beden Eğitimi', 'selin.arslan@okul.edu.tr'],
    ['Burak', 'Yıldız', 'Bilişim Teknolojileri', 'burak.yildiz@okul.edu.tr']
  ];

  state.teachers = teacherSeeds.map(function (seed, index) {
    return {
      id: createId('tch'),
      firstName: seed[0],
      lastName: seed[1],
      branch: seed[2],
      phone: '0532 ' + String(1000000 + index * 111111).slice(0, 3) + ' ' + String(10 + index).padStart(2, '0') + ' ' + String(20 + index).padStart(2, '0'),
      email: seed[3]
    };
  });

  var courseSeeds = [
    ['Matematik', 'MAT', 6, '#2563eb'],
    ['Türk Dili ve Edebiyatı', 'TDE', 5, '#7c3aed'],
    ['Fizik', 'FIZ', 2, '#0891b2'],
    ['Kimya', 'KIM', 2, '#059669'],
    ['Biyoloji', 'BIY', 2, '#65a30d'],
    ['Tarih', 'TAR', 2, '#b45309'],
    ['Coğrafya', 'COG', 2, '#d97706'],
    ['İngilizce', 'ENG', 4, '#db2777'],
    ['Beden Eğitimi', 'BED', 2, '#0ea5e9'],
    ['Bilişim Teknolojileri', 'BT', 2, '#4f46e5']
  ];

  state.courses = courseSeeds.map(function (seed) {
    return {
      id: createId('crs'),
      name: seed[0],
      code: seed[1],
      weeklyHours: seed[2],
      color: seed[3]
    };
  });

  var classSeeds = [
    { name: '9-A', gradeLevel: 9, branch: 'A', room: 'A-101' },
    { name: '9-B', gradeLevel: 9, branch: 'B', room: 'A-102' },
    { name: '10-A', gradeLevel: 10, branch: 'A', room: 'B-201' },
    { name: '10-B', gradeLevel: 10, branch: 'B', room: 'B-202' }
  ];

  state.classes = classSeeds.map(function (seed, index) {
    return {
      id: createId('cls'),
      name: seed.name,
      gradeLevel: seed.gradeLevel,
      branch: seed.branch,
      room: seed.room,
      advisorTeacherId: state.teachers[index] ? state.teachers[index].id : ''
    };
  });

  var firstNames = [
    'Elif', 'Yusuf', 'Zeynep', 'Mehmet', 'Defne', 'Emir',
    'Ada', 'Kerem', 'Selin', 'Arda', 'Ece', 'Mert',
    'Nisa', 'Can', 'Azra', 'Ege', 'Duru', 'Kaan',
    'İpek', 'Baran', 'Mira', 'Alp', 'Lara', 'Deniz'
  ];
  var lastNames = [
    'Yılmaz', 'Kaya', 'Demir', 'Çelik', 'Şahin', 'Aydın',
    'Özkan', 'Koç', 'Arslan', 'Yıldız', 'Doğan', 'Kılıç',
    'Aslan', 'Çetin', 'Kara', 'Aktaş', 'Polat', 'Erdoğan',
    'Güneş', 'Bulut', 'Aydın', 'Tekin', 'Sarı', 'Ünal'
  ];

  var studentIndex = 0;
  state.classes.forEach(function (classItem, classIndex) {
    for (var i = 0; i < 6; i += 1) {
      var first = firstNames[studentIndex % firstNames.length];
      var last = lastNames[studentIndex % lastNames.length];
      state.students.push({
        id: createId('std'),
        firstName: first,
        lastName: last,
        studentNo: String(101 + studentIndex),
        classId: classItem.id,
        guardianName: 'Veli ' + last,
        guardianPhone: '0505 ' + String(100 + classIndex * 6 + i).padStart(3, '0') + ' ' + String(10 + i).padStart(2, '0') + ' ' + String(30 + studentIndex).padStart(2, '0'),
        createdAt: todayISO()
      });
      studentIndex += 1;
    }
  });

  var courseByCode = {};
  state.courses.forEach(function (course) { courseByCode[course.code] = course; });

  var teacherByBranch = {};
  state.teachers.forEach(function (teacher) { teacherByBranch[teacher.branch] = teacher; });

  var assignedCourses = ['MAT', 'TDE', 'FIZ', 'KIM', 'BIY', 'TAR', 'COG', 'ENG', 'BED'];

  state.classes.forEach(function (classItem) {
    assignedCourses.forEach(function (code) {
      var course = courseByCode[code];
      if (!course) return;
      var teacher = teacherByBranch[course.name];
      if (!teacher) return;
      state.assignments.push({
        id: createId('asg'),
        teacherId: teacher.id,
        classId: classItem.id,
        courseId: course.id,
        weeklyHours: course.weeklyHours
      });
    });
  });

  // Weekly schedule: greedy placement that respects class and teacher conflicts.
  var busyClass = {};
  var busyTeacher = {};

  state.classes.forEach(function (classItem, classIndex) {
    var assignments = state.assignments
      .filter(function (item) { return item.classId === classItem.id; })
      .sort(function (a, b) { return b.weeklyHours - a.weeklyHours; });

    assignments.forEach(function (assignment, assignmentIndex) {
      for (var hour = 0; hour < assignment.weeklyHours; hour += 1) {
        var placed = false;
        for (var dayOffset = 0; dayOffset < 5 && !placed; dayOffset += 1) {
          var day = ((assignmentIndex + hour + dayOffset + classIndex) % 5) + 1;
          for (var slot = 1; slot <= 8 && !placed; slot += 1) {
            var classKey = classItem.id + '|' + day + '|' + slot;
            var teacherKey = assignment.teacherId + '|' + day + '|' + slot;
            if (busyClass[classKey] || busyTeacher[teacherKey]) continue;

            busyClass[classKey] = true;
            busyTeacher[teacherKey] = true;
            state.schedule.push({
              id: createId('sch'),
              classId: classItem.id,
              courseId: assignment.courseId,
              teacherId: assignment.teacherId,
              day: day,
              slot: slot
            });
            placed = true;
          }
        }
      }
    });
  });

  // A few subject grades per student.
  var gradedCodes = ['MAT', 'TDE', 'FIZ', 'ENG'];
  state.students.forEach(function (student, index) {
    gradedCodes.forEach(function (code, courseIndex) {
      var course = courseByCode[code];
      if (!course) return;
      var base = 55 + ((index * 7 + courseIndex * 11) % 35);
      state.grades.push({
        id: createId('grd'),
        studentId: student.id,
        courseId: course.id,
        scores: {
          exam1: randomScore(base),
          exam2: randomScore(base + 3),
          oral: randomScore(base + 6),
          project: randomScore(base + 2)
        }
      });
    });
  });

  // Last two weeks of attendance.
  var dates = lastWeekdays(10);
  var statuses = ['present', 'present', 'present', 'present', 'present', 'present', 'present', 'present', 'late', 'absent', 'excused'];

  dates.forEach(function (date) {
    state.students.forEach(function (student) {
      var status = statuses[Math.floor(Math.random() * statuses.length)];
      state.attendance.push({
        id: createId('att'),
        studentId: student.id,
        date: date,
        status: status,
        note: status === 'absent' ? 'Veliye bilgi verildi.' : ''
      });
    });
  });

  var admin = {
    id: createId('usr'),
    name: 'Okul Yöneticisi',
    role: 'admin',
    teacherId: '',
    active: true
  };
  state.users.push(admin);

  state.teachers.slice(0, 4).forEach(function (teacher) {
    state.users.push({
      id: createId('usr'),
      name: (teacher.firstName + ' ' + teacher.lastName).trim(),
      role: 'teacher',
      teacherId: teacher.id,
      active: true
    });
  });

  state.users.push({
    id: createId('usr'),
    name: 'Görüntüleyici',
    role: 'viewer',
    teacherId: '',
    active: false
  });

  return state;
}
