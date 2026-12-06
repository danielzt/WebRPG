import { api, errorText } from './api.js';

const app = document.getElementById('app');
try {
  const r = await api('ola');
  app.textContent = `Olá do ${r.ola}! Servidor no ar (SQLite ${r.sqlite}).`;
} catch (e) {
  app.textContent = errorText(e);
}
