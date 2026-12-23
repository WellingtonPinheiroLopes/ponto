// Simula a biblioteca do Google Identity Services para checar a interface
// sem credenciais reais. NÃO faz parte do projeto.
window.__requestedTokens = 0;
window.google = {
  accounts: {
    oauth2: {
      initTokenClient(config) {
        window.__tokenClientConfig = config;
        return {
          requestAccessToken() {
            window.__requestedTokens += 1;
            // Simula o callback do Google com um token falso.
            config.callback({ access_token: 'fake-token-para-teste' });
          },
        };
      },
      revoke(_token, cb) { cb && cb(); },
    },
  },
};
