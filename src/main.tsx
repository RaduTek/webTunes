import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/reset.css';
import '@/styles/tokens.css';
import '@/styles/themes/itunes-10.css';
import '@/styles/global.css';
import { App } from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
    throw new Error('Root element #root not found.');
}

createRoot(rootElement).render(
    <StrictMode>
        <App />
    </StrictMode>,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
            // Non-fatal: app still works without offline caching.
        });
    });
}
