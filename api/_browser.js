// The site's own drawing code also runs here, on the server, so a page arrives already drawn.
// It only makes text here, and these few names are all it expects to find.
process.env.TZ = 'Africa/Nairobi';
const none = () => {};
globalThis.addEventListener ??= none;
globalThis.matchMedia ??= () => ({ matches: true, addEventListener: none });
globalThis.location ??= { search: '', pathname: '/', hash: '', origin: '' };
globalThis.document ??= {
  addEventListener: none,
  querySelector: () => null,
  querySelectorAll: () => [],
  getElementById: () => null,
};
