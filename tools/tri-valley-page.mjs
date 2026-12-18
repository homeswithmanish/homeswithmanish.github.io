// Tri-Valley realtor hub: /tri-valley-realtor/
// Targets regional searches ("Tri-Valley realtor", "Tri-Valley real estate
// agent") that no single city page can answer. Every figure comes from
// cities-data.mjs, so it cannot drift from the city pages.

const TRI_VALLEY = ["san-ramon", "danville", "dublin", "pleasanton", "livermore"];
const COUNTY = {
  "san-ramon": "Contra Costa",
  danville: "Contra Costa",
  dublin: "Alameda",
  pleasanton: "Alameda",
  livermore: "Alameda",
};

// Date this page's content was last reviewed. Change it only when the copy changes.
const UPDATED = "2026-12-18";

export function triValleyPage({ CITIES, NEIGHBORHOODS, SITE, esc, layout, faqSchema, faqHtml, updatedNote, latestUpdate }) {
  const cities = TRI_VALLEY.map((slug) => CITIES.find((c) => c.slug === slug));
  const nearby = CITIES.filter((c) => !TRI_VALLEY.includes(c.slug));
  const guides = NEIGHBORHOODS.filter((n) => TRI_VALLEY.includes(n.city));
  const byName = (slug) => cities.find((c) => c.slug === slug);

  const faq = [
    {
      q: "Which cities are in the Tri-Valley?",
      a: "The Tri-Valley is five East Bay cities: San Ramon and Danville in Contra Costa County, and Dublin, Pleasanton and Livermore in Alameda County. The name comes from the Amador, Livermore and San Ramon valleys.",
    },
    {
      q: "How much does a house cost in the Tri-Valley?",
      a: `Typical single-family home values run from ${byName("livermore").priceBand} in Livermore and ${byName("dublin").priceBand} in Dublin to ${byName("san-ramon").priceBand} in San Ramon and Pleasanton and ${byName("danville").priceBand} in Danville. Current monthly figures from Zillow are on the homepage market table.`,
    },
    {
      q: "Which school districts serve the Tri-Valley?",
      a: "San Ramon and Danville are served by San Ramon Valley Unified (SRVUSD), Pleasanton by Pleasanton Unified (PUSD), Dublin by Dublin Unified (DUSD), and Livermore by Livermore Valley Joint Unified (LVJUSD). Boundaries can change street by street, so verify the address of any specific home.",
    },
    {
      q: "Who is a Tri-Valley realtor I can talk to?",
      a: "Manish Anand is a licensed California REALTOR® (CA DRE #02247006) with MOSO Real Estate, based in San Ramon. He works with buyers, sellers and investors across all five Tri-Valley cities, plus Fremont, Tracy and Mountain House. Call (408) 707-5324 or book a free consultation on homeswithmanish.com.",
    },
    {
      q: "Do you help with mortgages?",
      a: "Not on this site, which is for real estate. For loan and mortgage questions, see loanswithmanish.com, Manish's separate mortgage site. Buyers may use any lender they choose.",
    },
  ];

  const rows = cities
    .map(
      (c) => `<tr>
                            <td><a href="/cities/${c.slug}/">${esc(c.name)}</a></td>
                            <td>${COUNTY[c.slug]}</td>
                            <td>${esc(c.priceBand)}</td>
                            <td>${esc(c.schools.district.replace(/ \(.*\)$/, ""))}</td>
                            <td>${esc(c.tagline)}</td>
                        </tr>`
    )
    .join("\n                        ");

  const body = `
        <section class="page-hero" style="padding-top:24px;">
            <div class="container">
                <div class="section-label" style="color:var(--gold);">TRI-VALLEY REAL ESTATE</div>
                <h1>Tri-Valley Realtor Manish Anand</h1>
                <p class="tagline">A San Ramon-based REALTOR&reg; for buyers, sellers and investors in San Ramon, Danville, Dublin, Pleasanton and Livermore, with clear numbers on every home.</p>
                ${updatedNote(UPDATED)}
                <span class="price-band">CA DRE #02247006 &middot; MOSO Real Estate</span>
            </div>
        </section>
        <section class="content-section">
            <div class="container">
                <h2>The Tri-Valley at a glance</h2>
                <p class="lead">The Tri-Valley is five cities along the I-680 and I-580 corridors: San Ramon and Danville in Contra Costa County, and Dublin, Pleasanton and Livermore in Alameda County. They share a job base (Bishop Ranch, Hacienda, the Livermore labs), BART at Dublin/Pleasanton, and some of California's most sought-after public schools, but they differ a great deal in price, housing age and pace.</p>
                <div style="overflow-x:auto;margin-top:24px;">
                    <table class="tv-table">
                        <thead><tr><th>City</th><th>County</th><th>Typical single-family value</th><th>School district</th><th>Known for</th></tr></thead>
                        <tbody>
                        ${rows}
                        </tbody>
                    </table>
                </div>
                <p class="live-stat-note">Ranges match the city guides. Live monthly Zillow values are in the <a href="/#market">market table</a>.</p>
            </div>
        </section>
        <section class="content-section alt">
            <div class="container">
                <h2>How I work across the Tri-Valley</h2>
                <p class="lead">I live in San Ramon and work this region every day. Before real estate I spent more than 18 years as a software engineer at Netflix and Microsoft, so I start with data: what a home really costs once property tax, Mello-Roos or HOA dues and the commute are priced in, how a list price maps to a seller's net, and what a rental actually yields on a specific street.</p>
                <div class="card-grid">
                    <div class="info-card"><h3>Buyers</h3><p>Compare cities and school boundaries side by side, then write offers priced from recent comparable sales. <a href="/services/home-buyers/">Buyer services</a></p></div>
                    <div class="info-card"><h3>Sellers</h3><p>Pricing from the comps, a net-proceeds estimate before listing, and preparation that fits the neighborhood. <a href="/services/home-sellers/">Seller services</a></p></div>
                    <div class="info-card"><h3>Investors</h3><p>Single-family rental analysis with real yields, Mello-Roos and long-term appreciation in view. <a href="/services/real-estate-investors/">Investor services</a></p></div>
                    <div class="info-card"><h3>Relocating</h3><p>Moving for Bishop Ranch, Hacienda or Silicon Valley work? Commute and school trade-offs, city by city. <a href="/services/relocation/">Relocation help</a></p></div>
                </div>
            </div>
        </section>
        <section class="content-section">
            <div class="container">
                <h2>Tri-Valley city and neighborhood guides</h2>
                <div class="hub-grid">
                    ${cities.map((c) => `<a class="hub-card" href="/cities/${c.slug}/">
                        <span class="hub-emoji">${c.emoji}</span>
                        <h3>${esc(c.name)} Real Estate</h3>
                        <p>${esc(c.tagline)}</p>
                        <span class="hub-band">Single-family home range: ${esc(c.priceBand)}</span>
                    </a>`).join("\n                    ")}
                    ${guides.map((n) => `<a class="hub-card" href="/cities/${n.city}/${n.slug}/">
                        <h3>${esc(n.name)}</h3>
                        <p>${esc(n.tagline)}</p>
                        <span class="hub-band">${esc(n.cityName)}</span>
                    </a>`).join("\n                    ")}
                </div>
                <p class="lead" style="margin-top:32px;">${latestUpdate ? `Latest numbers: <a href="${latestUpdate.path}">${esc(latestUpdate.label)}</a>. ` : ""}Also nearby: ${nearby.map((c) => `<a href="/cities/${c.slug}/">${esc(c.name)}</a>`).join(", ")}. Mortgage questions go to <a href="https://www.loanswithmanish.com/" target="_blank" rel="noopener">loanswithmanish.com</a>; buyers may use any lender they choose.</p>
            </div>
        </section>
        <style>
          .tv-table { width:100%; border-collapse:collapse; font-size:.95rem; min-width:680px; }
          .tv-table th, .tv-table td { text-align:left; padding:12px 14px; border-bottom:1px solid #eee; color:var(--gray-600); vertical-align:top; }
          .tv-table th { color:var(--navy); font-weight:700; background:var(--off-white); }
          .tv-table td a { color:var(--navy); font-weight:600; }
        </style>
${faqHtml(faq)}`;

  const areaServed = cities.map((c) => ({ "@type": "City", name: c.name, addressRegion: "CA", addressCountry: "US" }));

  return layout({
    title: "Tri-Valley Realtor | Manish Anand",
    seoTitle: "Tri-Valley Realtor & Real Estate Agent | Manish Anand",
    description:
      "Manish Anand is a Tri-Valley realtor (CA DRE #02247006) based in San Ramon, serving buyers, sellers and investors in Danville, Dublin, Pleasanton and Livermore.",
    canonicalPath: "/tri-valley-realtor/",
    breadcrumbs: [
      { name: "Home", path: "/" },
      { name: "Tri-Valley Realtor", path: "/tri-valley-realtor/" },
    ],
    schemas: [
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "@id": `${SITE}/tri-valley-realtor/#page`,
        url: `${SITE}/tri-valley-realtor/`,
        name: "Tri-Valley Realtor Manish Anand",
        dateModified: UPDATED,
        isPartOf: { "@id": `${SITE}/#website` },
        about: { "@id": `${SITE}/#business` },
        mainEntity: { "@id": `${SITE}/#manish-anand` },
        spatialCoverage: {
          "@type": "Place",
          name: "Tri-Valley, California",
          containsPlace: areaServed,
        },
      },
      faqSchema(faq),
    ],
    body,
  });
}
