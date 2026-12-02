export const LIMIT = 13;
export const YEARS = [1, 2, 3, 4, 5, 6];
export const TYPES = ['Lecture', 'Laboratory', 'Preclinical', 'Clinical'];
export const SEMESTERS = ['1st Semester', '2nd Semester'];
export const DEFAULT_YEAR = '2026–2027';
export const DEFAULT_TERM = termKey(DEFAULT_YEAR, SEMESTERS[0]);
export const YEAR_LABEL = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year', '6th Year'];
export const DB_KEY = 'dmsfi-load-monitor-v1';
export const fmt = new Intl.NumberFormat('en-PH', { maximumFractionDigits: 2 });

export function termKey(year, semester) {
  return year + ' / ' + semester;
}

export function blankTerm() {
  return { enrollment: [], assignments: [], standards: {}, demoEnrollment: false };
}

const subjectDefinitions = [
  [1, '101', 'Introduction to Dentistry', 'Lecture', 'General Dentistry', 156],
  [1, '102', 'Human Anatomy', 'Lecture', 'Biomedical Sciences', 150],
  [1, '103', 'Dental Morphology', 'Laboratory', 'General Dentistry', 143],
  [1, '104', 'Oral Health Foundations', 'Lecture', 'Community Dentistry', 136],
  [2, '201', 'Oral Histology', 'Lecture', 'Biomedical Sciences', 141],
  [2, '202', 'Dental Materials', 'Laboratory', 'Restorative Dentistry', 133],
  [2, '203', 'Dental Anatomy Lab', 'Laboratory', 'General Dentistry', 127],
  [2, '204', 'Oral Physiology', 'Lecture', 'Biomedical Sciences', 125],
  [3, '301', 'Operative Dentistry I', 'Preclinical', 'Restorative Dentistry', 118],
  [3, '302', 'Oral Pathology', 'Lecture', 'Oral Medicine', 109],
  [3, '303', 'Dental Radiology Lab', 'Laboratory', 'Oral Medicine', 96],
  [3, '304', 'Preventive Dentistry', 'Lecture', 'Community Dentistry', 103],
  [4, '401', 'Preclinical Prosthodontics', 'Preclinical', 'Prosthodontics', 104],
  [4, '402', 'Orthodontics I', 'Lecture', 'Orthodontics', 98],
  [4, '403', 'Operative Dentistry II', 'Preclinical', 'Restorative Dentistry', 92],
  [4, '404', 'Endodontics Laboratory', 'Laboratory', 'Endodontics', 85],
  [5, '501', 'Comprehensive Clinic I', 'Clinical', 'General Dentistry', 89],
  [5, '502', 'Pediatric Dentistry', 'Clinical', 'Pediatric Dentistry', 74],
  [5, '503', 'Periodontics Clinic', 'Clinical', 'Periodontics', 72],
  [5, '504', 'Removable Prosthodontics', 'Clinical', 'Prosthodontics', 76],
  [6, '601', 'Comprehensive Clinic II', 'Clinical', 'General Dentistry', 76],
  [6, '602', 'Community Dentistry Rotation', 'Clinical', 'Community Dentistry', 70],
  [6, '603', 'Oral Surgery Clinic', 'Clinical', 'Oral Surgery', 68],
  [6, '604', 'Dental Practice Management', 'Lecture', 'General Dentistry', 71],
];
const vacant = new Set(['303', '401', '603']);
const names = [
  'Elena Marquez', 'Rafael Mendoza', 'Isabel Reyes', 'Marco Villanueva', 'Camille Santos', 'Gabriel Navarro',
  'Teresa Aquino', 'Adrian Bautista', 'Mikaela Flores', 'Paolo Garcia', 'Sofia de Leon', 'Daniel Cruz',
  'Celia Fernandez', 'Miguel Ramos', 'Andrea Lim', 'Luis Padilla', 'Nina Velasco', 'Victor Salazar',
  'Angela Torres', 'Joaquin Chua', 'Patricia Dizon', 'Enrique Rivera', 'Mara Castillo', 'Francis Tan',
  'Katrina Sison', 'Emilio Valdez', 'Alicia Ong', 'Jaime Serrano',
];

export function seedDatabase() {
  const subjects = subjectDefinitions.map(([year, number, name, type, specialization]) => ({
    id: 's' + number, code: 'DEN ' + number, name, year, type, specialization,
  }));
  const covered = subjects.filter(subject => !vacant.has(subject.id.slice(1)));
  const faculty = names.map((name, index) => {
    const first = covered[index % covered.length];
    const second = covered[(index + 5) % covered.length];
    const extra = ['Oral Medicine', 'Prosthodontics', 'Oral Surgery'][index - 12];
    return {
      id: 'f' + index,
      name: 'Dr. ' + name,
      email: '',
      appointment: index % 4 === 3 ? 'Part-time' : 'Full-time',
      specializations: [...new Set([first.specialization, second.specialization, extra].filter(Boolean))],
    };
  });
  const assignments = faculty.flatMap(({ id }, index) => {
    const total = index < 4 ? [16, 15, 14.5, 14][index] : index < 11 ? 13 : 5 + index % 7;
    const hours = Math.floor(total / 2);
    return [
      { id: 'a' + index + '-1', facultyId: id, subjectId: covered[index % covered.length].id, hours },
      { id: 'a' + index + '-2', facultyId: id, subjectId: covered[(index + 5) % covered.length].id, hours: total - hours },
    ];
  });
  const enrollment = subjectDefinitions.flatMap(([year, number, , , , count]) =>
    Array.from({ length: count }, (_, index) => ({
      subjectId: 's' + number,
      studentId: 'DEMO-' + year + '-' + String(index + 1).padStart(3, '0'),
    })),
  );
  return {
    year: DEFAULT_YEAR,
    semester: SEMESTERS[0],
    academicYears: [DEFAULT_YEAR, '2025–2026', '2024–2025'],
    faculty,
    subjects,
    terms: { [DEFAULT_TERM]: { ...blankTerm(), enrollment, assignments, demoEnrollment: true } },
  };
}

export function loadDatabase() {
  try {
    const saved = JSON.parse(localStorage.getItem(DB_KEY));
    if (saved?.terms && Array.isArray(saved.faculty) && Array.isArray(saved.subjects)) return saved;
  } catch {
    // A fresh workspace is available if saved data cannot be read.
  }
  return seedDatabase();
}

export function monitor(faculty, subjects, term) {
  const people = new Map(faculty.map(person => [person.id, { ...person, load: 0, assignments: [] }]));
  const courses = new Map(subjects.map(subject => [subject.id, { ...subject, students: new Set(), assignments: [] }]));
  for (const assignment of term.assignments) {
    const course = courses.get(assignment.subjectId);
    const person = people.get(assignment.facultyId);
    if (!course || !person) continue;
    course.assignments.push(assignment);
    person.assignments.push(assignment);
    person.load += Math.round(assignment.hours * 100);
  }
  for (const person of people.values()) {
    person.capacity = Math.max(0, LIMIT * 100 - person.load) / 100;
    person.load /= 100;
    person.status = person.load > LIMIT ? 'Overloaded' : person.load === LIMIT ? 'At limit' : 'Available';
  }
  for (const row of term.enrollment) courses.get(row.subjectId)?.students.add(row.studentId);
  const byYear = YEARS.map(year => ({ year, students: new Set(), courses: [] }));
  for (const course of courses.values()) {
    const group = byYear[course.year - 1];
    group.courses.push(course);
    for (const student of course.students) group.students.add(student);
    course.enrolled = course.students.size;
    course.assigned = new Set(course.assignments.map(item => item.facultyId)).size;
    course.standard = term.standards[course.type] ?? null;
    course.actual = course.assigned ? course.enrolled / course.assigned : null;
    course.required = course.standard === null ? null : Math.ceil(course.enrolled / course.standard);
    course.gap = course.required === null ? null : Math.max(0, course.required - course.assigned);
    course.status = coverageStatus(course);
  }
  const peopleList = [...people.values()];
  const courseList = [...courses.values()];
  const unique = new Set(byYear.flatMap(group => [...group.students]));
  const alerts = courseList.filter(item => item.status === 'Unassigned' || item.status === 'Short staffed')
    .sort((first, second) => (second.gap ?? 0) - (first.gap ?? 0) || second.year - first.year || first.code.localeCompare(second.code));
  return {
    people, courses, peopleList, courseList, byYear, alerts,
    studentCount: unique.size,
    available: peopleList.filter(person => person.status === 'Available').sort((a, b) => b.capacity - a.capacity),
    atLimit: peopleList.filter(person => person.status === 'At limit'),
    overloaded: peopleList.filter(person => person.status === 'Overloaded'),
  };
}

function coverageStatus({ enrolled, assigned, standard, gap }) {
  if (!enrolled) return 'No enrollment';
  if (!assigned) return 'Unassigned';
  if (standard === null) return 'Standard pending';
  return gap > 0 ? 'Short staffed' : 'Meets standard';
}

export function groupRatios(byYear, standards) {
  return byYear.flatMap(({ year, courses }) => {
    return TYPES.flatMap(type => {
      const active = courses.filter(course => course.type === type && (course.enrolled || course.assigned));
      if (!active.length) return [];
      const enrolled = new Set(active.flatMap(course => [...course.students])).size;
      const assigned = new Set(active.flatMap(course => course.assignments.map(item => item.facultyId))).size;
      const standard = standards[type] ?? null;
      const required = standard === null ? null : active.reduce((total, course) => total + course.required, 0);
      const gap = standard === null ? null : active.reduce((total, course) => total + course.gap, 0);
      const uncovered = active.some(course => course.status === 'Unassigned');
      const actual = assigned ? enrolled / assigned : null;
      let status = coverageStatus({ enrolled, assigned, standard, gap });
      if (enrolled && uncovered && assigned) status = 'Coverage gap';
      if (status === 'Meets standard' && actual > standard) status = 'Above standard';
      return [{ id: year + '-' + type, year, type, enrolled, assigned, standard, required, gap, status, actual }];
    });
  });
}

export function isMatch(person, subject) {
  return person.specializations.some(item => item.toLowerCase() === subject.specialization.toLowerCase());
}

export function parseEnrollment(rows, subjects, existing = []) {
  const text = cell => String(cell ?? '').trim();
  const headers = (rows[0] ?? []).map(cell => text(cell).toLowerCase().replace(/[\s_-]+/g, ''));
  const idColumn = headers.indexOf('studentid');
  const courseColumn = headers.indexOf('subjectcode');
  if (idColumn < 0 || courseColumn < 0) throw new Error('Add Student ID and Subject Code to the first row of the file.');
  const byCode = new Map(subjects.map(subject => [subject.code.toUpperCase(), subject]));
  const yearBySubject = new Map(subjects.map(subject => [subject.id, subject.year]));
  const knownYears = new Map(existing.map(row => [row.studentId, yearBySubject.get(row.subjectId)]));
  const seen = new Set(existing.map(row => JSON.stringify([row.studentId, row.subjectId])));
  const accepted = [];
  const errors = [];
  let duplicates = 0;
  rows.slice(1).forEach((row, index) => {
    if (!row.some(cell => text(cell))) return;
    const studentId = text(row[idColumn]).toUpperCase();
    const code = text(row[courseColumn]).toUpperCase();
    const subject = byCode.get(code);
    const line = 'Row ' + (index + 2) + ' · ';
    if (!studentId || !subject) {
      errors.push(line + (!studentId ? 'Student ID is required.' : 'Unknown subject code ' + (code || '(blank)') + '.'));
      return;
    }
    if (knownYears.has(studentId) && knownYears.get(studentId) !== subject.year) {
      errors.push(line + 'This student is already recorded in another year level for the selected term.');
      return;
    }
    const key = JSON.stringify([studentId, subject.id]);
    if (seen.has(key)) {
      duplicates++;
      return;
    }
    knownYears.set(studentId, subject.year);
    seen.add(key);
    accepted.push({ studentId, subjectId: subject.id });
  });
  return { accepted, errors, duplicates };
}
