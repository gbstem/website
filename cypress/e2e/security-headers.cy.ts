// Implements TEST_PLAN.md Section D: Security Headers. cypress/support/e2e.ts also fails any test
// in the suite that triggers a Content-Security-Policy violation.

describe('Security headers', () => {
  it('sends the policies on pages and static files', () => {
    for (const url of ['/', '/donate', '/reports/gbstem-impact.pdf']) {
      cy.request(url).then(({ headers }) => {
        expect(headers['content-security-policy']).to.contain("default-src 'none'");
        expect(headers['permissions-policy']).to.contain('camera=()');
        expect(headers['referrer-policy']).to.equal('strict-origin-when-cross-origin');
        expect(headers['x-content-type-options']).to.equal('nosniff');
      });
    }
  });

  it('loads pages with images, styles and sliders without violations', () => {
    for (const url of ['/', '/donate', '/team', '/testimonials', '/faq', '/cs/python1']) {
      cy.visit(url);
      cy.get('main h1, main h2').should('be.visible');
    }
  });

  it('allows a PayPal frame but no other', () => {
    // Stubbed, and added by hand, so this holds without PayPal and outside a campaign.
    cy.intercept('https://www.paypal.com/giving/**', {
      headers: { 'content-type': 'text/html' },
      body: '<p>PayPal stub</p>',
    }).as('paypal');
    cy.expectCspViolation(/^frame-src blocked https:\/\/example\.org/);
    cy.visit('/faq');
    cy.get('main h1').should('be.visible');
    cy.document().then((doc) => {
      for (const src of [
        'https://www.paypal.com/giving/campaigns?campaign_id=test',
        'https://example.org/',
      ]) {
        const frame = doc.createElement('iframe');
        frame.src = src;
        doc.body.appendChild(frame);
      }
    });
    cy.wait('@paypal');
    cy.cspViolations().should((violations) => {
      expect(violations.join()).to.contain('frame-src blocked https://example.org');
      expect(violations.join()).not.to.contain('paypal');
    });
  });
});
