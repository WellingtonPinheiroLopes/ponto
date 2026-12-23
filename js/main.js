import {
    initAuth,
    login,
    logout,
    hasActiveSession
} from './auth.js';

import { renderApp } from './ui.js';

const SESSION_TIMEOUT = 10 * 60 * 1000;

let sessionTimer = null;

function resetSessionTimer() {
    // Só conta inatividade enquanto houver uma sessão autenticada.
    if (!hasActiveSession()) {
        clearTimeout(sessionTimer);
        return;
    }

    clearTimeout(sessionTimer);

    sessionTimer = setTimeout(() => {
        performLogout(
            'Sua sessão foi encerrada após 10 minutos sem interação. Entre novamente para continuar.',
            'warning'
        );
    }, SESSION_TIMEOUT);
}

function showAuthenticatedInterface() {
    const loginScreen = document.getElementById('login-screen');
    const app = document.getElementById('app');
    const logoutButton = document.getElementById('logout-btn');

    loginScreen.style.display = 'none';
    app.style.display = 'block';
    logoutButton.style.display = 'flex';

    renderApp();
    resetSessionTimer();
}

function showLoginInterface(message = '', type = 'success') {
    const loginScreen = document.getElementById('login-screen');
    const app = document.getElementById('app');
    const logoutButton = document.getElementById('logout-btn');
    const feedback = document.getElementById('login-feedback');

    clearTimeout(sessionTimer);

    app.style.display = 'none';
    app.innerHTML = '';
    logoutButton.style.display = 'none';
    loginScreen.style.display = 'flex';

    if (feedback) {
        feedback.innerHTML = message
            ? `<div class="toast toast-${type}">${escapeHtml(message)}</div>`
            : '';
    }
}

function performLogout(message = '', type = 'success') {
    logout();
    showLoginInterface(message, type);
}

function initTheme() {
    const toggle = document.getElementById('theme-toggle');
    const sun = document.getElementById('theme-icon-sun');
    const moon = document.getElementById('theme-icon-moon');

    const savedTheme = localStorage.getItem('theme');
    const systemTheme = window.matchMedia(
        '(prefers-color-scheme: dark)'
    ).matches
        ? 'dark'
        : 'light';

    setTheme(savedTheme || systemTheme);

    toggle.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        setTheme(current === 'dark' ? 'light' : 'dark');
    });

    function setTheme(value) {
        document.documentElement.setAttribute('data-theme', value);
        localStorage.setItem('theme', value);

        // Ícone mostra a ação disponível: sol no tema escuro, lua no claro.
        sun.style.display = value === 'dark' ? 'block' : 'none';
        moon.style.display = value === 'dark' ? 'none' : 'block';
    }
}

function registerActivityListeners() {
    const events = [
        'click',
        'keydown',
        'pointerdown',
        'touchstart'
    ];

    events.forEach(eventName => {
        document.addEventListener(eventName, resetSessionTimer, {
            passive: eventName !== 'keydown'
        });
    });
}

window.addEventListener('DOMContentLoaded', async () => {
    initTheme();

    document.getElementById('login-btn').addEventListener('click', login);

    document.getElementById('logout-btn').addEventListener(
        'click',
        () => performLogout('Você saiu da sua conta.')
    );

    registerActivityListeners();

    try {
        await initAuth(showAuthenticatedInterface);
    } catch (error) {
        const feedback = document.getElementById('login-feedback');

        feedback.innerHTML = `
            <div class="toast toast-error">
                ${escapeHtml(error.message)}
            </div>
        `;
    }
});

function escapeHtml(value) {
    return String(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}
