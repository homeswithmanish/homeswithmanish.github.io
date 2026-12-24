// Loan Factory's Marketing & Advertising Policy (December 22, 2026) asks for the company and personal
// license numbers wherever a page discusses loans. The Equal Housing Opportunity logo is in the footer of every page.
// The Equal Housing Lender logo belongs on the loans site only.
const wrap = (text) => `<!-- shell:lending --><aside class="lending-note" aria-label="Loan disclosure"><p>${text}</p></aside><!-- /shell:lending -->`;
const FULL = `Loan information on this page: Loan Factory, Inc., NMLS #320841, CA DRE #01771313. Manish Anand, NMLS #2873088, CA DRE #02247006. <a href="https://www.nmlsconsumeraccess.org/EntityDetails.aspx/COMPANY/320841" target="_blank" rel="noopener">NMLS Consumer Access</a>. Equal Housing Lender. For education only, not an offer to lend. These services are offered independently. You are not required to use my real estate services to obtain a loan, nor are you required to use my lending services to purchase a home. You may choose any lender.`;
const SHORT = `Manish Anand, NMLS #2873088, CA DRE #02247006. Mortgage services through Loan Factory, Inc., NMLS #320841, CA DRE #01771313. Equal Housing Lender.`;
const LOAN_TERMS = /interest rate|mortgage|\bFHA\b|\bVA loan|\bjumbo\b|\bAPR\b|conforming|refinanc|\bHELOC\b|loan estimate|CalHFA|preapprov|pre-approv|\blenders?\b/i;
// True when the page's own text discusses loans. Navigation, schema and related-article cards don't count.
export function mentionsLoans(html) {
  const main = html.slice(html.search(/<main[\s>]/), html.indexOf("<!-- shell:footer -->"));
  return LOAN_TERMS.test(main.replace(/<!-- shell:lending -->[\s\S]*?<!-- \/shell:lending -->|<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<article class="(?:related|blog)-card">[\s\S]*?<\/article>|<p><strong>[^<]*(?:Disclaimer|Advice):<\/strong>[\s\S]*?<\/p>/g, " ").replace(/<[^>]*>/g, " "));
}
export function lendingNotice(html) {
  if (!mentionsLoans(html)) return "";
  const own = html.replace(/<!-- shell:lending -->[\s\S]*?<!-- \/shell:lending -->/g, "").replace(/<script[\s\S]*?<\/script>/g, "");
  if (own.includes('<div class="lending">')) return ""; // The homepage has one combined loan section.
  return wrap(own.includes("NMLS #2873088") && own.includes("NMLS #320841") ? `${SHORT} ${/rel="canonical" href="[^"]*\/calculators\//.test(html) ? "For education only, not an offer to lend." : "Not an offer to lend."}` : FULL);
}
