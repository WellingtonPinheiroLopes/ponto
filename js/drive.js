/**
 * drive.js
 * Gerenciamento de arquivos no Google Drive (App Data Folder ou similar)
 */
import { getAccessToken } from './auth.js';

const MIME_TYPE_SHEETS = 'application/vnd.google-apps.spreadsheet';

async function fetchGoogleAPI(url, method = 'GET', body = null) {
  const token = getAccessToken();
  if (!token) throw new Error('Sem sessão ativa.');

  const options = {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  };
  if (body) options.body = JSON.stringify(body);

  const response = await fetch(url, options);
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error?.message || 'Erro na API Google');
  }
  return response.json();
}

/**
 * Localiza ou cria a planilha do mês atual
 */
export async function getOrCreateMonthlySheet(yearMonth) {
  const title = `Controle de Ponto - ${yearMonth}`;

  // 1. Procura arquivo existente
  const query = `name='${title}' and mimeType='${MIME_TYPE_SHEETS}' and trashed=false`;
  const files = await fetchGoogleAPI(`https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}`);

  if (files.files && files.files.length > 0) {
    return files.files[0].id;
  }

  // 2. Cria se não existe
  const meta = {
    name: title,
    mimeType: MIME_TYPE_SHEETS
  };
  const created = await fetchGoogleAPI('https://www.googleapis.com/drive/v3/files', 'POST', meta);

  // 3. Inicializa abas (Pontos, Resumo, Config) - Precisa da Sheets API para isso
  await initializeSheetStructure(created.id);

  return created.id;
}

async function initializeSheetStructure(spreadsheetId) {
  const requests = {
    requests: [
      { addSheet: { properties: { title: 'Pontos' } } },
      { addSheet: { properties: { title: 'Resumo' } } },
      { addSheet: { properties: { title: 'Config' } } }
    ]
  };
  await fetchGoogleAPI(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, 'POST', requests);
}
