import React, { useEffect, useId, useRef } from 'react';
import { ChevronDown, Search, X, Inbox, Check, Info } from 'lucide-react';
import { fmt, YEAR_LABEL } from './data.js';

export function Select({ label, value, onChange, options, id, name, required, className = '' }) {
  return (
    <span className={'select-wrap ' + className}>
      <select aria-label={label} id={id} name={name} value={value} onChange={onChange && (event => onChange(event.target.value))} required={required}>
        {options.map(option => {
          const item = typeof option === 'object' ? option : { value: option, label: option };
          return <option key={item.value} value={item.value}>{item.label}</option>;
        })}
      </select>
      <ChevronDown size={15} aria-hidden="true" />
    </span>
  );
}

export function SearchField({ value, onChange, placeholder }) {
  return <label className="search-field"><Search size={17} aria-hidden="true" /><input aria-label={placeholder} value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} />{value && <button type="button" onClick={() => onChange('')} aria-label="Clear search"><X size={15} /></button>}</label>;
}

export function PageHeading({ title, description, children }) {
  return <div className="page-heading"><div><h1>{title}</h1><p>{description}</p></div>{children && <div className="heading-actions">{children}</div>}</div>;
}

export function PanelHeading({ title, description, children }) {
  return <div className="panel-heading"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{children}</div>;
}

const tones = {
  'Available': 'green', 'At limit': 'purple', 'Overloaded': 'red',
  'Unassigned': 'red', 'Short staffed': 'red', 'Coverage gap': 'red', 'Above standard': 'red', 'Meets standard': 'green',
  'Standard pending': 'amber', 'No enrollment': 'neutral',
  'Lecture': 'purple', 'Laboratory': 'blue', 'Preclinical': 'amber', 'Clinical': 'green',
};

export function Badge({ children, tone = tones[children] ?? 'neutral', dot }) {
  return <span className={'badge ' + tone}>{dot && <span className="status-dot" aria-hidden="true" />}{children}</span>;
}

export function Avatar({ name, index = 0 }) {
  const parts = name.replace(/^Dr\.\s*/i, '').trim().split(/\s+/);
  const initials = (parts[0]?.[0] ?? '') + (parts.length > 1 ? parts.at(-1)[0] : '');
  return <span className={'avatar avatar-' + (index % 5)} aria-hidden="true">{initials.toUpperCase()}</span>;
}

export function Empty({ title = 'No records found', description = 'Try changing your search or filters.', icon: Icon = Inbox }) {
  return <div className="empty"><span className="empty-icon"><Icon size={23} /></span><strong>{title}</strong><p>{description}</p></div>;
}

export function DataTable({ columns, rows, renderRow, empty, label }) {
  if (!rows.length) return <Empty {...empty} />;
  return <div className="table-scroll" tabIndex={0} role="region" aria-label={label}>
    <table aria-label={label}><thead><tr>{columns.map(column => <th scope="col" key={column}>{column}</th>)}</tr></thead><tbody>{rows.map(renderRow)}</tbody></table>
  </div>;
}

export function Modal({ title, description, onClose, children, drawer = false }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, []);
  return (
    <dialog ref={ref} className={drawer ? 'dialog drawer' : 'dialog'} aria-labelledby={id}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="dialog-inner">
        <header className="dialog-header"><div><h2 id={id}>{title}</h2>{description && <p>{description}</p>}</div><button type="button" className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={19} /></button></header>
        {children}
      </div>
    </dialog>
  );
}

export function Field({ label, children }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

export function Notice({ children, tone = 'info' }) {
  const Icon = tone === 'success' ? Check : Info;
  return <div className={'notice ' + tone} role={tone === 'error' ? 'alert' : undefined}><Icon size={18} /><div>{children}</div></div>;
}

export function FormFooter({ onClose, submit = 'Save changes', disabled }) {
  return <div className="form-footer"><button className="button" type="button" onClick={onClose}>Cancel</button><button className="button primary" type="submit" disabled={disabled}>{submit}</button></div>;
}

export const yearOptions = YEAR_LABEL.map((label, index) => ({ value: String(index + 1), label }));
export const allYears = [{ value: '', label: 'All year levels' }, ...yearOptions];
export const ratioText = number => number == null ? '—' : fmt.format(number) + ' : 1';
