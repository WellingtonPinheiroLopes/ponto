import { getOrCreateMonthlySheet } from './drive.js';
import {
    getMonthData,
    savePoint
} from './sheets.js';

import { renderReports } from './reports.js';

let clockInterval = null;

const ACTIONS = [
    'Entrada',
    'Ida para o almoço',
    'Volta do almoço',
    'Saída'
];

export function renderApp() {
    const app = document.getElementById('app');

    if (clockInterval) {
        clearInterval(clockInterval);
    }

    app.innerHTML = `
        <div class="welcome-header">
            <span class="greeting-text">${getGreeting()}</span>
            <div class="date-display" id="date-display"></div>
        </div>

        <div class="hero-card">
            <div class="clock-container">
                <div id="live-clock" class="live-clock">--:--:--</div>

                <div id="status" class="status-badge status-loading">
                    <span class="status-dot"></span>
                    <span>Conectando ao Google Sheets...</span>
                </div>
            </div>

            <div id="main-action-section" class="main-action-section">
                <button id="btn-primary-action" class="btn-punch-main" type="button">
                    Carregando...
                </button>
            </div>

            <div class="actions-grid">
                ${ACTIONS.map(action => `
                    <button
                        class="btn-action"
                        type="button"
                        data-action="${escapeHtml(action)}">
                        <span>${escapeHtml(action)}</span>
                    </button>
                `).join('')}
            </div>

            <div class="section-title">
                <span>Linha do tempo de hoje</span>
            </div>

            <div id="today-timeline" class="timeline">
                ${ACTIONS.map(action => `
                    <div
                        class="timeline-item"
                        data-type="${escapeHtml(action)}">
                        <div class="timeline-label">
                            <span>${escapeHtml(action)}</span>
                        </div>
                        <span
                            id="${getTimeElementId(action)}"
                            class="timeline-time">--:--</span>
                    </div>
                `).join('')}
            </div>
        </div>

        <a href="#" id="btn-relatorio-banner" class="reports-banner">
            <div class="reports-banner-content">
                <div>
                    <div style="font-weight:700;">
                        Relatórios e resumo mensal
                    </div>
                    <div style="font-size:.8125rem;color:var(--text-secondary);">
                        Consulte suas horas e seu saldo
                    </div>
                </div>
            </div>
            <span aria-hidden="true">→</span>
        </a>

        <div id="feedback"></div>
    `;

    updateDateAndClock();

    clockInterval = setInterval(updateDateAndClock, 1000);

    document.getElementById('btn-relatorio-banner').addEventListener(
        'click',
        async event => {
            event.preventDefault();

            if (!window.spreadsheetId) {
                showFeedback(
                    'A planilha ainda está carregando.',
                    'error'
                );
                return;
            }

            await renderReports(window.spreadsheetId);
        }
    );

    app.addEventListener('click', async event => {
        const button = event.target.closest('[data-action]');

        if (!button) {
            return;
        }

        await handleAction(button.dataset.action);
    });

    initializeSpreadsheet();
}

async function initializeSpreadsheet() {
    const status = document.getElementById('status');
    const now = new Date();

    const yearMonth = `${now.getFullYear()}-${String(
        now.getMonth() + 1
    ).padStart(2, '0')}`;

    try {
        const spreadsheetId = await getOrCreateMonthlySheet(yearMonth);

        window.spreadsheetId = spreadsheetId;

        status.className = 'status-badge status-ready';
        status.innerHTML = `
            <span class="status-dot"></span>
            <span>Pronto para registrar</span>
        `;

        await loadTodayStatus(spreadsheetId);
    } catch (error) {
        status.className = 'status-badge status-error';
        status.innerHTML = `
            <span class="status-dot"></span>
            <span>${escapeHtml(error.message)}</span>
        `;
    }
}

async function loadTodayStatus(spreadsheetId) {
    const rows = await getMonthData(spreadsheetId);
    const today = getLocalDateString();

    const row = rows
        .slice(1)
        .find(item => item[0] === today);

    const times = {
        Entrada: row?.[2] || '',
        'Ida para o almoço': row?.[3] || '',
        'Volta do almoço': row?.[4] || '',
        Saída: row?.[5] || ''
    };

    updateTimeline(times);
    updatePrimaryAction(times);
}

async function handleAction(action) {
    if (!ACTIONS.includes(action)) {
        return;
    }

    const button = document.querySelector(
        `[data-action="${CSS.escape(action)}"]`
    );

    if (button) {
        button.disabled = true;
    }

    const now = new Date();
    const date = getLocalDateString();
    const time = getLocalTimeString();
    const timestamp = now.toISOString();

    showFeedback(
        `Salvando ${action} registrada às ${time}...`,
        'loading'
    );

    try {
        await savePoint(
            window.spreadsheetId,
            date,
            action,
            time,
            timestamp
        );

        showFeedback(
            `${action} registrada com sucesso às ${time}.`,
            'success'
        );

        await loadTodayStatus(window.spreadsheetId);
    } catch (error) {
        showFeedback(error.message, 'error');
    } finally {
        if (button) {
            button.disabled = false;
        }
    }
}

function updateTimeline(times) {
    ACTIONS.forEach(action => {
        const item = document.querySelector(
            `.timeline-item[data-type="${CSS.escape(action)}"]`
        );

        const timeElement = document.getElementById(
            getTimeElementId(action)
        );

        const value = times[action];

        if (value) {
            item.classList.add('filled');
            timeElement.textContent = value;
        } else {
            item.classList.remove('filled');
            timeElement.textContent = '--:--';
        }
    });
}

function updatePrimaryAction(times) {
    const section = document.getElementById('main-action-section');
    const button = document.getElementById('btn-primary-action');

    const nextAction = ACTIONS.find(action => !times[action]);

    if (!nextAction) {
        section.style.display = 'none';
        return;
    }

    section.style.display = 'block';
    button.textContent = `Registrar ${nextAction}`;
    button.onclick = () => handleAction(nextAction);

    document.querySelectorAll('[data-action]').forEach(item => {
        item.classList.toggle(
            'active',
            item.dataset.action === nextAction
        );
    });
}

function updateDateAndClock() {
    const now = new Date();

    const dateElement = document.getElementById('date-display');
    const clockElement = document.getElementById('live-clock');

    if (dateElement) {
        dateElement.textContent = now.toLocaleDateString('pt-BR', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });
    }

    if (clockElement) {
        clockElement.textContent = now.toLocaleTimeString('pt-BR');
    }
}

function getGreeting() {
    const hour = new Date().getHours();

    if (hour >= 5 && hour < 12) {
        return 'Bom dia';
    }

    if (hour >= 12 && hour < 18) {
        return 'Boa tarde';
    }

    return 'Boa noite';
}

function getLocalDateString() {
    const now = new Date();

    return [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0')
    ].join('-');
}

function getLocalTimeString() {
    return new Date().toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    });
}

function getTimeElementId(action) {
    const ids = {
        Entrada: 'time-entrada',
        'Ida para o almoço': 'time-ida-almoco',
        'Volta do almoço': 'time-volta-almoco',
        Saída: 'time-saida'
    };

    return ids[action];
}

function showFeedback(message, type) {
    const element = document.getElementById('feedback');

    if (!element) {
        return;
    }

    element.innerHTML = `
        <div class="toast toast-${type === 'error' ? 'error' : 'success'}">
            ${escapeHtml(message)}
        </div>
    `;
}

function escapeHtml(value) {
    return String(value)
        .replaceAll('&', '&')
        .replaceAll('<', '<')
        .replaceAll('>', '>')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}