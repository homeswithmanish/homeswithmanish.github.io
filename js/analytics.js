// Lead tracking for Google Analytics 4. Loaded on every page right after the gtag snippet.
// Sends:
//   contact_tap    when someone taps a phone, text or email link (method: call | text | email)
//   calculator_use the first time someone runs a calculator on a page (calculator: page slug)
// Form leads (generate_lead) are sent by the forms themselves on the home and open house pages.
(function () {
  function send(name, params) {
    if (typeof gtag === 'function') gtag('event', name, params);
  }

  function where(el) {
    var host = el.closest('[id]');
    if (host) return host.id;
    var area = el.closest('footer, header, nav, main, article');
    return area ? area.tagName.toLowerCase() : 'page';
  }

  var METHODS = { tel: 'call', sms: 'text', mailto: 'email' };
  var calculatorSent = false;

  // Record only the first edit, never the amounts entered.
  document.addEventListener('input', function (e) {
    if (!calculatorSent && e.target.closest && e.target.closest('#rental-analysis input')) {
      calculatorSent = true;
      send('calculator_use', {calculator: 'east-bay-rental-property-analysis'});
    }
  });

  document.addEventListener('click', function (e) {
    var target = e.target;
    if (!target || !target.closest) return;

    var link = target.closest('a[href]');
    if (link) {
      // Count a request click separately from a submitted form.
      if (link.hasAttribute('data-guide-contact')) {
        send('guide_contact_click', {topic: link.getAttribute('data-guide-contact'), source_page: location.pathname});
      }
      // An outbound visit is not a submitted inquiry.
      if (link.hasAttribute('data-mortgage-options')) {
        send('mortgage_options_click', { link_location: 'payment_calculator' });
      }
      if (link.hasAttribute('data-moso-area')) {
        send('moso_search_click', { area: link.getAttribute('data-moso-area'), source_page: location.pathname });
      }
      var m = /^(tel|sms|mailto):/i.exec(link.getAttribute('href') || '');
      // The open house page tracks its own [data-cta] contact links.
      if (m && !link.hasAttribute('data-cta')) {
        send('contact_tap', { method: METHODS[m[1].toLowerCase()], link_location: where(link) });
      }
      return;
    }

    if (!calculatorSent && target.closest('#calc-run')) {
      calculatorSent = true;
      var parts = location.pathname.split('/').filter(function (p) { return p && p !== 'index.html'; });
      send('calculator_use', { calculator: parts[parts.length - 1] || 'calculators' });
    }
  }, true);
})();
