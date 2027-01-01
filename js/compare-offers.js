(function(){
  'use strict';
  const panel = document.getElementById('offer-comparison');
  if (!panel) return;
  const inputs = Array.from(panel.querySelectorAll('input'));
  const result = document.getElementById('offer-result');
  const money = new Intl.NumberFormat('en-US', {style:'currency',currency:'USD'});
  const display = cents => money.format(cents/100);
  function update(){
    if (inputs.some(input => !input.validity.valid || !Number.isFinite(input.valueAsNumber))){
      result.textContent = 'Enter a nonnegative amount in each field, using at most two decimal places.';
      return;
    }
    const cents = inputs.map(input => Math.round(input.valueAsNumber*100));
    const adjusted = i => cents[i]-cents[i+1]-cents[i+2]-cents[i+3];
    const a = adjusted(0), b = adjusted(4);
    if (!cents[0] || !cents[4] || a < 0 || b < 0){
      result.textContent = 'Use a positive offer price and check the deductions against each offer.';
      return;
    }
    const verdict = a===b ? 'Both offers leave the same amount.' :
      'Offer '+(a>b?'A':'B')+' leaves '+display(Math.abs(a-b))+' more.';
    result.textContent = verdict+' After these deductions, A leaves '+display(a)+' and B leaves '+display(b)+' before other closing costs.';
  }
  panel.addEventListener('input',update);
  document.getElementById('reset-offers').onclick = function(){
    inputs.forEach(input => { input.value = input.defaultValue; });
    update();
  };
  update();
  panel.hidden = false;
})();
