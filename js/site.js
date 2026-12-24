// Menu for small screens. Without JavaScript the links simply stay visible.
(function () {
  var button = document.getElementById('menuButton'), nav = document.getElementById('siteNav');
  if (!button || !nav) return;
  function set(open) {
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? 'Close' : 'Menu';
    nav.classList.toggle('open', open);
  }
  button.addEventListener('click', function () { set(button.getAttribute('aria-expanded') !== 'true'); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); button.focus(); }
  });
  document.addEventListener('focusin', function (e) {
    if (nav.classList.contains('open') && !e.target.closest('#siteHeader')) set(false);
  });
})();
// Long inner pages start as a list of headings; tapping one opens it.
// The text is always in the HTML, and browsers that support it can still find it with page search.
(function () {
  var main = document.querySelector('main:not(.home)');
  if (!main || document.querySelector('.post-content, .post-header')) return;
  var sections = Array.from(main.querySelectorAll('.content-section > .container')).filter(function (box) {
    var h = box.querySelector(':scope > h2');
    return h && h === box.firstElementChild && box.children.length > 1 && !box.querySelector('.cta-band, .calc-card, .sold-grid');
  });
  if (sections.length < 3) return;
  sections.forEach(function (box, i) {
    var h = box.firstElementChild, body = document.createElement('div'), button = document.createElement('button');
    body.className = 'fold-body'; body.id = 'fold-' + i;
    while (h.nextSibling) body.appendChild(h.nextSibling);
    box.appendChild(body);
    button.type = 'button'; button.className = 'fold'; button.setAttribute('aria-controls', body.id);
    while (h.firstChild) button.appendChild(h.firstChild);
    h.appendChild(button);
    box.parentElement.classList.add('folded');
    function set(open) {
      button.setAttribute('aria-expanded', String(open));
      if (open) body.removeAttribute('hidden'); else body.setAttribute('hidden', 'until-found');
    }
    set(false);
    button.addEventListener('click', function () { set(button.getAttribute('aria-expanded') !== 'true'); });
    body.addEventListener('beforematch', function () { set(true); });
    function reveal() {
      var target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
      if (target && box.parentElement.contains(target) || target === box.parentElement) { set(true); target.scrollIntoView(); }
    }
    reveal();
    window.addEventListener('hashchange', reveal);
  });
})();
