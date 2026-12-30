// Lead forms. A visitor sees "sent" only after the server says the message was saved.
(function () {
  'use strict';
  const retryIds = new Map();
  async function submitReceipt(data) {
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(data)));
    const key = 'receipt-' + Array.from(new Uint8Array(hash)).join('.');
    let id = retryIds.get(key);
    try { id = id || sessionStorage.getItem(key); } catch (_) {}
    id = id || crypto.randomUUID();
    retryIds.set(key, id);
    try { sessionStorage.setItem(key, id); } catch (_) {}
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch('/api/lead', {
        method: 'POST', redirect: 'error', signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, id })
      });
      if (!response.ok || response.type === 'opaque') throw Error();
      const ack = await response.json();
      if (ack.success !== true || ack.stored !== true || ack.id !== id || ack.source !== data.source) throw Error();
      retryIds.delete(key);
      try { sessionStorage.removeItem(key); } catch (_) {}
    } finally { clearTimeout(timer); }
  }

  function payload(form, source) {
    var data = { source: source };
    new FormData(form).forEach(function (value, key) { data[key] = String(value).trim(); });
    if (source === 'newsletter') data.consent = data.consent === 'on';
    return data;
  }
  function mailto(data) {
    var body = [data.message, data.fullName || data.firstName, data.email, data.phone].filter(Boolean).join('\n\n');
    return 'mailto:manish@homeswithmanish.com?subject=' + encodeURIComponent(data.subject || data.interest || 'Website inquiry') + '&body=' + encodeURIComponent(body);
  }
  document.querySelectorAll('form[data-lead]').forEach(function (form) {
    var source = form.getAttribute('data-lead'), status = form.querySelector('[role="status"]'), button = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (button.disabled) return;
      var data = payload(form, source), label = button.textContent;
      button.disabled = true;
      button.textContent = 'Sending…';
      status.className = 'form-status';
      status.textContent = '';
      return submitReceipt(data)
        .then(function () {
          try {
            if (typeof gtag === 'function') gtag('event', 'generate_lead', { event_category: 'lead_capture', event_label: source });
          } catch (_) {}
          status.classList.add('ok');
          status.textContent = form.getAttribute('data-success');
          form.reset();
        })
        .catch(function () {
          status.classList.add('error');
          status.textContent = 'We couldn’t confirm receipt. Your entries are still here. Retry, ';
          var mail = document.createElement('a'), call = document.createElement('a');
          mail.href = mailto(data); mail.textContent = 'Email it instead';
          call.href = 'tel:+14087075324'; call.textContent = 'call (408) 707-5324';
          status.append(mail, ' or ', call, '.');
        })
        .finally(function () { button.disabled = false; button.textContent = label; });
    });
  });
})();
