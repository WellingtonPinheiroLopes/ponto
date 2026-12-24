# Editar na timeline responsiva — Plano

**Objetivo:** Garantir que pontos já registrados ofereçam “Editar” visível e utilizável em qualquer largura, incluindo 320px.

**Diagnóstico:** `js/ui.js:updateTimeline()` já gera botões “Editar” e “Excluir” quando há valor de ponto; o template `index.html` tem destinos para esses controles. CSS não os oculta em mobile, mas os itens colocam label e horário/controles lado a lado, sujeitos a compressão em 320px. O `origin/main` ainda não contém a implementação existente na branch de trabalho, e não há service worker no projeto; não foi possível inspecionar console nem uma sessão autenticada do site publicado.

**Abordagem:** Preservar geração e persistência atuais; mudar somente o layout da timeline para empilhar registro/controles quando estreito e garantir alvos de toque de 44px. Adicionar teste da geração de controles para batidas presentes e ausentes. Sem alterar OAuth, esquema ou dados.

**Arquivos:** `css/styles.css` e teste novo/adequado para timeline; `js/ui.js` apenas se teste exigir extração pequena de função para testabilidade.

**Verificação:** `npm test`; validar seletores e CSS responsivo e abrir a página em 320, 390, 768 e desktop se houver navegador disponível. Não alegar teste real do Google Sheets. Revisar diff e estado Git final.

**TDD:** Primeiro adicionar teste verificável que falhe para a presença de botões nos pontos preenchidos e ausência nos vazios. Extrair helper puro de renderização em `js/ui.js` somente se necessário para expor o comportamento a teste; em seguida ajustar CSS.

**Risco/limite:** O conteúdo do site publicado e mensagens de console dependem do deploy e de sessão da conta; a evidência remota mostra `main` defasada. Corrigir CSS local não publica a atualização.
