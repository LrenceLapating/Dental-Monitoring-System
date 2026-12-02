import React, { useState } from 'react';
import { BookOpen, Clock3, Download, GraduationCap, Plus, Settings2, Upload, UsersRound } from 'lucide-react';
import { fmt, groupRatios, isMatch, LIMIT, TYPES, YEAR_LABEL } from './data.js';
import { allYears, Avatar, Badge, DataTable, Notice, PageHeading, ratioText, SearchField, Select } from './ui.jsx';

const allTypes = [{ value: '', label: 'All activity types' }, ...TYPES];
const filterYear = (item, year) => !year || item.year === Number(year);
const includes = (text, query) => text.toLowerCase().includes(query.trim().toLowerCase());
const filterType = (item, type) => !type || item.type === type;

function TableToolbar({ title, count, children }) {
  return <div className="table-toolbar">
    <div className="table-title"><h2>{title}</h2><span>{fmt.format(count)}</span></div>
    <div className="filters">{children}</div>
  </div>;
}

function Tabs({ value, onChange, items, label }) {
  return <div className="tabs" role="group" aria-label={label}>
    {items.map(item => <button key={item} type="button" aria-pressed={value === item} onClick={() => onChange(item)}>{item}</button>)}
  </div>;
}

const SubjectName = ({ course, onClick }) => <button className="cell-link" onClick={onClick}><strong>{course.name}</strong><small>{course.code}</small></button>;
const PersonName = ({ person, onClick, index }) => <button className="person-cell cell-link" onClick={onClick}><Avatar name={person.name} index={index} /><span><strong>{person.name}</strong><small>{person.appointment}</small></span></button>;

export function Faculty({ stats, open, filters }) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(filters.status ?? '');
  const rows = stats.peopleList.filter(person => (!status || person.status === status) && includes(person.name + ' ' + person.specializations.join(' '), search));
  return <>
    <PageHeading title="Faculty" description="Manage faculty records, specializations, and teaching capacity.">
      <button className="button primary" onClick={() => open('facultyForm')}><Plus size={18} /> Add faculty</button>
    </PageHeading>
    <div className="record-strip">
      <span><UsersRound size={18} /><strong>{stats.peopleList.length}</strong> faculty members</span>
      <span><Clock3 size={18} /><strong>{LIMIT} hrs</strong> regular weekly limit</span>
      <span><strong>{stats.available.length}</strong> with available capacity</span>
    </div>
    <section className="panel records">
      <TableToolbar title="Faculty directory" count={rows.length}>
        <SearchField value={search} onChange={setSearch} placeholder="Search faculty" />
        <Select label="Workload status" value={status} onChange={setStatus} options={[{ value: '', label: 'All workload statuses' }, 'Available', 'At limit', 'Overloaded']} />
      </TableToolbar>
      <DataTable label="Faculty directory" columns={['Faculty member', 'Specializations', 'Weekly load', 'Capacity', 'Status', 'Actions']} rows={rows} renderRow={(person, index) => (
        <tr key={person.id}>
          <td><PersonName person={person} index={index} onClick={() => open('facultyDetail', { id: person.id })} /></td>
          <td className="cell-description">{person.specializations.join(', ') || '—'}</td>
          <td><span className={'load-meter ' + (person.load > LIMIT ? 'excess' : '')}><strong>{fmt.format(person.load)} hrs</strong><span><i style={{ width: Math.min(100, person.load / LIMIT * 100) + '%' }} /></span></span></td>
          <td className="numeric">{fmt.format(person.capacity)} hrs</td>
          <td><Badge dot>{person.status}</Badge></td>
          <td><button className="text-button" onClick={() => open('facultyForm', { id: person.id })} aria-label={'Edit ' + person.name}>Edit</button></td>
        </tr>
      )} />
    </section>
  </>;
}

export function Subjects({ stats, open, filters }) {
  const [search, setSearch] = useState('');
  const [year, setYear] = useState(filters.year ?? '');
  const [type, setType] = useState('');
  const rows = stats.courseList.filter(course => filterYear(course, year) && filterType(course, type) && includes(course.name + ' ' + course.code + ' ' + course.specialization, search));
  return <>
    <PageHeading title="Subjects" description="Manage dentistry subjects, activity types, and specialization requirements.">
      <button className="button primary" onClick={() => open('subjectForm')}><Plus size={18} /> Add subject</button>
    </PageHeading>
    <section className="panel records">
      <TableToolbar title="Subject catalog" count={rows.length}>
        <SearchField value={search} onChange={setSearch} placeholder="Search subjects" />
        <Select label="Year level" value={year} onChange={setYear} options={allYears} />
        <Select label="Activity type" value={type} onChange={setType} options={allTypes} />
      </TableToolbar>
      <DataTable label="Subject catalog" columns={['Subject', 'Year level', 'Activity', 'Specialization', 'Enrollment', 'Assigned', 'Actions']} rows={rows} renderRow={course => (
        <tr key={course.id}>
          <td><SubjectName course={course} onClick={() => open('subjectDetail', { id: course.id })} /></td>
          <td>{YEAR_LABEL[course.year - 1]}</td>
          <td><Badge>{course.type}</Badge></td>
          <td className="cell-description">{course.specialization}</td>
          <td className="numeric">{fmt.format(course.enrolled)}</td><td className="numeric">{course.assigned}</td>
          <td><button className="text-button" onClick={() => open('subjectForm', { id: course.id })} aria-label={'Edit ' + course.name}>Edit</button></td>
        </tr>
      )} />
    </section>
  </>;
}

export function Enrollment({ stats, term, open, filters, downloadTemplate }) {
  const [view, setView] = useState('By subject');
  const [search, setSearch] = useState('');
  const [year, setYear] = useState(filters.year ?? '');
  const rows = stats.courseList.filter(course => filterYear(course, year) && includes(course.name + ' ' + course.code, search));
  return <>
    <PageHeading title="Enrollment" description="Import enrollment from Excel and review distinct students across the six year levels.">
      <button className="button" onClick={downloadTemplate}><Download size={17} /> Download template</button>
      <button className="button primary" onClick={() => open('import')}><Upload size={17} /> Import enrollment</button>
    </PageHeading>
    <div className="record-strip">
      <span><GraduationCap size={19} /><strong>{fmt.format(stats.studentCount)}</strong> distinct students</span>
      <span><BookOpen size={17} /><strong>{fmt.format(term.enrollment.length)}</strong> subject enrollments</span>
    </div>
    <Tabs value={view} onChange={setView} items={['By subject', 'By year level']} label="Enrollment view" />
    <section className="panel records">
      {view === 'By subject' ? <>
        <TableToolbar title="Subject enrollment" count={rows.length}>
          <SearchField value={search} onChange={setSearch} placeholder="Search subjects" />
          <Select label="Year level" value={year} onChange={setYear} options={allYears} />
        </TableToolbar>
        <DataTable label="Subject enrollment" columns={['Subject', 'Year level', 'Activity', 'Enrolled students']} rows={rows} renderRow={course => (
          <tr key={course.id}><td><SubjectName course={course} onClick={() => open('subjectDetail', { id: course.id })} /></td><td>{YEAR_LABEL[course.year - 1]}</td><td><Badge>{course.type}</Badge></td><td className="numeric">{fmt.format(course.enrolled)}</td></tr>
        )} />
      </> : <>
        <TableToolbar title="Year-level enrollment" count={stats.byYear.length} />
        <DataTable label="Year-level enrollment" columns={['Year level', 'Distinct students', 'Subject enrollments', 'Subjects with enrollment']} rows={stats.byYear} renderRow={group => (
          <tr key={group.year}><td><button className="text-button" onClick={() => { setSearch(''); setYear(String(group.year)); setView('By subject'); }}>{YEAR_LABEL[group.year - 1]}</button></td><td className="numeric">{fmt.format(group.students.size)}</td><td className="numeric">{fmt.format(group.courses.reduce((sum, course) => sum + course.enrolled, 0))}</td><td className="numeric">{group.courses.filter(course => course.enrolled).length}</td></tr>
        )} />
      </>}
    </section>
  </>;
}

export function Assignments({ stats, term, open, filters }) {
  const [search, setSearch] = useState('');
  const [year, setYear] = useState(filters.year ?? '');
  const rows = term.assignments.flatMap(assignment => {
    const person = stats.people.get(assignment.facultyId);
    const course = stats.courses.get(assignment.subjectId);
    return person && course && filterYear(course, year) && includes(person.name + ' ' + course.name + ' ' + course.code, search)
      ? [{ ...assignment, person, course }] : [];
  });
  const totalHours = stats.peopleList.reduce((sum, person) => sum + person.load, 0);
  return <>
    <PageHeading title="Assignments" description="Assign faculty to subjects and track weekly teaching hours for the selected term.">
      <button className="button primary" onClick={() => open('assignmentForm')}><Plus size={18} /> Add assignment</button>
    </PageHeading>
    <div className="record-strip"><span><BookOpen size={17} /><strong>{term.assignments.length}</strong> teaching assignments</span><span><Clock3 size={18} /><strong>{fmt.format(totalHours)} hrs</strong> assigned weekly</span></div>
    <section className="panel records">
      <TableToolbar title="Teaching assignments" count={rows.length}>
        <SearchField value={search} onChange={setSearch} placeholder="Search assignments" />
        <Select label="Year level" value={year} onChange={setYear} options={allYears} />
      </TableToolbar>
      <DataTable label="Teaching assignments" columns={['Faculty member', 'Subject', 'Year level', 'Weekly hours', 'Specialization', 'Actions']} rows={rows} empty={term.assignments.length ? undefined : { title: 'No teaching assignments', description: 'Add an assignment to start tracking weekly teaching hours for this term.' }} renderRow={(assignment, index) => (
        <tr key={assignment.id}>
          <td><PersonName person={assignment.person} index={index} onClick={() => open('facultyDetail', { id: assignment.person.id })} /></td>
          <td><SubjectName course={assignment.course} onClick={() => open('subjectDetail', { id: assignment.course.id })} /></td>
          <td>{YEAR_LABEL[assignment.course.year - 1]}</td><td className="numeric">{fmt.format(assignment.hours)} hrs</td>
          <td><Badge tone={isMatch(assignment.person, assignment.course) ? 'green' : 'neutral'}>{isMatch(assignment.person, assignment.course) ? 'Relevant' : 'Review'}</Badge></td>
          <td><button className="text-button" onClick={() => open('assignmentForm', { id: assignment.id })} aria-label={'Edit assignment for ' + assignment.person.name + ', ' + assignment.course.name}>Edit</button></td>
        </tr>
      )} />
    </section>
  </>;
}

export function Ratios({ stats, term, open, filters }) {
  const [view, setView] = useState('By subject');
  const [search, setSearch] = useState('');
  const [year, setYear] = useState(filters.year ?? '');
  const [type, setType] = useState('');
  const [alerts, setAlerts] = useState(Boolean(filters.alerts));
  const configured = TYPES.filter(activity => term.standards[activity] != null).length;
  const bySubject = view === 'By subject';
  const source = bySubject ? stats.courseList : groupRatios(stats.byYear, term.standards);
  const rows = source.filter(item => filterYear(item, year) && filterType(item, type) &&
    (!bySubject || includes(item.name + ' ' + item.code, search)) &&
    (!alerts || ['Unassigned', 'Short staffed', 'Coverage gap', 'Above standard'].includes(item.status)));
  return <>
    <PageHeading title="Ratios & Staffing" description="Review faculty coverage and identify staffing requirements by subject and year level.">
      <button className="button primary" onClick={() => open('standards')}><Settings2 size={17} /> Configure standards</button>
    </PageHeading>
    {configured < TYPES.length && <Notice><strong>{configured ? configured + ' of 4 activity standards configured' : 'Activity ratio standards are unset'}</strong><p>Required faculty and compliance appear once the applicable standard is configured. Enrolled subjects with zero assigned faculty are flagged immediately.</p></Notice>}
    <Tabs value={view} onChange={setView} items={['By subject', 'By year level']} label="Ratio monitoring view" />
    <section className="panel records">
      <TableToolbar title={bySubject ? 'Subject coverage' : 'Year-level coverage'} count={rows.length}>
        {bySubject && <SearchField value={search} onChange={setSearch} placeholder="Search subjects" />}
        <Select label="Year level" value={year} onChange={setYear} options={allYears} />
        <Select label="Activity type" value={type} onChange={setType} options={allTypes} />
        <label className="toggle"><input type="checkbox" checked={alerts} onChange={event => setAlerts(event.target.checked)} /> Alerts only</label>
      </TableToolbar>
      <DataTable label={bySubject ? 'Subject coverage' : 'Year-level coverage'} columns={[bySubject ? 'Subject' : 'Year level', 'Activity', 'Students', 'Assigned', 'Standard', 'Actual ratio', bySubject ? 'Required' : 'Required slots', bySubject ? 'Shortage' : 'Open slots', 'Status']} rows={rows}
        empty={alerts ? { title: 'No staffing alerts match', description: 'Change the filters to explore other coverage records.' } : undefined} renderRow={item => (
        <tr key={item.id}>
          <td>{bySubject ? <SubjectName course={item} onClick={() => open('subjectDetail', { id: item.id })} /> : YEAR_LABEL[item.year - 1]}</td>
          <td><Badge>{item.type}</Badge></td><td className="numeric">{fmt.format(item.enrolled)}</td><td className="numeric">{item.assigned}</td>
          <td className="numeric">{ratioText(item.standard)}</td><td className="numeric">{item.enrolled ? ratioText(item.actual) : '—'}</td>
          <td className="numeric">{item.required ?? '—'}</td><td className={'numeric ' + (item.gap > 0 ? 'text-danger' : '')}>{item.gap ?? '—'}</td><td><Badge dot>{item.status}</Badge></td>
        </tr>
      )} />
      {!bySubject && <p className="table-note">Students and faculty are counted once per year and activity for the actual ratio. Required and open slots are summed across subjects.</p>}
    </section>
  </>;
}
