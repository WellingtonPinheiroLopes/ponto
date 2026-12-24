# CLAUDE.md — Controle de Ponto Web

## Instruções de trabalho
Leia este arquivo antes de criar ou alterar o projeto. Ele é a fonte principal dos requisitos. O projeto aprovado é um **site estático responsivo**, publicado no GitHub Pages; não é um aplicativo nativo e não tem servidor Python. Não introduza banco próprio, backend, Supabase, Firebase ou serviço pago sem autorização explícita.

Trabalhe em etapas pequenas: (1) apresente um plano curto e os riscos/decisões técnicas; (2) implemente uma base funcional; (3) valide em desktop e celular. Não pare para pedir aprovação entre etapas rotineiras. Se uma regra de negócio realmente impedir a implementação, faça uma pergunta objetiva; caso contrário, siga este documento e registre as decisões.

## Objetivo do produto
Criar um site bonito e fácil de usar no celular e no navegador do computador para uma pessoa registrar o ponto. A pessoa entra com sua conta Google; o site cria e mantém **uma planilha Google por usuário e por mês**, no Drive dessa pessoa. O site apresenta relatórios HTML detalhados, lendo os dados das planilhas mensais.

## Arquitetura aprovada
- Frontend: HTML semântico, CSS responsivo e JavaScript modular. Preferir dependências mínimas e build estático simples; o resultado deve ser publicável em GitHub Pages.
- Hospedagem: GitHub Pages com HTTPS.
- Persistência: Google Sheets API, com cada planilha criada e pertencente ao Drive do usuário autenticado. A planilha é a fonte persistente dos registros; não gravar dados de ponto no GitHub.
- Arquivos mensais: título `Controle de Ponto - AAAA-MM` (por exemplo, `Controle de Ponto - 2027-01`). Criar automaticamente o arquivo quando não existir e reutilizá-lo nos próximos registros daquele mês.
- APIs Google: Google Identity Services (fluxo OAuth apropriado para aplicação web estática), Google Drive API para localizar/criar arquivos do próprio app e Google Sheets API para ler/gravar abas.
- Escopo mínimo planejado: `openid`, `email`, `profile` para identidade e `https://www.googleapis.com/auth/drive.file` para arquivos que o app criar ou que o usuário abrir com ele. Solicitar somente o necessário. Nunca solicitar senha Google.
- Não há segredo de cliente no navegador. O OAuth Client ID é público; não colocar client secret, access token, refresh token, chave privada ou credenciais no repositório.
- Token de acesso apenas em memória durante a sessão; não salvar tokens em `localStorage`, `sessionStorage`, planilha, URL ou logs.
- O código deve tratar o repositório como código público: nunca incluir dados pessoais reais nem credenciais.

## Autenticação e sessão
- Mostrar uma tela de entrada com Google antes de acessar o ponto e os relatórios.
- Exigir sessão Google ativa para cada ação de gravar ponto e para ler os dados privados. Após expiração do token, solicitar nova autorização/autenticação pelo fluxo Google.
- Botão **Sair** revoga/descarta o token de acesso local quando suportado pelo fluxo e limpa o estado da sessão da página.
- Encerrar a sessão local após **10 minutos sem interação**, limpando token e dados privados em memória e mostrando novamente a tela de login. Interação relevante reinicia o temporizador.
- Ao fechar ou recarregar a página, o token não deve permanecer salvo localmente. O Google pode reconhecer a conta e não pedir a senha novamente; o site garante nova sessão/autorização quando necessário, não que o Google sempre solicite senha.
- Avisar se esse limite de 10 minutos é um controle do navegador e não uma sessão de servidor. Não usar uma promessa de segurança maior do que essa arquitetura oferece.

## Regras de ponto
- Fuso horário de exibição e calendário: `America/Sao_Paulo`.
- Ações disponíveis: **Entrada**, **Ida para o almoço**, **Volta do almoço** e **Saída**. Entrada e saída são os registros obrigatórios para fechar um dia. As duas batidas de almoço são opcionais e informativas.
- Cada ação registra imediatamente data e hora local, além de um carimbo ISO com fuso para auditoria, na linha do dia correspondente.
- Evitar duplicidade por toque duplo. Se a pessoa tentar substituir uma batida já salva, pedir confirmação e preservar o horário anterior no histórico de alterações da própria planilha, se tecnicamente viável; nunca sobrescrever silenciosamente.
- Validar ordem cronológica. Exibir erro compreensível para batidas fora de ordem e permitir correção confirmada. Suportar expediente que cruza meia-noite com timestamps completos.
- Almoço padrão inicial: **1 hora (60 minutos)** por dia. O usuário pode alterar a duração, em horas e minutos, por exemplo 1h10 ou 1h12.
- O desconto diário usa sempre a duração fixa de almoço configurada para aquela data, mesmo que não haja batida de almoço ou que as batidas de ida/volta indiquem outro intervalo. As batidas opcionais de almoço são informativas; não substituem o desconto fixo.
- Mudanças na duração de almoço e na jornada entram em vigor **a partir da data efetiva escolhida, por padrão no próximo dia local**. Manter histórico de configurações com início de vigência. Nunca alterar retroativamente o cálculo de datas anteriores à vigência.
- Jornada de trabalho inicial configurável pelo usuário; oferecer exemplos 8h00, 8h24 (504 min) e 8h48 (528 min). Aceitar horas e minutos válidos e armazenar cálculos em minutos inteiros.
- Cálculo do dia completo: `horas_trabalhadas = (saída - entrada) - almoço_fixo_da_data`. `saldo = horas_trabalhadas - jornada_configurada_da_data`. Exibir trabalhadas, previstas e saldo; positivo é crédito, negativo é débito. Não arredondar para horas decimais no cálculo.
- Validar e alertar quando o desconto de almoço exceder o intervalo total entre entrada e saída; não esconder o resultado nem transformá-lo silenciosamente em zero.
- Segunda a sexta são dias úteis, exceto feriados cadastrados pelo usuário. Sábado e domingo não geram faltas nem jornada esperada; se houver ponto, mostrar as horas como trabalho em fim de semana/extra, com jornada esperada zero, salvo se o usuário futuramente configurar outra escala.
- Feriados nacionais não devem ser presumidos nem atualizados pela rede na primeira versão. Permitir cadastro manual na aba Config e na interface.
- Um dia útil passado sem entrada é **falta**; com entrada mas sem saída é **incompleto/em aberto**. Hoje não vira falta enquanto estiver em andamento. Dias futuros não entram como falta.
- Na criação da planilha, criar ou preparar as datas do mês para facilitar a comparação com dias úteis. Relatórios devem derivar faltas também do calendário e do histórico de feriados, não depender de uma linha de ponto existente para detectar ausência.

## Estrutura das planilhas
Cada arquivo mensal terá estas abas:

### `Pontos`
Uma linha por data. Colunas recomendadas: data local, dia da semana, entrada, ida almoço, volta almoço, saída, jornada prevista (min), desconto almoço aplicado (min), trabalhado (min), saldo (min), situação, observações e timestamps ISO. Guardar valores computados em minutos para evitar problemas de locale e arredondamento; formatar horários e durações para leitura humana.

### `Resumo`
Resumo do mês: dias úteis previstos, dias completos, faltas, registros incompletos, horas trabalhadas, horas esperadas, saldo acumulado, horas de fim de semana e alertas. Pode ser produzido pelo site e gravado/atualizado na aba.

### `Config`
Histórico de configurações por data efetiva (jornada em minutos e almoço fixo em minutos), feriados manuais e metadados de versão do esquema. Ao criar o mês seguinte, copiar a configuração vigente mais recente. Mudanças futuras são aplicadas por vigência, sem recalcular dias passados.

As operações de criação e gravação devem ser idempotentes quando possível. Identificar o arquivo mensal pelo título e metadados do app, sob a conta Google atualmente autorizada. Não assumir que arquivos de outros usuários são acessíveis. Se a API falhar, conservar o horário capturado apenas na memória enquanto a página continuar aberta, informar claramente que ainda não foi salvo e oferecer **Tentar novamente** com o mesmo horário original. Não afirmar que foi gravado até a API confirmar.

## Relatórios HTML
Criar seção **Relatórios** dentro do site. Consultar planilhas mensais do usuário autenticado e oferecer:
- filtro por mês/ano e intervalo de datas;
- resumo mensal: horas trabalhadas, horas esperadas, saldo, dias completos, faltas e incompletos;
- tabela diária detalhada com batidas, almoço fixo aplicado, jornada da data, total trabalhado, saldo e situação;
- faltas apenas em dias úteis passados, excluindo fins de semana, feriados e datas futuras;
- registros incompletos e alertas de horários faltantes ou inconsistentes;
- horas em fins de semana destacadas separadamente;
- comparação de trabalhado versus jornada e evolução do saldo no mês;
- impressão amigável, com opção do navegador **Imprimir / Salvar como PDF**, e exportação CSV quando viável.

O HTML dos relatórios faz parte do site e é renderizado pelo próprio frontend com os dados da planilha; não depender de Claude Code em tempo de uso. Incluir no projeto uma seção de melhorias sugeridas (ex.: gráficos, exportação anual, lembretes, múltiplas escalas), mas não implementar funções que precisem de permissões ou serviços extras sem autorização.

## Interface e acessibilidade
- Mobile-first, com layout responsivo para celular e desktop, contraste adequado, labels acessíveis e foco visível.
- Tela principal com data/hora local, situação do dia, próximos passos e botões grandes para as quatro batidas.
- Mostrar de forma clara se cada registro foi salvo ou se está pendente de sincronização.
- Configurações acessíveis para jornada, almoço fixo e feriados; explicar data de vigência antes de salvar alteração.
- Relatórios legíveis no celular: tabela adaptada a cartões ou rolagem acessível, sem esconder dados importantes.
- Visual polido, consistente e profissional; evitar controles pequenos e dependência de hover.

## Privacidade e erros
- Tratar resposta da API e texto de planilha como dados não confiáveis; escapar conteúdo ao renderizar HTML.
- Nunca registrar tokens em console/logs nem incluir informações pessoais em mensagens de erro.
- Tratar falta de rede, consentimento negado, token expirado, quota, planilha removida e falhas de escrita com mensagens acionáveis.
- Quando a planilha do mês tiver sido removida, perguntar/avisar antes de criar outra vazia; não sugerir que o histórico foi recuperado se não puder encontrá-lo.
- Não enviar dados a terceiros, analytics ou telemetria sem consentimento explícito.

## Publicação e configuração
- Preparar para GitHub Pages, incluindo caminhos relativos e funcionamento sob URL de repositório, não apenas no domínio raiz.
- Documentar APIs Google, OAuth Client ID, origens JavaScript autorizadas, usuários de teste enquanto o app estiver em teste e publicação do site com HTTPS.
- Incluir `.gitignore` apropriado, `.env.example` apenas se houver configuração local sem segredos e aviso explícito de que o Client ID público não é um segredo.
- Não publicar tokens, client secrets, dados de usuário nem planilhas de exemplo com dados reais.

## Testes e critérios de aceite
- Testar cálculos de jornada, almoço fixo, saldo, meia-noite, horário inválido, configurações por vigência, faltas, feriados, sábado/domingo, dia atual, dia incompleto e meses com comprimentos diferentes.
- Testar lógica de criação/localização de arquivo mensal, gravação idempotente, duplicidade, erro e repetição de gravação com o mesmo timestamp.
- Testar sessão de 10 minutos e botão Sair, sem persistir tokens.
- Validar layout em largura móvel e desktop, navegação por teclado, estados vazios e mensagens de falha.
- Antes de concluir, executar testes disponíveis, revisar o site no navegador e fornecer instruções em português para configuração Google e publicação no GitHub Pages.
- Não inventar que OAuth ou chamadas à API foram testadas sem credenciais. Indicar claramente o que foi validado localmente e o que exige configuração da conta do usuário.

# Fluxo obrigatório de trabalho
- Antes de alterar código: use as skills do Superpowers (brainstorming e plano) e leia os arquivos relevantes.
- Ao corrigir bugs: use a skill de depuração sistemática e ache a causa antes de mudar o código.
- Antes de dizer que terminou: rode testes/verificações do projeto e faça revisão do diff.
- Ao final de qualquer mudança em login, OAuth ou dados: rode a revisão de segurança do plugin Claude Security.
- Nunca colocar senhas, client secrets ou tokens no código.
- Textos da interface sempre em português do Brasil.
<<<<<<< HEAD
- Respostas curtas e diretas.
