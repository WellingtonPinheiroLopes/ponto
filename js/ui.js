/**
 * ui.js
 * Manipulação da interface principal com design moderno e profissional.
 */
import { getOrCreateMonthlySheet } from './drive.js';
import { appendPoint, getMonthData } from './sheets.js';
import { renderReports } from './reports.js';

export function renderApp() {
    const appContainer = document.getElementById('app');

    // Saudação com base na hora atual
    const hour = new Date().getHours();
    let greeting = 'Bom dia';
    if (hour >= 12 && hour < 18) greeting = 'Boa tarde';
    else if (hour >= 18 || hour < 5) greeting = 'Boa noite';

    const formattedDate = new Date().toLocaleDateString('pt-BR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });

    appContainer.innerHTML = `
        <div class="welcome-header">
            <span class="greeting-text">${greeting}, Colaborador(a)</span>
            <div class="date-display">${formattedDate}</div>
        </div>

        <div class="hero-card">
            <div class="clock-container">
                <div id="live-clock" class="live-clock">--:--:--</div>
                <div id="status" class="status-badge status-loading">
                    <span class="status-dot"></span>
                    <span>Conectando ao Google Sheets...</span>
                </div>
            </div>

            <!-- Ação Principal em Destaque -->
            <div id="main-action-section" class="main-action-section" style="display: none;">
                <button id="btn-primary-action" class="btn-punch-main">
                    <!-- Ícone injetado dinamicamente -->
                    <span id="btn-primary-text">Carregando...</span>
                </button>
            </div>

            <!-- Outras Ações Secundárias -->
            <div class="actions-grid">
                <button class="btn-action" data-action="Entrada">
                    <svg viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/></svg>
                    <span>Entrada</span>
                </button>
                <button class="btn-action" data-action="Ida para o almoço">
                    <svg viewBox="0 0 24 24"><path d="M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-9.03C11.34 12.84 13 11.12 13 9V2h-2v7zm5-3v8h2.5v8H21V2c-2.76 0-5 2.24-5 4z"/></svg>
                    <span>Ida Almoço</span>
                </button>
                <button class="btn-action" data-action="Volta do almoço">
                    <svg viewBox="0 0 24 24"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9v-2H9a6 6 0 1 1 6-6v1.26l2.15-2.15L18 10z"/></svg>
                    <span>Volta Almoço</span>
                </button>
                <button class="btn-action" data-action="Saída">
                    <svg viewBox="0 0 24 24"><path d="M10.09 15.59L11.5 17l5-5-5-5-1.41 1.41L12.67 11H3v2h9.67l-2.58 2.59zM19 3H5c-1.1 0-2 .9-2 2v4h2V5h14v14H5v-4H3v4c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z"/></svg>
                    <span>Saída</span>
                </button>
            </div>

            <!-- Linha do Tempo do Dia -->
            <div class="section-title" style="margin-top: 20px;">
                <span>Linha do Tempo de Hoje</span>
            </div>
            <div id="today-timeline" class="timeline">
                <div class="timeline-item" data-type="Entrada">
                    <div class="timeline-label">
                        <div class="timeline-icon">
                            <svg style="width:16px; height:16px;" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
                        </div>
                        <span>Entrada</span>
                    </div>
                    <span id="time-entrada" class="timeline-time">--:--</span>
                </div>
                <div class="timeline-item" data-type="Ida para o almoço">
                    <div class="timeline-label">
                        <div class="timeline-icon">
                            <svg style="width:16px; height:16px;" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
                        </div>
                        <span>Ida para o Almoço</span>
                    </div>
                    <span id="time-ida-almoco" class="timeline-time">--:--</span>
                </div>
                <div class="timeline-item" data-type="Volta do almoço">
                    <div class="timeline-label">
                        <div class="timeline-icon">
                            <svg style="width:16px; height:16px;" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
                        </div>
                        <span>Volta do Almoço</span>
                    </div>
                    <span id="time-volta-almoco" class="timeline-time">--:--</span>
                </div>
                <div class="timeline-item" data-type="Saída">
                    <div class="timeline-label">
                        <div class="timeline-icon">
                            <svg style="width:16px; height:16px;" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
                        </div>
                        <span>Saída</span>
                    </div>
                    <span id="time-saida" class="timeline-time">--:--</span>
                </div>
            </div>
        </div>

        <!-- Banner de Relatórios -->
        <a href="#" id="btn-relatorio-banner" class="reports-banner">
            <div class="reports-banner-content">
                <div class="reports-banner-icon">
                    <svg style="width:24px; height:24px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                </div>
                <div>
                    <div style="font-size: 0.9375rem; font-weight: 700;">Relatórios e Resumo Mensal</div>
                    <div style="font-size: 0.8125rem; color: var(--text-secondary);">Visualize horas trabalhadas, saldo e histórico completo</div>
                </div>
            </div>
            <svg style="width:20px; height:20px; color: var(--text-muted);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
        </a>

        <div id="feedback"></div>
    `;

    // Relógio em tempo real
    const clockEl = document.getElementById('live-clock');
    function updateClock() {
        const now = new Date();
        clockEl.innerText = now.toLocaleTimeString('pt-BR');
    }
    updateClock();
    const clockInterval = setInterval(updateClock, 1000);

    // Limpa o intervalo ao desmontar/sair se necessário
    window.currentClockInterval = clockInterval;

    document.getElementById('btn-relatorio-banner').onclick = (e) => {
        e.preventDefault();
        renderReports(window.spreadsheetId);
    };

    const now = new Date();
    const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const statusEl = document.getElementById('status');

    getOrCreateMonthlySheet(yearMonth)
        .then(id => {
            window.spreadsheetId = id;
            statusEl.className = 'status-badge status-ready';
            statusEl.innerHTML = '<span class="status-dot"></span><span>Pronto para registrar</span>';

            // Carregar registros de hoje para atualizar a linha do tempo e o botão principal
            loadTodayStatus(id);
        })
        .catch(err => {
            statusEl.className = 'status-badge status-error';
            statusEl.innerHTML = `<span class="status-dot"></span><span>Erro: ${err.message}</span>`;
        });

    appContainer.onclick = async (e) => {
        const actionBtn = e.target.closest('[data-action]');
        if (actionBtn) {
            const action = actionBtn.dataset.action;
            await handleAction(action);
        }
    };
}

async function loadTodayStatus(spreadsheetId) {
    try {
        const rows = await getMonthData(spreadsheetId);
        const todayStr = new Date().toLocaleDateString('pt-BR');

        // Procurar linha de hoje na aba 'Pontos'
        // Colunas típicas: data local, dia da semana, entrada, ida almoço, volta almoço, saída, ...
        let todayRow = null;
        if (rows && rows.length > 1) {
            for (let i = 1; i < rows.length; i++) {
                if (rows[i][0] === todayStr) {
                    todayRow = rows[i];
                    break;
                }
            }
        }

        const times = {
            'Entrada': todayRow ? todayRow[2] : '',
            'Ida para o almoço': todayRow ? todayRow[3] : '',
            'Volta do almoço': todayRow ? todayRow[4] : '',
            'Saída': todayRow ? todayRow[5] : ''
        };

        updateTimelineUI(times);
        updatePrimaryActionUI(times);
    } catch (e) {
        console.error('Erro ao carregar status de hoje:', e);
    }
}

function updateTimelineUI(times) {
    const mapping = {
        'Entrada': times['Entrada'],
        'Ida para o almoço': times['Ida para o almoço'],
        'Volta do almoço': times['Volta do almoço'],
        'Saída': times['Saída']
    };

    for (const [action, timeVal] of Object.entries(mapping)) {
        const itemEl = document.querySelector(`.timeline-item[data-type="${action}"]`);
        const timeEl = itemEl?.querySelector('.timeline-time');
        if (itemEl && timeEl) {
            if (timeVal && timeVal.trim() !== '') {
                timeEl.innerText = timeVal;
                itemEl.classList.add('filled');
            } else {
                timeEl.innerText = '--:--';
                itemEl.classList.remove('filled');
            }
        }
    }
}

function updatePrimaryActionUI(times) {
    const section = document.getElementById('main-action-section');
    const btn = document.getElementById('btn-primary-action');
    const btnText = document.getElementById('btn-primary-text');

    if (!section || !btn || !btnText) return;

    let nextAction = 'Entrada';
    let iconSvg = '<path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/>';

    if (!times['Entrada']) {
        nextAction = 'Entrada';
    } else if (!times['Ida para o almoço']) {
        nextAction = 'Ida para o almoço';
        iconSvg = '<path d="M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-9.03C11.34 12.84 13 11.12 13 9V2h-2v7zm5-3v8h2.5v8H21V2c-2.76 0-5 2.24-5 4z"/>';
    } else if (!times['Volta do almoço']) {
        nextAction = 'Volta do almoço';
        iconSvg = '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9v-2H9a6 6 0 1 1 6-6v1.26l2.15-2.15L18 10z"/>';
    } else if (!times['Saída']) {
        nextAction = 'Saída';
        iconSvg = '<path d="M10.09 15.59L11.5 17l5-5-5-5-1.41 1.41L12.67 11H3v2h9.67l-2.58 2.59zM19 3H5c-1.1 0-2 .9-2 2v4h2V5h14v14H5v-4H3v4c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z"/>';
    } else {
        // Dia completo
        section.style.display = 'none';
        highlightActiveButton(null);
        return;
    }

    section.style.display = 'block';
    btn.innerHTML = `<svg style="width:24px; height:24px; fill:currentColor;" viewBox="0 0 24 24">${iconSvg}</svg><span>Registrar ${nextAction}</span>`;
    btn.onclick = () => handleAction(nextAction);

    highlightActiveButton(nextAction);
}

function highlightActiveButton(actionName) {
    document.querySelectorAll('.btn-action').forEach(btn => {
        if (btn.dataset.action === actionName) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
}

async function handleAction(action) {
    const feedback = document.getElementById('feedback');
    const now = new Date();
    const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const isoStr = now.toISOString();

    feedback.innerHTML = `
        <div class="toast toast-success" style="background: var(--bg-card-subtle); color: var(--text-primary); border-color: var(--border-color);">
            <svg style="width:20px; height:20px; animation: spin 1s linear infinite;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83"/></svg>
            <div>Registrando <strong>${action}</strong> (${timeStr})...</div>
        </div>
    `;

    try {
        await appendPoint(window.spreadsheetId, [
            now.toLocaleDateString('pt-BR'),
            action === 'Entrada' ? timeStr : '',
            action === 'Ida para o almoço' ? timeStr : '',
            action === 'Volta do almoço' ? timeStr : '',
            action === 'Saída' ? timeStr : '',
            isoStr
        ]);

        feedback.innerHTML = `
            <div class="toast toast-success fade-in">
                <svg style="width:20px; height:20px; color: var(--success); flex-shrink:0;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
                <div><strong>${action}</strong> registrada com sucesso às <strong>${timeStr}</strong>!</div>
            </div>
        `;

        // Recarrega o status do dia para atualizar linha do tempo e botão principal
        await loadTodayStatus(window.spreadsheetId);
    } catch (err) {
        feedback.innerHTML = `
            <div class="toast toast-error fade-in">
                <svg style="width:20px; height:20px; color: var(--danger); flex-shrink:0;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
                <div>
                    <div>Erro ao salvar registro: ${err.message}</div>
                    <button id="retry-btn" class="btn-retry">
                        <svg style="width:14px; height:14px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>
                        <span>Tentar Novamente (${timeStr})</span>
                    </button>
                </div>
            </div>
        `;
        document.getElementById('retry-btn').onclick = () => handleAction(action);
    }
}
