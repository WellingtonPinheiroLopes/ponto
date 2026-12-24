import { getAccessToken } from './auth.js';
import { preparePointsSheet } from './sheets.js';

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const SHEETS_API =
    'https://sheets.googleapis.com/v4/spreadsheets';

const SPREADSHEET_MIME =
    'application/vnd.google-apps.spreadsheet';

async function googleRequest(url, options = {}) {
    const token = getAccessToken();

    if (!token) {
        throw new Error('Sua sessão expirou. Faça login novamente.');
    }

    const response = await fetch(url, {
        ...options,
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            ...(options.headers || {})
        }
    });

    const text = await response.text();
    let data = {};

    try {
        data = text ? JSON.parse(text) : {};
    } catch {
        data = {};
    }

    if (!response.ok) {
        throw new Error(
            data?.error?.message || 'Erro ao acessar os serviços do Google.'
        );
    }

    return data;
}

export async function findMonthlySheet(yearMonth) {
    const title = `Controle de Ponto - ${yearMonth}`;

    const query = [
        `name = '${escapeDriveQuery(title)}'`,
        `mimeType = '${SPREADSHEET_MIME}'`,
        'trashed = false'
    ].join(' and ');

    const files = await googleRequest(
        `${DRIVE_API}/files?q=${encodeURIComponent(query)}&fields=files(id,name)`
    );

    return files.files?.[0]?.id || null;
}

export async function getOrCreateMonthlySheet(yearMonth) {
    const title = `Controle de Ponto - ${yearMonth}`;

    let spreadsheetId = await findMonthlySheet(yearMonth);

    if (!spreadsheetId) {
        const created = await googleRequest(`${DRIVE_API}/files`, {
            method: 'POST',
            body: JSON.stringify({
                name: title,
                mimeType: SPREADSHEET_MIME
            })
        });

        spreadsheetId = created.id;
    }

    await ensureSheetTabs(spreadsheetId);
    await preparePointsSheet(spreadsheetId);

    return spreadsheetId;
}

async function ensureSheetTabs(spreadsheetId) {
    const spreadsheet = await googleRequest(
        `${SHEETS_API}/${spreadsheetId}?fields=sheets.properties`
    );

    const existingNames = (spreadsheet.sheets || []).map(
        sheet => sheet.properties?.title
    );

    const requiredNames = ['Pontos', 'Resumo', 'Config'];

    const requests = requiredNames
        .filter(name => !existingNames.includes(name))
        .map(name => ({
            addSheet: {
                properties: {
                    title: name
                }
            }
        }));

    if (!requests.length) {
        return;
    }

    await googleRequest(
        `${SHEETS_API}/${spreadsheetId}:batchUpdate`,
        {
            method: 'POST',
            body: JSON.stringify({ requests })
        }
    );
}

function escapeDriveQuery(value) {
    return String(value).replaceAll("'", "\\'");
}