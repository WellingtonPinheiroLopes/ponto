import { getOrCreateMonthlySheet } from './drive.js';
import {
    getMonthData,
    savePoint
} from './sheets.js';

import { renderReports } from './reports.js';

let clockInterval = null;
let currentTimes = {};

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
        clockInterval = null;
    }

    // A planilha anterior pertence à sessão encerrada; será recarregada.
    window.spreadsheetId = null;

    const template = document.getElementById('app-template');

    currentTimes = {};

    if (template) {
        app.replaceChildren(template.content.cloneNode(true));
    }

    const greeting = document.getElementById('greeting-text');

    if (greeting) {
        greeting.textContent = getGreeting();
    }

    updateDateAndClock();

    clockInterval = setInterval(updateDateAndClock, 1000);

    document.getElementById('btn-relatorio-banner').addEventListener(
        'click',
        async () => {
            if (!window.spreadsheetId) {
                showFeedback(
                    'A planilha ainda está carregando. Aguarde um instante.',
                    'error'
                );
                return;
            }

            if (clockInterval) {
                clearInterval(clockInterval);
                clockInterval = null;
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

        setStatus('ready', 'Pronto para registrar');

        await loadTodayStatus(spreadsheetId);
    } catch (error) {
        setStatus('error', error.message);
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

    currentTimes = times;

    updateTimeline(times);
    updatePrimaryAction(times);
    updateStats(times);
}

async function handleAction(action) {
    if (!ACTIONS.includes(action)) {
        return;
    }

    if (!window.spreadsheetId) {
        showFeedback(
            'A planilha ainda está carregando. Aguarde um instante.',
            'error'
        );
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

    showFeedback(`Salvando ${action} às ${time}…`, 'loading');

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

        if (!item || !timeElement) {
            return;
        }

        const value = times[action];

        item.classList.toggle('filled', Boolean(value));
        timeElement.textContent = value || '--:--';
    });
}

function updatePrimaryAction(times) {
    const section = document.getElementById('main-action-section');
    const button = document.getElementById('btn-primary-action');

    // Próxima batida: a primeira ainda não registrada, respeitando a ordem.
    const nextAction = ACTIONS.find(action => !times[action]);

    if (!nextAction) {
        section.style.display = 'none';
        return;
    }

    section.style.display = 'block';
    button.disabled = false;
    button.textContent = `Registrar ${nextAction}`;
    button.onclick = () => handleAction(nextAction);

    document.querySelectorAll('[data-action]').forEach(item => {
        item.classList.toggle(
            'active',
            item.dataset.action === nextAction
        );
    });
}

function updateStats(times) {
    const elapsedElement = document.getElementById('stat-elapsed');
    const lunchElement = document.getElementById('stat-lunch');

    const entrada = timeToMinutes(times.Entrada);
    const saida = timeToMinutes(times.Saída);
    const idaAlmoco = timeToMinutes(times['Ida para o almoço']);
    const voltaAlmoco = timeToMinutes(times['Volta do almoço']);

    if (elapsedElement) {
        if (entrada === null) {
            elapsedElement.textContent = '--';
        } else {
            const end = saida ?? nowInMinutes();
            let total = end - entrada;

            if (total < 0) {
                total += 24 * 60; // expediente que cruza a meia-noite
            }

            elapsedElement.textContent = formatMinutes(total);
        }
    }

    if (lunchElement) {
        if (idaAlmoco === null) {
            lunchElement.textContent = '--';
        } else if (voltaAlmoco === null) {
            lunchElement.textContent = 'Em andamento…';
        } else {
            let total = voltaAlmoco - idaAlmoco;

            if (total < 0) {
                total += 24 * 60;
            }

            lunchElement.textContent = formatMinutes(total);
        }
    }
}

function updateDateAndClock() {
    const now = new Date();

    const dateElement = document.getElementById('date-display');
    const clockElement = document.getElementById('live-clock');

    if (dateElement) {
        const dateText = now.toLocaleDateString('pt-BR', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });

        // Só a primeira letra em maiúscula: "Quarta-feira, 23 de dezembro de 2026".
        dateElement.textContent =
            dateText.charAt(0).toUpperCase() + dateText.slice(1);
    }

    if (clockElement) {
        clockElement.textContent = now.toLocaleTimeString('pt-BR');
    }

    // Mantém o "No trabalho" andando enquanto o dia está aberto.
    if (currentTimes.Entrada && !currentTimes.Saída) {
        updateStats(currentTimes);
    }
}

function setStatus(kind, message) {
    const status = document.getElementById('status');

    if (!status) {
        return;
    }

    status.className = `status-badge status-${kind}`;
    status.innerHTML = `
        <span class="status-dot" aria-hidden="true"></span>
        <span>${escapeHtml(message)}</span>
    `;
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

function nowInMinutes() {
    const now = new Date();

    return now.getHours() * 60 + now.getMinutes();
}

function timeToMinutes(value) {
    const match = /^(\d{1,2}):([0-5]\d)$/.exec(String(value || '').trim());

    if (!match) {
        return null;
    }

    return Number(match[1]) * 60 + Number(match[2]);
}

function formatMinutes(totalMinutes) {
    const absolute = Math.abs(Math.trunc(totalMinutes));
    const hours = Math.floor(absolute / 60);
    const minutes = absolute % 60;

    return `${hours}h ${String(minutes).padStart(2, '0')}m`;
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

    const icon = type === 'success' ? '✓' : type === 'error' ? '!' : '…';

    element.innerHTML = `
        <div class="toast toast-${type}" role="${type === 'error' ? 'alert' : 'status'}">
            <span class="toast-icon" aria-hidden="true">${icon}</span>
            <span>${escapeHtml(message)}</span>
        </div>
    `;
}

function escapeHtml(value) {
    return String(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}
