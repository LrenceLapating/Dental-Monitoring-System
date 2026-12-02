import React, { useId, useRef, useState } from 'react';
import { BookOpen, Clock3, FileSpreadsheet, Plus, Upload } from 'lucide-react';
import { DEFAULT_YEAR, fmt, isMatch, LIMIT, parseEnrollment, TYPES, YEAR_LABEL } from './data.js';
import { Avatar, Badge, Empty, Field, FormFooter, Modal, Notice, ratioText, Select, yearOptions } from './ui.jsx';

const id = () => crypto.randomUUID();
const uniqueText = values => [...new Map(values.filter(Boolean).map(value => [value.toLowerCase(), value])).values()];

export function FacultyForm({ person, onClose, save }) {
  const [error, setError] = useState('');
  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = data.get('name').trim();
    const specializations = uniqueText(data.get('specializations').split(',').map(value => value.trim()));
    if (!name || !specializations.length) return setError('Enter the faculty member’s name and at least one specialization.');
    save({ id: person?.id ?? id(), name, email: data.get('email').trim(), appointment: data.get('appointment'), specializations });
  }
  return <Modal title={person ? 'Edit faculty' : 'Add faculty'} description="Faculty details are shared across academic terms." onClose={onClose}>
    <form className="dialog-form" onSubmit={submit}>
      {error && <Notice tone="error">{error}</Notice>}
      <Field label="Full name"><input name="name" required maxLength={100} defaultValue={person?.name} placeholder="Dr. Elena Marquez" /></Field>
      <Field label="Email (optional)"><input name="email" type="email" maxLength={160} defaultValue={person?.email} placeholder="name@example.edu" /></Field>
      <Field label="Appointment"><Select name="appointment" value={undefined} options={person?.appointment === 'Part-time' ? ['Part-time', 'Full-time'] : ['Full-time', 'Part-time']} /></Field>
      <Field label="Specializations"><input name="specializations" required maxLength={250} defaultValue={person?.specializations.join(', ')} placeholder="Oral Medicine, General Dentistry" /><small>Separate multiple specializations with commas.</small></Field>
      <FormFooter onClose={onClose} submit={person ? 'Save changes' : 'Add faculty'} />
    </form>
  </Modal>;
}

export function SubjectForm({ course, subjects, faculty, terms, onClose, save }) {
  const [error, setError] = useState('');
  const [year, setYear] = useState(String(course?.year ?? 1));
  const [type, setType] = useState(course?.type ?? TYPES[0]);
  const listId = useId();
  const options = uniqueText([...subjects.map(item => item.specialization), ...faculty.flatMap(person => person.specializations)]).sort();
  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const code = data.get('code').trim().toUpperCase();
    const name = data.get('name').trim();
    const specialization = data.get('specialization').trim();
    if (!code || !name || !specialization) return setError('Enter the subject code, name, and specialization.');
    if (subjects.some(item => item.id !== course?.id && item.code.toUpperCase() === code)) return setError('This subject code is already in use.');
    if (course && course.year !== Number(year) && Object.values(terms).some(term => term.enrollment.some(row => row.subjectId === course.id))) {
      return setError('This subject has enrollment records. Keep its current year level or create a separate subject for the new year level.');
    }
    save({ id: course?.id ?? id(), code, name, year: Number(year), type, specialization });
  }
  return <Modal title={course ? 'Edit subject' : 'Add subject'} description="Set the year level, activity, and relevant faculty specialization." onClose={onClose}>
    <form className="dialog-form" onSubmit={submit}>
      {error && <Notice tone="error">{error}</Notice>}
      <div className="form-pair">
        <Field label="Subject code"><input name="code" maxLength={30} required defaultValue={course?.code} placeholder="DEN 101" /></Field>
        <Field label="Year level"><Select value={year} onChange={setYear} options={yearOptions} /></Field>
      </div>
      <Field label="Subject name"><input name="name" maxLength={120} required defaultValue={course?.name} /></Field>
      <Field label="Activity type"><Select value={type} onChange={setType} options={TYPES} /></Field>
      <Field label="Required specialization"><input name="specialization" maxLength={100} required list={listId} defaultValue={course?.specialization} /><datalist id={listId}>{options.map(option => <option key={option} value={option} />)}</datalist></Field>
      <FormFooter onClose={onClose} submit={course ? 'Save changes' : 'Add subject'} />
    </form>
  </Modal>;
}

export function AssignmentForm({ assignment, initial, stats, term, onClose, save, remove }) {
  const [facultyId, setFacultyId] = useState(assignment?.facultyId ?? initial.facultyId ?? '');
  const [subjectId, setSubjectId] = useState(assignment?.subjectId ?? initial.subjectId ?? '');
  const [hours, setHours] = useState(String(assignment?.hours ?? ''));
  const [error, setError] = useState('');
  const [confirmRemoval, setConfirmRemoval] = useState(false);
  const person = stats.people.get(facultyId);
  const course = stats.courses.get(subjectId);
  const currentLoad = (person?.load ?? 0) - (assignment?.facultyId === facultyId ? assignment.hours : 0);
  const projected = Math.round((currentLoad + (Number(hours) || 0)) * 100) / 100;
  const checkMatch = person && course;
  const peopleOptions = [...stats.peopleList].sort((a, b) => {
    if (course) {
      const comparison = Number(isMatch(b, course)) - Number(isMatch(a, course));
      if (comparison) return comparison;
    }
    return a.name.localeCompare(b.name);
  }).map(item => ({ value: item.id, label: item.name + ' · ' + fmt.format(item.capacity) + ' hrs available' }));
  function submit(event) {
    event.preventDefault();
    const weeklyHours = Number(hours);
    if (!person || !course || !Number.isFinite(weeklyHours) || weeklyHours <= 0 || weeklyHours > 168) return setError('Select a faculty member and subject, and enter valid weekly hours.');
    if (term.assignments.some(item => item.id !== assignment?.id && item.facultyId === facultyId && item.subjectId === subjectId)) {
      return setError('This faculty member is already assigned to the subject. Edit the existing assignment to change the hours.');
    }
    save({ id: assignment?.id ?? id(), facultyId, subjectId, hours: weeklyHours });
  }
  if (confirmRemoval) return <Modal title="Remove assignment?" description="The faculty member’s weekly load and the subject’s staffing will update for this term." onClose={onClose}>
    <div className="dialog-body form-footer"><button className="button" onClick={() => setConfirmRemoval(false)}>Keep assignment</button><button className="button danger" onClick={() => remove(assignment.id)}>Remove assignment</button></div>
  </Modal>;
  return <Modal title={assignment ? 'Edit assignment' : 'Add assignment'} description="Weekly hours count toward the faculty member’s 13-hour regular load." onClose={onClose}>
    <form className="dialog-form" onSubmit={submit}>
      {error && <Notice tone="error">{error}</Notice>}
      <Field label="Subject"><Select required value={subjectId} onChange={setSubjectId} options={[{ value: '', label: 'Select a subject' }, ...stats.courseList.map(item => ({ value: item.id, label: item.code + ' · ' + item.name }))]} /></Field>
      <Field label="Faculty member"><Select required value={facultyId} onChange={setFacultyId} options={[{ value: '', label: 'Select a faculty member' }, ...peopleOptions]} /></Field>
      <Field label="Weekly teaching hours"><input type="number" min="0.01" max="168" step="0.01" required value={hours} onChange={event => setHours(event.target.value)} placeholder="3" /></Field>
      {person && <Notice tone={projected > LIMIT ? 'warning' : 'info'}><strong>Projected load {fmt.format(projected)} hrs / week</strong>
        <p>{projected > LIMIT ? 'This assignment exceeds the regular limit by ' + fmt.format(projected - LIMIT) + ' hrs.' : fmt.format(Math.max(0, LIMIT - projected)) + ' hrs of regular capacity will remain.'}
          {checkMatch && (isMatch(person, course) ? ' Specialization matches the subject.' : ' Review specialization for this subject.')}</p>
      </Notice>}
      <div className="assignment-footer">
        {assignment && <button type="button" className="text-button text-danger" onClick={() => setConfirmRemoval(true)}>Remove</button>}
        <FormFooter onClose={onClose} submit={assignment ? 'Save changes' : 'Add assignment'} />
      </div>
    </form>
  </Modal>;
}

export function StandardsForm({ term, termLabel, onClose, save }) {
  const [error, setError] = useState('');
  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const values = TYPES.flatMap(type => {
      const raw = data.get(type).trim();
      return raw ? [[type, Number(raw)]] : [];
    });
    if (values.some(([, value]) => !Number.isSafeInteger(value) || value < 1)) return setError('Enter a positive whole number or leave the standard blank.');
    save(Object.fromEntries(values));
  }
  return <Modal title="Ratio standards" description={termLabel} onClose={onClose}>
    <form className="dialog-form" onSubmit={submit}>
      <Notice>Enter the approved maximum students per faculty member for each activity. Leave any pending standard blank.</Notice>
      {error && <Notice tone="error">{error}</Notice>}
      <div className="form-pair">
        {TYPES.map(type => <Field label={type} key={type}><input type="number" name={type} min="1" step="1" defaultValue={term.standards[type]} placeholder="Unset" /></Field>)}
      </div>
      <FormFooter onClose={onClose} submit="Save standards" />
    </form>
  </Modal>;
}

export function ImportForm({ subjects, term, termLabel, onClose, save, downloadTemplate }) {
  const input = useRef(null);
  const request = useRef(0);
  const [fileName, setFileName] = useState('');
  const [rows, setRows] = useState(null);
  const [mode, setMode] = useState(term.demoEnrollment ? 'replace' : 'merge');
  const [error, setError] = useState('');
  const [reading, setReading] = useState(false);
  const [dragging, setDragging] = useState(false);
  let result = null;
  let validationError = '';
  if (rows) {
    try {
      result = parseEnrollment(rows, subjects, mode === 'merge' ? term.enrollment : []);
    } catch (issue) {
      validationError = issue.message;
    }
  }
  async function read(file) {
    if (!file) return;
    const requestId = ++request.current;
    setFileName(file.name);
    setRows(null);
    setError('');
    setReading(true);
    try {
      let parsedRows;
      if (/\.xlsx$/i.test(file.name)) {
        const { readSheet } = await import('read-excel-file/browser');
        parsedRows = await readSheet(file, 1);
      } else if (/\.csv$/i.test(file.name)) {
        const { default: Papa } = await import('papaparse');
        const parsed = Papa.parse(await file.text(), { delimiter: ',' });
        if (parsed.errors.length) throw new Error('The CSV contains invalid formatting. Re-export it from Excel and try again.');
        parsedRows = parsed.data;
      } else {
        throw new Error('Choose an Excel (.xlsx) or CSV (.csv) file.');
      }
      if (requestId === request.current) setRows(parsedRows);
    } catch (issue) {
      if (requestId === request.current) setError(issue.message || 'The file could not be read.');
    } finally {
      if (requestId === request.current) setReading(false);
    }
  }
  const valid = result?.accepted.length > 0 && !result.errors.length;
  return <Modal title="Import enrollment" description={termLabel} onClose={onClose}>
    <form className="dialog-form" onSubmit={event => { event.preventDefault(); if (valid) save(result.accepted, mode); }}>
      <div className="import-instructions"><p>Use one row per student and subject. The first sheet must contain <strong>Student ID</strong> and <strong>Subject Code</strong> headers.</p><button type="button" className="text-button" onClick={downloadTemplate}>Download CSV template</button></div>
      <input ref={input} className="visually-hidden" type="file" accept=".xlsx,.csv" aria-label="Enrollment file" tabIndex={-1} onChange={event => { read(event.target.files[0]); event.target.value = ''; }} />
      <button className={'upload-zone ' + (dragging ? 'dragging' : '')} type="button" onClick={() => input.current.click()}
        onDragOver={event => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)}
        onDrop={event => { event.preventDefault(); setDragging(false); read(event.dataTransfer.files[0]); }}>
        {fileName ? <FileSpreadsheet size={22} /> : <Upload size={22} />}<strong>{fileName || 'Choose a file or drop it here'}</strong><span>{reading ? 'Reading file…' : 'Excel (.xlsx) or CSV (.csv)'}</span>
      </button>
      <Field label="Import mode"><Select value={mode} onChange={setMode} options={[{ value: 'merge', label: 'Add to existing enrollment' }, { value: 'replace', label: 'Replace enrollment for this term' }]} /></Field>
      {mode === 'replace' && term.enrollment.length > 0 && <Notice tone="warning">Importing will replace {fmt.format(term.enrollment.length)} existing subject enrollments for this term.</Notice>}
      {(error || validationError) && <Notice tone="error">{error || validationError}</Notice>}
      {!!result?.errors.length && <Notice tone="error"><strong>{result.errors.length} {result.errors.length === 1 ? 'row needs' : 'rows need'} review</strong><ul>{result.errors.slice(0, 5).map(issue => <li key={issue}>{issue}</li>)}</ul>{result.errors.length > 5 && <p>Correct the remaining rows in Excel and upload the file again.</p>}</Notice>}
      {result && !result.errors.length && <Notice tone={valid ? 'success' : 'info'}><strong>{fmt.format(result.accepted.length)} new subject {result.accepted.length === 1 ? 'enrollment' : 'enrollments'}</strong><p>{fmt.format(result.duplicates)} duplicate {result.duplicates === 1 ? 'row' : 'rows'} skipped.</p></Notice>}
      <FormFooter onClose={onClose} submit="Import enrollment" disabled={!valid || reading} />
    </form>
  </Modal>;
}

function DetailItem({ label, value }) {
  return <div><dt>{label}</dt><dd>{value}</dd></div>;
}

export function FacultyDetail({ person, stats, open, onClose }) {
  return <Modal drawer title={person.name} description={person.appointment} onClose={onClose}>
    <div className="dialog-body detail-body">
      <dl className="detail-grid"><DetailItem label="Weekly load" value={fmt.format(person.load) + ' hrs'} /><DetailItem label="Capacity remaining" value={fmt.format(person.capacity) + ' hrs'} /><DetailItem label="Workload status" value={<Badge dot>{person.status}</Badge>} /></dl>
      <section><h3>Specializations</h3><div className="badge-list">{person.specializations.map(item => <Badge tone="purple" key={item}>{item}</Badge>)}</div>{person.email && <p className="detail-meta">{person.email}</p>}</section>
      <section><h3>Teaching assignments</h3>
        {person.assignments.length ? <div className="detail-list">{person.assignments.map(assignment => {
          const course = stats.courses.get(assignment.subjectId);
          return <button className="summary-row" key={assignment.id} onClick={() => open('assignmentForm', { id: assignment.id })}>
            <span className="summary-icon"><BookOpen size={17} /></span><span className="summary-title"><strong>{course.name}</strong><small>{course.code} · {YEAR_LABEL[course.year - 1]}</small></span><strong className="numeric">{fmt.format(assignment.hours)} hrs</strong>
          </button>;
        })}</div> : <Empty title="No assignments" description="This faculty member has no subjects assigned in the selected term." />}
      </section>
      <div className="detail-actions"><button className="button" onClick={() => open('facultyForm', { id: person.id })}>Edit faculty</button><button className="button primary" onClick={() => open('assignmentForm', { facultyId: person.id })}><Plus size={17} /> Add assignment</button></div>
    </div>
  </Modal>;
}

export function SubjectDetail({ course, stats, open, onClose }) {
  const currentFaculty = new Set(course.assignments.map(item => item.facultyId));
  const suggestions = stats.available.filter(person => !currentFaculty.has(person.id) && isMatch(person, course));
  return <Modal drawer title={course.name} description={course.code + ' · ' + YEAR_LABEL[course.year - 1] + ' · ' + course.type} onClose={onClose}>
    <div className="dialog-body detail-body">
      <div className="detail-status"><Badge dot>{course.status}</Badge><span>{course.specialization}</span></div>
      <dl className="detail-grid">
        <DetailItem label="Enrolled students" value={fmt.format(course.enrolled)} /><DetailItem label="Assigned faculty" value={course.assigned} /><DetailItem label="Required faculty" value={course.required ?? '—'} />
        <DetailItem label="Actual ratio" value={course.enrolled ? ratioText(course.actual) : '—'} /><DetailItem label="Activity standard" value={ratioText(course.standard)} /><DetailItem label="Open slots" value={course.gap ?? '—'} />
      </dl>
      <section><h3>Assigned faculty</h3>
        {course.assignments.length ? <div className="detail-list">{course.assignments.map((assignment, index) => {
          const person = stats.people.get(assignment.facultyId);
          return <button className="summary-row" key={assignment.id} onClick={() => open('assignmentForm', { id: assignment.id })}><Avatar name={person.name} index={index} /><span className="summary-title"><strong>{person.name}</strong><small>{person.specializations.join(', ')}</small></span><strong className="numeric">{fmt.format(assignment.hours)} hrs</strong></button>;
        })}</div> : <p className="detail-meta">No faculty assigned for this term.</p>}
      </section>
      <section><h3>Available faculty with matching specialization</h3><p className="detail-meta">Based on weekly teaching capacity.</p>
        {suggestions.length ? <div className="detail-list">{suggestions.map((person, index) => (
          <div className="summary-row" key={person.id}><Avatar name={person.name} index={index} /><span className="summary-title"><strong>{person.name}</strong><small>{fmt.format(person.capacity)} hrs available</small></span><button className="button compact" onClick={() => open('assignmentForm', { subjectId: course.id, facultyId: person.id })}>Assign</button></div>
        ))}</div> : <p className="detail-meta">No matching faculty currently have available hours.</p>}
      </section>
      <div className="detail-actions"><button className="button" onClick={() => open('subjectForm', { id: course.id })}>Edit subject</button><button className="button primary" onClick={() => open('assignmentForm', { subjectId: course.id })}><Plus size={17} /> Add assignment</button></div>
    </div>
  </Modal>;
}

export function SettingsForm({ year, years, termLabel, open, onClose, addYear }) {
  const [start, setStart] = useState('');
  const [error, setError] = useState('');
  function submit(event) {
    event.preventDefault();
    const number = Number(start);
    const label = number + '–' + (number + 1);
    if (years.includes(label)) return setError('This academic year is already available in the term selector.');
    addYear(label);
  }
  return <Modal title="Workspace settings" description={termLabel} onClose={onClose}>
    <form className="dialog-form" onSubmit={submit}>
      <div className="settings-item"><div><strong>Regular teaching limit</strong><p>Applies to all faculty workloads.</p></div><Badge tone="purple"><Clock3 size={14} /> {LIMIT} hrs / week</Badge></div>
      <div className="settings-item"><div><strong>Activity ratio standards</strong><p>Configured for the selected term.</p></div><button type="button" className="button compact" onClick={() => open('standards')}>Configure</button></div>
      <Field label="New academic year"><input type="number" min="1900" max="9998" step="1" required value={start} onChange={event => setStart(event.target.value)} placeholder={String(Number((year || DEFAULT_YEAR).slice(0, 4)) + 1)} /><small>Enter the first calendar year, for example 2027 for 2027–2028.</small></Field>
      {error && <Notice tone="error">{error}</Notice>}
      <FormFooter onClose={onClose} submit="Add academic year" />
    </form>
  </Modal>;
}
