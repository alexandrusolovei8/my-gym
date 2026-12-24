import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { guard } from './components/guard';
import { initDatabase } from './db';
import './index.css';
import { strings } from './lib/strings';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found');
}

void guard(initDatabase(), strings.errors.startFailed);

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
