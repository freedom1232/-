import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/antonio/400.css';
import '@fontsource/antonio/500.css';
import '@fontsource/manrope/400.css';
import '@fontsource/manrope/500.css';
import '@fontsource/manrope/600.css';
import '@fontsource/manrope/700.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './styles/cjk-fonts.css';
import './styles/global.css';
import App from './App';
import { loadSavedSession } from './lib/persistence';

async function boot() {
  const initialSession = await loadSavedSession();
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App initialSession={initialSession} />
    </StrictMode>,
  );
}

void boot();
