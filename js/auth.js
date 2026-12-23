/**
 * Autenticação usando Google Identity Services.
 * O access token permanece somente em memória.
 */

const CLIENT_ID =
    '74702500359-j9nmnprr07dtda0f1cosd1b38tfju2s1.apps.googleusercontent.com';

const SCOPES = [
    'openid',
    'email',
    'profile',
    'https://www.googleapis.com/auth/drive.file'
].join(' ');

let tokenClient = null;
let accessToken = null;
let authenticatedCallback = null;

function waitForGoogleIdentityServices(timeout = 10000) {
    return new Promise((resolve, reject) => {
        const startedAt = Date.now();

        function check() {
            if (
                window.google &&
                window.google.accounts &&
                window.google.accounts.oauth2
            ) {
                resolve();
                return;
            }

            if (Date.now() - startedAt >= timeout) {
                reject(
                    new Error(
                        'A biblioteca de login do Google não foi carregada. Verifique sua conexão com a internet.'
                    )
                );
                return;
            }

            setTimeout(check, 100);
        }

        check();
    });
}

export async function initAuth(onAuthenticated) {
    authenticatedCallback = onAuthenticated;

    await waitForGoogleIdentityServices();

    tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID,
        scope: SCOPES,
        callback: response => {
            if (response.error) {
                console.error('Erro retornado pelo Google:', response.error);
                showLoginError(
                    'Não foi possível concluir o login com o Google.'
                );
                return;
            }

            if (!response.access_token) {
                showLoginError('O Google não retornou um token de acesso.');
                return;
            }

            accessToken = response.access_token;

            if (typeof authenticatedCallback === 'function') {
                authenticatedCallback(accessToken);
            }
        }
    });
}

export function login() {
    if (!tokenClient) {
        showLoginError(
            'O login ainda está carregando. Aguarde alguns segundos e tente novamente.'
        );
        return;
    }

    tokenClient.requestAccessToken({
        prompt: ''
    });
}

export function logout() {
    const tokenToRevoke = accessToken;

    accessToken = null;

    // O tokenClient é mantido: sem ele o botão "Entrar com Google"
    // ficaria inerte após sair ou após o fim da sessão de 10 minutos.
    if (
        tokenToRevoke &&
        window.google &&
        window.google.accounts &&
        window.google.accounts.oauth2
    ) {
        window.google.accounts.oauth2.revoke(tokenToRevoke, () => {});
    }
}

export function getAccessToken() {
    return accessToken;
}

export function hasActiveSession() {
    return Boolean(accessToken);
}

function showLoginError(message) {
    const element = document.getElementById('login-feedback');

    if (!element) {
        alert(message);
        return;
    }

    element.innerHTML = `
        <div class="toast toast-error">
            ${escapeHtml(message)}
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