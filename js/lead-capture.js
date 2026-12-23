/* HomesWithManish: verified, privacy-conscious lead delivery; no persistent client storage. */
(function(root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.HWMLeadCapture = api;
})(typeof window !== 'undefined' ? window : this, function() {
  'use strict';
  var allowed = {
    utm_source: ['google','google_business','instagram','facebook','youtube','linkedin','email','direct','openhouse','qr'],
    utm_medium: ['organic','social','email','referral','video','qr'],
    utm_campaign: ['true_monthly_cost','seller_checklist','buyer_checklist','investment_review','market_report','relocation_guide','open_house']
  };
  function attribution(search) {
    var query = new URLSearchParams(search || '');
    var out = {};
    Object.keys(allowed).forEach(function(key) {
      var value = (query.get(key) || '').toLowerCase();
      if (allowed[key].indexOf(value) !== -1) out[key] = value;
    });
    return out;
  }
  function payload(values, source, search, id) {
    return Object.assign({}, values, attribution(search), {
      source: source, protocol: 'hwm-lead-v2', requestId: id
    });
  }
  async function submit(url, data, transport) {
    var controller = new AbortController();
    var timeout = setTimeout(function(){ controller.abort(); }, 15000);
    try {
      var response = await (transport || fetch)(url, {
        method: 'POST', mode: 'cors', credentials: 'omit', redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify(data), signal: controller.signal
      });
      if (!response.ok || response.type === 'opaque') throw new Error('Receipt unavailable');
      var result = await response.json();
      if (!result || result.success !== true || result.requestId !== data.requestId) {
        throw new Error('Receipt unavailable');
      }
      return result;
    } finally { clearTimeout(timeout); }
  }
  return {attribution: attribution, payload: payload, submit: submit};
});
