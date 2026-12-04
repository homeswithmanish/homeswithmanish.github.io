// Nav and footer shared by generated blog posts (tools/market-update.mjs).
// Copied from the hand-written posts in /blog/; keep in sync if the blog shell changes.

export const BLOG_NAV = `    <!-- Navigation -->
    <header class="navbar" id="navbar">
        <div class="container">
            <div class="nav-brand">
                <a href="/index.html" class="nav-logo" aria-label="Homes With Manish - Home">
                    <img src="../images/logo.svg" alt="Homes With Manish" height="48" width="160" style="height:48px;width:auto;">
                </a>
            </div>
            <nav class="nav-links">
                <a href="/index.html#about">About</a>
                <a href="/index.html#services">Services</a>
                <a href="/index.html#why-east-bay">East Bay</a>
                <a href="/index.html#market">Market Data</a>
                <a href="/blog/">Blog</a>
                <a href="/index.html#faq">FAQ</a>
                <a href="/index.html#contact">Contact</a>
                <a href="/index.html#contact" class="nav-cta">Get Free Consultation</a>
            </nav>
            <button class="hamburger" id="hamburger" aria-label="Toggle menu">
                <span></span>
                <span></span>
                <span></span>
            </button>
        </div>
    </header>

    <!-- Mobile Menu -->
    <div class="mobile-menu" id="mobileMenu">
        <span class="mobile-close" id="mobileClose">✕</span>
        <a href="/index.html#about">About</a>
        <a href="/index.html#services">Services</a>
        <a href="/index.html#why-east-bay">Why East Bay</a>
        <a href="/index.html#market">Market Data</a>
        <a href="/blog/">Blog</a>
        <a href="/index.html#faq">FAQ</a>
        <a href="/index.html#contact">Contact</a>
        <a href="/index.html#contact">Get Free Consultation</a>
    </div>
`;

export const BLOG_TAIL = `    <!-- Disclaimer -->
    <section class="blog-disclaimer">
        <div class="container">
            <p><strong>Disclaimer:</strong> The information provided in this article is for general informational purposes only and should not be construed as legal, financial, tax, or investment advice. While every effort has been made to ensure accuracy, market data, home prices, mortgage rates, school ratings, and program details are subject to change and may vary from the figures presented here. All statistics are approximate and sourced from publicly available data at the time of publication.</p>
            <p><strong>Real Estate Advice:</strong> This content does not constitute a guarantee of any specific outcome. Real estate transactions involve significant financial decisions, and readers are strongly encouraged to consult with qualified professionals including a licensed real estate agent, mortgage lender, financial advisor, and attorney before making any purchasing or selling decisions.</p>
            <p><strong>Fair Housing:</strong> Manish Anand and MOSO Real Estate are committed to compliance with all federal, state, and local fair housing laws. We do not discriminate on the basis of race, color, religion, sex, handicap, familial status, national origin, sexual orientation, or any other protected class.</p>
            <p><strong>Licensing:</strong> Manish Anand, California DRE License #02247006, brokered by MOSO Real Estate, California DRE License #01771313. All information deemed reliable but not guaranteed.</p>
        </div>
    </section>

    <!-- Footer -->
    <footer class="footer">
        <div class="container">
            <div class="footer-grid">
                <div class="footer-brand">
                    <img src="../images/logo.svg" alt="Homes With Manish" height="44" width="150" style="height:44px;width:auto;margin-bottom:12px;">
                    <p>Data-driven real estate expertise for buyers, sellers, and investors across the East Bay. Your trusted partner in finding home.</p>
                    <div class="social-links">
                        <a href="https://www.instagram.com/homeswithmanish/" class="social-link" aria-label="Instagram" target="_blank">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                                <circle cx="17.5" cy="6.5" r="1.5"></circle>
                            </svg>
                        </a>
                        <a href="https://www.facebook.com/homeswithmanish" class="social-link" aria-label="Facebook" target="_blank">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"></path>
                            </svg>
                        </a>
                    </div>
                </div>

                <div>
                    <h4>Quick Links</h4>
                    <div class="footer-links">
                        <a href="/index.html#about">About</a>
                        <a href="/index.html#services">Services</a>
                        <a href="/index.html#why-east-bay">Why East Bay</a>
                        <a href="/index.html#market">Market Data</a>
                        <a href="/blog/">Blog</a>
                        <a href="/sold/">Sold Homes</a>
                        <a href="/index.html#faq">FAQ</a>
                        <a href="/index.html#contact">Contact</a>
                    </div>
                </div>

                <div>
                    <h4>Services</h4>
                    <div class="footer-links">
                        <a href="/index.html#services">Buyer Guidance</a>
                        <a href="/index.html#services">Investment Analysis</a>
                        <a href="/index.html#services">Seller Representation</a>
                        <a href="/index.html#services">Market Intelligence</a>
                    </div>
                </div>

                <div>
                    <h4>Markets</h4>
                    <div class="footer-links">
                        <a href="/index.html#areas">San Ramon</a>
                        <a href="/index.html#areas">Pleasanton</a>
                        <a href="/index.html#areas">Danville & Dublin</a>
                        <a href="/index.html#areas">Livermore & Fremont</a>
                        <a href="/index.html#areas">Tracy</a>
                    </div>
                </div>
            </div>

            <div class="footer-bottom">
                <div>&copy; 2026 Homes With Manish. All rights reserved.<br>Manish Anand, CA DRE #02247006 | MOSO Real Estate, CA DRE #01771313 | 2195 Tully Road, San Jose, CA 95122</div>
                <div class="footer-legal">
                    <a href="/privacy.html">Privacy Policy</a>
                    <a href="/terms.html">Terms of Service</a>
                </div>
            </div>
        </div>
    </footer>

    <!-- Back to Top Button -->
    <button id="backToTop" class="back-to-top" aria-label="Back to top">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="18 15 12 9 6 15"></polyline>
        </svg>
    </button>

    <!-- Scripts -->
    <script>
        // Navbar scroll behavior
        var navbar = document.getElementById('navbar');
        window.addEventListener('scroll', function() {
            if (window.scrollY > 50) {
                navbar.classList.add('scrolled');
            } else {
                navbar.classList.remove('scrolled');
            }
        });

        // Mobile menu
        var hamburger = document.getElementById('hamburger');
        var mobileMenu = document.getElementById('mobileMenu');
        var mobileClose = document.getElementById('mobileClose');

        hamburger.addEventListener('click', function() { mobileMenu.classList.add('active'); });
        mobileClose.addEventListener('click', function() { mobileMenu.classList.remove('active'); });
        mobileMenu.addEventListener('click', function(e) {
            if (e.target.tagName === 'A' || e.target === mobileMenu) { mobileMenu.classList.remove('active'); }
        });

        // Back to top button
        var backToTopButton = document.getElementById('backToTop');
        if (backToTopButton) {
            window.addEventListener('scroll', function() {
                if (window.scrollY > 300) {
                    backToTopButton.classList.add('visible');
                } else {
                    backToTopButton.classList.remove('visible');
                }
            });
            backToTopButton.addEventListener('click', function() {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        }
    </script>
</body>
</html>
`;
