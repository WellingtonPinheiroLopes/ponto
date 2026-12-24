import { getOrCreateMonthlySheet } from './drive.js';
import {
    getMonthData,
    savePoint,
    updatePoint,
    deletePoint
} from './sheets.js';
import { calculateElapsed, validatePunchTimes } from './core.js';

import { renderReports } from './reports.js';

let clockInterval = null;
let currentTimes = {};
let pendingMutation = null;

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
        const editButton = event.target.closest('[data-edit-point]');
        const deleteButton = event.target.closest('[data-delete-point]');
        const retryButton = event.target.closest('[data-retry-mutation]');
        const actionButton = event.target.closest('[data-action]');

        if (editButton) openEditForm(editButton.dataset.editPoint);
        else if (deleteButton) await handleDelete(deleteButton.dataset.deletePoint);
        else if (retryButton) await retryPendingMutation();
        else if (actionButton) await handleAction(actionButton.dataset.action);
    });

    app.addEventListener('submit', async event => {
        if (event.target.id !== 'edit-point-form') return;
        event.preventDefault();
        await handleEdit(event.target.dataset.action, new FormData(event.target).get('time'));
    });

    app.addEventListener('click', event => {
        if (event.target.matches('[data-cancel-edit]')) closeEditForm();
    });
    app.addEventListener('keydown', event => {
        if (event.key === 'Escape' && document.getElementById('edit-point-form')) closeEditForm();
    });

    app.insertAdjacentHTML('beforeend', '<div id="edit-point-host"></div>');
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

export function renderTimelineControls(action, value) {
    if (!ACTIONS.includes(action) || !value) return '';
    return `<button type="button" class="btn-punch-edit" data-edit-point="${escapeHtml(action)}" aria-label="Editar ${escapeHtml(action)} das ${escapeHtml(value)}">Editar</button><button type="button" class="btn-punch-delete" data-delete-point="${escapeHtml(action)}" aria-label="Excluir ${escapeHtml(action)} das ${escapeHtml(value)}">Excluir</button>`;
}

function updateTimeline(times) {
    const actionSuffix = {
        Entrada: 'entrada',
        'Ida para o almoço': 'ida-almoco',
        'Volta do almoço': 'volta-almoco',
        Saída: 'saida'
    };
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
        const controls = document.getElementById(`controls-${actionSuffix[action]}`);
        if (controls) {
            controls.replaceChildren();
            controls.innerHTML = renderTimelineControls(action, value);
        }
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
    const stats = calculateElapsed(times, nowInMinutes());

    if (elapsedElement) {
        elapsedElement.textContent = times.Entrada ? formatMinutes(stats.trabalhado) : '--';
    }
    if (lunchElement) {
        lunchElement.textContent = stats.intervaloAlmoco === null
            ? (times['Ida para o almoço'] ? 'Em andamento…' : '--')
            : formatMinutes(stats.intervaloAlmoco);
    }
}

function openEditForm(action) {
    const value = currentTimes[action];
    const host = document.getElementById('edit-point-host');
    if (!value || !host) return;
    host.innerHTML = `<form id="edit-point-form" class="edit-point-form" data-action="${escapeHtml(action)}" aria-label="Editar ${escapeHtml(action)}"><label for="edit-time">Novo horário para ${escapeHtml(action)}</label><input id="edit-time" name="time" type="time" required value="${escapeHtml(value)}"><div class="edit-point-actions"><button type="submit" class="btn-punch-edit">Salvar</button><button type="button" class="btn-punch-delete" data-cancel-edit>Cancelar</button></div></form>`;
    document.getElementById('edit-time').focus();
}

function closeEditForm() {
    document.getElementById('edit-point-host')?.replaceChildren();
}

async function handleEdit(action, time) {
    if (!ACTIONS.includes(action) || !window.spreadsheetId) return;
    const candidate = { ...currentTimes, [action]: time };
    const validation = validatePunchTimes(candidate, nowInMinutes());
    if (!validation.valid) {
        showFeedback(validation.error, 'error');
        return;
    }
    await runMutation({ type: 'edit', action, time });
}

async function handleDelete(action) {
    if (!ACTIONS.includes(action) || !window.spreadsheetId) return;
    if (!window.confirm('Tem certeza que deseja excluir este ponto?')) return;
    await runMutation({ type: 'delete', action });
}

async function retryPendingMutation() {
    if (!pendingMutation || !window.spreadsheetId) return;
    await runMutation(pendingMutation);
}

async function runMutation(mutation) {
    if (!window.spreadsheetId) return;
    pendingMutation = mutation;
    const buttons = document.querySelectorAll('.timeline-controls button, #edit-point-form button, [data-retry-mutation]');
    buttons.forEach(button => { button.disabled = true; });
    showFeedback(mutation.type === 'edit' ? `Salvando ${mutation.action}…` : `Excluindo ${mutation.action}…`, 'loading');

    try {
        const date = getLocalDateString();
        if (mutation.type === 'edit') {
            await updatePoint(window.spreadsheetId, date, mutation.action, mutation.time);
        } else {
            await deletePoint(window.spreadsheetId, date, mutation.action);
        }
        pendingMutation = null;
        closeEditForm();
        showFeedback('Alteração salva com sucesso.', 'success');
        await loadTodayStatus(window.spreadsheetId);
    } catch (error) {
        showFeedback(`${error.message} A alteração não foi confirmada.`, 'error');
        const feedback = document.getElementById('feedback');
        if (feedback) {
            feedback.insertAdjacentHTML('beforeend', '<button type="button" class="btn-punch-edit" data-retry-mutation>Tentar novamente</button>');
        }
    } finally {
        document.querySelectorAll('.timeline-controls button, #edit-point-form button').forEach(button => { button.disabled = false; });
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
