// Harness temporário: login simulado + dados falsos, só para revisar o layout.
window.__PONTO_TEST_HOOKS__ = {
  setAccessToken(assign) { assign('fake-token-para-teste'); }
};

import '/_check/mock-gis.js';

const FAKE = {
  'Pontos!A2:E': [
    ['2026-12-01', 'segunda-feira', '08:02', '12:00', '18:10'],
    ['2026-12-02', 'terça-feira', '08:05', '12:01', '17:00'],
    ['2026-12-03', 'quarta-feira', '07:58', '', ''],
    ['2026-12-04', 'quinta-feira', '08:00', '12:00', '18:20'],
    ['2026-12-05', 'sexta-feira', '', '', ''],
    ['2026-12-08', 'segunda-feira', '08:10', '12:00', '18:00']
  ],
  'Config!A2:D': [['2026-01-01', '504', '60']],
  'Config!F2:F': [['2026-12-25']]
};

const json = (data) => Promise.resolve(new Response(JSON.stringify(data), {
  status: 200, headers: { 'Content-Type': 'application/json' }
}));

const realFetch = window.fetch;

window.fetch = (url, options) => {
  const text = String(url);

  if (text.includes('sheets.googleapis.com') && text.includes('/values/')) {
    const range = decodeURIComponent(text.split('/values/')[1].split('?')[0]);
    if (FAKE[range]) return json({ values: FAKE[range] });
  }

  if (text.includes('drive/v3/files') && (!options || options.method !== 'POST')) {
    return json({ files: [{ id: 'planilha-teste', name: 'Controle de Ponto - 2026-12' }] });
  }

  if (text.includes('planilha-teste') && text.includes('fields=sheets.properties')) {
    return json({ sheets: [
      { properties: { title: 'Pontos' } },
      { properties: { title: 'Resumo' } },
      { properties: { title: 'Config' } }
    ] });
  }

  if (text.includes('Pontos!A1:M1')) {
    return json({ values: [] });
  }

  return realFetch(url, options);
};

window.addEventListener('DOMContentLoaded', async () => {
  const auth = await import('/js/auth.js');
  console.log('HARNESS token:', auth.getAccessToken());
  console.log('HARNESS hooks:', Object.keys(window.__PONTO_TEST_HOOKS__ || {}));
  const interval = setInterval(() => {
    if (window.spreadsheetId) {
      clearInterval(interval);
      document.getElementById('btn-relatorio-banner').click();
      return;
    }

    const status = document.getElementById('status');

    if (window.__tokenClientConfig && !status?.className.includes('error')) {
      document.getElementById('login-btn').click();
    }
  }, 150);
});
