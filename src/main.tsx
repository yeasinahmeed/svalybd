import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const rootEl = document.getElementById('root');

function showBootMessage(message: string) {
  if (!rootEl || rootEl.hasChildNodes()) return;
  const wrap = document.createElement('div');
  wrap.className = 'min-h-screen bg-zinc-50 flex items-center justify-center p-6';

  const card = document.createElement('div');
  card.className = 'max-w-md w-full bg-white border border-zinc-200 rounded-xl p-6 text-center space-y-2';

  const title = document.createElement('h1');
  title.className = 'text-lg font-bold text-zinc-900';
  title.textContent = 'Unable to start SVALY';

  const body = document.createElement('p');
  body.className = 'text-sm text-zinc-600';
  body.textContent = message;

  card.appendChild(title);
  card.appendChild(body);
  wrap.appendChild(card);
  rootEl.appendChild(wrap);
}

if (rootEl) {
  window.addEventListener('error', (event) => {
    showBootMessage(event.message || 'Failed to load application scripts.');
  });
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason instanceof Error ? event.reason.message : String(event.reason || '');
    if (reason && !rootEl.hasChildNodes()) {
      showBootMessage(reason);
    }
  });

  try {
    createRoot(rootEl).render(<App />);
  } catch (err) {
    showBootMessage(err instanceof Error ? err.message : 'Unexpected startup error.');
  }
}
