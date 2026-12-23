/**
 * reports.js
 * Lógica e renderização dos relatórios.
 */
import { readRange } from './sheets.js';
import { calculateDaily, formatDuration } from './core.js';
import { renderApp } from './ui.js';

export async function renderReports(spreadsheetId) {
    const appContainer = document.getElementById('app');
    appContainer.innerHTML = `
        <div class="card">
            <button id="btn-back" class="btn btn-outline" style="margin-bottom: 15px; padding: 5px 10px;">← Voltar ao Ponto</button>
            <h2>Relatório do Mês</h2>
            <button onclick="window.print()" class="btn btn-outline" style="float: right; padding: 5px 10px;">🖨️ Imprimir / PDF</button>
            <div id="report-content">Carregando dados...</div>
        </div>
    `;

    document.getElementById('btn-back').onclick = renderApp;

    try {
        const rows = await readRange(spreadsheetId, 'Pontos!A2:E');

        if (!rows || rows.length === 0) {
            document.getElementById('report-content').innerHTML = '<p>Nenhum registro encontrado para este mês.</p>';
            return;
        }

        let totalSaldo = 0;

        let html = `
            <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>Data</th>
                        <th>Entrada</th>
                        <th>Saída</th>
                        <th>Trabalhado</th>
                        <th>Saldo</th>
                    </tr>
                </thead>
                <tbody>
        `;

        rows.forEach(row => {
            const [data, entrada, idaAlmoco, voltaAlmoco, saida] = row;
            const stats = calculateDaily({ entrada, saida }, { jornada: 504, almoco: 60 });

            totalSaldo += stats.saldo;

            html += `
                <tr>
                    <td>${data}</td>
                    <td>${entrada || '-'}</td>
                    <td>${saida || '-'}</td>
                    <td>${formatDuration(stats.trabalhado)}</td>
                    <td style="color: ${stats.saldo >= 0 ? 'var(--success-color)' : 'var(--accent-color)'}">
                        ${formatDuration(stats.saldo)}
                    </td>
                </tr>
            `;
        });

        html += `
                </tbody>
            </table>
            </div>
            <div style="margin-top: 20px; font-weight: bold; text-align: right;">
                Saldo Acumulado: <span style="color: ${totalSaldo >= 0 ? 'var(--success-color)' : 'var(--accent-color)'}">${formatDuration(totalSaldo)}</span>
            </div>
        `;

        document.getElementById('report-content').innerHTML = html;

    } catch (err) {
        document.getElementById('report-content').innerText = 'Erro ao carregar relatórios: ' + err.message;
    }
}
