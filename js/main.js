/**
 * main.js
 * Orquestração da sessão e timer de 10 minutos.
 */
import { initAuth, login, logout } from './auth.js';
import { renderApp } from './ui.js';

let sessionTimer;
const SESSION_TIMEOUT = 10 * 60 * 1000; // 10 minutos

function resetSessionTimer() {
  clearTimeout(sessionTimer);
  sessionTimer = setTimeout(() => {
    console.log('Sessão expirada por inatividade');
    handleLogout();
  }, SESSION_TIMEOUT);
}

function handleLogout() {
  logout(() => {
    // Esconde app, mostra login
    document.getElementById('app').style.display = 'none';
    document.getElementById('logout-btn').style.display = 'none';
    document.getElementById('login-screen').style.display = 'flex';
    alert('Sessão encerrada.');
  });
}

function initTheme() {
    const themeToggle = document.getElementById('theme-toggle');
    const sunIcon = document.getElementById('theme-icon-sun');
    const moonIcon = document.getElementById('theme-icon-moon');
    const currentTheme = localStorage.getItem('theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

    document.documentElement.setAttribute('data-theme', currentTheme);
    updateThemeIcons(currentTheme, sunIcon, moonIcon);

    themeToggle.onclick = () => {
        const theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        updateThemeIcons(theme, sunIcon, moonIcon);
    };
}

function updateThemeIcons(theme, sunIcon, moonIcon) {
    if (!sunIcon || !moonIcon) return;
    if (theme === 'dark') {
        sunIcon.style.display = 'block';
        moonIcon.style.display = 'none';
    } else {
        sunIcon.style.display = 'none';
        moonIcon.style.display = 'block';
    }
}

// Configuração inicial
window.onload = () => {
  initTheme();
  initAuth(
    (token) => {
      // Sucesso no login
      document.getElementById('login-screen').style.display = 'none';
      document.getElementById('app').style.display = 'block';
      document.getElementById('logout-btn').style.display = 'block';
      renderApp();
      resetSessionTimer();
    },
    () => {
      // Logout
    }
  );

  document.getElementById('login-btn').onclick = login;
  document.getElementById('logout-btn').onclick = handleLogout;

  // Reseta timer em qualquer interação
  document.addEventListener('click', resetSessionTimer);
  document.addEventListener('keypress', resetSessionTimer);
};
