(function () {
  'use strict';
  const panel = document.getElementById('rental-analysis');
  if (!panel) return;
  const inputs = Array.from(panel.querySelectorAll('input'));
  const output = document.getElementById('rental-result');
  const dollars = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD'});
  function calculate() {
    if (inputs.some(el => !el.validity.valid || !Number.isFinite(el.valueAsNumber))) {
      output.textContent = 'Complete all fields with nonnegative amounts. Use a price of at least $1 and vacancy between 0 and 100%.';
      return;
    }
    const value = key => document.getElementById('r-' + key).valueAsNumber;
    const income = value('rent') * (1 - value('vacancy') / 100);
    const costs = value('tax') + value('insurance') + value('hoa') + value('other');
    const annual = (income - costs) * 12;
    const monthly = annual / 12 - value('debt') - value('reserve');
    output.textContent = 'Monthly cash flow ' + dollars.format(monthly) +
      ' · Annual NOI ' + dollars.format(annual) + ' · Cap rate ' +
      (100 * annual / value('price')).toFixed(2) + '%';
  }
  panel.addEventListener('input', calculate);
  document.getElementById('rental-reset').addEventListener('click', () => {
    inputs.forEach(el => { el.value = el.defaultValue; });
    calculate();
  });
  calculate();
  panel.hidden = false;
})();
