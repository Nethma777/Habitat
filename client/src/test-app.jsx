import App from './App.jsx';
import { createStarterPage } from './editor/page.js';

// For tests: the page screen with a pretend server that accepts every save.
export function stubServer() {
  let version = 1;
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ version: (version += 1) }), { status: 200 })));
}
export const TestApp = ({ page = createStarterPage('June'), version = 1 }) => (
  <App today="2027-06-04" userId={1} saved={{ id: 7, version, page }} />
);
