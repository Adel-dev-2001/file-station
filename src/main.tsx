import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import App from './App';
import { initI18n } from './i18n';
import { renderBootstrapFallback } from './lib/bootstrapFallback';

import './fonts.css';
import './index.css';

async function bootstrap(): Promise<void> {
  const rootEl = document.getElementById('root');
  if (!rootEl) {
    return;
  }

  try {
    // Await active locale before mounting so non-default languages render without a flash of English.
    await initI18n();
    createRoot(rootEl).render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  } catch {
    renderBootstrapFallback(rootEl);
  }
}

void bootstrap().catch(() => {
  const rootEl = document.getElementById('root');
  if (rootEl) {
    renderBootstrapFallback(rootEl);
  }
});
