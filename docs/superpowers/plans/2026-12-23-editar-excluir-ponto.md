# Editar e Excluir Batidas Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Permitir correção e exclusão segura das quatro batidas do dia, atualizando a interface e relatórios sem mudar OAuth ou esquema existente.

**Architecture:** Reutilizar a linha diária em `Pontos`, com leitura antes da escrita e atualização de uma célula identificada por data e tipo. Funções puras em `core.js` validam horários/ordem e calculam estados incompletos; UI recarrega os dados somente após a API confirmar.

**Tech Stack:** HTML semântico, CSS existente, JavaScript ES modules, Google Sheets API atual, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-23-editar-excluir-ponto-design.md`

## Global Constraints
- Manter site estático GitHub Pages e dependências existentes.
- Preservar Client ID, escopos OAuth, planilhas e dados existentes; não solicitar escopo novo.
- Token somente em memória; não incluir credenciais, tokens ou dados pessoais.
- Textos da interface em português do Brasil; interface responsiva, acessível por teclado e com foco visível.
- Excluir limpando apenas a célula do horário, sem apagar a linha.
- Não adicionar colunas nem histórico de auditoria.

## Review Focus
- Linha de data inexistente ou duplicada: negar escrita sem atingir linha errada; teste em tarefa 2.
- Passagem por meia-noite e sequência incoerente: validar ordem sem aceitar horário futuro; teste em tarefa 1.
- Exclusão de batida intermediária: sem NaN/negativo e estado incompleto legível; teste em tarefa 1.
- API falha ou token expira durante mutação: não anunciar sucesso, restaurar controles e mostrar ação acionável; teste de integração/UI na tarefa 3.
- Mapeamento incorreto de colunas no relatório (saída em F): saída deve ser mostrada e os dados atualizados após carregar; teste na tarefa 4.

---

### Task 1: Validação de edição e cálculos após exclusão

**Files:**
- Modify: `js/core.js`
- Test: `tests/core.test.js`

**Interfaces:**
- Produz `validatePunchTimes(entries, nowMinutes?) -> { valid: boolean, error: string }`, onde `entries` usa `{ Entrada, 'Ida para o almoço', 'Volta do almoço', Saída }`, valores `HH:mm` ou vazio.
- Produz `calculateElapsed(entries, nowMinutes?) -> { trabalhado: number, intervaloAlmoco: number|null, situacao: string }`; valores não disponíveis são zero/null, nunca NaN, e horários ausentes não geram valores negativos.

- [ ] Escrever testes para horários inválidos, futuros, sequência incoerente, sequência válida atravessando meia-noite e todas as batidas ausentes/intermediárias removidas.
- [ ] Rodar `npm test -- --run tests/core.test.js`; confirmar falha dos novos casos antes da implementação.
- [ ] Implementar as funções puras sem alterar `calculateDaily` ou contratos existentes de relatório.
- [ ] Rodar `npm test`; todos os testes passam.

### Task 2: Mutação segura da célula em Sheets

**Files:**
- Modify: `js/sheets.js`
- Create: `tests/sheets.test.js`

**Interfaces:**
- Produz `updatePoint(spreadsheetId, date, action, time)` para editar e `deletePoint(spreadsheetId, date, action)` para excluir; ambas retornam a linha confirmada pela API.
- Localizar a data com `getMonthData`; exigir exatamente uma ocorrência; mapear Entrada/Ida/Volta/Saída para C/D/E/F; gravar somente a célula (`Pontos!<col><linha>`) usando `writeRange`; exclusão grava `''`.

- [ ] Criar testes mockando fetch para as quatro colunas, limpeza da célula e ausência/duplicidade de data sem PUT.
- [ ] Rodar `npm test -- --run tests/sheets.test.js`; confirmar falha inicialmente.
- [ ] Implementar mutações sem alterar `savePoint`, autenticação, scopes ou formato da planilha.
- [ ] Rodar `npm test`; todos passam.

### Task 3: Ações Editar/Excluir na linha do dia

**Files:**
- Modify: `index.html`, `js/ui.js`, `css/styles.css`
- Test: `tests/` (adicionar cobertura de helpers/fluxo viável sem dependência de navegador real)

**Interfaces:**
- `ui.js` importa `updatePoint` e `deletePoint`; mantém a linha de estado do dia e renderiza botões por batida preenchida.
- Edição: diálogo/form acessível com `input type="time"`, valor inicial, Salvar e Cancelar. Salvar valida estado completo via `validatePunchTimes`, desabilita ações enquanto grava, e após confirmação recarrega `loadTodayStatus`.
- Exclusão: confirmação nativa explícita com texto exato “Tem certeza que deseja excluir este ponto?”; só então chama API. Erros preservam o estado mostrado e informam novamente login se a sessão expirou.

- [ ] Definir marcação semântica dos controles e `aria-label` com tipo/horário; incluir foco visível e alvos de toque adequados.
- [ ] Adicionar fluxo delegado de edição/exclusão, incluindo Cancelar sem escrita e carregamento/sucesso/erro.
- [ ] Renderizar controles junto a cada horário registrado, sem ocultar o horário nem alterar ações originais.
- [ ] Atualizar estatísticas locais após reload, usando cálculo robusto para batidas intermediárias ausentes.
- [ ] Executar `npm test` e inspeção estática de markup/estilos; testar fluxo manual no browser disponível se configurado.

### Task 4: Relatório lendo os campos corretos

**Files:**
- Modify: `js/reports.js`
- Test: `tests/reports.test.js` (ou teste de helper extraído)

**Interfaces:**
- Ler intervalo `Pontos!A2:F`; mapear `data` A, entrada C, ida D, volta E, saída F.
- Preservar cálculo/configuração atual do relatório; garantir que excluir/editar apareça no próximo carregamento, pois o relatório consulta Sheets novamente.

- [ ] Adicionar teste de mapeamento com valores distintos nas colunas C–F, incluindo Saída em F.
- [ ] Corrigir leitura/mapeamento mínimo sem reestruturar relatórios.
- [ ] Rodar `npm test` e inspeção manual do relatório.

### Task 5: Verificação final e segurança

**Files:**
- Sem alterações previstas, salvo correções dos testes.

- [ ] Rodar `npm test` e quaisquer verificações do projeto disponíveis; registrar resultados reais.
- [ ] Revisar `git diff` e conferir que não houve mudanças em OAuth, scopes ou segredos.
- [ ] Rodar revisão de segurança Claude Security sobre as mudanças de dados.
- [ ] Verificar a aplicação em desktop e celular quando navegador disponível; declarar explicitamente limitações de validação OAuth/Sheets real sem credenciais.
