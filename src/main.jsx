import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Bell, BookOpen, CalendarDays, ChartNoAxesCombined, ChevronRight, CircleCheck, ClipboardList,
  FlaskConical, GraduationCap, LayoutGrid, Menu, Settings2, ShieldPlus, TriangleAlert, UsersRound, X,
} from 'lucide-react';
import '@fontsource-variable/inter';
import '@fontsource-variable/manrope';
import {
  blankTerm, DB_KEY, fmt, LIMIT, loadDatabase, monitor, SEMESTERS, termKey, YEAR_LABEL,
} from './data.js';
import Overview from './Overview.jsx';
import { Assignments, Enrollment, Faculty, Ratios, Subjects } from './Records.jsx';
import { AssignmentForm, FacultyDetail, FacultyForm, ImportForm, SettingsForm, StandardsForm, SubjectDetail, SubjectForm } from './Dialogs.jsx';
import { Badge, Empty, Modal, Select } from './ui.jsx';
import './styles.css';

const sections = [
  { group: 'WORKSPACE', items: [['Overview', LayoutGrid]] },
  { group: 'MANAGEMENT', items: [['Faculty', UsersRound], ['Subjects', BookOpen], ['Enrollment', GraduationCap], ['Assignments', ClipboardList]] },
  { group: 'MONITORING', items: [['Ratios', ChartNoAxesCombined]] },
];
const pages = { Overview, Faculty, Subjects, Enrollment, Assignments, Ratios };
const pageLabels = { Ratios: 'Ratios & Staffing' };

function readRoute() {
  const [segment, params] = location.hash.slice(1).split('?');
  const page = Object.keys(pages).find(name => name.toLowerCase() === segment) ?? 'Overview';
  const search = new URLSearchParams(params);
  return {
    page,
    filters: { year: search.get('year') ?? '', status: search.get('status') ?? '', alerts: search.get('alerts') === 'true' },
    key: location.hash,
  };
}

function upsert(items, record) {
  return items.some(item => item.id === record.id)
    ? items.map(item => item.id === record.id ? record : item)
    : [...items, record];
}

function downloadCsv(filename, rows) {
  const content = rows.map(row => row.map(field => {
    let value = String(field ?? '');
    if (/^[=+@\-\t\r]/.test(value)) value = "'" + value;
    return '"' + value.replaceAll('"', '""') + '"';
  }).join(',')).join('\r\n');
  const href = URL.createObjectURL(new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

function App() {
  const [data, setData] = useState(loadDatabase);
  const [route, setRoute] = useState(readRoute);
  const [dialog, setDialog] = useState(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [toast, setToast] = useState(null);
  const [saveError, setSaveError] = useState(false);
  const selectedKey = termKey(data.year, data.semester);
  const term = useMemo(() => data.terms[selectedKey] ?? blankTerm(), [data.terms, selectedKey]);
  const stats = useMemo(() => monitor(data.faculty, data.subjects, term), [data.faculty, data.subjects, term]);
  const termLabel = 'AY ' + data.year + ' · ' + data.semester;
  const pageLabel = pageLabels[route.page] ?? route.page;
  const Page = pages[route.page];
  const open = (type, props = {}) => setDialog({ type, ...props });
  const close = () => setDialog(null);

  useEffect(() => {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(data));
      setSaveError(false);
    } catch {
      setSaveError(true);
    }
  }, [data]);

  useEffect(() => {
    const handleRoute = () => { setRoute(readRoute()); setDialog(null); setMobileNav(false); };
    window.addEventListener('popstate', handleRoute);
    window.addEventListener('hashchange', handleRoute);
    return () => {
      window.removeEventListener('popstate', handleRoute);
      window.removeEventListener('hashchange', handleRoute);
    };
  }, []);

  useEffect(() => {
    document.title = pageLabel + ' · DMSFI Load Monitor';
  }, [pageLabel]);

  useEffect(() => {
    if (!mobileNav) return;
    const closeOnEscape = event => { if (event.key === 'Escape') setMobileNav(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [mobileNav]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  function navigate(page, filters = {}) {
    const params = new URLSearchParams(filters).toString();
    const target = '#' + page.toLowerCase() + (params ? '?' + params : '');
    if (target !== location.hash) history.pushState(null, '', target);
    setRoute({ page, filters, key: target });
    setDialog(null);
    setMobileNav(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function updateTerm(update, message) {
    setData(previous => ({
      ...previous,
      terms: { ...previous.terms, [selectedKey]: update(previous.terms[selectedKey] ?? blankTerm()) },
    }));
    if (message) finish(message);
  }

  function finish(message) {
    close();
    setToast({ message });
  }

  function changePeriod(change) {
    setData(previous => ({ ...previous, ...change }));
  }

  function downloadTemplate() {
    downloadCsv('dmsfi-enrollment-template.csv', [['Student ID', 'Subject Code']]);
  }

  function exportOverview() {
    downloadCsv('dmsfi-overview-' + data.year.replace('–', '-') + '-' + data.semester.split(' ')[0] + '.csv', [
      ['Academic year', data.year],
      ['Semester', data.semester],
      ['Workspace', 'Includes sample faculty and subject records'],
      [],
      ['Metric', 'Value'],
      ['Total faculty', stats.peopleList.length],
      ['Distinct student enrollment', stats.studentCount],
      ['Faculty above ' + LIMIT + ' hrs', stats.overloaded.length],
      ['Faculty with available capacity', stats.available.length],
      ['Subjects with staffing alerts', stats.alerts.length],
      [],
      ['Year level', 'Distinct students'],
      ...stats.byYear.map(group => [YEAR_LABEL[group.year - 1], group.students.size]),
      [],
      ['Subject code', 'Subject', 'Activity', 'Students', 'Assigned faculty', 'Student maximum', 'Required faculty', 'Open slots', 'Status'],
      ...stats.alerts.map(course => [course.code, course.name, course.type, course.enrolled, course.assigned, course.standard, course.required, course.gap, course.status]),
    ]);
    setToast({ message: 'Overview exported' });
  }

  const dialogKey = dialog ? dialog.type + (dialog.id ?? '') : '';
  const activePerson = dialog?.id ? stats.people.get(dialog.id) : null;
  const activeCourse = dialog?.id ? stats.courses.get(dialog.id) : null;

  return <>
    <a className="skip-link" href="#workspace-content" onClick={event => { event.preventDefault(); document.getElementById('workspace-content').focus(); }}>Skip to main content</a>
    {mobileNav && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
    <aside id="workspace-sidebar" className={'sidebar ' + (mobileNav ? 'mobile-open' : '')} aria-label="Workspace navigation">
      <a className="brand" href="#overview" onClick={event => { event.preventDefault(); navigate('Overview'); }}>
        <span className="brand-mark"><ShieldPlus size={26} strokeWidth={1.65} /></span>
        <span><strong>DMSFI</strong><small>College of Dentistry</small></span>
      </a>
      <nav className="navigation">
        {sections.map(({ group, items }) => <div key={group} className="nav-group">
          <div className="nav-label">{group}</div>
          {items.map(([label, Icon]) => <a key={label} href={'#' + label.toLowerCase()}
            className={'nav-item ' + (route.page === label ? 'selected' : '')} aria-current={route.page === label ? 'page' : undefined}
            onClick={event => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); navigate(label); }}>
            <Icon size={19} strokeWidth={1.85} /><span>{pageLabels[label] ?? label}</span>
          </a>)}
        </div>)}
      </nav>
      <div className="sidebar-foot">
        <button className="nav-item" onClick={() => { setMobileNav(false); open('settings'); }}><Settings2 size={19} /><span>Settings</span></button>
        <div className="workspace-id"><span className="workspace-avatar">CD</span><span><strong>Dentistry workspace</strong><small>Academic administration</small></span></div>
      </div>
    </aside>
    <div className="app-shell">
      <header className="topbar">
        <div className="top-left">
          <button className="icon-button mobile-menu" aria-label="Open navigation" aria-expanded={mobileNav} aria-controls="workspace-sidebar" onClick={() => setMobileNav(!mobileNav)}><Menu size={23} /></button>
          <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} aria-hidden="true" /><strong>{pageLabel}</strong></div>
        </div>
        <div className="top-actions">
          <div className="term-control">
            <CalendarDays size={17} strokeWidth={1.85} aria-hidden="true" />
            <Select label="Academic year" value={data.year} onChange={year => changePeriod({ year })} options={data.academicYears.map(year => ({ value: year, label: 'AY ' + year }))} />
            <span className="term-divider" />
            <Select label="Semester" value={data.semester} onChange={semester => changePeriod({ semester })} options={SEMESTERS} />
          </div>
          <button className="icon-button alerts-button" aria-label={'Staffing notifications, ' + stats.alerts.length + ' alerts'} onClick={() => open('alerts')}><Bell size={20} />{!!stats.alerts.length && <span />}</button>
        </div>
      </header>
      <main id="workspace-content" className="main" tabIndex={-1}>
        <div className="workspace-status"><Badge tone="purple"><FlaskConical size={14} /> Demo workspace</Badge><span>Contains sample records</span>{saveError && <strong role="alert">Browser storage unavailable. Changes are temporary.</strong>}</div>
        <div key={route.key} className="page">
          <Page stats={stats} term={term} filters={route.filters} navigate={navigate} open={open} exportOverview={exportOverview} downloadTemplate={downloadTemplate} />
        </div>
        <footer className="main-footer"><span>DMSFI College of Dentistry</span><span>Faculty &amp; Academic Load Monitoring</span></footer>
      </main>
    </div>
    {dialog?.type === 'facultyForm' && <FacultyForm key={dialogKey} person={activePerson} onClose={close} save={record => {
      setData(previous => ({ ...previous, faculty: upsert(previous.faculty, record) }));
      finish(activePerson ? 'Faculty record updated' : 'Faculty member added');
    }} />}
    {dialog?.type === 'subjectForm' && <SubjectForm key={dialogKey} course={activeCourse} subjects={data.subjects} faculty={data.faculty} terms={data.terms} onClose={close} save={record => {
      setData(previous => ({ ...previous, subjects: upsert(previous.subjects, record) }));
      finish(activeCourse ? 'Subject updated' : 'Subject added');
    }} />}
    {dialog?.type === 'assignmentForm' && <AssignmentForm key={dialogKey} assignment={term.assignments.find(item => item.id === dialog.id)} initial={dialog} stats={stats} term={term} onClose={close}
      save={record => updateTerm(previous => ({ ...previous, assignments: upsert(previous.assignments, record) }), dialog.id ? 'Assignment updated' : 'Assignment added')}
      remove={id => updateTerm(previous => ({ ...previous, assignments: previous.assignments.filter(item => item.id !== id) }), 'Assignment removed')} />}
    {dialog?.type === 'standards' && <StandardsForm key={dialogKey} term={term} termLabel={termLabel} onClose={close}
      save={standards => updateTerm(previous => ({ ...previous, standards }), 'Ratio standards saved')} />}
    {dialog?.type === 'import' && <ImportForm key={dialogKey} subjects={data.subjects} term={term} termLabel={termLabel} onClose={close} downloadTemplate={downloadTemplate}
      save={(rows, mode) => updateTerm(previous => ({
        ...previous, enrollment: mode === 'replace' ? rows : [...previous.enrollment, ...rows], demoEnrollment: mode === 'merge' && previous.demoEnrollment,
      }), fmt.format(rows.length) + (rows.length === 1 ? ' subject enrollment imported' : ' subject enrollments imported'))} />}
    {dialog?.type === 'facultyDetail' && activePerson && <FacultyDetail key={dialogKey} person={activePerson} stats={stats} open={open} onClose={close} />}
    {dialog?.type === 'subjectDetail' && activeCourse && <SubjectDetail key={dialogKey} course={activeCourse} stats={stats} open={open} onClose={close} />}
    {dialog?.type === 'settings' && <SettingsForm key={dialogKey} year={data.year} years={data.academicYears} termLabel={termLabel} open={open} onClose={close}
      addYear={year => {
        setData(previous => ({ ...previous, year, semester: SEMESTERS[0], academicYears: [...previous.academicYears, year].sort().reverse() }));
        finish('Academic year added');
      }} />}
    {dialog?.type === 'alerts' && <Modal key={dialogKey} title="Staffing notifications" description={termLabel} onClose={close}>
      <div className="dialog-body">
        {stats.alerts.length ? <div className="detail-list">{stats.alerts.map(course => (
          <button className="summary-row" key={course.id} onClick={() => open('subjectDetail', { id: course.id })}>
            <span className="summary-icon alert-icon"><TriangleAlert size={17} /></span><span className="summary-title"><strong>{course.name}</strong><small>{course.code} · {YEAR_LABEL[course.year - 1]}</small></span><Badge dot>{course.status}</Badge>
          </button>
        ))}</div> : <Empty title="No staffing notifications" description="The selected term has no active staffing alerts." />}
        <div className="detail-actions"><button className="button" onClick={() => navigate('Ratios', { alerts: true })}>Review staffing</button></div>
      </div>
    </Modal>}
    {toast && <div className="toast" role="status"><CircleCheck size={19} /><span>{toast.message}</span><button className="icon-button" onClick={() => setToast(null)} aria-label="Dismiss message"><X size={16} /></button></div>}
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
