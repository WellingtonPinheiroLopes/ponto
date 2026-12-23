/**
 * auth.js
 * Gerenciamento de autenticação com Google Identity Services.
 * Nota: O CLIENT_ID deve ser substituído pelo do projeto do usuário.
 */

const CLIENT_ID = '74702500359-j9nmnprr07dtda0f1cosd1b38tfju2s1.apps.googleusercontent.com';

let tokenClient;
let accessToken = null;

export function initAuth(onAuthenticated, onLoggedOut) {
  // Inicializa o cliente de token do Google
  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: CLIENT_ID,
    scope: 'openid email profile https://www.googleapis.com/auth/drive.file',
    callback: (response) => {
      if (response.error) {
        console.error('Erro de autenticação:', response.error);
        return;
      }
      accessToken = response.access_token;
      onAuthenticated(accessToken);
    },
  });
}

export function login() {
  tokenClient.requestAccessToken();
}

export function logout(onLoggedOut) {
  if (accessToken) {
    google.accounts.oauth2.revoke(accessToken);
    accessToken = null;
  }
  onLoggedOut();
}

export function getAccessToken() {
  return accessToken;
}
