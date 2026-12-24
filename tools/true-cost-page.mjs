// The full monthly-cost tool. Presets and source notes live in js/true-cost.js.
// Dublin special taxes come from the City of Dublin FY2024-25 CFD reports (Goodwin Consulting Group), see docs/DECISION_LOG.md D-013. Refresh yearly.
export const trueCostPage = ({ layout, SITE }) => layout({
  title: "True monthly cost calculator",
  seoTitle: "Mello-Roos & HOA Monthly Cost Calculator | Manish Anand",
  description: "See what Mello-Roos special taxes and HOA dues add to the monthly cost of a home in Dublin or San Ramon. Edit every assumption.",
  canonicalPath: "/calculators/true-cost/",
  breadcrumbs: [{ name: "Home", path: "/" }, { name: "Calculators", path: "/calculators/" }, { name: "True monthly cost", path: "/calculators/true-cost/" }],
  schemas: [{ "@context": "https://schema.org", "@type": "WebApplication", name: "True monthly cost calculator", url: `${SITE}/calculators/true-cost/`, applicationCategory: "FinanceApplication", operatingSystem: "Any", author: { "@id": `${SITE}/#manish-anand` } }],
  body: `<section class="page-hero"><div class="container"><h1>What will it really cost?</h1><p class="tagline">Mello-Roos and HOA dues, included.</p></div></section>
<section id="true-cost"><div class="container">
<div id="tc-chips" role="group" aria-label="Neighborhood"></div>
<div class="tc-grid">
<div><div class="fields"><div class="wide"><label for="tc-price">Home price</label><input id="tc-price" value="$1,600,000" type="text" inputmode="numeric" autocomplete="off"></div><div><label for="tc-down">Down payment, %</label><input id="tc-down" value="20" type="number" min="0" max="100"></div><div><label for="tc-rate">Interest rate, % (example)</label><input id="tc-rate" value="7.25" type="number" min="0" max="15" step="0.05"></div><div><label for="tc-taxrate">Base tax rate, %</label><input id="tc-taxrate" value="1.23" type="number" min="0.9" max="1.6" step="0.01"></div><div><label for="tc-ins">Insurance, $ per month</label><input id="tc-ins" value="190" type="number" min="0" max="1000" step="10"></div><div><label for="tc-cfd">Mello-Roos, $ per year</label><input id="tc-cfd" value="5900" type="number" min="0" max="10000" step="50"></div><div><label for="tc-hoa">HOA dues, $ per month</label><input id="tc-hoa" value="265" type="number" min="0" max="1500" step="5"></div></div><p id="tc-note" class="fine"></p></div>
<div class="receipt">
<div class="receipt-head"><span>Estimated monthly cost</span><span id="tc-hood-label"></span></div>
<div id="tc-line-pi" class="tc-line"></div><div id="tc-line-tax" class="tc-line"></div><div id="tc-line-ins" class="tc-line"></div>
<div class="tc-line tc-sum"><span>Typical payment estimate</span><span id="tc-advertised"></span></div>
<div class="tc-extra"><h3>Often left out</h3><div id="tc-line-cfd" class="tc-line"></div><div id="tc-line-hoa" class="tc-line"></div></div>
<div class="tc-total"><span>True monthly cost</span><output id="tc-true" for="tc-price tc-down tc-rate tc-taxrate tc-ins tc-cfd tc-hoa"></output></div>
<div class="tc-bar" aria-hidden="true"><div id="tc-bar-adv"></div><div id="tc-bar-hidden"></div></div>
<div class="tc-legend"><span>Estimate <span id="tc-adv-small"></span></span><span>Left out <span id="tc-hidden-small"></span></span></div>
<p id="tc-power"></p>
<a href="/#contact" class="btn btn-primary">Ask about a specific address</a>
</div></div>
<div class="below-tool">
<p class="fine">Dublin special taxes: City of Dublin CFD reports (Goodwin Consulting; Boulevard FY2024-25, East Ranch FY2025-26). <strong>All figures shown are estimates for planning only</strong> — not a loan quote and not exact for any specific property. Even the Dublin special taxes drawn from FY2024-25 and FY2025-26 city reports vary by individual home size, tax zone, and parcel, and can escalate annually; San Ramon figures are planning estimates. Confirm the exact amounts on the property's current secured tax bill, its Notice of Special Tax, and HOA disclosures before making offer decisions.</p>
<div class="fine"><p><a href="/calculators/closing-costs/">Estimate your cash to close</a> or see <a href="/calculators/">all calculators</a>.</p>
<p style="margin-top:12px">Financing: <a href="https://www.loanswithmanish.com/" target="_blank" rel="noopener" data-mortgage-options>Loans With Manish</a>. Manish Anand, NMLS #2873088. Mortgage services through Loan Factory, Inc., NMLS #320841. <a href="mailto:manish.anand@loanfactory.com">manish.anand@loanfactory.com</a>. You may choose any lender.</p></div>
</div></div></section>
<link rel="stylesheet" href="/css/tools.css"><script src="/js/true-cost.js" defer></script>`,
});
