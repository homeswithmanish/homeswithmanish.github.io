(function(){
  'use strict';
  const prompts = new Map([
    ['townhouse',['Selling','Share your Dublin development, floor plan and target sale month. Leave out private documents.']],
    ['invest',['Investing','Share a public listing link, expected monthly rent and the costs you want to check.']],
    ['neighborhood',['Selling','Which San Ramon neighborhood and property type should I research? Include approximate square footage if known.']],
    ['pricing',['Selling','For a pricing review, share your neighborhood, home type and target sale date.']],
    ['offers',['Selling','Which offer terms would you like to compare? Leave out names, documents and private financial details.']],
    ['compare',['Buying','Paste two listing links and tell me which monthly costs you want to compare.']],
    ['buy',['Buying','Which cities are you considering and when would you like to move?']]
  ]);
  const key = new URLSearchParams(location.search).get('request');
  const prompt = prompts.get(key);
  if (!prompt || location.hash !== '#contact') return;
  const subject = document.getElementById('subject');
  const message = document.getElementById('message');
  if (!subject || !message || subject.value || message.value) return;
  const box = document.getElementById('messageBox');
  if (box) box.open = true;
  subject.value = prompt[0];
  const hint = document.createElement('p');
  hint.id = 'request-hint';
  hint.textContent = prompt[1];
  message.setAttribute('aria-describedby', hint.id);
  message.insertAdjacentElement('afterend', hint);
  function clearHint(){
    hint.remove();
    message.removeAttribute('aria-describedby');
  }
  subject.addEventListener('change', clearHint, {once:true});
  if (subject.form) subject.form.addEventListener('reset', clearHint, {once:true});
})();
