// City picker on the homepage. The first city is already in the HTML.
(function () {
  var map = document.getElementById('cityMap'), card = document.getElementById('cityCard');
  if (!map || !card) return;
  var towns = Array.from(map.querySelectorAll('button[data-slug]')), homes = card.querySelector('[data-homes]'), search = homes.href;
  function show(b) {
    towns.forEach(function (t) { t.setAttribute('aria-pressed', String(t === b)); });
    card.querySelector('[data-name]').textContent = b.dataset.name;
    card.querySelector('[data-value]').textContent = b.dataset.short;
    card.querySelector('[data-change]').textContent = b.dataset.change;
    var link = card.querySelector('[data-link]');
    link.href = '/cities/' + b.dataset.slug + '/';
    link.querySelector('span').textContent = b.dataset.name;
    homes.href = search + '?areas=' + b.dataset.slug;
    homes.dataset.mosoArea = b.dataset.slug;
  }
  towns.forEach(function (b) { b.addEventListener('click', function () { show(b); }); });
})();
