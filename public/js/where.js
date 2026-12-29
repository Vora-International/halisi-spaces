// Every page has a plain address of its own. Inside the code a page has a short name: this turns one into the other.
const LIST = { find: '/spaces', 'find-Office': '/offices', 'find-Godown': '/godowns', 'find-Shop': '/shops' },
  OWN = ['list', 'saved', 'shortlist', 'about', 'guide', 'privacy', 'terms', 'cookies'];
export const pathOf = (k) =>
  k === 'home'
    ? '/'
    : k.startsWith('find?')
      ? '/spaces' + k.slice(4)
      : LIST[k] || (/^space-HS-/.test(k) ? '/' + k.slice(6) : '/' + k);
// '' when the address is not one of ours
export const nameOf = (path) => {
  const p = path.replace(/(\/index)?\.html$|\/$/, '') || '/',
    list = Object.keys(LIST).find((k) => LIST[k] === p);
  if (p === '/') return 'home';
  return list || (/^\/HS-\d+$/.test(p) ? 'space-' + p.slice(1) : OWN.includes(p.slice(1)) ? p.slice(1) : '');
};
// goes to an address without loading the page again. Whoever draws the page listens for "moved"
export const go = (path, instead) => {
  history[instead ? 'replaceState' : 'pushState'](null, '', path);
  dispatchEvent(new Event('moved'));
};
// a plain press on a link: not a new tab, not a download
export const plain = (e) =>
  !e.defaultPrevented && !e.button && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
