import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';

// The writing tools load after the page, which can take a moment on a busy computer. Long pages of HTML hide the real message.
configure({ asyncUtilTimeout: 6000, getElementError: (message) => Object.assign(new Error(message?.split('\n\n')[0]), { name: 'NotFound' }) });

// The pretend browser has no screen, so text has no place on it. The writing tools ask for one when they scroll to the cursor.
Range.prototype.getClientRects ??= () => [];
Range.prototype.getBoundingClientRect ??= () => new DOMRect();
