import React from 'react';
import { Activity, BookOpen, Clock3, Download, GraduationCap, TriangleAlert, UsersRound } from 'lucide-react';
import { LIMIT, TYPES, YEAR_LABEL, fmt } from './data.js';
import { Avatar, Badge, DataTable, Empty, PageHeading, PanelHeading, ratioText } from './ui.jsx';

function Metric({ label, value, description, icon: Icon, tone, onClick }) {
  return <button type="button" className="metric panel" onClick={onClick}>
    <span className={'metric-icon ' + tone}><Icon size={19} strokeWidth={1.85} /></span>
    <span className="metric-label">{label}</span>
    <strong>{fmt.format(value)}</strong>
    <span className="metric-note">{description}</span>
  </button>;
}

function EnrollmentChart({ stats, navigate }) {
  const max = Math.max(1, ...stats.byYear.map(group => group.students.size));
  const magnitude = 10 ** Math.floor(Math.log10(max / 4));
  const step = Math.max(1, Math.ceil(max / 4 / magnitude) * magnitude);
  const ticks = [4, 3, 2, 1, 0].map(multiplier => multiplier * step);
  return <section className="panel chart-panel">
    <PanelHeading title="Enrollment by year level" description="Distinct students in the selected term">
      <button className="button compact" onClick={() => navigate('Enrollment')}>View enrollment</button>
    </PanelHeading>
    <div className="enrollment-chart">
      <div className="chart-axis" aria-hidden="true">{ticks.map(tick => <span key={tick}>{fmt.format(tick)}</span>)}</div>
      <div className="chart-plot">
        <div className="chart-grid" aria-hidden="true">{ticks.map(tick => <i key={tick} />)}</div>
        <div className="chart-bars">
          {stats.byYear.map(({ year, students }) => <button className="chart-column" key={year}
            type="button" onClick={() => navigate('Enrollment', { year: String(year) })}
            aria-label={YEAR_LABEL[year - 1] + ', ' + students.size + ' students. View enrollment'}>
            <span className="bar-track"><span className="bar-fill" style={{ '--bar-size': (students.size / ticks[0] * 100) + '%' }}><span>{fmt.format(students.size)}</span></span></span>
            <span className="bar-label">Year {year}</span>
          </button>)}
        </div>
      </div>
    </div>
  </section>;
}

function WorkloadChart({ stats, navigate }) {
  const total = stats.peopleList.length;
  const available = total ? 100 * stats.available.length / total : 0;
  const atLimit = available + (total ? 100 * stats.atLimit.length / total : 0);
  const groups = [
    ['Available', 'Below ' + LIMIT + ' hrs', stats.available.length, 'available'],
    ['At limit', LIMIT + ' hrs', stats.atLimit.length, 'at-limit'],
    ['Overloaded', 'Above ' + LIMIT + ' hrs', stats.overloaded.length, 'overloaded'],
  ];
  return <section className="panel chart-panel workload-panel">
    <PanelHeading title="Faculty workload" description="Weekly teaching hours" />
    <div className="workload-body">
      <div className={'donut ' + (!total ? 'donut-empty' : '')} style={{ '--available-end': available + '%', '--at-limit-end': atLimit + '%' }} aria-hidden="true">
        <span><strong>{total}</strong><small>Faculty</small></span>
      </div>
      <div className="workload-legend">
        {groups.map(([label, threshold, count, className]) => <button type="button" key={label} onClick={() => navigate('Faculty', { status: label })}>
          <span className={'legend-dot ' + className} /><span className="legend-name">{label}<small>{threshold}</small></span><strong>{count}</strong>
        </button>)}
      </div>
    </div>
    <div className="chart-footnote"><Clock3 size={15} /> Regular load limit <strong>{LIMIT} hrs / week</strong></div>
  </section>;
}

function RatioSummary({ stats, term, navigate }) {
  const groups = TYPES.map(type => {
    const subjects = stats.courseList.filter(course => course.type === type && course.enrolled > 0);
    return {
      type,
      standard: term.standards[type],
      enrolled: subjects.length,
      meeting: subjects.filter(course => course.status === 'Meets standard').length,
      alerts: subjects.filter(course => course.status === 'Unassigned' || course.status === 'Short staffed').length,
    };
  });
  return <section className="panel ratio-summary">
    <PanelHeading title="Ratio coverage by activity" description="Configured standards and staffing across enrolled subjects">
      <button type="button" className="button compact" onClick={() => navigate('Ratios')}>View ratios</button>
    </PanelHeading>
    <DataTable label="Ratio coverage by activity" columns={['Activity', 'Enrolled subjects', 'Standard', 'Meeting standard', 'Staffing alerts']} rows={groups}
      renderRow={group => <tr key={group.type}>
        <td><Badge>{group.type}</Badge></td><td className="numeric">{group.enrolled}</td>
        <td>{group.standard == null ? <Badge>Standard pending</Badge> : ratioText(group.standard)}</td>
        <td className="numeric">{group.standard == null ? '—' : group.meeting}</td>
        <td className={group.alerts ? 'numeric text-danger' : 'numeric'}>{group.alerts}</td>
      </tr>} />
  </section>;
}

export default function Overview({ stats, term, navigate, open, exportOverview }) {
  const configured = Object.values(term.standards).filter(Boolean).length;
  return <>
    <PageHeading title="Academic Overview" description="Monitor faculty workload, enrollment, and staffing for the selected term.">
      <button className="button" onClick={exportOverview}><Download size={17} /> Export overview</button>
    </PageHeading>
    <section className="hero">
      <div className="hero-content">
        <span className="hero-label"><Activity size={14} /> COLLEGE OF DENTISTRY</span>
        <h2>Faculty &amp; academic load</h2>
        <p>Teaching capacity and student coverage across all six year levels.</p>
        <button type="button" className="button hero-button" onClick={() => navigate('Ratios', { alerts: true })}>Review staffing</button>
      </div>
    </section>
    <section className="metrics" aria-label="Term at a glance">
      <Metric label="Total faculty" value={stats.peopleList.length} description={stats.available.length + ' with available capacity'} icon={UsersRound} tone="purple" onClick={() => navigate('Faculty')} />
      <Metric label="Student enrollment" value={stats.studentCount} description="Distinct students this term" icon={GraduationCap} tone="blue" onClick={() => navigate('Enrollment')} />
      <Metric label="Overloaded faculty" value={stats.overloaded.length} description={'Above ' + LIMIT + ' teaching hrs / week'} icon={Clock3} tone="amber" onClick={() => navigate('Faculty', { status: 'Overloaded' })} />
      <Metric label="Staffing alerts" value={stats.alerts.length} description={configured ? 'Subjects needing coverage' : 'Enrolled subjects without faculty'} icon={TriangleAlert} tone="red" onClick={() => navigate('Ratios', { alerts: true })} />
    </section>
    <div className="overview-grid charts">
      <EnrollmentChart stats={stats} navigate={navigate} />
      <WorkloadChart stats={stats} navigate={navigate} />
    </div>
    <div className="overview-grid overview-bottom">
      <section className="panel overview-list">
        <PanelHeading title="Staffing priorities" description="Subjects that need a coverage review">
          <button className="button compact" onClick={() => navigate('Ratios', { alerts: true })}>View all</button>
        </PanelHeading>
        {stats.alerts.length ? <div className="summary-list">{stats.alerts.slice(0, 3).map(subject => (
          <button type="button" className="summary-row" key={subject.id} onClick={() => open('subjectDetail', { id: subject.id })}>
            <span className="summary-icon"><BookOpen size={17} /></span>
            <span className="summary-title"><strong>{subject.name}</strong><small>{subject.code} · {YEAR_LABEL[subject.year - 1]} · {subject.enrolled} students</small></span>
            <Badge dot>{subject.status}</Badge>
          </button>
        ))}</div> : <Empty title="No staffing alerts" description="Current enrollment and assignments show no coverage gaps under the available standards." />}
        {configured < 4 && <div className="summary-note"><span>{configured ? configured + ' of 4 ratio standards configured' : 'Activity ratio standards are unset'}</span><button className="text-button" onClick={() => open('standards')}>Configure</button></div>}
      </section>
      <section className="panel overview-list">
        <PanelHeading title="Available capacity" description="Faculty with hours to assign">
          <button className="button compact" onClick={() => navigate('Faculty', { status: 'Available' })}>View faculty</button>
        </PanelHeading>
        {stats.available.length ? <div className="summary-list">{stats.available.slice(0, 3).map((person, index) => (
          <button type="button" className="summary-row" key={person.id} onClick={() => open('facultyDetail', { id: person.id })}>
            <Avatar name={person.name} index={index} /><span className="summary-title"><strong>{person.name}</strong><small>{person.specializations.join(' · ')}</small></span>
            <Badge tone="green">{fmt.format(person.capacity) + ' hrs'}</Badge>
          </button>
        ))}</div> : <Empty title="No available capacity" description="No faculty have teaching hours available under the regular limit." />}
      </section>
    </div>
    <RatioSummary stats={stats} term={term} navigate={navigate} />
  </>;
}
