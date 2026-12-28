// The owner's calendar: a dark month beside a week board of notes. On a phone, the month and then the day you tap.
import { state, change, iso, parse, dateOf, hourOf, prop } from './store.js';
import { $, esc } from './ui.js';
import { title } from './card.js';
const add = (d, n) => {
    const x = parse(d);
    x.setDate(x.getDate() + n);
    return iso(x);
  },
  monday = (d) => add(d, -((parse(d).getDay() + 6) % 7)),
  f = (d, o) => parse(d).toLocaleDateString('en-GB', o),
  ROW = 58,
  FROM = 8,
  TO = 18,
  ar = (d) =>
    `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
let day = iso(),
  month = iso().slice(0, 8) + '01';
const clock = (t) => {
  const h = +t.slice(0, 2);
  return `${h % 12 || 12}${t.slice(3) === '00' ? '' : '.' + t.slice(3)} ${h < 12 ? 'am' : 'pm'}`;
};
export { clock };
const TONE = { new: 'wait', yes: 'sure', done: 'came', no: 'off', missed: 'off' };
const WORDS = { wait: 'Waiting for you', sure: 'Confirmed', came: 'Came' };
const note = (r, st = '') =>
  `<button class="nt ${TONE[r.status]}" data-view="${r.id}" ${st} title="${esc([r.name, clock(hourOf(r)), prop(r.prop) && title(prop(r.prop))].filter(Boolean).join(', '))}"><b>${esc(r.name)}</b><span>${clock(hourOf(r))}</span></button>`;
const on = (l, d) =>
  l
    .filter((r) => dateOf(r) === d && !['no', 'missed'].includes(r.status))
    .sort((a, b) => hourOf(a).localeCompare(hourOf(b)));
// one day as hours, with the notes standing at their time
const column = (l, d) => {
  const L = on(l, d),
    ends = [];
  const placed = L.map((r) => {
    const [h, m] = hourOf(r).split(':').map(Number),
      a = Math.max(FROM, Math.min(TO - 1, h + m / 60));
    let k = ends.findIndex((e) => e <= a);
    if (k < 0) k = ends.length;
    ends[k] = a + 1;
    return [r, a, k];
  });
  const now = new Date(),
    t = now.getHours() + now.getMinutes() / 60;
  return `<div class="col ${d === iso() ? 'now-d' : ''} ${state().shut.includes(d) ? 'shut' : ''}" style="height:${(TO - FROM) * ROW}px">${placed
    .map(([r, a, k]) =>
      note(
        r,
        `style="top:${(a - FROM) * ROW + 2}px;height:${ROW - 5}px;left:calc(${(k / ends.length) * 100}% + 3px);width:calc(${100 / ends.length}% - 6px)"`,
      ),
    )
    .join(
      '',
    )}${d === iso() && t > FROM && t < TO ? `<i class="nowl" style="top:${(t - FROM) * ROW}px"></i>` : ''}</div>`;
};
const hours = `<div class="hrs" aria-hidden="true">${[...Array(TO - FROM)].map((_, i) => `<span style="height:${ROW}px">${clock(String(FROM + i).padStart(2, '0') + ':00')}</span>`).join('')}</div>`;
export function calendar(l) {
  const today = iso(),
    start = monday(month),
    wk = monday(day),
    week = [...Array(7)].map((_, i) => add(wk, i)),
    shut = state().shut,
    past = day < today;
  return `<div class="cal"><section class="mon" aria-label="Month"><div class="mh"><b>${f(month, { month: 'long', year: 'numeric' })}</b><button data-mon="-1" aria-label="Month before">${ar('m14 6-6 6 6 6')}</button><button data-mon="1" aria-label="Next month">${ar('m10 6 6 6-6 6')}</button></div><div class="dn" aria-hidden="true">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => `<span>${x}</span>`).join('')}</div><div class="dg">${[
    ...Array(42),
  ]
    .map((_, i) => {
      const d = add(start, i),
        L = on(l, d);
      if (i >= 35 && d.slice(0, 7) !== month.slice(0, 7) && add(start, 35).slice(0, 7) !== month.slice(0, 7))
        return '';
      return `<button data-d="${d}" class="${d.slice(0, 7) !== month.slice(0, 7) ? 'dim' : ''} ${d === today ? 'td' : ''} ${shut.includes(d) ? 'shut' : ''}" aria-pressed="${d === day}" aria-label="${f(d, { weekday: 'long', day: 'numeric', month: 'long' })}${L.length ? `, ${L.length} viewing${L.length > 1 ? 's' : ''}` : ''}${shut.includes(d) ? ', closed' : ''}">${+d.slice(8)}${
        L.length
          ? `<i>${L.slice(0, 3)
              .map((r) => `<u class="${TONE[r.status]}"></u>`)
              .join('')}</i>`
          : ''
      }</button>`;
    })
    .join('')}</div><ul class="key">${Object.entries(WORDS)
    .map(([k, t]) => `<li><u class="${k}"></u>${t}</li>`)
    .join('')}</ul></section>
<section class="wkb" aria-label="Week"><div class="wh"><b>${f(week[0], { day: 'numeric', month: 'short' })} to ${f(week[6], { day: 'numeric', month: 'short' })}</b><button data-wk="-7" aria-label="Week before">${ar('m14 6-6 6 6 6')}</button><button data-wk="0">Today</button><button data-wk="7" aria-label="Next week">${ar('m10 6 6 6-6 6')}</button></div><div class="wd"><span></span>${week.map((d) => `<button data-d="${d}" aria-pressed="${d === day}" class="${d === today ? 'td' : ''}"><span>${f(d, { weekday: 'short' })}</span><b>${+d.slice(8)}</b></button>`).join('')}</div><div class="wg">${hours}${week.map((d) => column(l, d)).join('')}</div></section>
<section class="one" aria-label="Day"><div class="oh"><b>${day === today ? 'Today' : f(day, { weekday: 'long' })}</b><span>${f(day, { day: 'numeric', month: 'long' })}</span></div><div class="og">${hours}${column(l, day)}</div></section>
${past ? '' : `<button class="shutb" data-shut="${day}" aria-pressed="${shut.includes(day)}"><b>${shut.includes(day) ? `${f(day, { weekday: 'long', day: 'numeric', month: 'short' })} is closed` : `Not free on ${f(day, { weekday: 'long', day: 'numeric', month: 'short' })}?`}</b><span>${shut.includes(day) ? 'Open it again' : 'Close the day'}</span></button>`}</div>`;
}
// buttons of the calendar. Returns true when it was one of them
export function calTap(b) {
  const x = b.dataset;
  if (x.d) {
    day = x.d;
    month = day.slice(0, 8) + '01';
  } else if (x.mon) {
    const m = parse(month);
    m.setMonth(m.getMonth() + +x.mon);
    month = iso(m);
    if (day.slice(0, 7) !== month.slice(0, 7)) day = month.slice(0, 7) === iso().slice(0, 7) ? iso() : month;
  } else if ('wk' in x) {
    day = +x.wk ? add(day, +x.wk) : iso();
    month = day.slice(0, 8) + '01';
  } else if (x.shut)
    change(
      (s) => (s.shut = s.shut.includes(x.shut) ? s.shut.filter((d) => d !== x.shut) : [...s.shut, x.shut]),
    );
  else return false;
  return true;
}
export const showDay = (d) => {
  if (!d) return;
  day = d;
  month = d.slice(0, 8) + '01';
};
// a file any phone or computer calendar can open
export const ics = (r) => {
  const d = dateOf(r).replaceAll('-', ''),
    t = hourOf(r).replace(':', ''),
    e = String(+t.slice(0, 2) + 1).padStart(2, '0') + t.slice(2),
    p = prop(r.prop),
    x = (s) =>
      String(s)
        .replace(/([\\;,])/g, '\\$1')
        .replace(/\n/g, '\\n');
  return new Blob(
    [
      [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Halisi//Spaces//EN',
        'BEGIN:VEVENT',
        `UID:${r.id}@halisi-spaces`,
        `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
        `DTSTART:${d}T${t}00`,
        `DTEND:${d}T${e}00`,
        `SUMMARY:${x(`${r.name} visits, ${p ? title(p) : r.prop}`)}`,
        p ? `LOCATION:${x(p.area)}` : '',
        'END:VEVENT',
        'END:VCALENDAR',
        '',
      ]
        .filter((l, i, a) => l || i === a.length - 1)
        .join('\r\n'),
    ],
    { type: 'text/calendar' },
  );
};
