# Tela separada para editar pontos — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Adicionar uma tela separada que lista datas com batidas e permite editar/salvar os quatro horários sem alterar o fluxo atual de registro.

**Architecture:** Reutilizar `listDays()`, `getDay()` e `saveDay()` de `js/ponto-store.js`. Manter a tela de bater ponto existente; criar navegação interna para a tela de edição, com estado local no frontend e gravação pela API atual.

**Tech Stack:** HTML, CSS e JavaScript ES modules; testes Node já existentes.

**Spec:** Requisitos fornecidos pelo usuário nesta conversa e `CLAUDE.md`.

## Global Constraints

- Site estático responsivo, publicável no GitHub Pages; sem novo backend ou persistência.
- Textos da interface em português do Brasil.
- Não inventar datas ou registros; listar dias retornados pela persistência, mais recentes primeiro.
- Preservar o fluxo atual de bater ponto e usar APIs existentes.
- Em falha de gravação, preservar os valores digitados e mostrar erro acionável.

## Review Focus

- Falha ao carregar lista/dia: não mostrar registros falsos e permitir retorno à tela principal.
- Limpar um campo: salvar vazio somente para aquela batida, preservando as outras três.
- Falha ao salvar: manter seleção e valores digitados, com nova tentativa possível.
- Reentrada/troca de data: preencher campos da data selecionada, não reutilizar valores da anterior.
- Navegação responsiva e teclado: todos os campos/ações acessíveis sem hover.

---

### Task 1: Tela de edição e navegação

**Files:**
- Modify: `index.html` (adicionar link “Editar pontos” na tela principal)
- Modify: `js/ui.js` (transição para tela de edição e retorno)
- Modify: `css/styles.css` (estilos responsivos alinhados ao projeto)

- [ ] Adicionar entrada “Editar pontos” e estrutura renderizada da tela separada com estado vazio/carregando, seletor/lista de datas e botão “Voltar para bater ponto”.
- [ ] Usar `listDays()` para listar datas reais em ordem decrescente; ao selecionar, chamar `getDay(date)` e preencher os quatro campos com os valores existentes.
- [ ] Confirmar visualmente que a tela principal continua sendo renderizada pelo caminho atual e que a navegação de ida/volta funciona.

### Task 2: Salvamento, testes e revisão

**Files:**
- Modify: `js/ui.js`
- Modify: `tests/ponto-store.test.js` e/ou adicionar testes focados em edição de UI, conforme harness existente

- [ ] Testar o fluxo de salvar os quatro valores, incluindo campo vazio, e comprovar que `saveDay(data, records)` recebe a data escolhida e os demais horários preservados.
- [ ] Implementar estado de salvamento/sucesso/erro; em erro manter os valores editados e oferecer repetição sem recarregar o dia.
- [ ] Executar `npm test` e as verificações disponíveis; revisar diff e validar desktop/mobile e navegação no navegador quando houver ferramenta disponível.
- [ ] Executar revisão de segurança Claude Security para a mudança de persistência de dados e reportar os resultados reais.
