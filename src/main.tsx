import { createRoot, hydrateRoot } from 'react-dom/client';
import App, { preloadRoute } from './App.tsx';
import './index.css';

const rootEl = document.getElementById('root')!;

function mountApp(): void {
  if (rootEl.hasChildNodes()) {
    hydrateRoot(rootEl, <App />);
  } else {
    createRoot(rootEl).render(<App />);
  }
}

void preloadRoute(window.location.pathname, window.location.search).finally(mountApp);
