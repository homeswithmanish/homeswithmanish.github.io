// One header, menu and footer for every page. No lender or NMLS text belongs in them: market reports must stay free of loan content.
// Pages that do discuss loans get the separate notice in lending-notice.mjs.
import { lendingNotice } from "./lending-notice.mjs";
// Edit here, then run: node tools/apply-shell.mjs
const NAV = [
  ["/services/home-buyers/", "Buy"],
  ["/services/home-sellers/", "Sell"],
  ["/cities/", "Cities"],
  ["/about-manish-anand/", "About"],
];
const MORE = [
  ["/calculators/", "Calculators"],
  ["/blog/", "Guides"],
  ["/sold/", "Sold Homes"],
  ["/tri-valley-realtor/", "Tri-Valley"],
  ["/services/real-estate-investors/", "Investing"],
  ["/services/relocation/", "Relocating"],
];
const CITIES = ["San Ramon", "Danville", "Dublin", "Pleasanton", "Livermore", "Fremont", "Tracy", "Mountain House"];
const MARK = `<svg class="brand-mark" viewBox="0 0 28 28" aria-hidden="true"><path d="M3 14 14 4l11 10M7 24h14"/></svg>`;
const BRAND = `<a href="/" class="brand" aria-label="Homes With Manish home">${MARK}<span>Homes With Manish<small>Manish Anand DRE #02247006<br>MOSO Real Estate</small></span></a>`;
const current = (page, href) => (page === href ? ' aria-current="page"' : page.startsWith(href) ? ' aria-current="true"' : "");

export function header(page) {
  const links = NAV.map(([href, label]) => `<a href="${href}"${current(page, href)}>${label}</a>`).join("");
  return `<!-- shell:header --><script>document.documentElement.classList.add("js")</script><header class="site-header" id="siteHeader"><div class="container">${BRAND}<a class="header-call" href="tel:+14087075324">Call</a><button type="button" class="menu-button" id="menuButton" aria-expanded="false" aria-controls="siteNav">Menu</button><nav class="site-nav" id="siteNav" aria-label="Main">${links}<a class="btn btn-primary btn-sm" href="/#contact">Let’s talk</a></nav></div></header><!-- /shell:header -->`;
}

const social = (href, label) => `<a href="${href}" class="social-link" target="_blank" rel="noopener">${label}</a>`;
export function footer() {
  return `<!-- shell:footer --><footer class="site-footer"><div class="container">
<nav class="footer-links" aria-label="More">${MORE.map(([href, label]) => `<a href="${href}">${label}</a>`).join("")}</nav>
<nav class="footer-links" aria-label="Cities">${CITIES.map((c) => `<a href="/cities/${c.toLowerCase().replace(" ", "-")}/">${c}</a>`).join("")}</nav>
<nav class="footer-links" aria-label="Profiles">${social("https://www.instagram.com/homeswithmanish/", "Instagram")}${social("https://www.facebook.com/homeswithmanish", "Facebook")}${social("https://www.youtube.com/@HomesWithManish", "YouTube")}${social("https://www.linkedin.com/in/manishanand-realtor/", "LinkedIn")}${social("https://www.zillow.com/profile/homeswithmanish", "Zillow")}${social("https://www.realtor.com/realestateagents/678d0ba8952d380c787c3b0f", "Realtor.com")}</nav>
<div class="footer-legal"><img class="ehl" src="/images/equal-housing-opportunity.webp" width="60" height="64" alt="Equal Housing Opportunity logo" loading="lazy"><div><p>Manish Anand, CA DRE #02247006 | MOSO Real Estate, CA DRE #01771313 | 2195 Tully Road, San Jose, CA 95122. Equal Housing Opportunity.</p>
<p>&copy; 2026 Homes With Manish <a href="/privacy.html">Privacy Policy</a> <a href="/terms.html">Terms of Service</a></p></div></div></div></footer><!-- /shell:footer -->`;
}

const ICON = `<link rel="icon" type="image/svg+xml" href="/images/icon.svg">`;
// Idempotent: safe to run on a page that already has the shell.
export function applyShell(html, page) {
  const H = header(page), F = footer();
  let out = html;
  if (/<!-- shell:header -->/.test(out)) out = out.replace(/<!-- shell:header -->[\s\S]*?<!-- \/shell:header -->/, () => H);
  else {
    out = out.replace(/\s*<div class="mobile-menu" id="mobileMenu">[\s\S]*?<\/div>/, "");
    out = out.replace(/<header class="navbar"[\s\S]*?<\/header>|<nav class="navbar"[\s\S]*?<\/nav>/, () => H);
  }
  if (/<!-- shell:footer -->/.test(out)) out = out.replace(/<!-- shell:footer -->[\s\S]*?<!-- \/shell:footer -->/, () => F);
  else if (/<footer class="footer">/.test(out)) out = out.replace(/<footer class="footer">[\s\S]*?<\/footer>/, () => F);
  else out = out.replace(/<\/body>/, () => F + "\n</body>");
  out = out.replace(/\n?<!-- shell:lending -->[\s\S]*?<!-- \/shell:lending -->/, "");
  const notice = lendingNotice(out);
  if (notice) out = out.replace("<!-- shell:footer -->", () => notice + "\n<!-- shell:footer -->");
  // Old menu and navbar code, now handled by js/site.js.
  out = out.replace(/<script>\(function\(\)\{var h=document\.getElementById\('hamburger'\)[\s\S]*?<\/script>/, "");
  out = out.replace(/(?:[ \t]*\/\/ Navbar scroll behavior\s*)?[ \t]*var navbar = document\.getElementById\('navbar'\);[\s\S]*?mobileMenu\.classList\.remove\('active'\); \}\s*\}\);\n?/, "");
  // Fonts and icon
  out = out.replace(/\s*<link rel="preload" href="\/fonts\/playfair-display-latin\.woff2"[^>]*>/g, "").replaceAll("/fonts/inter-latin.woff2", "/fonts/dm-sans.woff2");
  out = out.replace(/<link rel="icon"[^>]*href="data:image\/svg\+xml,.*?<\/svg>">/g, ICON);
  if (!out.includes(ICON)) out = out.replace("</head>", ICON + "</head>");
  if (!out.includes("/js/site.js")) out = out.replace("</head>", '<script src="/js/site.js" defer></script></head>');
  // Skip link and a target for it
  if (!/id="main-content"/.test(out)) out = out.replace(/<main(?=[\s>])/, '<main id="main-content"');
  if (!/class="skip-link"/.test(out)) out = out.replace("<!-- shell:header -->", '<a href="#main-content" class="skip-link">Skip to content</a><!-- shell:header -->');
  return out;
}
