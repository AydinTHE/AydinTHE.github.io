import { useEffect, useRef } from 'react';
import { Activity, BarChart3, CalendarDays, CircleHelp, ClipboardList, LogOut, Plus, X } from 'lucide-react';
import { number, shortDate } from './training.js';

export function Brand() {
  return <a href="./" className="brand"><span className="brand-mark"><Activity size={22} strokeWidth={2.2} /></span>Training Log</a>;
}

export function Modal({ title, onClose, children }) {
  const dialog = useRef(null);
  const titleId = useRef(crypto.randomUUID());
  useEffect(() => { dialog.current.showModal(); }, []);
  return <dialog ref={dialog} className="modal" aria-labelledby={titleId.current} onCancel={(event) => { event.preventDefault(); onClose(); }}>
    <div className="section-heading"><h2 id={titleId.current}>{title}</h2><button className="icon-button" type="button" aria-label="Close dialog" onClick={onClose}><X size={20} /></button></div>
    {children}
  </dialog>;
}

export function Empty({ icon: Icon = CircleHelp, title, children, action }) {
  return <div className="empty"><span className="empty-icon"><Icon size={22} /></span><h2>{title}</h2><p>{children}</p>{action}</div>;
}

const nav = [
  { id: 'train', label: 'Train', icon: ClipboardList },
  { id: 'history', label: 'History', icon: CalendarDays },
  { id: 'progress', label: 'Progress', icon: BarChart3 },
];

export function Shell({ page, navigate, guest, email, signOut, children }) {
  return <div className="app-shell">
    <aside className="sidebar">
      <Brand />
      <nav className="app-nav" aria-label="Training Log">
        {nav.map(({ id, label, icon: Icon }) => <button key={id} className="nav-item" aria-current={page === id ? 'page' : undefined} onClick={() => navigate(id)}><Icon size={19} />{label}</button>)}
      </nav>
      <div className="account-strip">
        <div className="account-avatar" aria-hidden="true">{guest ? 'G' : (email?.[0] || 'A').toUpperCase()}</div>
        <div className="account-label"><strong>{guest ? 'Guest mode' : 'Signed in'}</strong><span>{guest ? 'On this device' : email}</span></div>
        <button className="icon-button" aria-label={guest ? 'Back to sign-in' : 'Sign out'} title={guest ? 'Back to sign-in' : 'Sign out'} onClick={signOut}><LogOut size={18} /></button>
      </div>
    </aside>
    <header className="mobile-header"><Brand /><button className="icon-button" aria-label={guest ? 'Back to sign-in' : 'Sign out'} onClick={signOut}><LogOut size={20} /></button></header>
    <main className="workspace" id="main">{children}</main>
  </div>;
}

export function TrainingChart({ points, unit, label }) {
  const width = 640;
  const height = 224;
  const left = 42;
  const right = 617;
  const top = 16;
  const bottom = 182;
  const values = points.map(({ value }) => value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const interval = Math.max(unit === 'kg' ? 2.5 : 1, Math.ceil((max - min) / 2));
  const lower = Math.max(0, Math.floor(min / interval) * interval - interval);
  const upper = Math.ceil(max / interval) * interval + interval;
  const ticks = Array.from({ length: 4 }, (_, i) => lower + (upper - lower) * i / 3);
  const x = (i) => points.length === 1 ? (left + right) / 2 : left + (right - left) * i / (points.length - 1);
  const y = (value) => bottom - (bottom - top) * (value - lower) / (upper - lower);
  const line = points.map(({ value }, index) => `${x(index)},${y(value)}`).join(' ');
  const dateTicks = points.length < 3 ? points.map((_, i) => i) : [0, Math.floor((points.length - 1) / 2), points.length - 1];

  return <svg className="training-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
    {ticks.map((tick) => <g key={tick}>
      <line className="chart-grid" x1={left} x2={right} y1={y(tick)} y2={y(tick)} />
      <text className="chart-label" x={left - 10} y={y(tick) + 4} textAnchor="end">{number(Math.round(tick * 10) / 10)}</text>
    </g>)}
    {points.length > 1 && <polygon className="chart-fill" points={`${left},${bottom} ${line} ${right},${bottom}`} />}
    {points.length > 1 && <polyline className="chart-line" points={line} />}
    {points.map(({ id, value }, index) => <circle className="chart-point" key={id} cx={x(index)} cy={y(value)} r={points.length > 25 ? 3 : 5} />)}
    {dateTicks.map((index) => <text key={index} className="chart-label" x={x(index)} y={bottom + 25}
      textAnchor={points.length === 1 ? 'middle' : index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'}>{shortDate(points[index].date)}</text>)}
  </svg>;
}

export function StartButton({ onClick, children = 'Start workout' }) {
  return <button className="button primary" type="button" onClick={onClick}><Plus size={19} />{children}</button>;
}
