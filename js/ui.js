import { getOrCreateMonthlySheet } from './drive.js';
import {
    getDateInSaoPaulo,
    getTimeInSaoPaulo,
    timeToMinutes,
    formatDateBR,
    getPunchOrderWarning
} from './core.js';
import {
    setActiveSpreadsheetId,
    listDays,
    getDay,
    saveDay
} from './ponto-store.js';
import { calculateElapsed } from './core.js';
import { renderReports } from './reports.js';
import { mountEditPointsScreen } from './edit-points.js';

let clockInterval = null;
let currentTimes = {};
let selectedDate = null;
let editingAction = null;
let pendingSave = null;
let isSaving = false;

const ACTIONS = [
    'Entrada',
    'Ida para o almoço',
    'Volta do almoço',
    'Saída'
];

const ACTION_SUFFIX = {
    Entrada: 'entrada',
    'Ida para o almoço': 'ida-almoco',
    'Volta do almoço': 'volta-almoco',
    Saída: 'saida'
};

const TIME_ELEMENT_IDS = {
    Entrada: 'time-entrada',
    'Ida para o almoço': 'time-ida-almoco',
    'Volta do almoço': 'time-volta-almoco',
    Saída: 'time-saida'
};

export function renderApp() {
    const app = document.getElementById('app');

    if (clockInterval) {
        clearInterval(clockInterval);
        clockInterval = null;
    }

    // A planilha anterior pertence à sessão encerrada; será recarregada.
    window.spreadsheetId = null;
    setActiveSpreadsheetId(null);

    const template = document.getElementById('app-template');

    currentTimes = {};
    selectedDate = null;
    editingAction = null;
    pendingSave = null;
    isSaving = false;

    if (template) {
        app.replaceChildren(template.content.cloneNode(true));
    }

    const greeting = document.getElementById('greeting-text');

    if (greeting) {
        greeting.textContent = getGreeting();
    }

    updateDateAndClock();

    clockInterval = setInterval(updateDateAndClock, 1000);

    document.getElementById('btn-edit-points').addEventListener('click', async () => {
        if (clockInterval) {
            clearInterval(clockInterval);
            clockInterval = null;
        }
        await mountEditPointsScreen(app, renderApp);
    });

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
        const cancelButton = event.target.closest('[data-cancel-edit]');
        const retryButton = event.target.closest('[data-retry-mutation]');
        const dayButton = event.target.closest('[data-day]');
        const backTodayButton = event.target.closest('#btn-back-today');
        const actionButton = event.target.closest('[data-action]');

        if (editButton) openInlineEdit(editButton.dataset.editPoint);
        else if (deleteButton) await handleDelete(deleteButton.dataset.deletePoint);
        else if (cancelButton) cancelInlineEdit();
        else if (retryButton) await retryPendingMutation();
        else if (dayButton) await openPastDay(dayButton.dataset.day);
        else if (backTodayButton) await backToToday();
        else if (actionButton) await handleAction(actionButton.dataset.action);
    });

    app.addEventListener('submit', async event => {
        if (!event.target.matches('[data-timeline-edit-form]')) return;
        event.preventDefault();
        const action = event.target.dataset.editAction;
        const value = String(new FormData(event.target).get('time') || '');
        await handleInlineSave(action, value);
    });

    app.addEventListener('keydown', event => {
        if (event.key === 'Escape' && editingAction) {
            event.preventDefault();
            cancelInlineEdit();
        }
    });

    initializeSpreadsheet();
}

async function initializeSpreadsheet() {
    try {
        const yearMonth = getDateInSaoPaulo().slice(0, 7);
        const spreadsheetId = await getOrCreateMonthlySheet(yearMonth);

        window.spreadsheetId = spreadsheetId;
        setActiveSpreadsheetId(spreadsheetId);

        setStatus('ready', 'Pronto para registrar');

        await loadCurrentDay();
        await refreshPastDays();
    } catch (error) {
        setStatus('error', error.message);
    }
}

async function loadCurrentDay() {
    const date = selectedDate || getDateInSaoPaulo();
    const day = await getDay(date);

    currentTimes = pickTimes(day);

    updateTimeline(currentTimes);
    updateModeUI();

    if (selectedDate === null) {
        updatePrimaryAction(currentTimes);
        updateStats(currentTimes);
    }
}

async function refreshPastDays() {
    const list = document.getElementById('past-days-list');
    if (!list) return;

    try {
        const days = await listDays();
        list.innerHTML = renderPastDays(days, selectedDate);
    } catch (error) {
        list.innerHTML = `<p class="past-days-empty" role="alert">Não foi possível carregar os dias anteriores: ${escapeHtml(error.message)}</p>`;
    }
}

function updateModeUI() {
    const isPast = selectedDate !== null;
    const title = document.getElementById('timeline-title');
    const backButton = document.getElementById('btn-back-today');
    const actionsGrid = document.querySelector('.actions-grid');
    const statsRow = document.querySelector('.stats-row');
    const actionSection = document.getElementById('main-action-section');

    if (title) {
        title.textContent = isPast
            ? `Linha do tempo de ${formatDateBR(selectedDate)}`
            : 'Linha do tempo de hoje';
    }

    if (backButton) {
        backButton.hidden = !isPast;
    }

    if (actionsGrid) {
        actionsGrid.style.display = isPast ? 'none' : '';
    }

    if (statsRow) {
        statsRow.style.display = isPast ? 'none' : '';
    }

    if (isPast && actionSection) {
        actionSection.style.display = 'none';
    }
}

async function openPastDay(date) {
    if (!window.spreadsheetId || isSaving) return;

    if (editingAction) {
        cancelInlineEdit(true);
    }

    showFeedback(`Carregando ${formatDateBR(date)}…`, 'loading');

    try {
        const day = await getDay(date);

        selectedDate = date;
        editingAction = null;
        pendingSave = null;
        currentTimes = pickTimes(day);

        updateTimeline(currentTimes);
        updateModeUI();
        await refreshPastDays();
        clearFeedback();
    } catch (error) {
        showFeedback(error.message, 'error');
    }
}

async function backToToday() {
    if (isSaving) return;

    editingAction = null;
    pendingSave = null;
    selectedDate = null;

    try {
        await loadCurrentDay();
        await refreshPastDays();
        clearFeedback();
    } catch (error) {
        showFeedback(error.message, 'error');
    }
}

async function handleAction(action) {
    if (!ACTIONS.includes(action) || isSaving) {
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

    isSaving = true;

    const date = getDateInSaoPaulo();
    const time = getTimeInSaoPaulo();

    showFeedback(`Salvando ${action} às ${time}…`, 'loading');

    try {
        const existing = await getDay(date);

        if (existing[action]) {
            throw new Error(
                `A batida "${action}" já existe hoje. Use Editar para alterá-la.`
            );
        }

        await saveDay(date, {
            ...pickTimes(existing),
            [action]: time
        });

        showFeedback(
            `${action} registrada com sucesso às ${time}.`,
            'success'
        );

        await loadCurrentDay();
        await refreshPastDays();
    } catch (error) {
        showFeedback(error.message, 'error');
    } finally {
        isSaving = false;
        if (button) {
            button.disabled = false;
        }
    }
}

export function renderTimelineControls(action, value, isEditing = false) {
    if (!ACTIONS.includes(action)) return '';

    const safeAction = escapeHtml(action);
    const safeValue = escapeHtml(value || '');
    const suffix = ACTION_SUFFIX[action];

    if (isEditing) {
        return `<form class="timeline-edit-form" data-timeline-edit-form data-edit-action="${safeAction}" aria-label="Editar ${safeAction}"><input id="edit-time-${suffix}" class="timeline-edit-input" name="time" type="time" value="${safeValue}" aria-label="Novo horário para ${safeAction}" step="60"><button type="submit" class="btn-punch-edit">Salvar</button><button type="button" class="btn-punch-edit" data-cancel-edit>Cancelar</button></form>`;
    }

    const editLabel = value
        ? `Editar ${action} das ${value}`
        : `Editar ${action}`;
    let html = `<button type="button" class="btn-punch-edit" data-edit-point="${safeAction}" aria-label="${escapeHtml(editLabel)}">Editar</button>`;

    if (value) {
        html += `<button type="button" class="btn-punch-delete" data-delete-point="${safeAction}" aria-label="Excluir ${safeAction} das ${safeValue}">Excluir</button>`;
    }

    return html;
}

export function getSaveFeedback(orderWarning, reloadError) {
    if (reloadError) {
        const message = orderWarning
            ? `Alteração salva. Atenção: ${orderWarning} Não foi possível atualizar a tela: ${reloadError.message}`
            : `Alteração salva, mas não foi possível atualizar a tela: ${reloadError.message}`;
        return { type: 'warning', message };
    }

    if (orderWarning) {
        return {
            type: 'warning',
            message: `Alteração salva. Atenção: ${orderWarning}`
        };
    }

    return { type: 'success', message: 'Alteração salva com sucesso.' };
}

export function renderPastDays(days, selectedDateValue = null) {
    const validDays = (Array.isArray(days) ? days : [])
        .filter(date => formatDateBR(date))
        .sort((a, b) => b.localeCompare(a));

    if (!validDays.length) {
        return '<p class="past-days-empty">Nenhum dia anterior com ponto registrado.</p>';
    }

    return validDays
        .map(date => {
            const label = formatDateBR(date);
            const isActive = date === selectedDateValue;
            return `<button type="button" class="past-day-btn${isActive ? ' active' : ''}" data-day="${escapeHtml(date)}" aria-label="Ver ponto de ${escapeHtml(label)}"${isActive ? ' aria-current="date"' : ''}>${escapeHtml(label)}</button>`;
        })
        .join('');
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

        const controls = document.getElementById(
            `controls-${ACTION_SUFFIX[action]}`
        );

        if (controls) {
            controls.innerHTML = renderTimelineControls(
                action,
                value,
                editingAction === action
            );

            if (editingAction === action) {
                controls.querySelector('input[type="time"]')?.focus();
            }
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

function openInlineEdit(action) {
    if (!ACTIONS.includes(action) || isSaving) return;

    editingAction = action;
    pendingSave = null;
    clearFeedback();
    updateTimeline(currentTimes);
}

function cancelInlineEdit(silent = false) {
    if (!editingAction) return;

    const previousAction = editingAction;
    editingAction = null;
    pendingSave = null;

    updateTimeline(currentTimes);
    if (!silent) {
        clearFeedback();
        const button = document.querySelector(
            `[data-edit-point="${CSS.escape(previousAction)}"]`
        );
        button?.focus();
    }
}

async function handleInlineSave(action, time) {
    if (!ACTIONS.includes(action) || isSaving) return;

    if (time !== '' && timeToMinutes(time) === null) {
        showFeedback('Horário inválido. Use o formato HH:MM.', 'error');
        return;
    }

    const date = selectedDate || getDateInSaoPaulo();
    const records = {
        ...pickTimes(currentTimes),
        [action]: time
    };

    await runSave({
        date,
        records,
        action,
        warning: getPunchOrderWarning(records)
    });
}

async function handleDelete(action) {
    if (!ACTIONS.includes(action) || isSaving) return;
    if (!window.confirm('Tem certeza que deseja excluir este ponto?')) return;

    const date = selectedDate || getDateInSaoPaulo();
    const records = {
        ...pickTimes(currentTimes),
        [action]: ''
    };

    await runSave({
        date,
        records,
        action,
        warning: getPunchOrderWarning(records)
    });
}

async function retryPendingMutation() {
    if (!pendingSave || isSaving) return;
    await runSave(pendingSave);
}

async function runSave(payload) {
    if (isSaving) return;
    isSaving = true;

    const buttons = document.querySelectorAll(
        '.timeline-controls button, .timeline-edit-form button, [data-retry-mutation]'
    );
    buttons.forEach(button => { button.disabled = true; });

    showFeedback('Salvando...', 'loading');

    try {
        await saveDay(payload.date, payload.records);

        pendingSave = null;
        editingAction = null;

        let reloadError = null;
        try {
            await loadCurrentDay();
            await refreshPastDays();
        } catch (error) {
            reloadError = error;
        }

        const feedback = getSaveFeedback(payload.warning, reloadError);
        showFeedback(feedback.message, feedback.type);

        // Cancelar edição e restaurar o foco ao botão recriado após salvar.
        document.querySelector(
            `[data-edit-point="${CSS.escape(payload.action)}"]`
        )?.focus();
    } catch (error) {
        pendingSave = payload;
        showFeedback(
            `${error.message} O valor digitado foi mantido.`,
            'error'
        );

        const feedback = document.getElementById('feedback');
        if (feedback) {
            feedback.querySelector('[data-retry-mutation]')?.remove();
            feedback.insertAdjacentHTML(
                'beforeend',
                '<button type="button" class="btn-retry" data-retry-mutation>Tentar novamente</button>'
            );
        }
    } finally {
        isSaving = false;
        document.querySelectorAll(
            '.timeline-controls button, .timeline-edit-form button'
        ).forEach(button => { button.disabled = false; });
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
            year: 'numeric',
            timeZone: 'America/Sao_Paulo'
        });

        // Só a primeira letra em maiúscula: "Quarta-feira, 23 de dezembro de 2026".
        dateElement.textContent =
            dateText.charAt(0).toUpperCase() + dateText.slice(1);
    }

    if (clockElement) {
        clockElement.textContent = now.toLocaleTimeString('pt-BR', {
            timeZone: 'America/Sao_Paulo'
        });
    }

    // Mantém o "No trabalho" andando enquanto o dia está aberto.
    if (selectedDate === null && currentTimes.Entrada && !currentTimes.Saída) {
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
    const hour = Number(getTimeInSaoPaulo().slice(0, 2));

    if (hour >= 5 && hour < 12) {
        return 'Bom dia';
    }

    if (hour >= 12 && hour < 18) {
        return 'Boa tarde';
    }

    return 'Boa noite';
}

function nowInMinutes() {
    const [hours, minutes] = getTimeInSaoPaulo().split(':').map(Number);
    return hours * 60 + minutes;
}

function formatMinutes(totalMinutes) {
    const absolute = Math.abs(Math.trunc(totalMinutes));
    const hours = Math.floor(absolute / 60);
    const minutes = absolute % 60;

    return `${hours}h ${String(minutes).padStart(2, '0')}m`;
}

function getTimeElementId(action) {
    return TIME_ELEMENT_IDS[action];
}

function pickTimes(times = {}) {
    return {
        Entrada: times.Entrada || '',
        'Ida para o almoço': times['Ida para o almoço'] || '',
        'Volta do almoço': times['Volta do almoço'] || '',
        Saída: times.Saída || ''
    };
}

function clearFeedback() {
    document.getElementById('feedback')?.replaceChildren();
}

function showFeedback(message, type) {
    const element = document.getElementById('feedback');

    if (!element) {
        return;
    }

    const icon = type === 'success' ? '✓' : type === 'error' ? '!' : type === 'warning' ? '!' : '…';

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
