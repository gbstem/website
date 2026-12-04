declare namespace Cypress {
  // The type parameter has to match Cypress's own declaration for the two to merge.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars
  interface Chainable<Subject = any> {
    expectCspViolation(pattern: RegExp): Chainable<void>;
    cspViolations(): Chainable<string[]>;
  }
}
