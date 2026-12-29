// The page is on the screen before its scripts. A button pressed in that moment is remembered, and app.js presses it again.
addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('#seek button,#q-top,#menuB,[data-drop]');
  if (!b || window.awake) return;
  window.early = b.id
    ? '#' + b.id
    : b.dataset.ask
      ? '#seek [data-ask=' + b.dataset.ask + ']'
      : b.dataset.drop
        ? '[data-drop="' + b.dataset.drop + '"]'
        : '#seek .s-go';
});
