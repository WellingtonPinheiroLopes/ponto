/**
 * sheets.js
 * Interação com a API de Planilhas Google para leitura e escrita.
 */
import { getAccessToken } from './auth.js';

/**
 * Lê valores de um intervalo.
 */
export async function readRange(spreadsheetId, range) {
  const token = getAccessToken();
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}`;

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await response.json();
  return data.values || [];
}

/**
 * Escreve (anexa) valores na aba Pontos.
 * @param {Array} row - Array de valores [data, entrada, idaAlmoco, voltaAlmoco, saida, ...]
 */
export async function appendPoint(spreadsheetId, row) {
  const token = getAccessToken();
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Pontos!A1:append?valueInputOption=USER_ENTERED`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ values: [row] })
  });

  if (!response.ok) throw new Error('Falha ao salvar ponto.');
  return response.json();
}
