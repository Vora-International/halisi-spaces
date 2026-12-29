// Privacy, terms and cookies. Plain words, true to what the site does today.
// A draft: an advocate must read these before real customers do. See README.
import { reset, samples, setReal, state } from './store.js';
import { $, esc, toast, wa } from './ui.js';
import { EMAIL, WHATSAPP } from './config.js';
const DATE = '29 December 2026',
  tel = `0${WHATSAPP.slice(3, 6)} ${WHATSAPP.slice(6, 9)} ${WHATSAPP.slice(9)}`,
  talk = `<a href="${wa('Hello Halisi, I have a question about my data.')}" target="_blank" rel="noopener">WhatsApp</a>, by email at <a href="mailto:${EMAIL}">${EMAIL}</a> or by phone on <a href="tel:+${WHATSAPP}">${tel}</a>`,
  ALL = [
    ['privacy', 'Privacy'],
    ['terms', 'Terms'],
    ['cookies', 'Cookies'],
  ];
const page = (v, id, title, lead, parts) => {
  v.innerHTML = `<article class="law"><nav aria-label="Legal pages">${ALL.map(([k, n]) => `<a href="/${k}" ${k === id ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav><h1>${title}</h1><p class="big">${lead}</p>${parts.map(([h, t]) => `<section><h2>${h}</h2><div>${t}</div></section>`).join('')}<p class="mute">Last changed ${DATE}.</p></article>`;
};
const p = (...t) => t.map((x) => `<p>${x}</p>`).join(''),
  ul = (...t) => `<ul>${t.map((x) => `<li>${x}</li>`).join('')}</ul>`;
// ---- what this browser holds. Each thing can be looked at and deleted
const local = (k) => {
    try {
      return localStorage.getItem(k) || '';
    } catch {
      return '';
    }
  },
  drafts = () => {
    try {
      return Object.keys(sessionStorage).filter((k) => k.startsWith('halisi.draft.'));
    } catch {
      return [];
    }
  },
  gone = (name) =>
    new Promise((ok) => {
      const r = indexedDB.deleteDatabase(name);
      r.onsuccess = r.onerror = r.onblocked = () => ok();
    });
const wipeAll = async () => {
  reset();
  setReal([]);
  try {
    sessionStorage.clear();
    localStorage.removeItem('halisi.team.me');
    localStorage.removeItem('halisi.staff');
  } catch {}
  if ('indexedDB' in window) await gone('halisi.files');
  if ('caches' in window) for (const k of await caches.keys()) await caches.delete(k);
};
const size = (n) =>
  n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : n > 1000 ? Math.round(n / 1000) + ' KB' : n + ' bytes';
async function held() {
  const main = local('halisi.spaces.v1'),
    d = drafts(),
    c = 'caches' in window ? await caches.keys() : [],
    db = indexedDB.databases ? (await indexedDB.databases()).some((x) => x.name === 'halisi.files') : false,
    saved = main ? state().saved.length : 0;
  return [
    [
      'main',
      'Your saved spaces and requests',
      main ? `${size(main.length)}${saved ? `, ${saved} saved space${saved > 1 ? 's' : ''}` : ''}` : '',
      'Kept until you delete it',
    ],
    [
      'drafts',
      'Forms you started',
      d.length ? `${d.length} form${d.length > 1 ? 's' : ''}` : '',
      'Gone when you close the tab',
    ],
    ['files', 'Papers you added in a portal', db ? 'On this device' : '', 'Kept until you delete it'],
    [
      'spaces',
      'The list of spaces, so it shows at once',
      local('halisi.real') ? size(local('halisi.real').length) : '',
      'Renewed on each visit',
    ],
    ...(local('halisi.staff')
      ? [['staff', 'Your sign-in to Halisi', 'On this device', 'Kept until you sign out']]
      : []),
    [
      'copy',
      'A copy of the site, so it opens with no internet',
      c.length ? 'On this device' : '',
      'Renewed on each visit',
    ],
  ];
}
const drop = {
  main: () => reset(),
  spaces: () => setReal([]),
  staff: () => localStorage.removeItem('halisi.staff'),
  drafts: () => drafts().forEach((k) => sessionStorage.removeItem(k)),
  files: () => gone('halisi.files'),
  copy: async () => {
    for (const k of await caches.keys()) await caches.delete(k);
  },
};
export function cookies(v) {
  page(
    v,
    'cookies',
    'We set no cookies.',
    'No tracking, no adverts, and so no banner to close. The site does keep a few things in your own browser to work. Here they are, and you can delete them.',
    [
      [
        'In this browser now',
        '<ul class="held" id="held" aria-live="polite"></ul><button type="button" class="btn" id="wipe">Delete everything</button>',
      ],
      [
        'Other sites',
        p(
          'If you press a WhatsApp link you leave Halisi, and WhatsApp follows its own rules. The same is true for the links to Unsplash and OpenStreetMap.',
        ),
      ],
      [
        'If this changes',
        p(
          'If we ever add a cookie that the site does not need, we will ask you first, and no will be as easy as yes.',
        ),
      ],
    ],
  );
  const draw = async () => {
    const l = await held();
    if (!$('#held')) return;
    $('#held').innerHTML = l
      .map(
        ([k, n, has, how]) =>
          `<li><span><b>${esc(n)}</b><small>${has ? `${esc(has)}. ${how}.` : 'Nothing stored.'}</small></span>${has ? `<button type="button" class="link" data-drop="${k}" aria-label="Delete: ${esc(n)}">Delete</button>` : ''}</li>`,
      )
      .join('');
  };
  draw();
  v.onclick = async (e) => {
    const b = e.target.closest('[data-drop], #wipe');
    if (!b) return;
    await (b.id ? wipeAll() : drop[b.dataset.drop]());
    await draw();
    toast(b.id ? 'Everything is deleted.' : 'Deleted.');
  };
}
export function privacy(v) {
  page(
    v,
    'privacy',
    'Your details are yours.',
    'You tell us only what we need to show you a space or to list yours. This page says what we do with it.',
    [
      ['Who we are', p(`Halisi Spaces is run by Vora, in Kenya. For anything about your data, use ${talk}.`)],
      [
        'What we ask for',
        ul(
          '<b>To see a space:</b> your name, phone, company if you have one, and what you need.',
          '<b>To list a space:</b> your name and phone, the details and photos of the space, and later the papers that show you may let it: ID, title deed, KRA PIN and, for a company, its CR12.',
          '<b>With a sign-in, as an owner:</b> your email, your signature on an agreement, and your answers to visits and offers.',
          '<b>Counted, without you in it:</b> how often a space is opened and which places people search for. We do not store who did.',
          '<b>By itself:</b> the companies that host this site and its list of spaces, Vercel and Supabase, may log your internet address and browser for a while, to keep it safe and running.',
        ),
      ],
      [
        'Why we ask',
        ul(
          'To arrange viewings and answer you.',
          'To check that a space is real and that the person listing it has the right to.',
          'To prepare the agreement you asked for.',
          'To keep records the law asks us to keep.',
        ) + p('We do not sell your details. We do not use them for adverts.'),
      ],
      [
        'Who sees them',
        p(
          'Our own team. When you ask for a viewing, the owner learns who is coming. When you list a space, your phone, ID and title never show on the site. Requests, names, phones and owners’ papers are kept in our own database, run for us by Supabase in Germany. An owner sees only their own spaces and papers. The people on our team see what their work needs. We may also show them to an advocate or an authority where the law requires it.',
        ),
      ],
      [
        'How long we keep them',
        p(
          'As long as we are helping you, and after that only as long as the law or an agreement needs. Ask us to delete them sooner and we will, unless the law says we must keep them.',
        ),
      ],
      [
        'Your rights',
        p('Kenya’s Data Protection Act, 2019 gives you rights over your data. You can ask us to:') +
          ul(
            'tell you how we use it',
            'show you what we hold',
            'correct what is wrong',
            'delete what is false or misleading',
            'stop using some or all of it',
          ) +
          p(
            `To use a right, reach us on ${talk}. If you are not happy with our answer, you can complain to the <a href="https://www.odpc.go.ke/" target="_blank" rel="noopener">Office of the Data Protection Commissioner</a>.`,
          ),
      ],
      [
        'Delete it here',
        p(
          'This clears everything Halisi has stored in this browser. What you already sent us is not touched, so ask us for that.',
        ) + '<button type="button" class="btn" id="wipe">Delete my data and start again</button>',
      ],
    ],
  );
  $('#wipe').onclick = async () => {
    await wipeAll();
    toast('Everything is deleted.');
  };
}
export function terms(v) {
  page(
    v,
    'terms',
    'Fair to both sides.',
    'By using Halisi Spaces you agree to this. If something is not clear, ask us before you rely on it.',
    [
      [
        'What Halisi does',
        p(
          'We show offices, godowns and shops to let, arrange viewings and help both sides reach an agreement. The lease is between you and the owner.',
        ),
      ],
      ...(samples()
        ? [
            [
              'The spaces shown now',
              p(
                '<b>They are samples.</b> The photos are stock photos. No space on the site today can be rented, and nothing here is an offer.',
              ),
            ],
          ]
        : [
            [
              'What a listing is',
              p(
                'A listing invites you to come and see a space. It is not an offer you can accept. The rent and the terms are fixed only when both sides sign.',
              ),
            ],
          ]),
      [
        'What our checks mean',
        p(
          'We visit a space and look at its papers before it goes up. A check tells you what we saw on that day. It is not a guarantee, and it does not replace your own. Before you sign or pay, see the space yourself and have an advocate look at the title and the lease.',
        ),
      ],
      [
        'Sizes and drawings',
        p(
          'Sizes come from the owner or from our visit. Floor plans and building drawings are there to give you an idea. They are not survey drawings.',
        ),
      ],
      [
        'If you list a space',
        ul(
          'You own it, or the owner has allowed you to let it.',
          'What you tell us is true, and you tell us when it changes.',
          'The photos are yours to use, and you let us show them here.',
          'What we do for each other is agreed in writing before it goes up. That paper comes before this page.',
        ),
      ],
      [
        'Please do not',
        ul(
          'list a space that is not yours to let',
          'copy listings, photos or drawings for another site',
          'use someone’s details for anything except the space they are about',
          'try to break the site',
        ),
      ],
      [
        'If something goes wrong',
        p(
          `Tell us on ${talk} and we will try to put it right with you first. Kenyan law applies. Nothing on this page takes away a right that the law gives you.`,
        ),
      ],
      [
        'Changes',
        p(
          'We may change this page. The date below says when. A change does not touch an agreement you already signed.',
        ),
      ],
    ],
  );
}
