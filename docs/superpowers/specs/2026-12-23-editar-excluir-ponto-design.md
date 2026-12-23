# Design: editar e excluir batidas

**Intenção:** permitir que a pessoa corrija seus quatro tipos de batida na tela de hoje, preservando a planilha mensal e atualizando imediatamente cálculos e relatórios.

**Meta:** ações Editar/Excluir acessíveis junto a cada horário; edição com campo `time`, Salvar e Cancelar; exclusão com confirmação explícita; estados de gravação, sucesso, falha/repetição e sessão expirada em português. Sem mudanças em Client ID, escopos ou integração OAuth.

**Armazenamento e segurança:** `Pontos` tem uma linha por data e os horários nas colunas C–F. A operação relê a planilha do `spreadsheetId` da sessão atual, exige exatamente uma linha correspondente à data e atualiza somente a célula daquele tipo; edição grava o novo horário e exclusão limpa só a célula, nunca remove a linha. O isolamento por usuário é o arquivo no Drive retornado sob a conta autenticada. Não adicionar colunas nem histórico de auditoria; motivo/data da alteração ficam fora do escopo, por decisão do usuário.

**Validação:** ao editar, validar `HH:mm`, rejeitar futuro e validar a sequência dos horários presentes (Entrada < Ida < Volta < Saída), incluindo comparação cronológica que suporte passagem de meia-noite. Estados incompletos após exclusão são válidos; cálculo e UI não podem gerar NaN nem duração negativa para batidas intermediárias ausentes. Após confirmação da API, recarregar a linha e recalcular a tela. Cancelar não faz chamada de escrita.

**Abordagens consideradas:** (1) atualizar célula exata e limpar célula na exclusão — escolhida por manter o formato atual e não deslocar linhas; (2) apagar a linha inteira — rejeitada porque remove a data preparada e pode afetar dados/cálculos; (3) criar uma linha por batida ou histórico — rejeitada por exigir migração e mudança de estrutura. Não usar escopo novo.

**Limites e casos de borda:** linha inexistente/duplicada, data ou horário inválido, horário futuro, combinação incoerente, expediente atravessando meia-noite, exclusão de qualquer tipo e do meio do dia, repetição/toque duplo, falha de rede, sessão expirada durante gravação e planilha removida. O relatório tem um defeito preexistente na leitura: usa `A2:E` e mapeia a coluna E como saída, embora Saída esteja em F; corrigir para ler os horários reais e refletir edições/exclusões.

**Arquivos previstos:** `js/core.js` para validação/cálculos puros; `js/sheets.js` para localizar univocamente a linha e alterar célula; `js/ui.js` e `index.html` para controles e fluxo acessível; `js/reports.js` para corrigir leitura das colunas; testes Vitest em `tests/`.
