import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { applyTheme, readStoredTheme } from './lib/themes';

/* Apply the saved palette before the first paint so there is no flash of the default theme. */
applyTheme(readStoredTheme());

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
