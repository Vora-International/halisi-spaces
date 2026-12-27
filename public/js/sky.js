// Where the sun is, and what the sky should look like. No network needed: this is astronomy.
const R = Math.PI / 180;
export function sun(date, lat, lon) {
  const d = date / 864e5 - 10957.5,
    g = (357.529 + 0.98560028 * d) * R,
    L = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R,
    e = 23.439 * R,
    ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)),
    dec = Math.asin(Math.sin(e) * Math.sin(L)),
    H = (18.697374558 + 24.06570982441908 * d) * 15 * R + lon * R - ra,
    p = lat * R;
  return {
    altitude: Math.asin(Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(H)) / R, // degrees above the horizon
    azimuth:
      (((Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(p) - Math.sin(p) * Math.cos(H)) / R) % 360) +
        360) %
      360, // 0 north, 90 east
  };
}
const ramp = (x, a, b) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
// weather is the answer from /api/weather, or null when there is none
export function sky(altitude, weather) {
  const w = weather || { cloud: 0.2, rain: 0, wind: 2, thunder: false, fog: false },
    day = ramp(altitude, -6, 8), // 0 night, 1 full day
    clear = 1 - ramp(w.cloud, 0.35, 0.95);
  return {
    day,
    golden: ramp(altitude, -4, 1) * (1 - ramp(altitude, 6, 16)) * clear, // orange light near sunrise and sunset
    sun: ramp(altitude, -0.8, 5) * (w.rain > 0.1 ? 0 : clear), // strength of direct sun and its shadow
    ambient: 0.12 + 0.88 * day * (1 - 0.35 * w.cloud),
    rain: w.rain > 0.1 ? Math.min(1, 0.25 + w.rain / 8) : 0, // 0 to 1: how many drops
    lamps: 1 - ramp(altitude, -4, 2), // outside lights
    windows: 1 - ramp(altitude, -6, 1),
    wind: Math.min(1, w.wind / 12),
    thunder: w.thunder,
    fog: w.fog,
  };
}

// ---- what those numbers look like
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255),
  mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
  SKY = {
    clear: [hex('#a9cdec'), hex('#eaf2f7')],
    cloud: [hex('#c0c6cc'), hex('#e2e5e7')],
    rain: [hex('#949da7'), hex('#c5cbd1')],
    gold: [hex('#7f9fcb'), hex('#ffc397')],
    dusk: [hex('#16244f'), hex('#6a5f86')],
    night: [hex('#080c1c'), hex('#2b2533')],
  };
// every value here is a number or a list of numbers, so one look can fade into another
export function look(at, weather) {
  const s = sky(at.altitude, weather),
    cloud = ramp(weather?.cloud ?? 0.2, 0.35, 0.95),
    wet = s.rain > 0 ? 1 : 0,
    late = 1 - ramp(at.altitude, -14, -5),
    a = at.azimuth * R,
    h = Math.max(at.altitude, 4) * R,
    tone = [0, 1].map((i) => {
      const d = mix(mix(SKY.clear[i], SKY.cloud[i], cloud), SKY.rain[i], wet);
      return mix(mix(SKY.dusk[i], SKY.night[i], late), mix(d, SKY.gold[i], s.golden), s.day);
    });
  return {
    top: tone[0],
    low: tone[1],
    // Morning sun from the left, evening sun from the right. It is always kept a little to the
    // front, because a door in its own shadow is hard to read.
    dir: [-Math.sin(a) * Math.cos(h), Math.sin(h), Math.max(0.5, Math.abs(Math.cos(a))) * Math.cos(h)],
    sun: 3.4 * s.sun,
    colour: mix(
      hex('#ff9a52'),
      mix(hex('#ffdcb0'), hex('#fff6ea'), ramp(at.altitude, 15, 35)),
      ramp(at.altitude, 2, 15),
    ),
    warmth: s.golden,
    soft: 4.5 - 2.6 * ramp(at.altitude, 5, 50),
    fill: s.ambient * (1 + 0.55 * cloud),
    dark: 1 - s.day,
    windows: Math.max(s.windows, 0.2 * s.golden * s.day),
    lamps: s.lamps,
    rain: s.rain,
    wet,
    mist: s.fog ? 1 : 0,
    sleep: 0,
    wind: s.wind,
  };
}
export const TOWNS = {
  nairobi: ['Nairobi', -1.29, 36.82],
  rongai: ['Rongai', -1.4, 36.76],
  ruiru: ['Ruiru', -1.15, 36.96],
  thika: ['Thika', -1.03, 37.07],
  machakos: ['Machakos', -1.52, 37.26],
  nakuru: ['Nakuru', -0.3, 36.07],
  nyeri: ['Nyeri', -0.42, 36.95],
  eldoret: ['Eldoret', 0.52, 35.27],
  kisumu: ['Kisumu', -0.1, 34.76],
  mombasa: ['Mombasa', -4.05, 39.67],
};
export const nairobi = (o, d = new Date()) =>
  d.toLocaleTimeString('en-GB', { timeZone: 'Africa/Nairobi', ...o });
// The weather for a town, through our own server. Kept for 15 minutes, and dropped after 3 hours.
const kept = {};
export async function weather(town) {
  const k = kept[town],
    age = k ? Date.now() - k.got : Infinity;
  if (age < 9e5) return k;
  try {
    const r = await fetch('api/weather?town=' + town, { signal: AbortSignal.timeout(7000) }),
      d = await r.json();
    if (!r.ok || !['cloud', 'rain', 'wind'].every((n) => Number.isFinite(d[n]))) throw 0;
    return (kept[town] = { ...d, got: Date.now() });
  } catch {
    return age < 108e5 ? k : null;
  }
}
const words = (w) =>
  w.thunder
    ? 'thunder'
    : w.rain > 4
      ? 'heavy rain'
      : w.rain > 0.1
        ? 'light rain'
        : w.fog
          ? 'fog'
          : w.cloud > 0.8
            ? 'cloudy'
            : w.cloud > 0.35
              ? 'some cloud'
              : 'clear';
// how the building looks in that town at this minute
export function live(town, w) {
  const [name, lat, lon] = TOWNS[town] || TOWNS.nairobi,
    h = +nairobi({ hour: '2-digit', hour12: false }) % 24,
    l = look(sun(Date.now(), lat, lon), w);
  l.sleep = h >= 23 || h < 5 ? 1 : 0;
  l.thunder = w?.thunder ? 1 : 0;
  l.say = [
    name,
    nairobi({ hour: 'numeric', minute: '2-digit', hour12: true }).replace(/^0:/, '12:').toLowerCase(),
    ...(w ? [words(w), ...(Number.isFinite(w.temp) ? [Math.round(w.temp) + '°'] : [])] : []),
  ].join(', ');
  return l;
}
export const fade = (a, b, t) =>
  Object.fromEntries(
    Object.keys(b).map((k) => [
      k,
      typeof a[k] !== typeof b[k] || typeof b[k] === 'string'
        ? b[k]
        : Array.isArray(b[k])
          ? mix(a[k], b[k], t)
          : a[k] + (b[k] - a[k]) * t,
    ]),
  );
const w = (o) => ({ cloud: 0.1, rain: 0, wind: 2, thunder: false, fog: false, ...o });
export const PREVIEW = {
  Sunny: look({ altitude: 34, azimuth: 110 }, w()),
  Cloudy: look({ altitude: 50, azimuth: 110 }, w({ cloud: 1 })),
  Rain: look({ altitude: 45, azimuth: 110 }, w({ cloud: 1, rain: 4, wind: 4 })),
  Sunset: look({ altitude: 3.5, azimuth: 247 }, w({ cloud: 0.25 })),
  Night: look({ altitude: -20, azimuth: 250 }, w()),
};
