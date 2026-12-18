import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/cjk-fonts.css';
import './styles/global.css';
import App from './App';
import { loadSavedSession } from './lib/persistence';

import './styles/northline.css';
import './styles/flight.css';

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
