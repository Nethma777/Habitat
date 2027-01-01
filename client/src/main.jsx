import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/pinyon-script';
import '@fontsource/satisfy';
import '@fontsource/patrick-hand';
import '@fontsource/great-vibes';
import '@fontsource/caveat-brush';
import '@fontsource/grandstander/800.css';
import '@fontsource/charm';
import '@fontsource/playfair-display';
import '@fontsource/caveat';
import '@fontsource/gaegu';
import '@fontsource/mali';
import '@fontsource/eb-garamond';
import '@fontsource/shrikhand';
import '@fontsource/yeseva-one';
import '@fontsource/im-fell-english';
import '@fontsource/cinzel-decorative';
import '@fontsource/italiana';
import '@fontsource/figtree/400.css';
import '@fontsource/figtree/600.css';
import './theme/theme.css';
import Root from './accounts/Root.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
