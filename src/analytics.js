// Google Analytics 4 (GA4) initialization without inline scripts (CSP-safe)
const GA_MEASUREMENT_ID = 'G-PSFC8SPXNF';

if (typeof window !== 'undefined') {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', GA_MEASUREMENT_ID);
}
