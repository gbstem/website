import { defineConfig } from 'cypress';
import installLogsPrinter from 'cypress-terminal-report/src/installLogsPrinter';

export default defineConfig({
  // Cypress 16 deprecated bundled Electron as the implicit default browser.
  defaultBrowser: 'chrome',
  e2e: {
    baseUrl: 'http://localhost:3000',
    allowCypressEnv: false,
    // Cypress strips parts of the Content-Security-Policy unless told to keep them. Don't add
    // default-src or script-src: Cypress then adds a token for its own script, which makes the
    // browser ignore our 'unsafe-inline' and block Next.js's inline scripts.
    experimentalCspAllowList: ['frame-src', 'form-action'],
    setupNodeEvents(on, config) {
      installLogsPrinter(on, {
        printLogsToConsole: 'never',
        printLogsToFile: 'always',
        includeSuccessfulHookLogs: false,
        outputRoot: config.projectRoot + '/cypress/logs/',
        outputTarget: {
          'out.json': 'json',
        },
      });
      on('task', {
        log(message) {
          console.log(message); // Print to the terminal
          return null;
        },
      });
      return config;
    },
  },
});
