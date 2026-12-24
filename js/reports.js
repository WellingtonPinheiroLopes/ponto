/**
 * reports.js
 * Lógica e renderização dos relatórios.
 */
import { readRange } from './sheets.js';
import {
    calculateDaily,
    formatDuration,
    getEffectiveConfig,
    isWorkDay
} from './core.js';
import { renderApp } from './ui.js';
import { mapPointRow } from './report-mapping.js';

const DEFAULT_CONFIG = { jornada: 504, almoco: 60 };

export async function renderReports(spreadsheetId) {
    const appContainer = document.getElementById('app');

    appContainer.innerHTML = `
        <div class="reports-container">
            <div class="reports-header">
                <button id="btn-back" class="btn-back" type="button">
                    <span aria-hidden="true">←</span> Voltar ao ponto
                </button>
                <button id="btn-print" class="btn-back" type="button">
                    <span aria-hidden="true">🖨️</span> Imprimir / PDF
                </button>
            </div>

            <div class="card">
                <h2 class="reports-title">Relatório do mês</h2>
                <div id="report-content" class="report-content" role="status">
                    <div class="report-loading">
                        <span class="spinner" aria-hidden="true"></span>
                        Carregando dados da planilha…
                    </div>
                </div>
            </div>
        </div>
    `;

    document.getElementById('btn-back').addEventListener('click', renderApp);
    document.getElementById('btn-print').addEventListener('click', () => window.print());

    try {
        const rows = await readRange(spreadsheetId, 'Pontos!A2:F');

        if (!rows || rows.length === 0) {
            document.getElementById('report-content').innerHTML =
                '<p>Nenhum registro encontrado para este mês.</p>';
            return;
        }

        const config = await loadEffectiveConfig(spreadsheetId);
        const feriados = await loadHolidays(spreadsheetId);

        const records = rows
            .map(row => {
                const record = mapPointRow(row);
                const { data, entrada, idaAlmoco, voltaAlmoco, saida } = record;

                if (!data) {
                    return null;
                }

                const stats = calculateDaily({ entrada: entrada || null, saida: saida || null }, config);

                return { data, entrada, idaAlmoco, voltaAlmoco, saida, ...stats };
            })
            .filter(Boolean)
            .sort((a, b) => a.data.localeCompare(b.data));

        renderReportContent(records, config, feriados);
    } catch (err) {
        document.getElementById('report-content').innerHTML = `
            <div class="toast toast-error" role="alert">
                ${escapeHtml('Erro ao carregar relatórios: ' + err.message)}
            </div>
        `;
    }
}

async function loadEffectiveConfig(spreadsheetId) {
    try {
        const rows = await readRange(spreadsheetId, 'Config!A2:D');

        const history = rows
            .map(([dataEfetiva, jornada, almoco]) => ({
                dataEfetiva,
                jornada: Number(jornada),
                almoco: Number(almoco)
            }))
            .filter(item => item.dataEfetiva);

        return getEffectiveConfig(new Date().toISOString().slice(0, 10), history) || DEFAULT_CONFIG;
    } catch {
        return DEFAULT_CONFIG;
    }
}

async function loadHolidays(spreadsheetId) {
    try {
        const rows = await readRange(spreadsheetId, 'Config!F2:F');

        return rows.map(row => row[0]).filter(Boolean);
    } catch {
        return [];
    }
}

function renderReportContent(records, config, feriados) {
    const today = new Date().toISOString().slice(0, 10);

    let totalSaldo = 0;
    let totalTrabalhado = 0;
    let completos = 0;
    let incompletos = 0;
    const diasComRegistro = new Set();

    const rowsHtml = records
        .map(record => {
            const { data, entrada, idaAlmoco, saida, trabalhado, saldo, situacao } = record;

            diasComRegistro.add(data);
            totalSaldo += saldo;
            totalTrabalhado += Math.max(trabalhado, 0);

            if (situacao === 'OK') {
                completos += 1;
            } else if (situacao === 'Incompleto') {
                incompletos += 1;
            }

            const saldoClass = saldo >= 0 ? 'positive' : 'negative';

            return `
                <tr class="report-row">
                    <td data-label="Data">${escapeHtml(data)}</td>
                    <td data-label="Entrada">${escapeHtml(entrada || '—')}</td>
                    <td data-label="Saída">${escapeHtml(saida || '—')}</td>
                    <td data-label="Almoço" class="optional-cell">${escapeHtml(idaAlmoco || '—')}</td>
                    <td data-label="Trabalhado">${escapeHtml(formatDuration(trabalhado))}</td>
                    <td data-label="Saldo" class="${saldoClass}">${escapeHtml(formatDuration(saldo))}</td>
                    <td data-label="Situação"><span class="situacao situacao-${situacaoKey(situacao)}">${escapeHtml(situacao)}</span></td>
                </tr>
            `;
        })
        .join('');

    // Faltas derivadas do calendário: dias úteis passados, sem registro.
    const faltas = records.filter(record =>
        isWorkDay(record.data, feriados) &&
        record.data < today &&
        !record.entrada
    ).length;

    const summary = `
        <div class="report-summary">
            <div class="summary-item">
                <span class="summary-label">Trabalhado</span>
                <span class="summary-value">${escapeHtml(formatDuration(totalTrabalhado))}</span>
            </div>
            <div class="summary-item">
                <span class="summary-label">Saldo acumulado</span>
                <span class="summary-value ${totalSaldo >= 0 ? 'positive' : 'negative'}">${escapeHtml(formatDuration(totalSaldo))}</span>
            </div>
            <div class="summary-item">
                <span class="summary-label">Dias completos</span>
                <span class="summary-value">${completos}</span>
            </div>
            <div class="summary-item">
                <span class="summary-label">Incompletos</span>
                <span class="summary-value">${incompletos}</span>
            </div>
            <div class="summary-item">
                <span class="summary-label">Faltas</span>
                <span class="summary-value ${faltas > 0 ? 'negative' : ''}">${faltas}</span>
            </div>
            <div class="summary-item">
                <span class="summary-label">Jornada / almoço</span>
                <span class="summary-value">${escapeHtml(formatDuration(config.jornada))} / ${escapeHtml(formatDuration(config.almoco))}</span>
            </div>
        </div>
    `;

    const table = `
        <div class="table-container">
            <table class="report-table">
                <thead>
                    <tr>
                        <th scope="col">Data</th>
                        <th scope="col">Entrada</th>
                        <th scope="col">Saída</th>
                        <th scope="col" class="optional-cell">Almoço</th>
                        <th scope="col">Trabalhado</th>
                        <th scope="col">Saldo</th>
                        <th scope="col">Situação</th>
                    </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
            </table>
        </div>
    `;

    document.getElementById('report-content').innerHTML = summary + table + `
        <div class="report-actions no-print">
            <button id="btn-export-csv" class="btn-back" type="button">Exportar CSV</button>
        </div>
    `;

    document.getElementById('btn-export-csv').addEventListener('click', () => {
        exportCsv(records);
    });

    // Guarda os dados para a exportação, sem serializar em atributos HTML.
    function exportCsv(items) {
        const header = ['Data', 'Entrada', 'Ida almoço', 'Volta almoço', 'Saída', 'Trabalhado (min)', 'Saldo (min)', 'Situação'];

        const lines = items.map(item => [
            item.data,
            item.entrada || '',
            item.idaAlmoco || '',
            '',
            item.saida || '',
            item.trabalhado,
            item.saldo,
            item.situacao
        ]);

        const csv = [header, ...lines]
            .map(line => line.map(csvCell).join(';'))
            .join('\r\n');

        const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = `controle-ponto-${items[0]?.data?.slice(0, 7) || 'mes'}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    }
}

function situacaoKey(situacao) {
    if (situacao === 'OK') {
        return 'ok';
    }

    if (situacao === 'Falta') {
        return 'falta';
    }

    if (situacao === 'Incompleto') {
        return 'incompleto';
    }

    return 'erro';
}

function csvCell(value) {
    const text = String(value ?? '');

    return /[";\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function escapeHtml(value) {
    return String(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}
