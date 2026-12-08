import '@testing-library/jest-dom/vitest';
// The lint rule assumes test globals are on, in which case Testing Library
// cleans up by itself. They're off here, so the afterEach below is needed.
// eslint-disable-next-line testing-library/no-manual-cleanup
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Unmount whatever a test rendered, so the next test starts with an empty
// page. (Testing Library only does this by itself when test globals are on.)
afterEach(() => {
  cleanup();
});
