/**
 * ui.js
 * Manipulação da interface principal.
 */
import { getOrCreateMonthlySheet } from './drive.js';
import { appendPoint } from './sheets.js';
import { renderReports } from './reports.js';

export function renderApp() {
    const appContainer = document.getElementById('app');
    appContainer.innerHTML = `
        <div class="card">
            <h2>${new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
            <div id="status" class="status-badge">Carregando planilha...</div>

            <div class="buttons">
                <button class="btn btn-primary" data-action="Entrada">Entrada</button>
                <button class="btn btn-outline" data-action="Ida para o almoço">Ida Almoço</button>
                <button class="btn btn-outline" data-action="Volta do almoço">Volta Almoço</button>
                <button class="btn btn-primary" data-action="Saída">Saída</button>
                <button id="btn-relatorio" class="btn btn-outline">Ver Relatórios</button>
            </div>

            <div id="feedback"></div>
        </div>
    `;

    document.getElementById('btn-relatorio').onclick = () => renderReports(window.spreadsheetId);

    const now = new Date();
    const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    getOrCreateMonthlySheet(yearMonth)
        .then(id => {
            window.spreadsheetId = id;
            const statusEl = document.getElementById('status');
            statusEl.innerText = 'Pronto para registrar';
            statusEl.style.backgroundColor = 'var(--success-color)';
            statusEl.style.color = 'white';
        })
        .catch(err => {
            const statusEl = document.getElementById('status');
            statusEl.innerText = 'Erro: ' + err.message;
            statusEl.style.backgroundColor = 'var(--accent-color)';
            statusEl.style.color = 'white';
        });

    appContainer.onclick = async (e) => {
        if (e.target.dataset.action) {
            await handleAction(e.target.dataset.action);
        }
    };
}

async function handleAction(action) {
    const feedback = document.getElementById('feedback');
    const now = new Date();
    const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const isoStr = now.toISOString();

    feedback.innerHTML = `<em>Registrando ${action}...</em>`;
    feedback.style.color = 'var(--text-color)';

    try {
        await appendPoint(window.spreadsheetId, [
            now.toLocaleDateString('pt-BR'),
            action === 'Entrada' ? timeStr : '',
            action === 'Ida para o almoço' ? timeStr : '',
            action === 'Volta do almoço' ? timeStr : '',
            action === 'Saída' ? timeStr : '',
            isoStr
        ]);
        feedback.innerText = `✅ ${action} registrado às ${timeStr}`;
        feedback.style.color = 'var(--success-color)';
    } catch (err) {
        feedback.innerHTML = `❌ Erro: ${err.message}. <br><button id="retry" class="btn btn-danger" style="margin-top:10px; padding: 5px 10px; font-size:14px;">Tentar Novamente</button>`;
        document.getElementById('retry').onclick = () => handleAction(action);
    }
}
