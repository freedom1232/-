import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/manrope/latin-400.css';
import '@fontsource/manrope/latin-500.css';
import '@fontsource/manrope/latin-600.css';
import './styles/cjk-fonts.css';
import './styles/global.css';
import App from './App';
import { loadSavedSession } from './lib/persistence';

history.scrollRestoration = 'manual';
async function boot() {
  const initialSession = await loadSavedSession();
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App initialSession={initialSession} />
    </StrictMode>,
  );
}

void boot();
