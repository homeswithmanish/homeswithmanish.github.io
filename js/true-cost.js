(function () {
  /* Dublin special taxes verified against City of Dublin FY2024-25 CFD tax
     administration reports (Goodwin Consulting Group) — see docs/DECISION_LOG.md D-013.
     San Ramon / Dougherty Valley special taxes are per-parcel and not published
     centrally, so those cfdAnnual values remain planning estimates; HOA figures are
     representative ranges. Refresh Dublin figures yearly from the newest admin report. */
  var TC_VERIFIED = "Dublin special taxes reflect the City of Dublin CFD administration reports (Goodwin Consulting; Boulevard FY2024-25, East Ranch FY2025-26); San Ramon figures are planning estimates. Special taxes are set per parcel by home size or tax zone";
  var TC_PRESETS = [
    { id:"boulevard",  city:"Dublin",    name:"Boulevard",     cfd:"Dublin CFD 2015-1 + 2017-1",  cfdAnnual:5900, hoaMonthly:265, taxRate:1.23, note:"Dublin Crossing. Facilities special tax runs $3,912–$5,830/yr by home type and size (FY24-25), plus a ~$75/yr services tax that does not expire with the bonds. Larger detached homes pay the top rate." },
    { id:"eastranch",  city:"Dublin",    name:"East Ranch",    cfd:"Dublin CFD 2023-1",           cfdAnnual:5300, hoaMonthly:220, taxRate:1.23, note:"Newest Dublin CFD (formed 2023). Now marketed as Francis Ranch. Facilities tax runs about $2,081–$6,086/yr by tax zone (FY25-26), rising 2%/yr, plus a $412 services tax. Confirm the lot's tax zone." },
    { id:"dublinranch",city:"Dublin",    name:"Dublin Ranch",  cfd:"No City CFD",                 cfdAnnual:0,    hoaMonthly:180, taxRate:1.23, note:"Built before Dublin's CFDs, so no City of Dublin Mello-Roos facilities tax applies. A Dublin USD school-facilities CFD may apply to some tracts — confirm on the parcel's secured tax bill." },
    { id:"westdublin", city:"Dublin",    name:"West Dublin",   cfd:"No CFD",                      cfdAnnual:0,    hoaMonthly:0,   taxRate:1.23, note:"Older west-side tracts predate CFD financing and typically carry no Mello-Roos special tax and no HOA." },
    { id:"windemere",  city:"San Ramon", name:"Windemere",     cfd:"Dougherty Valley CFD (est.)", cfdAnnual:2400, hoaMonthly:60,  taxRate:1.13, note:"Estimate — Contra Costa publishes special taxes only per parcel. Windemere carries the heaviest Mello-Roos of the three; many detached homes have little or no HOA. Verify on the tax bill." },
    { id:"galeranch",  city:"San Ramon", name:"Gale Ranch",    cfd:"Dougherty Valley CFD (est.)", cfdAnnual:1200, hoaMonthly:185, taxRate:1.13, note:"Estimate — HOA typically runs $110–$250/mo (Silvercreek); generally lighter Mello-Roos than Windemere. Confirm both on the tax bill and HOA disclosure." },
    { id:"bridges",    city:"San Ramon", name:"The Bridges",   cfd:"Dougherty Valley CFD (est.)", cfdAnnual:1000, hoaMonthly:450, taxRate:1.13, note:"Estimate — golf community; listings show HOA roughly $375–$620/mo. Golf-club membership is separate from HOA. Confirm any special assessments in the HOA package." }
  ];

  var active = TC_PRESETS[0];
  var custom = false; // true once the visitor edits the special tax, so the source label stays honest

  function $(id) { return document.getElementById(id); }
  function money(n) { return "$" + Math.round(n).toLocaleString("en-US"); }
  function parsePrice(s) { return Number(String(s).replace(/[^0-9.]/g, "")) || 0; }

  function pAndI(loan, ratePct, years) {
    var r = ratePct / 100 / 12, n = years * 12;
    if (r === 0) return loan / n;
    return loan * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
  }

  function line(el, label, sub, value) {
    el.innerHTML = '<span class="l">' + label + (sub ? '<small>' + sub + '</small>' : '') + '</span><span class="v">' + value + '</span>';
  }

  function render() {
    var price = parsePrice($("tc-price").value);
    var down = Number($("tc-down").value) || 0;
    var rate = Number($("tc-rate").value) || 0;
    var taxRate = Number($("tc-taxrate").value) || 0;
    var ins = Number($("tc-ins").value) || 0;
    var cfdAnnual = Number($("tc-cfd").value) || 0;
    var hoa = Number($("tc-hoa").value) || 0;

    var loan = price * (1 - down / 100);
    var pi = pAndI(loan, rate, 30);
    var baseTax = price * (taxRate / 100) / 12;
    var cfd = cfdAnnual / 12;
    var advertised = pi + baseTax + ins;
    var trueCost = advertised + cfd + hoa;
    var hidden = cfd + hoa;
    var hiddenPct = trueCost > 0 ? (hidden / trueCost) * 100 : 0;

    var r = rate / 100 / 12, n = 360;
    var powerLost = r > 0 ? hidden * ((Math.pow(1 + r, n) - 1) / (r * Math.pow(1 + r, n))) : hidden * n;

    $("tc-hood-label").textContent = active.name + ", " + active.city;
    line($("tc-line-pi"), "Principal and interest", money(loan) + " loan at " + rate.toFixed(2) + "% interest rate, " + rate.toFixed(2) + "% APR, 360 payments", money(pi));
    line($("tc-line-tax"), "Base property tax", taxRate.toFixed(2) + "% of purchase price", money(baseTax));
    line($("tc-line-ins"), "Homeowners insurance", "", money(ins));
    $("tc-advertised").textContent = money(advertised);
    line($("tc-line-cfd"), "Mello-Roos special tax", (custom ? "Your figure" : active.cfd) + " at " + money(cfdAnnual) + " per year", money(cfd));
    line($("tc-line-hoa"), "HOA dues", "", money(hoa));
    $("tc-true").textContent = money(trueCost);
    $("tc-bar-adv").style.width = (100 - hiddenPct) + "%";
    $("tc-bar-hidden").style.width = hiddenPct + "%";
    $("tc-adv-small").textContent = money(advertised);
    $("tc-hidden-small").textContent = money(hidden) + " (" + hiddenPct.toFixed(0) + "%)";
    $("tc-power").textContent = "Over a year that is " + money(hidden * 12) +
      " in costs your lender includes in your debt-to-income ratio. At this rate, it reduces your maximum loan amount by roughly " +
      money(powerLost) + " compared with an identical home carrying no special tax or HOA.";
    $("tc-note").innerHTML = "<strong>" + active.name + ":</strong> " + active.note +
      "<br><span>" + TC_VERIFIED + ". Always confirm against the current county tax bill and HOA disclosure before writing an offer.</span>";
  }

  function selectPreset(p, chipEl) {
    active = p;
    custom = false;
    $("tc-cfd").value = p.cfdAnnual;
    $("tc-hoa").value = p.hoaMonthly;
    $("tc-taxrate").value = p.taxRate;
    var chips = document.querySelectorAll("#tc-chips .tc-chip");
    for (var i = 0; i < chips.length; i++) { chips[i].classList.remove("active"); chips[i].setAttribute("aria-pressed", "false"); }
    chipEl.classList.add("active");
    chipEl.setAttribute("aria-pressed", "true");
    render();
  }

  var chipsWrap = $("tc-chips");
  TC_PRESETS.forEach(function (p, idx) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "tc-chip" + (idx === 0 ? " active" : "");
    b.textContent = p.name;
    b.setAttribute("aria-pressed", String(idx === 0));
    b.addEventListener("click", function () { selectPreset(p, b); });
    chipsWrap.appendChild(b);
  });

  ["tc-price", "tc-down", "tc-rate", "tc-taxrate", "tc-ins", "tc-cfd", "tc-hoa"].forEach(function (id) {
    $(id).addEventListener("input", function () { if (id === "tc-cfd") custom = true; render(); });
  });
  $("tc-price").addEventListener("blur", function () {
    var v = parsePrice(this.value);
    if (v) this.value = "$" + v.toLocaleString("en-US");
  });

  render();
})();
