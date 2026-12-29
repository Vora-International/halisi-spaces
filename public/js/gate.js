// The door to every page that needs a sign-in: one design, one set of words.
import { join, signIn } from './db.js';
import { $, esc, stacked, wa } from './ui.js';
// Somebody without an email gets a username. Inside, it is kept as an address of ours that receives no mail
const HOME = '@id.vorainternational.com';
export const toMail = (s) => {
  const t = s.trim().toLowerCase();
  return t.includes('@') ? t : t.replace(/\s+/g, '.') + HOME;
};
export const shown = (mail) => (mail || '').replace(HOME, '');
// why it cannot be used, or nothing
export const wrongName = (s) => {
  const t = s.trim();
  return !t
    ? 'Please write the email or username.'
    : t.includes('@')
      ? /^\S+@\S+\.\S+$/.test(t)
        ? ''
        : 'That email does not look right.'
      : /^[a-z0-9][a-z0-9._ -]{2,39}$/i.test(t)
        ? ''
        : 'A username is 3 to 40 letters or numbers.';
};
const EYE =
  '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s4-6.500 10-6.500S22 12 22 12s-4 6.500-10 6.500S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/><path class="no" d="M4 4l16 16"/></svg>';
// a password box with an eye to look at what was typed
export const secret = (id, label, kind) =>
  `<div><label for="${id}">${label}</label><div class="eye"><input id="${id}" type="password" autocomplete="${kind}" autocapitalize="off" spellcheck="false"><button type="button" data-eye="${id}" aria-label="Show the password" aria-pressed="false">${EYE}</button></div></div>`;
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-eye]');
  if (!b) return;
  const i = $('#' + b.dataset.eye),
    on = i.type === 'password';
  i.type = on ? 'text' : 'password';
  b.setAttribute('aria-pressed', on);
  b.setAttribute('aria-label', on ? 'Hide the password' : 'Show the password');
  i.focus({ preventScroll: true });
});
export const frame = (html) => {
  document.body.classList.add('door');
  $('header').innerHTML = `<a href="/" aria-label="Halisi Spaces, home">${stacked(38)}</a>`;
  const o = $('main');
  o.className = 'gate';
  o.onclick = null;
  o.innerHTML = `<div class="g-in">${html}</div><div class="g-pic" aria-hidden="true"><img src="/img/build/dusk.webp" width="1425" height="886" alt=""></div>`;
  return o;
};
export const unframe = () => document.body.classList.remove('door');
export const busy = (b, t) => {
  b.dataset.was ??= b.textContent;
  b.disabled = !!t;
  b.textContent = t || b.dataset.was;
};
export const words = (x) =>
  /invalid login|invalid_credentials/i.test(x.message + x.code)
    ? 'That name and password do not match.'
    : x.status === 429
      ? 'Too many tries. Wait a minute, then try again.'
      : x.message;
const HELLO = {
  owner: ['Your spaces, in one place.', 'Sign in to see your visits, offers and papers.'],
  admin: ['Welcome back.', 'Sign in to see what happens today.'],
  team: ['Your visits for today.', 'Sign in to see where to go first.'],
  login: ['Welcome back.', 'Sign in to carry on where you stopped.'],
};
export const door = (kind, why = '') =>
  new Promise((done) => {
    const [h, t] = HELLO[kind],
      o = frame(
        `<h1>${h}</h1><p class="lead">${t}</p><form class="fields" id="lg" novalidate><div><label for="l-e">Email or username</label><input id="l-e" type="text" inputmode="email" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false"></div>${secret('l-p', 'Password', 'current-password')}<p class="bad" role="alert" ${why ? '' : 'hidden'}>${esc(why)}</p><button class="btn">Sign in</button></form><p class="hint"><a class="link" target="_blank" rel="noopener" href="${wa('Hello Halisi, I forgot my password. Please help me sign in.')}">Forgot your password?</a></p>`,
      ),
      say = (x) => {
        $('.bad', o).textContent = x;
        $('.bad', o).hidden = !x;
      };
    $('#lg').oninput = () => say('');
    $('#lg').onsubmit = async (e) => {
      e.preventDefault();
      const b = $('#lg > .btn', o),
        name = $('#l-e').value,
        pass = $('#l-p').value,
        bad = wrongName(name) || (pass ? '' : 'Please write your password.');
      say(bad);
      if (bad) return $(pass || wrongName(name) ? '#l-e' : '#l-p').focus();
      busy(b, 'Signing in');
      try {
        done(await signIn(toMail(name), pass));
      } catch (x) {
        busy(b);
        say(words(x));
      }
    };
  });
// a private link: /owner#join-…  The person picks a password and is in
export const welcome = (token) =>
  new Promise((done) => {
    const o = frame(
      `<h1>Welcome to Halisi.</h1><p class="lead">Choose a password, and you are in.</p><form class="fields" id="jn" novalidate>${secret('j-p', 'New password', 'new-password')}<p class="hint">10 letters or more. A short sentence is easy to remember.</p><p class="bad" role="alert" hidden></p><button class="btn">Save and open</button></form>`,
    );
    $('#jn').oninput = () => ($('.bad', o).hidden = true);
    $('#jn').onsubmit = async (e) => {
      e.preventDefault();
      const bad = $('.bad', o),
        b = $('#jn > .btn', o),
        pass = $('#j-p').value;
      bad.hidden = pass.length >= 10;
      if (pass.length < 10) return (bad.textContent = 'Please use 10 letters or more.');
      busy(b, 'Saving');
      try {
        const { email } = await join(token, pass);
        const who = await signIn(email, pass);
        history.replaceState(null, '', location.pathname);
        done(who);
      } catch (x) {
        busy(b);
        bad.textContent = words(x);
        bad.hidden = false;
      }
    };
  });
