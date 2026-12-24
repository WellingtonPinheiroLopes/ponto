/**
 * Camada única de acesso aos dias de ponto.
 * A interface conversa apenas com listDays(), getDay(date) e saveDay(date, records);
 * trocar o backend exige alterar somente este arquivo.
 */
import { getMonthData, writeRange } from './sheets.js';
import { getOrCreateMonthlySheet, findMonthlySheet } from './drive.js';
import {
    getDateInSaoPaulo,
    normalizeSheetDate,
    normalizeSheetTime
} from './core.js';

const ACTIONS = [
    'Entrada',
    'Ida para o almoço',
    'Volta do almoço',
    'Saída'
];

const TIME_COLUMNS = [2, 3, 4, 5];

let activeSpreadsheetId = null;

export function setActiveSpreadsheetId(spreadsheetId) {
    activeSpreadsheetId = spreadsheetId || null;
}

function isCurrentMonth(date) {
    return date.slice(0, 7) === getDateInSaoPaulo().slice(0, 7);
}

async function resolveExistingSpreadsheetId(date) {
    const month = date.slice(0, 7);

    if (isCurrentMonth(date) && activeSpreadsheetId) {
        return activeSpreadsheetId;
    }

    return findMonthlySheet(month);
}

async function resolveOrCreateSpreadsheetId(date) {
    const existing = await resolveExistingSpreadsheetId(date);
    if (existing) return existing;

    return getOrCreateMonthlySheet(date.slice(0, 7));
}

function emptyRecord(date) {
    return {
        date,
        Entrada: '',
        'Ida para o almoço': '',
        'Volta do almoço': '',
        Saída: ''
    };
}

function rowToRecord(date, row = []) {
    const record = emptyRecord(date);

    ACTIONS.forEach((action, index) => {
        const normalized = normalizeSheetTime(row[TIME_COLUMNS[index]]);
        record[action] = normalized || '';
    });

    return record;
}

function normalizeDateOrThrow(date) {
    const normalized = normalizeSheetDate(date);
    if (!normalized) {
        throw new Error('Data inválida.');
    }
    return normalized;
}

function normalizeRecordsOrThrow(records = {}) {
    const normalized = {};

    ACTIONS.forEach(action => {
        const raw = records[action] ?? '';
        if (raw === '') {
            normalized[action] = '';
            return;
        }

        const time = normalizeSheetTime(raw);
        if (time === null) {
            throw new Error(
                `Horário inválido para ${action}. Use o formato HH:MM.`
            );
        }
        normalized[action] = time;
    });

    return normalized;
}

function getWeekday(dateString) {
    const date = new Date(`${dateString}T12:00:00-03:00`);

    return date.toLocaleDateString('pt-BR', {
        weekday: 'long',
        timeZone: 'America/Sao_Paulo'
    });
}

export async function listDays() {
    const today = getDateInSaoPaulo();
    const spreadsheetId = await resolveOrCreateSpreadsheetId(today);
    const rows = await getMonthData(spreadsheetId);
    const days = new Set();

    rows.slice(1).forEach(row => {
        const date = normalizeSheetDate(row?.[0]);
        if (!date || date >= today) return;

        const hasTime = TIME_COLUMNS.some(column => {
            const value = row?.[column];
            return normalizeSheetTime(value) !== '' || String(value ?? '').trim() !== '';
        });

        if (hasTime) days.add(date);
    });

    return [...days].sort((a, b) => b.localeCompare(a));
}

export async function getDay(date) {
    const normalizedDate = normalizeDateOrThrow(date);
    const spreadsheetId = await resolveExistingSpreadsheetId(normalizedDate);

    if (!spreadsheetId) {
        return emptyRecord(normalizedDate);
    }

    const rows = await getMonthData(spreadsheetId);
    const matches = rows.slice(1).filter(
        row => normalizeSheetDate(row?.[0]) === normalizedDate
    );

    if (matches.length > 1) {
        throw new Error(
            'Há mais de uma linha para este dia na planilha. A operação foi cancelada para proteger os dados.'
        );
    }

    if (matches.length === 0) {
        return emptyRecord(normalizedDate);
    }

    return rowToRecord(normalizedDate, matches[0]);
}

export async function saveDay(date, records = {}) {
    const normalizedDate = normalizeDateOrThrow(date);
    const normalizedRecords = normalizeRecordsOrThrow(records);
    const spreadsheetId = await resolveOrCreateSpreadsheetId(normalizedDate);
    const rows = await getMonthData(spreadsheetId);

    const matches = rows
        .slice(1)
        .map((row, index) => ({ row, sheetRowNumber: index + 2 }))
        .filter(item => normalizeSheetDate(item.row?.[0]) === normalizedDate);

    if (matches.length > 1) {
        throw new Error(
            'Há mais de uma linha para este dia na planilha. A operação foi cancelada para proteger os dados.'
        );
    }

    const values = ACTIONS.map(action => normalizedRecords[action]);
    const timestamp = new Date().toISOString();

    if (matches.length === 1) {
        const { row, sheetRowNumber } = matches[0];
        const updatedRow = Array.from({ length: 13 }, (_, index) => row?.[index] ?? '');
        values.forEach((value, index) => {
            updatedRow[2 + index] = value;
        });
        updatedRow[12] = timestamp;

        await writeRange(
            spreadsheetId,
            `Pontos!C${sheetRowNumber}:M${sheetRowNumber}`,
            [updatedRow.slice(2, 13)],
            'RAW'
        );
    } else {
        const sheetRowNumber = Math.max(rows.length + 1, 2);
        const fullRow = [
            normalizedDate,
            getWeekday(normalizedDate),
            ...values,
            '',
            '',
            '',
            '',
            '',
            '',
            timestamp
        ];

        await writeRange(
            spreadsheetId,
            `Pontos!A${sheetRowNumber}:M${sheetRowNumber}`,
            [fullRow],
            'RAW'
        );
    }

    return {
        date: normalizedDate,
        Entrada: normalizedValues(values, 0),
        'Ida para o almoço': normalizedValues(values, 1),
        'Volta do almoço': normalizedValues(values, 2),
        Saída: normalizedValues(values, 3)
    };
}

function normalizedValues(values, index) {
    return values[index] || '';
}
