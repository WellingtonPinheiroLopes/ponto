# Editar horários e dias anteriores — Plano

**Status:** aguardando aprovação do usuário antes de qualquer alteração de código.

**Objetivo:** permitir editar os 4 horários inline (hoje e dias anteriores) e navegar pelos dias já registrados na planilha do mês.

**Arquitetura:** site estático existente; acesso isolado em nova camada `js/ponto-store.js` com `listDays()`, `getDay(date)` e `saveDay(date, records)`, usando Drive/Sheets por baixo. UI continua em `js/ui.js` + `index.html` + `css/styles.css`. Sem Apps Script.

## Passos (máximo 8)

1. **Camada única de dados** — criar `js/ponto-store.js` com `listDays()`, `getDay(date)` e `saveDay(date, records)`; normalizar datas/horários lidos (aceitar `AAAA-MM-DD`, `DD/MM/AAAA`, serial e `HH:MM:SS`), usar fuso `America/Sao_Paulo`, gravar `A:F` com `RAW` (evitando conversão automática) e atualizar timestamp ISO; criar linha se a data não existir e manter linha única por dia.
2. **Testes da camada (TDD)** — `tests/ponto-store.test.js`: listar dias com horário, excluir hoje/futuros, ordenar do mais recente ao mais antigo, ler/normalizar dia, criar linha, atualizar linha existente, salvar vazio, erro de linha duplicada.
3. **Edição inline por campo** — em `js/ui.js`, renderizar botão Editar nos 4 `timeline-controls` (inclusive vazios); ao clicar, trocar por `input type="time"` + Salvar/Cancelar; Salvar vazio apaga; manter botão Excluir com confirmação nos preenchidos; estado “Salvando...” e erro sem perder o valor digitado; remover o formulário separado `#edit-point-host`.
4. **Validação e aviso** — validar `HH:MM`; função pura em `js/core.js` para avisar ordem inconsistente (ex.: saída antes da entrada) sem bloquear a gravação; manter validações atuais do fluxo de bater ponto.
5. **Lista de dias anteriores** — nova seção em `index.html` + `css/styles.css`; carregar via `listDays()` após login e após cada gravação; mostrar `DD/MM/AAAA`, sem repetir hoje; estado vazio.
6. **Navegação e edição de dias anteriores** — clicar em um dia carrega `getDay(date)`, altera o título para `Linha do tempo de DD/MM/AAAA`, exibe “Voltar para hoje” e oculta os botões de bater ponto no modo histórico; salvar usa `saveDay` e atualiza timeline + lista.
7. **Testes de UI e acessibilidade** — `tests/` para helpers de renderização/título/lista/aviso; ajustar `tests/timeline-rendering.test.js`; garantir foco visível, alvos de toque e layout em 320px/desktop.
8. **Verificação final** — `npm test`, execução local do app com dados simulados, revisão do diff e revisão de segurança; entregar arquivos alterados, roteiro de teste manual e limitações (Google real exige credenciais).

## Decisões registradas
- Lista de dias anteriores = planilha do mês atual.
- Manter botões de bater ponto de hoje iguais; ocultos apenas ao visualizar dia anterior.
- Relatórios não serão refatorados.
- Nenhum segredo, token ou dado real no repositório.
