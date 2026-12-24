import { getAccessToken } from './auth.js';

const SHEETS_API =
    'https://sheets.googleapis.com/v4/spreadsheets';

async function sheetsRequest(url, options = {}) {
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
            data?.error?.message || 'Erro ao acessar o Google Sheets.'
        );
    }

    return data;
}

export async function readRange(spreadsheetId, range) {
    const encodedRange = encodeURIComponent(range);

    const data = await sheetsRequest(
        `${SHEETS_API}/${spreadsheetId}/values/${encodedRange}`
    );

    return data.values || [];
}

export async function getMonthData(spreadsheetId) {
    return readRange(spreadsheetId, 'Pontos!A1:M');
}

export async function writeRange(
    spreadsheetId,
    range,
    values,
    valueInputOption = 'USER_ENTERED'
) {
    const encodedRange = encodeURIComponent(range);

    return sheetsRequest(
        `${SHEETS_API}/${spreadsheetId}/values/${encodedRange}?valueInputOption=${encodeURIComponent(valueInputOption)}`,
        {
            method: 'PUT',
            body: JSON.stringify({
                range,
                majorDimension: 'ROWS',
                values
            })
        }
    );
}

export async function savePoint(
    spreadsheetId,
    date,
    action,
    time,
    isoTimestamp
) {
    const rows = await getMonthData(spreadsheetId);

    const header = rows[0] || [
        'Data',
        'Dia da semana',
        'Entrada',
        'Ida almoço',
        'Volta almoço',
        'Saída',
        'Jornada prevista',
        'Almoço fixo',
        'Trabalhado',
        'Saldo',
        'Situação',
        'Observações',
        'Timestamp ISO'
    ];

    let dataRows = rows.slice(1);
    let rowIndex = dataRows.findIndex(row => row[0] === date);

    let row;

    if (rowIndex === -1) {
        rowIndex = dataRows.length;
        row = Array(13).fill('');
        row[0] = date;
        row[1] = getWeekday(date);
        dataRows.push(row);
    } else {
        row = [...dataRows[rowIndex]];
        while (row.length < 13) {
            row.push('');
        }
    }

    const columnByAction = {
        Entrada: 2,
        'Ida para o almoço': 3,
        'Volta do almoço': 4,
        Saída: 5
    };

    const columnIndex = columnByAction[action];

    if (columnIndex === undefined) {
        throw new Error('Ação de ponto inválida.');
    }

    if (row[columnIndex]) {
        throw new Error(
            `A batida "${action}" já existe hoje. Para substituí-la, apague o horário atual na planilha e tente novamente.`
        );
    }

    row[columnIndex] = time;
    row[12] = isoTimestamp;

    const sheetRowNumber = rowIndex + 2;
    const range = `Pontos!A${sheetRowNumber}:M${sheetRowNumber}`;

    await writeRange(spreadsheetId, range, [row]);

    return row;
}

const COLUMN_BY_ACTION = {
    Entrada: 'C',
    'Ida para o almoço': 'D',
    'Volta do almoço': 'E',
    Saída: 'F'
};

async function mutatePoint(spreadsheetId, date, action, value) {
    const column = COLUMN_BY_ACTION[action];
    if (!column) throw new Error('Tipo de ponto inválido.');

    const rows = await getMonthData(spreadsheetId);
    const matches = rows.slice(1)
        .map((row, index) => ({ row, sheetRowNumber: index + 2 }))
        .filter(item => item.row[0] === date);

    if (matches.length !== 1) {
        throw new Error(matches.length === 0
            ? 'Não foi encontrada a linha deste dia na planilha.'
            : 'Há mais de uma linha para este dia. A alteração foi cancelada para proteger os dados.');
    }

    const { row, sheetRowNumber } = matches[0];
    await writeRange(spreadsheetId, `Pontos!${column}${sheetRowNumber}`, [[value]]);
    const updated = [...row];
    updated[column.charCodeAt(0) - 65] = value;
    return updated;
}

export async function updatePoint(spreadsheetId, date, action, time) {
    return mutatePoint(spreadsheetId, date, action, time);
}

export async function deletePoint(spreadsheetId, date, action) {
    return mutatePoint(spreadsheetId, date, action, '');
}

export async function preparePointsSheet(spreadsheetId) {
    const headers = [[
        'Data',
        'Dia da semana',
        'Entrada',
        'Ida almoço',
        'Volta almoço',
        'Saída',
        'Jornada prevista',
        'Almoço fixo',
        'Trabalhado',
        'Saldo',
        'Situação',
        'Observações',
        'Timestamp ISO'
    ]];

    const currentRows = await readRange(spreadsheetId, 'Pontos!A1:M1');

    if (!currentRows.length) {
        await writeRange(spreadsheetId, 'Pontos!A1:M1', headers);
    }
}

function getWeekday(dateString) {
    const date = new Date(`${dateString}T12:00:00-03:00`);

    return date.toLocaleDateString('pt-BR', {
        weekday: 'long',
        timeZone: 'America/Sao_Paulo'
    });
}