// Lead forms. A visitor sees "sent" only after the server says the message was saved.
(function () {
  'use strict';
  function payload(form, source) {
    var data = { source: source };
    new FormData(form).forEach(function (value, key) { data[key] = String(value).trim(); });
    // The backend rejects a lead without firstName, and files the topic under "interest".
    if (data.fullName) {
      var parts = data.fullName.split(/\s+/);
      data.firstName = parts.shift();
      data.lastName = parts.join(' ');
      delete data.fullName;
    }
    if (data.subject) { data.interest = data.subject; delete data.subject; }
    return data;
  }
  function mailto(data) {
    var body = [data.message, data.firstName + (data.lastName ? ' ' + data.lastName : ''), data.phone].filter(Boolean).join('\n\n');
    return 'mailto:manish@homeswithmanish.com?subject=' + encodeURIComponent(data.interest || 'Website inquiry') + '&body=' + encodeURIComponent(body);
  }
  document.querySelectorAll('form[data-lead]').forEach(function (form) {
    var source = form.getAttribute('data-lead'), status = form.querySelector('[role="status"]'), button = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = payload(form, source), label = button.textContent;
      button.disabled = true;
      button.textContent = 'Sending…';
      status.className = 'form-status';
      status.textContent = '';
      // text/plain keeps this a simple request, so the reply can be read. Never use no-cors here.
      fetch(form.getAttribute('data-endpoint'), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (reply) {
          if (!reply || reply.success !== true) throw new Error('Not saved');
          if (typeof gtag === 'function') gtag('event', 'generate_lead', { event_category: 'lead_capture', event_label: source });
          status.classList.add('ok');
          status.textContent = form.getAttribute('data-success');
          form.reset();
        })
        .catch(function () {
          status.classList.add('error');
          status.textContent = 'This didn’t send, and what you typed is still here. ';
          var mail = document.createElement('a'), call = document.createElement('a');
          mail.href = mailto(data); mail.textContent = 'Email it instead';
          call.href = 'tel:+14087075324'; call.textContent = 'call (408) 707-5324';
          status.append(mail, ' or ', call, '.');
        })
        .finally(function () { button.disabled = false; button.textContent = label; });
    });
  });
})();
