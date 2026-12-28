import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/reset.css';
import '@/styles/tokens.css';
import '@/styles/themes/itunes-10.css';
import '@/styles/global.css';
import { preventHistorySwipe } from '@/utils/preventHistorySwipe';
import { App } from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
    throw new Error('Root element #root not found.');
}

preventHistorySwipe();

createRoot(rootElement).render(
    <StrictMode>
        <App />
    </StrictMode>,
);
