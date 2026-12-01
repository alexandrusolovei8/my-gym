import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { initDatabase } from './db';
import './index.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found');
}

initDatabase().catch((error: unknown) => {
  console.error('Failed to initialise the database', error);
});

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
