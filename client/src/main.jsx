import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/pinyon-script';
import '@fontsource/satisfy';
import '@fontsource/patrick-hand';
import '@fontsource/figtree/400.css';
import '@fontsource/figtree/600.css';
import './theme/theme.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
