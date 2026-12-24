// Nav and footer shared by generated blog posts (tools/market-update.mjs).
// Copied from the hand-written posts in /blog/; keep in sync if the blog shell changes.

export const BLOG_NAV = `    <!-- Navigation -->
    <!-- shell:header --><!-- /shell:header -->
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
    <!-- shell:footer --><!-- /shell:footer -->

    <!-- Back to Top Button -->
    <button id="backToTop" class="back-to-top" aria-label="Back to top">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="18 15 12 9 6 15"></polyline>
        </svg>
    </button>

    <!-- Scripts -->
    <script>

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
