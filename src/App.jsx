import { useState, useEffect, useMemo, useRef } from 'react';
import { isNative, nativePermission, askNativePermission, syncNativeReminders } from './native.js';

/* ---------- Lucide-iconen (paden overgenomen van lucide.dev, inline) ---------- */
const ICONS = {
  calendar:'<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  layers:'<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  sliders:'<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/>',
  plus:'<path d="M5 12h14M12 5v14"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>',
  alert:'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
  pin:'<path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  external:'<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  upload:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  link:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  trash:'<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  left:'<path d="m15 18-6-6 6-6"/>',
  right:'<path d="m9 18 6-6-6-6"/>',
  clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  note:'<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><path d="M14 2v6h6M16 13H8M16 17H8"/>',
  refresh:'<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  chevDown:'<path d="m6 9 6 6 6-6"/>',
  bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>'
};
const Icon = ({ n, s = 18, className = '' }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: ICONS[n] }} />
);

/* ---------- Logo: een B van twee agendablokken, met de rode nu-lijn ertussen ---------- */
const Logo = ({ s = 22 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 3h7.5a4 4 0 0 1 0 8H5z" fill="#EDEDED" />
    <path d="M5 13h9a4 4 0 0 1 0 8H5z" fill="#EDEDED" />
    <path d="M4 12h17" stroke="#D64545" strokeWidth="1" />
    <circle cx="3.2" cy="12" r="1.7" fill="#D64545" />
  </svg>
);
const Wordmark = () => (
  <span className="flex items-center gap-2" aria-label="Bgenda">
    <Logo />
    <span className="text-[17px] font-semibold tracking-[-0.03em] text-ink" aria-hidden="true">bgenda</span>
  </span>
);

/* ---------- Constanten ---------- */
const START_H = 7, END_H = 23, HOURS = END_H - START_H;
const PALETTE = ['#2B547E', '#6B9080', '#9E2A2B', '#D6D3CD', '#5C6B7A', '#8C6A4F', '#7A6C8F', '#B08D57'];
const DAYS = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'];
const DEFAULT_SOURCES = [
  { id: 'school', name: 'School (Magister)', color: '#2B547E', enabled: true, kind: 'demo', appUrl: 'https://magister.net' },
  { id: 'rijles', name: 'Rijles & Sport', color: '#6B9080', enabled: true, kind: 'demo', appUrl: '' },
  { id: 'werk', name: 'Werk (Horeca)', color: '#9E2A2B', enabled: true, kind: 'demo', appUrl: '' },
  { id: 'prive', name: 'Privé', color: '#D6D3CD', enabled: true, kind: 'custom', appUrl: '' }
];
const KEYS = { sources: 'bgenda.sources.v1', events: 'bgenda.events.v1', settings: 'bgenda.settings.v1', fired: 'bgenda.fired.v1' };
const DEFAULT_REMIND = { on: false, day: false, hour: true, half: true };
const REMIND_OPTS = [['day', '1 dag', 864e5], ['hour', '1 uur', 36e5], ['half', '30 min', 18e5]];

/* ---------- Opslag (localStorage, altijd met try/catch) ---------- */
const load = (k, fb) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

/* ---------- Datum-hulpjes ---------- */
const sod = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const startOfWeek = d => { const x = sod(d); return addDays(x, -((x.getDay() + 6) % 7)); };
const pad = n => String(n).padStart(2, '0');
const hm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const at = (day, h, m = 0) => { const x = sod(day); x.setHours(h, m, 0, 0); return x; };
const fromInputs = (date, time) => { const [y, mo, d] = date.split('-').map(Number); const [h, mi] = time.split(':').map(Number); return new Date(y, mo - 1, d, h, mi); };
const longDate = d => d.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const textOn = hex => {
  const h = hex.replace('#', ''); const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  return (0.299 * r + 0.587 * g + 0.114 * b) > 0.62 ? '#1F2937' : '#FFFFFF';
};

/* ---------- Voorbeelddata (altijd rond vandaag, zodat de app direct te testen is) ---------- */
function demoEvents(today) {
  const t = sod(today), w = startOfWeek(today);
  const E = (id, sourceId, day, sh, sm, eh, em, title, location, details) =>
    ({ id: 'demo-' + id, sourceId, title, start: at(day, sh, sm).toISOString(), end: at(day, eh, em).toISOString(), location, details, originalAppUrl: '', isCustom: false, demo: true });
  return [
    E(1, 'school', t, 8, 30, 9, 20, 'Toets Wiskunde B', 'Lokaal 2.14', 'Docent: dhr. De Vries\nStof: hoofdstuk 5 en 6, rekenmachine mee'),
    E(2, 'school', t, 9, 20, 10, 10, 'Engels', 'Lokaal 1.08', 'Docent: mw. Hendriks'),
    E(3, 'rijles', t, 11, 0, 12, 0, 'Rijles', 'Ophaalpunt station Sloterdijk', 'Instructeur: Sanne\nOefenen: rotondes en invoegen'),
    E(4, 'prive', t, 13, 0, 15, 0, 'Studieblok', 'OBA Oosterdok', 'Samenvatting Geschiedenis afmaken'),
    E(5, 'werk', t, 14, 30, 22, 0, 'Dienst bediening', 'Café Centraal, Amsterdam', 'Shiftleider: Ruben\nZwarte blouse, start met opbouw terras'),
    E(6, 'school', addDays(t, 1), 8, 30, 10, 10, 'Nederlands', 'Lokaal 3.02', 'Docent: mw. Bakker'),
    E(7, 'school', addDays(t, 1), 10, 30, 12, 0, 'Economie', 'Lokaal 2.05', 'Docent: dhr. Yilmaz'),
    E(8, 'rijles', addDays(t, 1), 17, 30, 18, 30, 'Hardlopen Vondelpark', 'Vondelpark, ingang Stadhouderskade', 'Duurloop 6 km'),
    E(9, 'werk', addDays(t, 2), 17, 0, 23, 0, 'Dienst bar', 'Café Centraal, Amsterdam', 'Sluiten met Ruben'),
    E(10, 'school', addDays(w, 0), 9, 0, 11, 0, 'Biologie practicum', 'Practicumlokaal B', 'Docent: mw. Visser'),
    E(11, 'rijles', addDays(w, 3), 16, 0, 17, 0, 'Rijles', 'Ophaalpunt thuis', 'Instructeur: Sanne'),
    E(12, 'werk', addDays(w, 4), 16, 0, 23, 0, 'Dienst bediening', 'Café Centraal, Amsterdam', 'Vrijdagavond, druk verwacht'),
    E(13, 'prive', addDays(w, 5), 11, 0, 13, 0, 'Brunch met familie', 'De Pijp', ''),
    E(14, 'school', addDays(w, 3), 8, 30, 12, 0, 'Lesdag', 'Hoofdgebouw', '4 lesuren, zie Magister')
  ].filter((e, i, arr) => arr.findIndex(x => x.id === e.id) === i);
}

/* ---------- ICS-parser ---------- */
const unesc = v => v.replace(/\\n/gi, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\');
function parseIcsDate(v, p = {}) {
  if (p.VALUE === 'DATE' || /^\d{8}$/.test(v)) {
    return { d: new Date(+v.slice(0, 4), +v.slice(4, 6) - 1, +v.slice(6, 8)), allDay: true };
  }
  const m = v.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?/);
  if (!m) return null;
  const [, y, mo, d, h, mi, s = '0', z] = m;
  // Met Z = UTC. Met TZID of zonder zone: behandeld als lokale tijd (Europe/Amsterdam).
  const utc = z || /^(UTC|GMT|Z|Etc\/UTC|Etc\/GMT)$/i.test(p.TZID || '');
  const date = utc ? new Date(Date.UTC(+y, mo - 1, +d, +h, +mi, +s)) : new Date(+y, mo - 1, +d, +h, +mi, +s);
  return { d: date, allDay: false };
}
function parseDuration(v) {
  const m = v.match(/P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?/);
  if (!m) return 0;
  const [, w = 0, d = 0, h = 0, mi = 0, s = 0] = m.map(x => +x || 0);
  return ((((+w * 7 + +d) * 24 + +h) * 60 + +mi) * 60 + +s) * 1000;
}
function parseICS(text) {
  const lines = text.replace(/^﻿/, '').replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n');
  const cal = { name: '', events: [] }; let cur = null, nested = 0;
  for (const raw of lines) {
    const line = raw.trimEnd(); if (!line) continue;
    // Eerste dubbele punt buiten aanhalingstekens: Outlook zet ':' in tijdzonenamen, bijv. TZID="(UTC+01:00) Amsterdam"
    let i = -1, q = false;
    for (let k = 0; k < line.length; k++) { const c = line[k]; if (c === '"') q = !q; else if (c === ':' && !q) { i = k; break; } }
    if (i < 0) continue;
    const left = line.slice(0, i), value = line.slice(i + 1);
    const parts = left.match(/(?:[^;"]|"[^"]*")+/g) || [left];
    const key = parts[0].toUpperCase();
    const p = {}; parts.slice(1).forEach(x => { const j = x.indexOf('='); if (j > 0) p[x.slice(0, j).toUpperCase()] = x.slice(j + 1).replace(/"/g, ''); });
    const v = value.trim().toUpperCase();
    if (key === 'BEGIN' && v === 'VEVENT') { cur = { EXDATE: [] }; nested = 0; continue; }
    if (key === 'END' && v === 'VEVENT') { if (cur && cur.DTSTART) cal.events.push(cur); cur = null; continue; }
    if (cur && key === 'BEGIN') { nested++; continue; }          // bijv. VALARM binnen een afspraak: overslaan
    if (cur && key === 'END') { nested = Math.max(0, nested - 1); continue; }
    if (!cur) { if (key === 'X-WR-CALNAME') cal.name = unesc(value); continue; }
    if (nested) continue;
    if (key === 'DTSTART' || key === 'DTEND') cur[key] = parseIcsDate(value.trim(), p);
    else if (key === 'EXDATE') value.split(',').forEach(x => { const r = parseIcsDate(x.trim(), p); if (r) cur.EXDATE.push(r.d.getTime()); });
    else if (['SUMMARY', 'LOCATION', 'DESCRIPTION', 'URL', 'UID', 'RRULE', 'DURATION', 'STATUS'].includes(key)) cur[key] = unesc(value);
  }
  return cal;
}
function expandEvent(ev) {
  const start = ev.DTSTART.d, allDay = ev.DTSTART.allDay;
  const dur = ev.DTEND ? ev.DTEND.d - start : ev.DURATION ? parseDuration(ev.DURATION) : (allDay ? 864e5 : 36e5);
  const ex = new Set(ev.EXDATE), from = addDays(new Date(), -60), horizon = addDays(new Date(), 365);
  const out = [];
  if (!ev.RRULE) out.push(start);
  else {
    const r = Object.fromEntries(ev.RRULE.split(';').map(x => x.split('=')));
    const interval = +r.INTERVAL || 1, count = r.COUNT ? +r.COUNT : Infinity;
    const until = r.UNTIL ? (parseIcsDate(r.UNTIL) || {}).d : null;
    let n = 0;
    const push = d => {
      if (n >= count || (until && d > until) || d > horizon) return false;
      n++; if (!ex.has(d.getTime())) out.push(d); return true;
    };
    if (r.FREQ === 'WEEKLY' && r.BYDAY) {
      const wd = r.BYDAY.split(',').map(s => ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'].indexOf(s.slice(-2))).filter(x => x >= 0).sort();
      let wk = startOfWeek(start), go = true;
      for (let g = 0; g < 600 && go; g++) {
        for (const k of wd) {
          const d = addDays(wk, k); d.setHours(start.getHours(), start.getMinutes(), start.getSeconds(), 0);
          if (d < start) continue;
          if (!push(d)) { go = false; break; }
        }
        wk = addDays(wk, 7 * interval);
      }
    } else {
      const d = new Date(start);
      for (let g = 0; g < 3000; g++) {
        if (!push(new Date(d))) break;
        if (r.FREQ === 'DAILY') d.setDate(d.getDate() + interval);
        else if (r.FREQ === 'WEEKLY') d.setDate(d.getDate() + 7 * interval);
        else if (r.FREQ === 'MONTHLY') d.setMonth(d.getMonth() + interval);
        else if (r.FREQ === 'YEARLY') d.setFullYear(d.getFullYear() + interval);
        else break;
      }
    }
  }
  return out.filter(d => d.getTime() + dur >= from.getTime()).map(d => ({ start: d, end: new Date(d.getTime() + dur), allDay }));
}
function icsToEvents(text, sourceId) {
  const cal = parseICS(text); const events = [];
  cal.events.forEach(ev => {
    if (ev.STATUS === 'CANCELLED') return;
    expandEvent(ev).forEach((o, i) => events.push({
      id: (ev.UID || uid()) + '#' + i, sourceId,
      title: ev.SUMMARY || '(geen titel)', start: o.start.toISOString(), end: o.end.toISOString(), allDay: o.allDay,
      location: ev.LOCATION || '', details: ev.DESCRIPTION || '', originalAppUrl: ev.URL || '', isCustom: false
    }));
  });
  return { name: cal.name, events };
}

/* ---------- Agenda-link ophalen: eerst direct, dan via je eigen Vercel-functie (/api/ics), dan je eigen proxy ---------- */
async function fetchIcsText(raw, proxy) {
  const clean = raw.trim().replace(/^webcal:\/\//i, 'https://');
  if (!/^https?:\/\/\S+$/i.test(clean)) throw new Error('Plak een volledige link die begint met webcal://, https:// of http://');
  const ok = (res, text) => res.ok && /BEGIN:VCALENDAR/i.test(text);

  // 1. Rechtstreeks (lukt alleen als de agenda-server dat toestaat)
  try { const r = await fetch(clean, { cache: 'no-store' }); const t = await r.text(); if (ok(r, t)) return { text: t, clean }; } catch (e) { /* geblokkeerd, volgende manier */ }

  // 2. Via je eigen Vercel-site (/api/ics)
  let reason = '';
  if (!isNative && /^https?:$/.test(location.protocol)) {
    try {
      const r = await fetch('/api/ics?url=' + encodeURIComponent(clean), { cache: 'no-store' });
      const t = await r.text();
      if (ok(r, t)) return { text: t, clean };
      reason = (r.status === 404 || /<html|<!doctype/i.test(t))
        ? 'De koppelfunctie van Bgenda staat nog niet online. Upload de nieuwste versie naar GitHub (met de map "api") en open de app daarna opnieuw.'
        : t.slice(0, 240);
    } catch (e) { reason = 'Geen internetverbinding. Probeer het opnieuw zodra je online bent.'; }
  }

  // 3. Via een eigen proxy uit Instellingen
  if (proxy) {
    try { const r = await fetch(proxy + encodeURIComponent(clean), { cache: 'no-store' }); const t = await r.text(); if (ok(r, t)) return { text: t, clean }; } catch (e) { /* niets */ }
  }
  throw new Error(reason || 'Deze link kon niet worden opgehaald. Kopieer de iCal-link opnieuw uit je rooster-app, of upload het .ics-bestand.');
}

/* Bestand lezen, ook op oudere iPhones */
const readFileText = file => file.text ? file.text() : new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsText(file); });

/* ---------- Layout & conflicten ---------- */
function layoutDay(evs) {
  const sorted = [...evs].sort((a, b) => a.start - b.start || b.end - a.end);
  const res = []; let cluster = [], cols = [], clusterEnd = 0;
  const flush = () => { cluster.forEach(e => e.cols = cols.length); res.push(...cluster); cluster = []; cols = []; };
  sorted.forEach(e0 => {
    const e = { ...e0 };
    if (cluster.length && e.start >= clusterEnd) flush();
    let c = cols.findIndex(end => end <= e.start);
    if (c < 0) { c = cols.length; cols.push(0); }
    cols[c] = e.end; e.col = c; cluster.push(e);
    clusterEnd = Math.max(clusterEnd, +e.end);
  });
  flush();
  return res;
}
function findConflicts(evs) {
  const ids = new Set(); let pairs = 0;
  for (let i = 0; i < evs.length; i++) for (let j = i + 1; j < evs.length; j++) {
    const a = evs[i], b = evs[j];
    if (a.sourceId !== b.sourceId && a.start < b.end && b.start < a.end) { pairs++; ids.add(a.id); ids.add(b.id); }
  }
  return { ids, pairs };
}

/* ---------- Kleine bouwstenen ---------- */
const Toggle = ({ on, onChange, label }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
    className={'relative h-7 w-12 shrink-0 rounded-full transition-colors ' + (on ? 'bg-ink' : 'bg-[#2A2A2A]')}>
    <span className={'absolute top-1 h-5 w-5 rounded-full transition-all ' + (on ? 'left-6 bg-void' : 'left-1 bg-[#6A6A6A]')} />
  </button>
);
const Badge = ({ color, children }) => (
  <span className="inline-flex items-center gap-2 text-[13px] font-medium text-slate2"><span className="h-2 w-2 rounded-full" style={{ background: color }} />{children}</span>
);
const Field = ({ label, children }) => (
  <label className="block"><span className="mb-1 block text-[13px] font-medium text-slate2">{label}</span>{children}</label>
);
const inputCls = 'w-full rounded-xl border border-line bg-void px-3 py-2.5 text-ink outline-none focus:border-ink';

/* ---------- Tijdlijn ---------- */
function Timeline({ days, events, now, onSelect, conflictIds, hourH, week, scrollRef }) {
  const gridH = HOURS * hourH;
  const perDay = days.map(d => {
    const ds = sod(d), de = addDays(ds, 1);
    const list = events.filter(e => !e.allDay && e.start < de && e.end > ds);
    const allDay = events.filter(e => e.allDay && e.start < de && e.end > ds);
    return { d, list: layoutDay(list), allDay };
  });
  const hasAllDay = perDay.some(p => p.allDay.length);
  const nowMin = (now.getHours() - START_H) * 60 + now.getMinutes();
  const showNow = nowMin >= 0 && nowMin <= HOURS * 60;

  return (
    <div ref={scrollRef} className="noscroll relative flex-1 overflow-y-auto overflow-x-hidden">
      {week && (
        <div className="sticky top-0 z-20 flex border-b border-line bg-void/95 pl-11 pr-2 backdrop-blur">
          {days.map((d, i) => {
            const today = sameDay(d, now);
            return (
              <div key={i} className="flex-1 py-2 text-center">
                <div className="text-[11px] font-medium uppercase text-mute">{DAYS[i]}</div>
                <div className={'mx-auto mt-0.5 flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold tnum ' + (today ? 'bg-ink text-void' : 'text-ink')}>{d.getDate()}</div>
              </div>
            );
          })}
        </div>
      )}
      {hasAllDay && (
        <div className="flex gap-1 border-b border-line py-1.5 pl-11 pr-2">
          {perDay.map((p, i) => (
            <div key={i} className="flex min-w-0 flex-1 flex-col gap-1">
              {p.allDay.map(e => (
                <button key={e.id} onClick={() => onSelect(e)} className="truncate rounded-md px-1.5 py-0.5 text-left text-[11px] font-medium"
                  style={{ background: '#161616', borderLeft: '2px solid ' + e.sourceColor, color: '#EDEDED' }}>{e.title}</button>
              ))}
            </div>
          ))}
        </div>
      )}
      <div className="relative flex pb-28 pr-2" style={{ paddingTop: 10 }}>
        <div className="relative w-11 shrink-0" style={{ height: gridH }}>
          {Array.from({ length: HOURS + 1 }, (_, i) => (
            <div key={i} className="absolute right-2 -translate-y-1/2 text-[11px] font-medium text-mute tnum" style={{ top: i * hourH }}>{pad(START_H + i)}:00</div>
          ))}
        </div>
        <div className="relative flex flex-1 gap-1" style={{ height: gridH }}>
          {Array.from({ length: HOURS + 1 }, (_, i) => (
            <div key={i} className="pointer-events-none absolute inset-x-0 border-t border-line" style={{ top: i * hourH }} />
          ))}
          {perDay.map((p, di) => {
            const isToday = sameDay(p.d, now);
            return (
              <div key={di} className="relative min-w-0 flex-1">
                {p.list.map(e => {
                  const ds = at(p.d, START_H), de = at(p.d, END_H);
                  const s = Math.max(e.start, ds), en = Math.min(e.end, de);
                  if (en <= s) return null;
                  const top = (s - ds) / 6e4 / 60 * hourH;
                  const h = Math.max((en - s) / 6e4 / 60 * hourH - 3, 20);
                  const w = 100 / e.cols;
                  const fg = textOn(e.sourceColor), clash = conflictIds.has(e.id);
                  return (
                    <button key={e.id} onClick={() => onSelect(e)}
                      className="absolute overflow-hidden rounded-lg bg-[#161616] text-left transition hover:bg-[#1E1E1E] focus:outline-none focus-visible:ring-1 focus-visible:ring-ink"
                      style={{ top, height: h, left: `calc(${e.col * w}% + 1px)`, width: `calc(${w}% - 3px)`, borderLeft: `${week ? 2 : 3}px solid ${e.sourceColor}`, color: '#EDEDED', padding: week ? '3px 4px' : '6px 10px' }}>
                      {clash && (
                        <span className="absolute right-1 top-1 flex h-[18px] w-[18px] items-center justify-center text-[#E3B341]" title="Overlapt met een andere bron">
                          <Icon n="alert" s={12} />
                        </span>
                      )}
                      <div className={(week ? 'text-[11px] leading-tight' : 'text-[14px] leading-snug') + ' font-medium ' + (clash ? 'pr-5' : '')}
                        style={{ display: '-webkit-box', WebkitLineClamp: Math.max(1, Math.floor((h - (week ? 6 : 26)) / (week ? 13 : 19))), WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {e.title}
                      </div>
                      {(!week || h > 44) && h > 34 && (
                        <div className={(week ? 'text-[10px]' : 'text-[12px]') + ' mt-0.5 text-[#7A7A7A] tnum'}>{hm(e.start)}{week ? '' : ' – ' + hm(e.end)}</div>
                      )}
                    </button>
                  );
                })}
                {isToday && showNow && (
                  <div className="pointer-events-none absolute z-10 flex items-center" style={{ top: nowMin / 60 * hourH - 4, left: -5, right: 0 }}>
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#D64545]" />
                    <span className="h-px flex-1 bg-[#D64545]" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ---------- Detailkaart ---------- */
function DetailSheet({ ev, onClose, onDelete }) {
  const [msg, setMsg] = useState('');
  return (
    <Sheet onClose={onClose} title={ev.title}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge color={ev.sourceColor}>{ev.sourceName}</Badge>
          {ev.isCustom && <span className="text-xs text-mute">Eigen blok</span>}
        </div>
        <Row icon="clock">
          <div className="font-medium text-ink first-letter:uppercase">{longDate(ev.start)}</div>
          <div className="text-slate2 tnum">{ev.allDay ? 'Hele dag' : hm(ev.start) + ' – ' + hm(ev.end)}</div>
        </Row>
        {ev.location && <Row icon="pin"><div className="text-ink">{ev.location}</div></Row>}
        {ev.details && <Row icon="note"><div className="whitespace-pre-line text-slate2">{ev.details}</div></Row>}
        {!ev.isCustom && (
          ev.originalAppUrl ? (
            <a href={ev.originalAppUrl} target="_blank" rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-4 py-3 font-semibold text-void">
              <Icon n="external" /> Open in originele app
            </a>
          ) : (
            <button onClick={() => setMsg(`Wijzigen doe je in de app van ${ev.sourceName}. Er is nog geen link ingesteld; voeg die toe onder Bronnen.`)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-4 py-3 font-semibold text-void">
              <Icon n="external" /> Open in originele app
            </button>
          )
        )}
        {msg && <p className="rounded-xl bg-soft px-3 py-2 text-sm text-slate2">{msg}</p>}
        {ev.isCustom && (
          <button onClick={() => onDelete(ev.id)} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line px-4 py-3 font-medium text-[#E08C8C]">
            <Icon n="trash" /> Blok verwijderen
          </button>
        )}
      </div>
    </Sheet>
  );
}
const Row = ({ icon, children }) => (
  <div className="flex gap-3"><span className="mt-0.5 text-mute"><Icon n={icon} /></span><div className="min-w-0 flex-1">{children}</div></div>
);
function Sheet({ title, onClose, children }) {
  useEffect(() => { const k = e => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  return (
    <div className="absolute inset-0 z-40 flex items-end bg-black/70" onClick={onClose}>
      <div className="sheet max-h-[88%] w-full overflow-y-auto rounded-t-3xl border-t border-line bg-panel px-5 pb-8 pt-3" onClick={e => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#2A2A2A]" />
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="text-[20px] font-semibold leading-tight tracking-tight text-ink">{title}</h2>
          <button onClick={onClose} className="rounded-full p-2 text-slate2 hover:bg-soft" aria-label="Sluiten"><Icon n="x" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ---------- Eigen blok toevoegen ---------- */
function AddSheet({ date, sources, onClose, onAdd }) {
  const nextHour = Math.min(Math.max(new Date().getHours() + 1, START_H), END_H - 1);
  const [f, setF] = useState({ title: '', date: ymd(date), start: pad(nextHour) + ':00', end: pad(nextHour + 1) + ':00', sourceId: (sources.find(s => s.id === 'prive') || sources[0] || {}).id, note: '' });
  const [err, setErr] = useState('');
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));
  const submit = e => {
    e.preventDefault();
    if (!f.title.trim()) return setErr('Geef het blok een titel.');
    const s = fromInputs(f.date, f.start), en = fromInputs(f.date, f.end);
    if (!(en > s)) return setErr('De eindtijd moet na de starttijd liggen.');
    onAdd({ id: 'own-' + uid(), sourceId: f.sourceId, title: f.title.trim(), start: s.toISOString(), end: en.toISOString(), location: '', details: f.note.trim(), originalAppUrl: '', isCustom: true });
  };
  return (
    <Sheet title="Nieuw blok" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Titel"><input id="add-title" autoFocus className={inputCls} value={f.title} onChange={e => set('title', e.target.value)} placeholder="Bijv. Studieblok Frans" /></Field>
        <Field label="Datum"><input id="add-date" type="date" className={inputCls} value={f.date} onChange={e => set('date', e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Start"><input id="add-start" type="time" className={inputCls + ' tnum'} value={f.start} onChange={e => set('start', e.target.value)} /></Field>
          <Field label="Einde"><input id="add-end" type="time" className={inputCls + ' tnum'} value={f.end} onChange={e => set('end', e.target.value)} /></Field>
        </div>
        <Field label="Categorie">
          <div className="flex flex-wrap gap-2">
            {sources.map(s => (
              <button type="button" key={s.id} onClick={() => set('sourceId', s.id)}
                className={'flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm ' + (f.sourceId === s.id ? 'border-ink font-semibold text-ink' : 'border-line text-slate2')}>
                <span className="h-3 w-3 rounded-full" style={{ background: s.color }} />{s.name}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Notitie"><textarea id="add-note" rows={2} className={inputCls} value={f.note} onChange={e => set('note', e.target.value)} placeholder="Optioneel" /></Field>
        {err && <p className="text-sm text-[#E08C8C]">{err}</p>}
        <button type="submit" className="w-full rounded-2xl bg-ink px-4 py-3 font-semibold text-void">Toevoegen</button>
      </form>
    </Sheet>
  );
}

/* ---------- Tabblad Bronnen ---------- */
function SourcesTab({ sources, setSources, events, setStored, settings }) {
  const [open, setOpen] = useState(null);
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const counts = useMemo(() => { const c = {}; events.forEach(e => c[e.sourceId] = (c[e.sourceId] || 0) + 1); return c; }, [events]);
  const upd = (id, patch) => setSources(ss => ss.map(s => s.id === id ? { ...s, ...patch } : s));
  const nextColor = () => PALETTE.find(c => !sources.some(s => s.color === c)) || PALETTE[sources.length % PALETTE.length];

  const addFromText = (text, fallbackName, srcUrl, replaceId) => {
    if (!/BEGIN:VCALENDAR/i.test(text)) throw new Error('Dit is geen agendabestand. Kies een .ics-bestand of plak een iCal-link.');
    const id = replaceId || 'ics-' + uid();
    const { name, events: evs } = icsToEvents(text, id);
    if (!evs.length) throw new Error('De agenda is gelezen, maar er staan geen afspraken in van 2 maanden terug tot 1 jaar vooruit.');
    setStored(st => [...st.filter(e => e.sourceId !== id), ...evs]);
    if (!replaceId) setSources(ss => [...ss, { id, name: name || fallbackName, color: nextColor(), enabled: true, kind: 'ics', url: srcUrl || '', appUrl: '', fetchedAt: Date.now() }]);
    else setSources(ss => ss.map(x => x.id === id ? { ...x, fetchedAt: Date.now() } : x));
    return { n: evs.length, name: name || fallbackName };
  };
  const onFile = async e => {
    const file = e.target.files && e.target.files[0]; if (!file) return;
    try { const r = addFromText(await readFileText(file), file.name.replace(/\.(ics|ical|ifb|txt)$/i, '')); setStatus({ ok: true, text: `${r.n} afspraken geïmporteerd uit "${r.name}". Je ziet ze in Agenda.` }); }
    catch (err) { setStatus({ ok: false, text: err.message }); }
    e.target.value = '';
  };
  const fetchIcs = raw => fetchIcsText(raw, settings.proxy);
  const onUrl = async e => {
    e.preventDefault(); if (!url.trim()) return;
    setBusy(true); setStatus(null);
    try { const { text, clean } = await fetchIcs(url); const host = new URL(clean).hostname; const r = addFromText(text, host, clean); setStatus({ ok: true, text: `Gekoppeld: ${r.n} afspraken uit "${r.name}". Je ziet ze in Agenda en ze worden vanzelf bijgewerkt.` }); setUrl(''); }
    catch (err) { setStatus({ ok: false, text: err.message }); }
    setBusy(false);
  };
  const refresh = async s => {
    setBusy(true); setStatus(null);
    try { const { text } = await fetchIcs(s.url); const r = addFromText(text, s.name, s.url, s.id); setStatus({ ok: true, text: `${s.name} bijgewerkt: ${r.n} afspraken.` }); }
    catch (err) { setStatus({ ok: false, text: err.message }); }
    setBusy(false);
  };
  const remove = id => { setSources(ss => ss.filter(s => s.id !== id)); setStored(st => st.filter(e => e.sourceId !== id)); setOpen(null); };

  return (
    <div className="noscroll flex-1 overflow-y-auto px-5 pb-28 pt-2">
      <h1 className="text-[26px] font-semibold leading-tight tracking-tight">Bronnen</h1>
      <p className="mt-1 text-slate2">Agenda's die samenkomen in je tijdlijn.</p>

      <div className="mt-5 divide-y divide-line overflow-hidden rounded-2xl border border-line">
        {sources.map(s => (
          <div key={s.id}>
            <div className="flex items-center gap-3 px-4 py-3">
              <span className="h-4 w-4 shrink-0 rounded-full" style={{ background: s.color }} />
              <button className="min-w-0 flex-1 text-left" onClick={() => setOpen(open === s.id ? null : s.id)}>
                <div className="truncate font-semibold text-ink">{s.name}</div>
                <div className="text-[13px] text-mute">{counts[s.id] || 0} afspraken · {s.kind === 'ics' ? (s.url ? 'iCal-link' + (s.fetchedAt ? ', bijgewerkt ' + (sameDay(new Date(s.fetchedAt), new Date()) ? hm(new Date(s.fetchedAt)) : new Date(s.fetchedAt).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })) : '') : '.ics-bestand') : s.kind === 'demo' ? 'voorbeelddata' : 'eigen blokken'}</div>
              </button>
              <button onClick={() => setOpen(open === s.id ? null : s.id)} className="p-1 text-mute" aria-label="Instellingen bron">
                <Icon n="chevDown" className={open === s.id ? 'rotate-180 transition' : 'transition'} />
              </button>
              <Toggle on={s.enabled} onChange={v => upd(s.id, { enabled: v })} label={'Toon ' + s.name} />
            </div>
            {open === s.id && (
              <div className="space-y-3 bg-soft px-4 py-4">
                <Field label="Naam"><input id={'src-name-' + s.id} className={inputCls} value={s.name} onChange={e => upd(s.id, { name: e.target.value })} /></Field>
                <div>
                  <span className="mb-1.5 block text-[13px] font-medium text-slate2">Kleur</span>
                  <div className="flex flex-wrap gap-2">
                    {PALETTE.map(c => (
                      <button key={c} onClick={() => upd(s.id, { color: c })} aria-label={'Kleur ' + c}
                        className={'h-8 w-8 rounded-full border-2 ' + (s.color === c ? 'border-ink' : 'border-transparent')} style={{ background: c }} />
                    ))}
                  </div>
                </div>
                <Field label="Link naar originele app (voor 'Open in originele app')">
                  <input id={'src-app-' + s.id} className={inputCls} value={s.appUrl || ''} placeholder="https://…" onChange={e => upd(s.id, { appUrl: e.target.value })} />
                </Field>
                <div className="flex flex-wrap gap-2">
                  {s.kind === 'ics' && s.url && (
                    <button disabled={busy} onClick={() => refresh(s)} className="flex items-center gap-2 rounded-xl border border-line bg-void px-3 py-2 text-sm font-medium text-ink">
                      <Icon n="refresh" s={16} /> Verversen
                    </button>
                  )}
                  {s.id !== 'prive' && (
                    <button onClick={() => remove(s.id)} className="flex items-center gap-2 rounded-xl border border-line bg-void px-3 py-2 text-sm font-medium text-[#E08C8C]">
                      <Icon n="trash" s={16} /> Bron verwijderen
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <h2 className="mt-8 text-[17px] font-semibold tracking-tight">Agenda toevoegen</h2>
      <p className="mt-1 text-[15px] text-slate2">Magister, Zermelo, Google, Outlook en de meeste rooster-apps kunnen een iCal-bestand of -link delen.</p>
      <div className="mt-4 space-y-3">
        <input ref={fileRef} id="ics-file" type="file" className="hidden" onChange={onFile} />
        <button onClick={() => fileRef.current && fileRef.current.click()}
          className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-[#333333] px-4 py-4 text-left hover:border-ink">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-soft text-ink"><Icon n="upload" /></span>
          <span><span className="block font-semibold text-ink">.ics-bestand uploaden</span><span className="text-[13px] text-mute">Wordt lokaal gelezen, niets wordt verstuurd</span></span>
        </button>
        <form onSubmit={onUrl} className="rounded-2xl border border-line p-4">
          <label htmlFor="ics-url" className="mb-2 flex items-center gap-2 font-semibold text-ink"><Icon n="link" s={16} /> iCal-link plakken</label>
          <input id="ics-url" className={inputCls} value={url} onChange={e => setUrl(e.target.value)} placeholder="webcal://… of https://…/rooster.ics" />
          <button disabled={busy} className="mt-3 w-full rounded-xl bg-ink px-4 py-2.5 font-semibold text-void disabled:opacity-50">{busy ? 'Bezig met ophalen…' : 'Koppelen'}</button>
        </form>
        {status && (
          <p className={'rounded-xl px-3 py-2.5 text-sm ' + (status.ok ? 'bg-[#132019] text-[#8FC1A9]' : 'bg-[#221314] text-[#E08C8C]')}>{status.text}</p>
        )}
      </div>
    </div>
  );
}

/* ---------- Tabblad Instellingen ---------- */
function SettingsTab({ settings, setSettings, resetDemo, wipe, testNotify }) {
  const r = settings.remind;
  const setR = patch => setSettings({ ...settings, remind: { ...r, ...patch } });
  const [perm, setPerm] = useState(() => { if (isNative) return 'default'; try { return 'Notification' in window ? Notification.permission : 'unsupported'; } catch (e) { return 'unsupported'; } });
  useEffect(() => { if (isNative) nativePermission().then(setPerm).catch(() => {}); }, []);
  const ask = async () => {
    try {
      if (isNative) return setPerm(await askNativePermission());
      if (!('Notification' in window)) return setPerm('unsupported'); setPerm(await Notification.requestPermission()); }
    catch (e) { setPerm('unsupported'); }
  };
  const permText = {
    granted: 'Systeemmeldingen staan aan. Ze komen binnen zolang Bgenda open staat, ook in een tabblad op de achtergrond.',
    denied: 'Je browser blokkeert meldingen voor deze pagina. Herinneringen verschijnen dan alleen in de app. Zet het aan via de site-instellingen van je browser.',
    default: 'Geef je browser toestemming om ook meldingen te tonen als je in een ander tabblad zit.',
    unsupported: 'Systeemmeldingen zijn hier niet beschikbaar. Op de iPhone werken ze alleen als je Bgenda via Safari op je beginscherm hebt gezet. Herinneringen verschijnen verder bovenin de app zolang hij open staat.'
  }[perm] || '';
  const permInfo = isNative && perm === 'granted' ? 'Meldingen staan aan. Ze komen ook binnen als Bgenda dicht is.' : permText;
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState('');
  return (
    <div className="noscroll flex-1 overflow-y-auto px-5 pb-28 pt-2">
      <h1 className="text-[26px] font-semibold leading-tight tracking-tight">Instellingen</h1>
      <div className="mt-6 space-y-6">
        <section>
          <h2 className="font-semibold text-ink">Eigen proxy (optioneel)</h2>
          <p className="mt-1 text-[14px] text-slate2">Bgenda haalt agenda-links al op via je eigen Vercel-site. Vul hier alleen iets in als je een andere proxy wilt gebruiken; de link wordt achter dit adres geplakt.</p>
          <input id="set-proxy" className={inputCls + ' mt-3'} value={settings.proxy} placeholder="https://mijn-proxy.example/?url=" onChange={e => setSettings({ ...settings, proxy: e.target.value.trim() })} />
        </section>
        <section className="flex items-center justify-between gap-4">
          <div><h2 className="font-semibold text-ink">Overlaps melden</h2><p className="text-[14px] text-slate2">Waarschuw als bronnen elkaar overlappen.</p></div>
          <Toggle on={settings.conflicts} onChange={v => setSettings({ ...settings, conflicts: v })} label="Overlaps melden" />
        </section>
        <section>
          <div className="flex items-center justify-between gap-4">
            <div><h2 className="font-semibold text-ink">Herinneringen</h2><p className="text-[14px] text-slate2">Een melding voordat een afspraak begint.</p></div>
            <Toggle on={r.on} onChange={v => { setR({ on: v }); if (v && perm === 'default') ask(); }} label="Herinneringen" />
          </div>
          {r.on && (
            <div className="mt-4 space-y-3">
              <div>
                <span className="mb-2 block text-[13px] font-medium text-slate2">Van tevoren</span>
                <div className="flex flex-wrap gap-2">
                  {REMIND_OPTS.map(([k, label]) => (
                    <button key={k} type="button" aria-pressed={!!r[k]} onClick={() => setR({ [k]: !r[k] })}
                      className={'rounded-full border px-4 py-1.5 text-sm tnum ' + (r[k] ? 'border-ink bg-ink font-semibold text-void' : 'border-line text-slate2')}>{label}</button>
                  ))}
                </div>
                {!REMIND_OPTS.some(([k]) => r[k]) && <p className="mt-2 text-[13px] text-[#E3B341]">Kies minstens één moment.</p>}
              </div>
              <p className="text-[13px] text-mute">{permInfo}</p>
              <div className="flex flex-wrap gap-2">
                {perm === 'default' && <button onClick={ask} className="rounded-xl bg-ink px-3 py-2 text-sm font-semibold text-void">Meldingen toestaan</button>}
                <button onClick={testNotify} className="rounded-xl border border-line px-3 py-2 text-sm font-medium text-ink">Testmelding</button>
              </div>
            </div>
          )}
        </section>
        <section className="space-y-2">
          <button onClick={() => { resetDemo(); setDone('Voorbeeldbronnen staan weer aan.'); }} className="w-full rounded-2xl border border-line px-4 py-3 text-left font-medium text-ink">Voorbeeldbronnen herstellen</button>
          {!confirm ? (
            <button onClick={() => setConfirm(true)} className="w-full rounded-2xl border border-line px-4 py-3 text-left font-medium text-[#E08C8C]">Alle gegevens wissen</button>
          ) : (
            <div className="rounded-2xl border border-[#E08C8C]/30 bg-[#1A1010] p-4">
              <p className="text-sm text-[#E08C8C]">Eigen blokken en geïmporteerde agenda's worden van dit apparaat verwijderd. Dit kan niet ongedaan worden.</p>
              <div className="mt-3 flex gap-2">
                <button onClick={() => { wipe(); setConfirm(false); setDone('Alles is gewist.'); }} className="flex-1 rounded-xl bg-[#E08C8C] px-3 py-2 font-semibold text-void">Wissen</button>
                <button onClick={() => setConfirm(false)} className="flex-1 rounded-xl border border-line bg-void px-3 py-2 font-medium text-ink">Annuleren</button>
              </div>
            </div>
          )}
          {done && <p className="text-sm text-slate2">{done}</p>}
        </section>
        <p className="text-[13px] text-mute">Bgenda v1 · gegevens blijven op dit apparaat (localStorage). Tijden zonder tijdzone worden gelezen als Nederlandse tijd.</p>
      </div>
    </div>
  );
}

/* ---------- Herinnering in de app ---------- */
const rel = d => {
  const m = Math.round((d - Date.now()) / 6e4);
  if (m < 60) return 'Over ' + Math.max(m, 1) + ' min';
  if (sameDay(d, new Date())) return 'Over ' + Math.round(m / 60) + ' uur';
  return sameDay(d, addDays(new Date(), 1)) ? 'Morgen' : 'Over ' + Math.ceil(m / 1440) + ' dagen';
};
function Toast({ t, onClose, onOpen }) {
  useEffect(() => { const id = setTimeout(onClose, 15000); return () => clearTimeout(id); }, []);
  return (
    <div className="sheet pointer-events-auto flex items-start gap-3 rounded-2xl border border-line bg-panel px-4 py-3" role="status">
      <span className="mt-0.5 text-ink"><Icon n="bell" s={18} /></span>
      <button onClick={onOpen} className="min-w-0 flex-1 text-left">
        <div className="truncate font-medium text-ink">{t.title}</div>
        <div className="truncate text-[13px] text-slate2 tnum">{t.body}</div>
      </button>
      <button onClick={onClose} className="-mr-1 p-1 text-mute" aria-label="Melding sluiten"><Icon n="x" s={16} /></button>
    </div>
  );
}

/* ---------- App ---------- */
function App() {
  const [sources, setSources] = useState(() => load(KEYS.sources, DEFAULT_SOURCES));
  const [stored, setStored] = useState(() => load(KEYS.events, []));
  const [settings, setSettings] = useState(() => { const l = load(KEYS.settings, {}); return { proxy: '', conflicts: true, ...l, remind: { ...DEFAULT_REMIND, ...(l.remind || {}) } }; });
  const [tab, setTab] = useState('agenda');
  const [view, setView] = useState('day');
  const [date, setDate] = useState(() => sod(new Date()));
  const [now, setNow] = useState(new Date());
  const [selected, setSelected] = useState(null);
  const [adding, setAdding] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => { save(KEYS.sources, sources); }, [sources]);
  useEffect(() => { save(KEYS.events, stored); }, [stored]);
  useEffect(() => { save(KEYS.settings, settings); }, [settings]);
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);

  const hourH = view === 'day' ? 64 : 48;
  useEffect(() => {
    const el = scrollRef.current; if (!el || tab !== 'agenda') return;
    const h = sameDay(date, now) || view === 'week' ? Math.max(now.getHours() - START_H - 1, 0) : 1;
    el.scrollTop = h * hourH;
  }, [view, tab, ymd(date)]);

  /* Gekoppelde agenda-links vanzelf bijwerken: bij openen en bij terugkeren naar de app (max. eens per uur) */
  const liveRef = useRef({ sources, settings });
  liveRef.current = { sources, settings };
  useEffect(() => {
    const busy = new Set();
    const refreshStale = () => {
      if (document.visibilityState === 'hidden') return;
      const { sources: ss, settings: st } = liveRef.current;
      ss.filter(s => s.kind === 'ics' && s.url && Date.now() - (s.fetchedAt || 0) > 36e5 && !busy.has(s.id)).forEach(async s => {
        busy.add(s.id);
        try {
          const { text } = await fetchIcsText(s.url, st.proxy);
          const { events: evs } = icsToEvents(text, s.id);
          if (evs.length) setStored(prev => [...prev.filter(e => e.sourceId !== s.id), ...evs]);
          setSources(prev => prev.map(x => x.id === s.id ? { ...x, fetchedAt: Date.now() } : x));
        } catch (e) { /* stil: oude afspraken blijven staan */ }
        busy.delete(s.id);
      });
    };
    refreshStale();
    document.addEventListener('visibilitychange', refreshStale);
    return () => document.removeEventListener('visibilitychange', refreshStale);
  }, []);

  const srcMap = useMemo(() => Object.fromEntries(sources.map(s => [s.id, s])), [sources]);
  const allEvents = useMemo(() => {
    const demo = demoEvents(now);
    return [...demo, ...stored].map(e => {
      const s = srcMap[e.sourceId]; if (!s) return null;
      return { ...e, sourceName: s.name, sourceColor: s.color, originalAppUrl: e.originalAppUrl || s.appUrl || '', start: new Date(e.start), end: new Date(e.end) };
    }).filter(Boolean);
  }, [stored, srcMap, ymd(now)]);
  const visible = useMemo(() => allEvents.filter(e => srcMap[e.sourceId].enabled), [allEvents, srcMap]);

  /* Herinneringen: systeemmelding als de browser dat toestaat, plus altijd een melding in de app */
  const [toasts, setToasts] = useState([]);
  const notify = e => {
    const body = rel(e.start) + ' · ' + hm(e.start) + (e.location ? ' · ' + e.location : '');
    // Op de iPhone (beginscherm-app) moeten meldingen via de service worker; elders mag het direct
    try {
      if ('Notification' in window && Notification.permission === 'granted') {
        const opts = { body, tag: e.id, icon: '/icon-192.png' };
        if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(r => r.showNotification(e.title, opts)).catch(() => {});
        else new Notification(e.title, opts);
      }
    } catch (err) {}
    setToasts(ts => [...ts.slice(-2), { id: uid(), title: e.title, body, ev: e }]);
  };
  useEffect(() => {
    if (isNative) return; // op de iPhone plant het systeem de meldingen zelf (zie hieronder)
    const r = settings.remind; if (!r || !r.on) return;
    const offs = REMIND_OPTS.filter(([k]) => r[k]); if (!offs.length) return;
    const fired = load(KEYS.fired, {}), t = Date.now(); let changed = false;
    visible.forEach(e => {
      const st = +e.start; if (e.allDay || st <= t) return;
      const due = offs.filter(([k, , ms]) => t >= st - ms && !fired[e.id + '|' + k + '|' + st]);
      if (!due.length) return;
      due.forEach(([k]) => { fired[e.id + '|' + k + '|' + st] = t; });
      changed = true; notify(e);
    });
    if (changed) { Object.keys(fired).forEach(k => { if (t - fired[k] > 7 * 864e5) delete fired[k]; }); save(KEYS.fired, fired); }
  }, [now, visible, settings.remind]);
  useEffect(() => {
    if (!isNative) return;
    const r = settings.remind;
    const offs = r && r.on ? REMIND_OPTS.filter(([k]) => r[k]) : [];
    const t = setTimeout(() => { syncNativeReminders(visible, offs, hm).catch(() => {}); }, 800);
    return () => clearTimeout(t);
  }, [visible, settings.remind]);

  const days = view === 'day' ? [date] : Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(date), i));
  const rangeS = sod(days[0]), rangeE = addDays(sod(days[days.length - 1]), 1);
  const inRange = visible.filter(e => e.start < rangeE && e.end > rangeS);
  const { ids: conflictIds, pairs } = useMemo(() => {
    if (!settings.conflicts) return { ids: new Set(), pairs: 0 };
    return findConflicts(inRange.filter(e => !e.allDay));
  }, [inRange.map(e => e.id).join(), settings.conflicts]);

  const step = dir => setDate(d => addDays(d, dir * (view === 'day' ? 1 : 7)));
  const isToday = view === 'day' ? sameDay(date, now) : sameDay(startOfWeek(date), startOfWeek(now));
  const heading = view === 'day' ? longDate(date)
    : (() => { const a = days[0], b = days[6]; return a.getDate() + (a.getMonth() !== b.getMonth() ? ' ' + a.toLocaleDateString('nl-NL', { month: 'short' }) : '') + ' – ' + b.toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' }); })();
  const where = view === 'day' ? (sameDay(date, now) ? 'vandaag' : 'op deze dag') : 'deze week';

  const resetDemo = () => setSources(ss => {
    const kept = ss.filter(s => !DEFAULT_SOURCES.some(d => d.id === s.id));
    return [...DEFAULT_SOURCES.map(d => ({ ...d, ...(ss.find(s => s.id === d.id) || {}), enabled: true })), ...kept];
  });
  const wipe = () => { setStored([]); setSources(DEFAULT_SOURCES); setSettings({ proxy: '', conflicts: true, remind: DEFAULT_REMIND }); save(KEYS.fired, {}); };

  return (
    <div className="flex h-full items-center justify-center sm:p-6">
      <div className="relative flex h-full w-full max-w-[430px] flex-col overflow-hidden bg-void sm:h-[min(880px,100%)] sm:rounded-[32px] sm:ring-1 sm:ring-white/10"
        style={{ paddingTop: 'env(safe-area-inset-top,0px)' }}>

        {tab === 'agenda' && (
          <>
            <header className="px-5 pb-3 pt-4">
              <div className="flex items-center justify-between">
                <Wordmark />
                <div className="flex rounded-full bg-soft p-1" role="tablist">
                  {[['day', 'Dag'], ['week', 'Week']].map(([v, l]) => (
                    <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)}
                      className={'rounded-full px-4 py-1.5 text-sm font-semibold transition ' + (view === v ? 'bg-[#2A2A2A] text-ink' : 'text-mute')}>{l}</button>
                  ))}
                </div>
              </div>
              <div className="mt-4 flex items-end justify-between gap-2">
                <h1 className="min-w-0 text-[24px] font-semibold leading-[1.15] tracking-tight text-ink first-letter:uppercase">{heading}</h1>
                <div className="flex shrink-0 items-center gap-1">
                  {!isToday && <button onClick={() => setDate(sod(new Date()))} className="mr-1 rounded-full border border-line px-3 py-1 text-[13px] font-semibold text-ink">Vandaag</button>}
                  <button onClick={() => step(-1)} className="rounded-full p-2 text-ink hover:bg-soft" aria-label="Vorige"><Icon n="left" /></button>
                  <button onClick={() => step(1)} className="rounded-full p-2 text-ink hover:bg-soft" aria-label="Volgende"><Icon n="right" /></button>
                </div>
              </div>
              {pairs > 0 && (
                <div className="mt-3 flex items-center gap-2 text-[13px] text-slate2">
                  <Icon n="alert" s={14} className="text-[#E3B341]" /> Let op: {pairs} overlap{pairs === 1 ? '' : 'pen'} gevonden {where}
                </div>
              )}
              {view === 'day' && inRange.length === 0 && (
                <p className="mt-3 text-[14px] text-mute">Niets gepland. Een rustige dag.</p>
              )}
            </header>
            <Timeline days={days} events={inRange} now={now} onSelect={setSelected} conflictIds={conflictIds}
              hourH={hourH} week={view === 'week'} scrollRef={scrollRef} />
            <button onClick={() => setAdding(true)} aria-label="Eigen blok toevoegen"
              className="absolute right-5 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-ink text-void"
              style={{ bottom: 'calc(84px + env(safe-area-inset-bottom,0px))' }}>
              <Icon n="plus" s={24} />
            </button>
          </>
        )}
        {tab === 'bronnen' && <SourcesTab sources={sources} setSources={setSources} events={allEvents} setStored={setStored} settings={settings} />}
        {tab === 'instellingen' && <SettingsTab settings={settings} setSettings={setSettings} resetDemo={resetDemo} wipe={wipe}
          testNotify={() => notify({ id: 'test-' + uid(), title: 'Testmelding', start: new Date(Date.now() + 30 * 6e4), location: 'Zo zien je herinneringen eruit', sourceColor: '#5F5F5F', sourceName: 'Bgenda', details: '', isCustom: true })} />}

        <nav className="absolute inset-x-0 bottom-0 z-30 flex border-t border-line bg-void/95 backdrop-blur" style={{ paddingBottom: 'env(safe-area-inset-bottom,0px)' }}>
          {[['agenda', 'Agenda', 'calendar'], ['bronnen', 'Bronnen', 'layers'], ['instellingen', 'Instellingen', 'sliders']].map(([id, label, icon]) => (
            <button key={id} onClick={() => setTab(id)} className={'flex flex-1 flex-col items-center gap-1 py-2.5 text-[12px] font-medium ' + (tab === id ? 'text-ink' : 'text-mute')}>
              <Icon n={icon} s={22} />{label}
            </button>
          ))}
        </nav>

        <div className="pointer-events-none absolute inset-x-3 z-50 space-y-2" style={{ top: 'calc(12px + env(safe-area-inset-top,0px))' }}>
          {toasts.map(t => (
            <Toast key={t.id} t={t} onClose={() => setToasts(ts => ts.filter(x => x.id !== t.id))}
              onOpen={() => { if (!String(t.ev.id).startsWith('test-')) { setSelected(t.ev); setTab('agenda'); } setToasts(ts => ts.filter(x => x.id !== t.id)); }} />
          ))}
        </div>
        {selected && <DetailSheet ev={selected} onClose={() => setSelected(null)} onDelete={id => { setStored(st => st.filter(e => e.id !== id)); setSelected(null); }} />}
        {adding && <AddSheet date={date} sources={sources} onClose={() => setAdding(false)} onAdd={ev => { setStored(st => [...st, ev]); setAdding(false); }} />}
      </div>
    </div>
  );
}

export default App;
