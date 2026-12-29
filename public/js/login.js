// One door for everybody. It looks at who you are and takes you to your own page.
import { door, frame } from './gate.js';
import { signedIn, signOut, whoami } from './db.js';
const PAGE = { owner: '/owner', admin: '/admin', team: '/team' };
let who = null,
  why = '';
if (signedIn()) {
  frame('<p class="lead" role="status">Opening</p>');
  try {
    who = await whoami();
  } catch (x) {
    why = x.status === 401 ? 'Please sign in again.' : x.message;
  }
  if (!who?.role && !why) await signOut();
}
if (!who?.role) who = await door('login', why);
location.replace(PAGE[who.role]);
