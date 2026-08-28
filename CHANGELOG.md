## 0.12.2 - 2026-08-28

### Motor e concorrência
- Serializa passes manuais, automáticos e do Browser Nap para impedir otimizações concorrentes e filas duplicadas em trocas rápidas de janela.
- Revalida caminho, horário de início e primeiro plano imediatamente antes de alterar ou restaurar um processo, evitando agir sobre PID reutilizado ou sobre um app que acabou de ganhar foco.
- Restringe a restauração rápida à árvore real do aplicativo em primeiro plano, em vez de acordar todos os processos de mesmo nome, e libera corretamente os handles usados nesse caminho.
- Troca sinalizadores compartilhados do radar, restauração, automação local e aplicação reativa por gates atômicos entre a interface e as threads de trabalho.

### Estado, logs e análise
- Centraliza estados JSON em gravação atômica com lock entre processos, retry, flush durável, recuperação controlada e limpeza de temporários antigos.
- Remove a gravação duplicada do estado do Session Agent e impede que estados transitórios recuperem backups antigos congelados.
- Limita o log operacional e cada um dos três históricos a 8 MB, inclusive arquivos legados maiores, e lê apenas o final necessário sem carregar dezenas de megabytes a cada consulta.
- Torna `Status` totalmente passivo e faz `Ver análise` atualizar somente seu snapshot dedicado, sem alterar aprendizado, proteções temporárias, QoS, diagnósticos ou processos.
- Corrige a montagem do score da análise, a repetição do evento de inicialização do ShaderBoost e a retenção ilimitada de snapshots do motor e do Browser Nap.

### Validação
- Adiciona guards de regressão para I/O, identidade de processo, árvore de primeiro plano, modo somente leitura e proibição dos caminhos legados de escrita.
- Adiciona smoke real do Windows PowerShell para `Status`, Browser Nap e `Ver análise` em diretório isolado.
- Adiciona smoke .NET com 48 gravações concorrentes, rotação acima de 8 MB, leitura limitada do log e verificação de resíduos temporários.

## 0.12.1 - 2026-08-27

### Menu da bandeja
- Faz o flyout abrir tanto no clique normal quanto no clique direito do ícone, mantendo o duplo clique para abrir o launcher.
- Impede que a troca de foco entre a barra do Windows e a janela WPF feche o menu no mesmo instante em que ele é aberto.
- Confirma a ativação pelo identificador nativo da janela, repete a ativação quando o primeiro foco é recusado e preserva o fechamento ao clicar fora depois da abertura.
- Remove duas limpezas antigas que apagavam a inicialização moderna do tray depois de um reparo bem-sucedido quando a tarefa legada não existia.
- Amplia o teste nativo para reproduzir a perda de foco inicial, exigir a recuperação do flyout e validar o fechamento externo em seguida.

## 0.12.0 - 2026-08-26

### Mica, Acrylic e transparência real
- Substitui a simulação exclusivamente em CSS por uma camada nativa de materiais do Windows, com Mica e Acrylic via DWM no Windows 11, Acrylic compatível no Windows 10 e fallback sólido seguro em sistemas sem suporte.
- Torna o host WPF e o fundo do WebView2 realmente transparentes, permitindo que o material do sistema atravesse o shell sem reduzir a legibilidade dos painéis de conteúdo.
- Valida composição DWM, Alto Contraste, sessão remota e o retorno real de cada chamada nativa; qualquer incompatibilidade ou falha força Sólido no host e no frontend, sem deixar uma janela transparente ou ilegível.
- Adiciona a escolha persistente Sistema, Mica, Acrílico ou Sólido ao seletor da topbar e à página Configurações, sincronizada entre backend e frontend.
- Reequilibra canvas, sidebar, topbar, popovers e superfícies para materiais translúcidos em Light e Dark, mantendo contraste e evitando blur aplicado indiscriminadamente aos cards.

### Novo menu da bandeja
- Retira o `ContextMenuStrip` do caminho de produção e cria um flyout WPF compacto com Acrylic nativo, hierarquia plana, modos sem submenu, toggles claros e somente as ações relevantes fora da janela principal.
- Corrige o fechamento ao clicar fora usando ativação real de janela e `Deactivated`; também fecha com Esc, ao abrir o launcher, ao executar uma ação e durante o encerramento.
- Posiciona o flyout em pixels do monitor ativo, com ajuste para DPI e limites da área útil, evitando cortes junto à barra de tarefas ou em configurações com vários monitores.
- Preserva Abrir, Otimizar agora, motor, seis modos, Zero Ping, Smart Learning, inicialização, atualizações e saída, com navegação por teclado e nomes acessíveis.

### Topbar e arraste sem interceptação
- Remove a antiga camada WPF transparente posicionada sobre o WebView, que ainda podia cobrir opções dos menus em janelas estreitas ou com escala de tela elevada.
- Mantém idioma, aparência, inicialização, atualizações, motor e controles da janela inteiramente no hit-test do WebView; áreas fora das bordas de redimensionamento continuam sendo tratadas como conteúdo clicável.
- Inicia o arraste somente depois de movimento real acima do limiar, preservando clique simples e impedindo que tocar no topo restaure uma janela maximizada.
- Captura o ponteiro durante o gesto e libera a captura ao final, para o movimento continuar estável mesmo quando o cursor deixa a área visível da topbar.

### Instalação e inicialização
- Corrige a verificação pós-instalação para aceitar a inicialização moderna registrada no usuário atual, sem exigir que a antiga tarefa agendada do tray ainda exista.
- Impede o falso erro de instalação que ocorria quando serviço, Session Agent, tarefa automática e inicialização já estavam configurados corretamente.

### Validação
- Atualiza o contrato automático para material solicitado, material efetivo e compatibilidade, além do comando de alteração persistida.
- Substitui o guard do menu antigo por 41 verificações da janela WPF, foco, fechamento externo, comandos, posicionamento, Mica, Acrylic e fallback.
- Adiciona um guard específico do topo e valida por clique real os alvos English e Claro, incluindo hit-test, interação e fechamento do popover.
- Valida o flyout nativamente: Acrylic aceito pelo DWM, canto arredondado aplicado, captura de 336 x 581 e fechamento confirmado após perda de foco.
- Executa uma matriz determinística de 12 cenários para Windows 10, Windows 11, build antigo e materiais indisponíveis; também aplica e captura Mica, Acrylic e Sólido em janelas WPF reais.
- Valida contrato, TypeScript, contraste, empacotamento, build .NET sem avisos e 26 cenários visuais dedicados aos materiais Light e Dark.

## 0.11.5 - 2026-08-24

### Menus da topbar
- Corrige a faixa invisível que interceptava opções alinhadas verticalmente nos seletores de idioma e aparência, incluindo `English` e `Claro`.
- Renderiza os dois menus diretamente na raiz visual, com ancoragem fixa, reposicionamento em resize/scroll e hit-test independente da topbar e do conteúdo da página.
- Delimita explicitamente menus, opções e gatilhos como áreas interativas que nunca iniciam o arraste da janela.

### Arraste e validação
- Restringe a camada nativa de arraste ao espaço real da marca, sem crescimento horizontal e sem avançar além da altura útil do topo.
- Mantém o arraste pelo topo e a restauração da janela sem permitir que a camada WPF cubra controles ou popovers.
- Adiciona regressão visual para confirmar que o elemento no centro de cada opção é o próprio botão clicável, nos temas Light e Dark.

## 0.11.4 - 2026-08-24

### Comportamento do tray
- Corrige o menu do tray que podia permanecer aberto depois de um clique externo, devolvendo ao `ContextMenuStrip` o gerenciamento nativo de captura do mouse, perda de foco, tecla Esc e fechamento de submenus.
- Move a atualização do estado para o `MouseDown` do clique direito, antes da abertura, e impede que a árvore inteira de itens seja descartada e reconstruída dentro do evento `Opening` da janela popup.
- Substitui o cabeçalho baseado em `ToolStripControlHost` por um `ToolStripLabel` leve desenhado pelo renderer, eliminando um controle filho capaz de interferir na ativação da janela do menu.
- Mantém `AutoSize` e `AutoClose` nativos em todos os níveis; remove o redimensionamento manual do HWND durante a abertura.
- Substitui o recorte manual por `Region` pela preferência nativa de cantos arredondados do DWM, preservando o acabamento sem alterar a área de entrada ou o ciclo de foco.

### Confiabilidade
- Mantém todas as ações, temas, ícones, estados e acessibilidade introduzidos na 0.11.3, sem alterar motor, serviço, IPC ou políticas de otimização.
- Amplia o guard do tray para 35 verificações, cobrindo AutoClose, AutoSize, atualização pré-abertura, header sem controle filho, cantos DWM e proibição dos mecanismos que causaram a regressão.

## 0.11.3 - 2026-08-24

### Menu do tray
- Reconstrói o menu nativo do tray como uma extensão compacta do launcher, com cabeçalho de estado, telemetria resumida e hierarquia voltada às ações que o usuário realmente acessa fora da janela principal.
- Mantém Abrir Smart Nap, Otimizar agora e Pausar/Retomar no primeiro nível; organiza modos, Zero Ping, Smart Learning, inicialização e atualizações em submenus claros, sem remover nenhuma função existente.
- Substitui a lista permanentemente escura pelo mesmo contrato Light, Dark e Sistema do launcher, com superfícies neutras, tipografia Segoe UI Variable, ícones vetoriais desenhados em runtime, estados semânticos e contraste próprio por tema.
- Aplica recorte externo arredondado, hover tonal, seleção ativa com check, detalhes alinhados e textos protegidos por ellipsis, preservando teclado, acessibilidade e comportamento nativo do menu.

### Confiabilidade
- Corrige o caminho do Registry usado para resolver o tema efetivo do Windows, impedindo que a opção Sistema caia indevidamente no tema escuro.
- Descarta e libera os itens antigos a cada abertura antes de reconstruir o estado real, evitando acúmulo de fontes, imagens e handlers durante uso prolongado do tray.
- Remove a margem de imagem implícita do WinForms e passa o alinhamento de ícones, cabeçalho e itens para o renderer do Smart Nap, mantendo largura determinística e respiros simétricos em todos os níveis.
- Adiciona um guard obrigatório com 26 verificações para tema, hierarquia, alinhamento, acessibilidade e preservação de ações, bloqueando o retorno do caminho visual plain/navy no menu de produção.
- Não altera motor, serviço, IPC, CPU/RAM/I/O/EcoQoS, Zero Ping, ShaderBoost, presets ou políticas de otimização.

## 0.11.2 - 2026-08-24

### Saúde do Smart Nap
- Reconstrói a aba Sistema como uma visão de saúde orientada ao consumidor, com estado geral, Motor, Memória, Impacto do Smart Nap e Ajustes do sistema em linguagem clara.
- Traduz e classifica a telemetria antes da renderização, impedindo que identificadores como `dashboard-active`, mensagens internas em inglês ou estados desconhecidos apareçam diretamente na interface.
- Adapta o resumo aos estados reais de serviço indisponível, motor pausado, pressão crítica de memória, permissão insuficiente, recomendações disponíveis e operação saudável.
- Exibe somente recomendações realmente compatíveis e aplicáveis, evitando contagens técnicas que não correspondam às opções oferecidas ao usuário.

### Interface de produção
- Remove da aba normal os atalhos de engenharia para log, pasta interna, configuração técnica e GitHub, além do bloco de relatórios usado para manutenção.
- Preserva os contratos e comandos do backend para diagnóstico e suporte, sem expô-los como ações comuns para o consumidor.
- Substitui o painel técnico fragmentado por linhas contínuas, divisores discretos e estados semânticos consistentes nos temas Light e Dark.
- Mantém a adaptação por container em quatro, duas ou uma coluna, sem cortar textos ou criar scroll horizontal em painéis estreitos.

### Validação
- Adiciona guard de contrato para impedir o retorno de dados crus e atalhos internos à aba Sistema.
- Amplia o guard visual para 23 cenários, incluindo Sistema em Light, Dark e largura compacta de 800 px.
- Confirma contraste, ausência de clipping, ausência de sobreposição e inexistência de conteúdo interno na superfície de produção.
- Não altera motor, serviço, IPC, CPU/RAM/I/O/EcoQoS, Zero Ping, ShaderBoost, presets ou lógica de otimização.

## 0.11.1 - 2026-08-24

### Presets e aproveitamento de espaço
- Reestrutura o conteúdo do preset guiado para manter cabeçalho, lista rolável e ações em regiões independentes, impedindo que "Ajustes avançados" ou qualquer receita seja coberta pelo rodapé.
- Integra as ações ao acabamento do modal sem a placa branca retangular, reduz a altura ociosa das opções e faz os seis ajustes recomendados caberem junto da revisão avançada em 1134x854.
- Reorganiza a Dashboard larga para usar a largura disponível: aviso de proteção entra na primeira linha da sessão, resultados da atividade ficam lado a lado e os grupos do Estado do motor passam a dividir a área horizontal.
- Equilibra as colunas operacionais por densidade real e limita apenas a prévia de eventos da Dashboard, eliminando o grande corredor vazio antes de "Modo do motor" sem esconder o histórico da tela de análise.
- Remove a repetição de jogo e sessão dentro do Estado do motor; o resumo superior passa a concentrar o contexto da partida e o painel operacional volta a mostrar somente estado, métricas e ações do motor.

### Telemetria e conteúdo
- Corrige termos crus vindos do motor, traduzindo `Elevated` e normalizando `now` antes da apresentação em português.
- Identifica corretamente o horário de heartbeat como "Pulso do motor", sem apresentá-lo como duração da sessão.
- Mantém PID, contexto e confiança na tela completa de análise, mas remove esses detalhes técnicos do Log Register resumido da Dashboard.
- Corrige o estado sem jogo para mostrar recursos preparados e reserva em espera, sem afirmar que uma sessão inexistente já possui recursos coordenados.
- Corrige o botão "Iniciar com o Windows": topbar e Configurações passam a ler o mesmo estado real, sem confundir a tarefa do motor com a inicialização do launcher, e o cadastro principal usa a chave nativa do usuário sem depender de elevação.

### Validação
- Amplia o guard visual para 21 cenários, incluindo presets densos em Light e Dark a 1134x854 e estado ocioso da Dashboard a 1920x1080.
- Bloqueia regressões de rodapé opaco, scroll evitável, opções sobrepostas, texto técnico vazando, telemetria inglesa em português e desperdício de altura na primeira dobra.
- Preserva integralmente o motor, serviço, IPC, CPU/RAM/I/O/EcoQoS, Zero Ping, ShaderBoost e aplicação de presets.

## 0.11.0 - 2026-08-24

### Interface responsiva
- Recalibra o frontend oficial React + TypeScript + Vite para aproveitar melhor 1920x1080 sem superdimensionar títulos, espaços ou painéis, preservando também a leitura em 1366, 1024, 800 e 700 px.
- Compacta shell, sidebar, topbar, introdução e Session Summary para trazer o conteúdo operacional para a primeira dobra, com dimensões estáveis e adaptação pela largura disponível.
- Recompõe a Dashboard em uma hierarquia mais editorial, com resumo da sessão, recursos coordenados e métricas legíveis sem voltar ao excesso de cards aninhados.

### Materiais, motion e estados
- Refina Light e Dark com superfícies neutras, materiais elevados, sombras graduais e popovers ancorados, mantendo cor forte somente onde existe ação ou estado semântico.
- Adiciona resposta física cancelável a botões, controle segmentado, switch e seleção compartilhada da sidebar, com compressão, deslocamento, alongamento e settle discretos.
- Cria estados de carregamento reais para hidratação inicial, busca de atualização e aplicação de presets, sem falso estado operacional, salto de layout ou fechamento prematuro da janela.
- Corrige a origem estrutural de modais deslocados em páginas longas, removendo o `transform` retido após a animação de rota e validando o posicionamento no viewport.

### Texto e confiabilidade visual
- Endurece a normalização de texto recebido do backend para reparar entidades HTML, caracteres invisíveis, mojibake histórico e horários ISO antes da renderização.
- Padroniza a tipografia na família nativa Segoe UI Variable, com números tabulares e contraste reforçado para metadados, controles e estados desabilitados.
- Expande a validação para 18 cenários Light/Dark, incluindo cinco larguras, primeira execução, idioma russo, loading inicial, popover de aparência, atualizador e preset em andamento.
- Adiciona guards para UTF-8 estrito, entidades codificadas visíveis, contraste, clipping, overflow, sobreposição, densidade da primeira dobra, estabilidade da topbar, motion real e diálogos fora da janela.

### Compatibilidade
- Mantém o .NET 9 como host e core, o WebView2, o serviço, o IPC, CPU/RAM/I/O/EcoQoS, Zero Ping, ShaderBoost, presets e toda a lógica do motor sem alterações funcionais.
- Mantém o frontend React/Vite como única interface incorporada ao executável, sem reativar ou depender do documento HTML legado.

## 0.10.0 - 2026-08-24

### Nova interface oficial
- Substitui integralmente o documento HTML monolitico por uma interface React + TypeScript + Vite incorporada ao executavel e servida pelo WebView2, sem fallback para a interface legada.
- Preserva o .NET 9, o servico do Windows, as APIs Win32, o IPC, o motor e todos os contratos operacionais; a modernizacao fica concentrada na camada visual.
- Adiciona shell desktop, navegacao, topbar, controles de janela, Dashboard, sessao, atividade, gerenciador, biblioteca, presets, sistema, recomendacoes, configuracoes e atualizador na nova arquitetura.

### Texto e idiomas
- Corrige a origem dos simbolos e acentos quebrados com normalizacao UTF-8 recursiva para todo estado recebido do backend.
- Repara o catalogo historico de traducoes e incorpora seis idiomas ao pacote moderno, incluindo validacao real de texto cirilico.
- Adiciona selecao de idioma, primeiro uso e atualizacao do atributo de idioma da interface sem reconstruir a aplicacao.

### Qualidade e seguranca visual
- Gera automaticamente um contrato tipado com 287 campos e 45 acoes a partir do backend, impedindo divergencias silenciosas entre launcher e interface.
- Adiciona guards obrigatorios para codificacao, paridade do contrato, TypeScript, contraste, pacote incorporado e renderizacao visual.
- Valida 11 cenarios renderizados em Light e Dark, resolucoes de 1366 e 1920 px, Biblioteca, Sistema, Configuracoes, primeiro uso e idioma russo.
- Verifica automaticamente overflow horizontal, botoes cortados, sobreposicao de sidebar, intersecoes no Log Register, clipping, contraste e sinais de mojibake.

### Design System
- Centraliza temas, tipografia, superficies, controles, motion e iconografia em componentes reutilizaveis e tokens semanticos.
- Mantem a identidade visual limpa e contextual, com composicao editorial, menos cards aninhados e comportamento responsivo pela largura disponivel.

## 0.9.52 - 2026-08-24

### Corrigido
- Corrige 174 sequencias de texto duplamente codificadas no launcher, restaurando acentos e mensagens em portugues vindas do motor, da telemetria, dos presets e dos diagnosticos.
- Adiciona um guard de UTF-8 que bloqueia arquivos invalidos, caracteres de substituicao, bytes NUL e assinaturas comuns de mojibake antes da build.

### Interface
- Consolida Atividade do motor, Modo do motor e Gerenciador ao vivo em grupos visuais mais continuos, reduzindo retangulos aninhados e mantendo a leitura consistente nos temas claro e escuro.
- Refina Biblioteca, presets e paineis de energia para reutilizarem a mesma hierarquia de superficies, divisores e estados do sistema visual atual.

## 0.9.51 - 2026-08-24

- Evolui a fundacao visual do launcher para uma hierarquia inspirada no macOS 27, mantendo materiais translucidos concentrados em navegacao e controles e superficies solidas no conteudo.
- Reduz o excesso de cards aninhados na Dashboard ao transformar recursos, metricas e detalhes do motor em grupos continuos com divisores discretos.
- Refina os cards de modo com raios concentricos, selecao tonal e contraste consistente nos temas claro e escuro.
- Torna a verificacao visual mais deterministica ao aguardar a conclusao das transicoes de tema antes de medir contraste e geometria.
- Valida 52 cenarios visuais, incluindo Dashboard, Modo, Gerenciador, Biblioteca, modais, temas e resolucoes diferentes.
- Preserva integralmente motor, telemetrias, CPU/RAM/I/O/EcoQoS, Zero Ping, ShaderBoost, presets, servico e contratos WebView2/IPC.

## 0.9.50 - 2026-08-24

- Remove a superficie retangular de largura inteira que havia sido aplicada por engano atras da marca e dos controles da topbar.
- Mantem logo, titulo e acoes diretamente sobre o canvas em Light e Dark, preservando as superficies individuais dos controles.
- Corrige tambem o modo de transparencia reduzida para impedir que o retangulo reapareca por configuracao de acessibilidade do Windows.
- Preserva a area de arraste, os controles de janela, o layout e todos os contratos do motor e do WebView2.

## 0.9.49 - 2026-08-24

- Consolida a autoridade visual Golden Gate 27 em uma unica camada semantica, removendo a pilha de patches visuais que fazia cores, bordas, brilhos e retangulos legados reaparecerem de forma imprevisivel.
- Reconstroi o Modo do motor com cards arredondados independentes, altura natural, texto em fluxo normal, chips contidos e detalhes sem o grande fundo quadrado herdado.
- Uniformiza o Gerenciador de aplicativos em Light e Dark, com opcoes sempre legiveis, indicador segmentado compartilhado e estados manual/automatico coerentes com o tema.
- Limpa Atividade do motor e Log Register para que cada item tenha sua propria superficie, borda e altura, sem paineis retangulares por tras, texto escapando ou artefatos congelados de motion.
- Refina shell, sidebar, topbar e controles de janela com materiais funcionais restritos a navegacao e menus, selecao unica no sidebar e botoes de janela no estilo traffic light sem interferir no arraste.
- Alinha Biblioteca de jogos, toolbar, aviso Beta, cards, presets guiados, Atualizacoes e dialogo de energia ao mesmo contrato de superficies e contraste nos dois temas.
- Adiciona fallback visual para capas indisponiveis e impede imagens quebradas visiveis na Biblioteca.
- Expande a validacao visual para Dashboard, Modo, Gerenciador, Atividade, Log, Jogos, presets, energia e Atualizacoes em temas, resolucoes e escalas diferentes, incluindo contraste, clipping, sobreposicao e imagens quebradas.
- Nao altera motor, CPU/RAM/I/O/EcoQoS, Zero Ping, ShaderBoost, deteccao de jogos, presets, IPC ou servico do Windows.

## 0.9.48 - 2026-08-23

- Refina o motion Golden Gate com press/release mais fisico nos controles e popovers nascendo da origem visual com elasticidade discreta.
- Corrige a legibilidade dos controles segmentados do Gerenciador ao Vivo, evitando texto branco sobre selecao clara no tema claro.
- Reorganiza o acabamento do Modo do motor com cards arredondados, chips menos duros e textos em fluxo normal, sem blocos retangulares herdados.
- Remove o shimmer legado de botoes primarios para evitar brilho artificial e residuos visuais em temas claro/escuro.
- Aplica lift sutil em cards e blocos interativos sem transformar conteudo em Liquid Glass, preservando legibilidade e hierarquia.
## 0.9.47 - 2026-08-23

- Refina a hierarquia Apple/Golden Gate: Liquid-like fica concentrado em controles e navegacao, enquanto cards e blocos usam material padrao mais limpo e legivel.
- Suaviza os controles tonais no tema escuro para reduzir brilho artificial e sensacao de botao antigo.
- Reforca o recorte dos cards da Biblioteca para impedir retangulos/gloss antigos fora do raio visual dos cards.
## 0.9.46 - 2026-08-22

- Corrige residuos visuais do motion no sidebar, impedindo que o highlight de clique vaze como pilula/quadrado fora do botao selecionado.
- Endurece o tratamento do botao Otimizar agora para remover qualquer highlight/orbita legado preso na borda, mantendo apenas a superficie primaria estavel.
- Remove pseudos decorativos antigos de blocos de conteudo da Dashboard e Biblioteca para evitar retangulos/gloss fantasmas sobre cards e paineis.
## 0.9.45 - 2026-08-22

- Corrige o indicador animado do sidebar para ficar centralizado no item ativo em Light/Dark, sem vazar para fora da barra lateral durante a animacao.
- Remove o efeito conic bugado da borda do botao Otimizar agora e troca por um tratamento estavel de superficie/borda sem artefatos.

## 0.9.44 - 2026-08-22

- Refined the launcher with a stricter Apple-style material hierarchy: Liquid-like treatment stays on controls/navigation while cards and content blocks use clean, readable material surfaces.
- Removed the old sweeping/gloss content artifacts that created visible rectangular patches behind cards, activity blocks, mode cards, and game-library surfaces.
- Reworked topbar controls, macOS-style window dots, sidebar selection, game-library toolbar, update modal, activity analysis button, and segmented controls to respect Light/Dark themes consistently.
- Added a subtle animated border treatment to `Otimizar agora` while honoring reduced-motion preferences and preserving the existing WebView2/backend contracts.
## 0.9.43 - 2026-08-14
- Refinou os controles funcionais do launcher para uma aparencia tonal mais limpa nos temas claro e escuro, removendo o brilho retangular legado que deixava botoes e filtros com cara antiga.
- Corrigiu o segmented control do Gerenciador ao Vivo para manter contraste legivel nos dois temas e usar um indicador compartilhado em vez de botoes independentes.
- Corrigiu o popover de Aparencia na Biblioteca de Jogos para ficar acima dos filtros/cards e nao ser coberto pela toolbar.
- Neutralizou as cores antigas do modal de Atualizacoes, removendo blocos azulados e mantendo superficies consistentes com o tema atual.

# Changelog

## 0.9.5 - 2026-08-10

- Fixed the Modo do motor / Engine Mode panel so mode cards, selected-mode details, context, manual-rule and permission blocks now resolve through the semantic Light/Dark theme tokens instead of legacy dark gradients.
- Rebound Auto, Jogos, Competitivo, Live, Trabalho and Foco accents to the shared status/action token family, preserving color meaning without leaking old navy/gamer surfaces into Light Mode.
- Hardened the mode panel typography and badge colors so labels, values, selected states and status chips remain readable in both themes.
- Added a guard marker for the mode-deck theme alignment hotfix while preserving all existing layout geometry, responsiveness, WebView2 IPC and engine behavior.
- No engine behavior, CPU/RAM/I/O/EcoQoS, Zero Ping, ShaderBoost, presets, game detection, Windows optimizations or service contracts were changed by this release.

## 0.9.4 - 2026-08-10

- Added the permanent Smart Nap color contract with primitive palette tokens, semantic Light/Dark tokens and component-level tokens for controls, cards, labels, badges, status surfaces, shadows and focus rings.
- Added theme guards for token parity, hardcoded-color drift and contrast-critical component pairs so future visual changes are checked before reaching the launcher.
- Generated the first theme audit report documenting legacy color debt separately from the guarded token zone.
- Rebound existing launcher aliases to the new contract without changing the .NET 9, WebView2, HTML/CSS/JavaScript architecture or engine/service behavior.
- No engine behavior, CPU/RAM/I/O/EcoQoS, Zero Ping, ShaderBoost, presets, game detection, Windows optimizations or service contracts were changed by this release.

## 0.9.3 - 2026-08-10

- Added the first embedded Smart Nap Design System foundation for the current WebView2 HTML/CSS/JavaScript launcher, without introducing React, Vite, external style loading or a launcher rewrite.
- Introduced semantic aliases for color, surface, spacing, radius, typography, status, focus and motion tokens so future UI work can reuse consistent `sn-*` primitives instead of inventing values per feature.
- Added base primitives for `sn-button`, `sn-icon-button`, `sn-surface`, `sn-badge`, `sn-status`, `sn-popover`, `sn-sheet`, `sn-modal`, `sn-toast` and `sn-segmented` while keeping existing IDs/classes and WebView2 IPC contracts intact.
- Mapped existing safe controls to the new button semantics so hover, pressed, disabled, focus and primary/secondary action behavior is more consistent across the Dashboard.
- Added tabular-number treatment for key metrics, timers and live-manager values so telemetry reads more stable without changing layout geometry.
- No engine behavior, CPU/RAM/I/O/EcoQoS, Zero Ping, ShaderBoost, presets, game detection, Windows optimizations or service contracts were changed by this release.

## 0.9.2 - 2026-08-10

- Rethemed the Live Manager on top of the approved 0.9.1 dashboard: rows, metrics, decision cards, badges and policy controls now use the semantic Light/Dark token system instead of legacy navy surfaces.
- Fixed Light Mode contrast in the Live Manager so process names, manual-rule cards, metadata and control labels no longer look washed out or disabled.
- Removed the old always-green `Proteger` control treatment and moved the selected segmented-control indicator to the interaction-blue action token, keeping green reserved for real active/healthy states.
- Normalized Live Manager typography to the launcher UI font stack and preserved all existing row geometry, expansion, app policy commands and engine contracts.
- No engine behavior, CPU/RAM/I/O/EcoQoS, Zero Ping, ShaderBoost, presets, game detection, Windows optimizations or service contracts were changed by this release.

## 0.9.1 - 2026-08-10

- Added a real Smart Nap appearance system with `Sistema`, `Claro` and `Escuro` modes, persisted through the existing UI settings file and synchronized with the launcher state.
- Added first-paint theme bootstrapping in the dashboard so the selected/system appearance is applied before the CSS loads, avoiding a light/dark flash during startup.
- Introduced semantic color tokens for canvas, sidebar, surfaces, text hierarchy, borders, accent, status colors, shadows and modal materials.
- Refined the dark theme toward a more neutral premium base while preserving the current dashboard composition, card rhythm, sidebar, topbar, modals, Games library, Session Summary and Log Register structure.
- Added a separately designed light theme with a silver-gray canvas, white elevated surfaces, subtle borders, quiet shadows and the same Smart Nap orange identity.
- Added an Appearance control to the existing settings/language modal using the current segmented-control language, without creating a new page or redesigning the shell.
- Mapped existing launcher colors to semantic tokens so future visual work can use `--text-primary`, `--bg-surface`, `--accent-primary`, `--status-success` and related variables instead of spreading new hardcoded theme colors.
- Preserved the Log Register layout, height model, normal-flow cards and container-query behavior; this release only rethemes its surfaces, text, badges and scrollbars.
- Added regression coverage for the 0.9.1 version bump, theme persistence, launcher state contract, theme bootstrap, theme options and no-`transition: all` guard.
- No engine behavior, CPU/RAM/I/O/EcoQoS, Zero Ping, ShaderBoost, presets, game detection, Windows optimizations or service contracts were changed by this release.

## 0.9.0 - 2026-08-10

- Added the first Session Orchestrator UI contract: the dashboard now derives an optimized-session snapshot from existing game, Zero Ping, ShaderBoost, CPU-bound, memory, I/O, VRAM and background-app signals instead of adding separate permanent module cards.
- Added a compact `Sessao otimizada` strip inside Estado do motor for active game sessions, surfacing CPU, RAM reserve, Zero Ping, shader/cache, I/O and background coordination only when a real game context is present.
- Added a contextual session detail modal with the same modal stack used by the Games library, so session details open above existing popups without reintroducing hidden-behind-dialog bugs.
- Exposed Performance Reserve as a visual session margin based on detected physical RAM, without reserving memory or changing pagefile behavior.
- Surfaced Load Shield as a temporary session state when shader/loading or I/O pressure is already visible through existing engine signals.
- Improved Adaptive Aggression visibility in the app manager: apps on Auto can now show the current automatic tier, such as `Forte agora`, with a short reason without changing the selected control.
- Removed the PowerShell `-EncodedCommand` hardware probe and moved CPU/RAM/GPU/OS collection to native .NET WMI queries through `System.Management`.
- Added release-hardening support to the .NET 9 build pipeline: optional Authenticode signing, signature verification output, and generated release manifests with SHA-256 and signature metadata.
- Added anti-false-positive documentation for the 0.8.2 baseline and the staged hardening plan, preserving features while reducing suspicious implementation patterns.
- Kept Memory Stability Guard diagnostic/shadow behavior intact and avoided new process, Registry, power, affinity, pagefile, working-set or Windows tweak actions in this release.
- Added launcher regression coverage for the Session Orchestrator, Performance Reserve, Load Shield, Adaptive Aggression, signing/release metadata hooks and hardware-probe hardening.

## 0.8.2 - 2026-08-08

- Softened the preventive Game VRAM Priority path so it only targets unrelated browser/launcher helpers with real GPU or VRAM activity instead of memory-only background apps.
- Kept the game session root protected so helpers belonging to the active game are not treated as surrounding contention.
- Prevented the Game VRAM Priority preventive path from escalating to Deep priority/memory/I/O or applying CPU affinity; stronger containment stays reserved for real VRAM pressure.
- Raised preventive GPU/VRAM thresholds and reduced candidate weighting to avoid inconsistent stutter with very heavy foreground games while preserving the 0.8.x visual update.
- Kept the preset application flow inside the guided Games library modal, with a visible "Aplicando otimizações" / restore state that waits for backend confirmation instead of closing silently.
- Fixed the Games library modal stack so the "Modo já preparado" and energy review prompts always render above the guided preset modal instead of being hidden behind it.
- Added a guarded EA SPORTS FC 26 preset application path that finds the real LocalAppData `fcsetup.ini`, creates/validates backups, and updates only existing supported keys selected by the user.
- Expanded EAFC preset backups to cover the current LocalAppData settings file and legacy Documents settings without inventing files or forcing unsupported keys.
- Added regression coverage to lock the conservative VRAM behavior, EAFC recipe path, preset loading state, and modal stacking so future releases do not reintroduce early affinity, Deep containment, silent apply, or hidden prompts.
## 0.8.1 - 2026-08-02

- Added Game VRAM Priority as a preventive gaming-session guard: when a real game is detected, surrounding GPU/VRAM consumers can be softened before VRAM pressure becomes elevated or critical.
- Kept the game, foreground tree, Zero Ping protected process, streaming/audio/media apps, shader compilers, realtime-friendly processes, and user-protected apps out of the new VRAM priority containment path.
- Added a separate, bounded CPU-affinity budget for Game VRAM Priority helpers so the preventive path does not consume the older critical VRAM action budget.
- Preserved the existing VRAM Pressure Guard as the stronger reactive path for elevated/critical VRAM pressure while adding clearer telemetry through `GameVramPriorityActive` and `game-vram-priority-helper`.
- Added regression coverage to keep Game VRAM Priority enabled, ordered ahead of generic launcher-helper containment, and guarded against unsafe process targets.

## 0.7.4 - 2026-08-01

- Added Memory Stability Guard in shadow mode through the Core Service snapshot, tracking physical RAM, commit headroom, pagefile headroom, Windows low-memory notification, top process consumers, and browser-burst signals without changing pagefile, trimming globally, or acting like a RAM cleaner.
- Added Commit Headroom Guard and Browser Burst Shield diagnostics so heavy game plus browser scenarios can be classified as memory-pressure risk before any future containment action is enabled.
- Exposed Memory Stability Guard as a contextual engine-activity insight only when relevant, keeping stable sessions quiet and showing honest diagnostic states instead of invented fixes.
- Hardened Core Service status reporting so read-only status checks, install verification, service install, and service start no longer overwrite the live service snapshot with process-local IPC state.
- Improved Core Service IPC resilience with concurrent subscribe handling, a bounded connection cap, and backpressure for busy pipe states.
- Tightened the Core Service named-pipe ACL by removing broad authenticated-user write access while keeping local administrators, LocalSystem, and the interactive user path functional.
- Added restore identity checks based on process start time so stale restore snapshots do not target a reused PID.
- Cleaned successful Session Agent install logging so localized Windows command output does not leak mojibake into normal operational logs.
- Stabilized Games library hover rendering so polling does not remount unchanged cards and hover remains CSS-only with pointer-safe poster overlays.

## 0.7.3 - 2026-08-01

- Refined the guided game preset modal responsiveness so wide layouts keep two columns with discreet internal sidebar scrolling, while vertical and narrow layouts switch to a compact game summary above the configuration flow.
- Separated the preset modal footer into summary, technical-details toggle, and action areas so the toggle stays compact, the primary action keeps hierarchy on vertical screens, and the adjustment list remains the only main scroll region.
- Polished the vertical preset modal with compact adjustment cards, one-column technical detail stacks, a real install/preset/backup preview in the game-info disclosure, and an applied-without-changes footer state that avoids a dominant disabled CTA.
- Added responsive guards for technical-details modal states across horizontal and vertical viewports to prevent footer clipping, oversized toggles, and squeezed two-column portrait layouts.

## 0.7.2 - 2026-07-30

- Evolved the Games tab into a professional optimization library with a compact functional header, real summary counts, search, supported filters, sorting, and persisted grid/list view preference.
- Reworked game cards around one contextual primary action, a secondary actions menu, clearer install/running/preset states, reduced cover dominance, and a compact list view for larger libraries.
- Stabilized Games grid and list density so filtered single-game results keep normal card dimensions, list actions stay compact, pending banners respect active filters, and Portuguese UI copy keeps accents.
- Added real preset-applied metadata to the launcher state from `game-presets.state.json`, including selected counts, backup count, last-applied timestamp, restored state, and platform hints derived from detected paths.
- Rebuilt the game preset dialog as a guided review flow with recommended, advanced, backups, and history tabs, plus a technical-details toggle and safer anti-cheat scope copy for VALORANT.
- Polished the game preset dialog with accented Portuguese copy, a Design System toggle for technical details, structured real-PC hardware summary, a neutral restore action, sticky decision footer, and a dynamic apply CTA that distinguishes applied, changed, updating, retry, and pending states without inventing recipe data.
- Fixed the game preset technical-details state so expanded optimization cards scroll inside the review area while the sidebar, toggle, summary, close button, and decision actions remain reachable.
- Kept existing folder selection, automatic scan, preset application, backup, restore, and game-mode confirmation flows intact while making the UI explain impact, risk, reversibility, and backup behavior more clearly.

## 0.7.1 - 2026-07-30

- Started the Core Service v1 foundation with explicit protocol version, pipe name, migration capability list, health classification, telemetry freshness, and a versioned shared snapshot for the launcher.
- Added the first Core Pipe v1 request/response IPC surface over a local Named Pipe with explicit ACL, message size limits, `hello`, `getCapabilities`, `getSnapshot`, `getState`, `getEvents`, `getDiagnostics`, `ping`, and a heartbeat-stream `subscribe` bootstrap.
- Added the first Session Agent v1 foundation with `--session-agent`, `--session-agent-once`, foreground/fullscreen/idle/live observation, a local session snapshot, and `publishSessionContext` / `getSessionContext` Core Pipe commands.
- Added a least-privileged `SmartBackgroundNapSessionAgent` per-user logon task so the interactive-session observer can run alongside the Core Service without moving desktop detection into Session 0.
- Exposed Core Service health to the launcher state and activity feed so stale telemetry, recovery kicks, stopped service, missing install, and attention states can be surfaced without treating the launcher as the engine authority.
- Hardened install/update setup so the installer verifies the Core Service, Session Agent, startup tasks, refreshed engine telemetry, and running service state before reporting setup as ready.
- Improved game executable path recovery for protected games whose process path is hidden, including Steam/Epic/library-root discovery, learned path persistence, and Zero Ping QoS recovery from `PathPending` to active protection.
- Polished the Dashboard with the approved realtime-control instrument, refined engine activity panel, expandable insights, cleaner motor-mode section, and corrected desktop/vertical layout flow.
- Kept the current service safely scoped as a watchdog/user-session bridge instead of moving foreground, fullscreen, OBS, game detection, or privileged optimization logic into Session 0.

## 0.7.0 - 2026-07-29

- Added Smart SNAP Core Service as a Windows watchdog/broker for the engine, keeping the user-session game detector in charge while the service restarts the scheduled engine task if telemetry goes stale.
- Added service install/start/stop/status command-line controls and a shared service state file for launcher visibility.
- Kept service behavior narrow and safe: no Session 0 foreground guessing, no shader/game file manipulation, and no direct replacement of Zero Ping or ShaderBoost game detection.
- Reworked launcher responsiveness across the WPF/WebView shell, Dashboard, Games library, live manager, cards, modals, portrait layouts, and DPI handling with automated responsive visual guards.

## 0.6.6 - 2026-07-29

- Added generic game executable detection for Zero Ping, ShaderBoost, CPU-bound assist, and GPU/VRAM optimization, so unknown games can be detected by foreground/fullscreen, UDP, CPU, executable path, install roots, and related process hints instead of relying only on preset game names.
- Added executable path fallback through `Win32_Process.ExecutablePath` plus cached PID lookup when `Process.Path` is unavailable.
- Expanded game executable resolution through saved user paths, related process roots, common store/library roots, and bounded `.exe` search while keeping launcher/service/helper exclusions.
- Kept EA launcher/local host/anti-cheat helper processes blocked from becoming the active game even when broad EA path fragments exist in user config.

## 0.6.5 - 2026-07-29

- Added VRAM Action Mode: during protected gameplay with VRAM pressure, background browsers and launcher helpers using GPU/VRAM can receive stronger temporary containment.
- Applied a more aggressive but guarded action path for eligible helpers: lower priority, lower memory/I/O priority, and tighter CPU affinity, while preserving the game, anti-cheat, foreground tree, streaming/audio/media, and protected apps.
- Added configurable thresholds for VRAM action containment so the mode can be tuned without changing code.
- Tightened game lock-on so EA launcher/local host/anti-cheat helper processes are not treated as the active game when the real game is closed.

## 0.6.4 - 2026-07-29

- Added a saved game path fallback for protected games whose executable path is hidden by anti-cheat, letting Zero Ping and ShaderBoost recover the trusted game executable from `game-paths.user.json`.
- Merged built-in game path fragments with configured fragments so store-specific roots such as Battlefield/EA folders remain recognized even when the config supplies its own list.
- Improved ShaderBoost game anchoring for protected games so `GameRoot`, game update detection, cache inventory, and Zero Ping QoS path handling can work from a validated local install path.

## 0.6.3 - 2026-07-29

- Added Frame Stability Mode for ShaderBoost sessions: when shader cache is healthy but VRAM/CPU pressure is hurting frametime, bursty background browsers can receive temporary CPU affinity containment.
- Kept the protection conservative: games, anti-cheat, foreground trees, protected apps, stream/audio/media, and Zero Ping protected processes are not affinity-limited by this mode.
- Added configurable frame-stability thresholds for browser affinity containment during gaming.

## 0.6.2 - 2026-07-29

- Added ShaderBoost Gameplay Light Scan so cache inventory uses a lighter scan and recent cached inventory while a game is active, reducing CPU/disk contention during gameplay.
- Added ShaderBoost frame stability telemetry to flag when FPS instability is more likely VRAM/CPU pressure than shader-cache health.
- Exposed ShaderBoost scan mode and frame-stability reason in dashboard telemetry.

## 0.6.1 - 2026-07-28

- Removed the active power plan summary card from the main dashboard card row so ShaderBoost, Zero Ping, and pass metrics realign without the extra empty row.
- Fixed ShaderBoost localization keys so the dashboard card and telemetry line render the proper ShaderBoost name instead of raw i18n keys.
- Fixed ShaderBoost game detection to reuse the Zero Ping game anchor even when anti-cheat or process permissions hide the executable path.
- Prepared this as the local 0.6.1 test build before publication.

## 0.6.0 - 2026-07-28

- Added the first ShaderBoost / Shader Optimization Engine foundation as a safe observe-first system for GPU/API/driver detection, shader cache inventory, cache health classification, readiness scoring, driver/game invalidation detection, and compiler-process protection.
- Added ShaderBoost dashboard telemetry and NapScore fields for state, readiness, API, GPU/vendor, cache manager, cache size, recommendation, warmup method, and possible shader compilation detection.
- Added regression guards to keep ShaderBoost from becoming a destructive cache cleaner: the coordinator and inventory are not allowed to delete, move, or clear cache data.
## 0.5.60 - 2026-07-28

- Restored the launcher to the approved 0.5.45 dashboard visual while keeping the 0.5.60 backend, telemetry, and feature set.
- Expanded the 0.5.45-style dashboard bindings for the 0.5.60 backend: Zero Ping confidence/shield/QoS detail, GPU/VRAM pressure, GPU optimization context, CPU-Bound Assist, Stream Guard, engine health, and rollback audit metadata.
- Cleaned the in-app About copy so product history/version details stay in the changelog instead of the About summary.
- Strengthened foreground restore so apps, games, development tools, media apps, and streaming tools recover priority, memory priority, I/O priority, EcoQoS state, and safe affinity state when they become important again.
- Added stronger process-state safeguards, rollback tracking, cooldowns, protected-process filtering, and regression checks so background tweaks do not remain stuck on foreground apps.
- Added CPU-Bound Assist for games and heavy workloads: the engine reduces safe background contention around the active workload instead of blindly boosting everything.
- Added GPU/VRAM pressure awareness, including GPU helper detection and VRAM-pressure behavior that reduces surrounding pressure without touching drivers, clocks, overclocking, DNS, Winsock, or game input settings.
- Added streamer-safe behavior for OBS, Streamlabs, TikTok Studio, Discord/voice, capture, browser helpers, and encoder-sensitive sessions.
- Added the stronger Zero Ping stack: session classification, game/helper correlation, launcher filtering, UDP confidence, netcode shield metadata, QoS/DSCP readiness, and stricter lock-on that only reports active protection after UDP is confirmed on the game or related process tree.
- Added Game Shockwave / Process Start Radar style behavior so real games and serious foreground workloads receive immediate protection before slower UDP confirmation finishes.
- Preserved the beta Games library groundwork: game discovery, per-game community preset structure, backup/restore flow, apply gating, and restore-to-default support for file-based tweaks.
- Improved installation and update robustness with the .NET WebView-only runtime path, idempotent startup handling, first-run/admin setup safeguards, cleanup of old runtimes, internal update flow, and preservation of existing user settings.
- Restored the approved 0.5.45 dashboard look for the 0.5.60 release while adapting only the bindings needed for the new backend fields.
- Added regression coverage for core engine invariants so future changes do not silently weaken foreground restore, game detection, Zero Ping context, or rollback safety.

## 0.5.45 - Dashboard spacing and stability polish

- Refined the main dashboard hero so the Zero Ping and engine control area use space cleanly instead of leaving a large empty block.
- Kept the recent 0.5.x engine upgrades: stronger Zero Ping lock-on, better game/process classification, CPU-bound assist, GPU/VRAM pressure awareness, streamer-safe containment, and rollback/audit feedback.
- Kept the beta Games library work: per-game presets, restore-to-default flow for file-based tweaks, better local game discovery, and clearer preset confirmation.
- Kept the premium WebView launcher refresh, new logo/tray identity, improved layout behavior, and safer update/install flow.
- Preserved user settings during updates and avoided resetting optional features such as Zero Ping and Smart Learning.

## 0.4.13 - 2026-07-15

- Fixed Live Manager policy buttons so A/P/L/B/D update immediately after selection.
- Made per-app policies match both executable path and process name, which improves behavior for browsers and multi-process apps.
- Kept manual policy state visible in the dashboard before the next engine pass refreshes score data.

## 0.4.12 - 2026-07-15

- Rebuilt the README and About artwork with clean, generic product visuals and no truncated labels.
- Refreshed embedded documentation images used by the local About view and public site.

## 0.4.11 - 2026-07-15

- Fixed sidebar telemetry overflow for long current-context/app names and added hover titles for full values.

## 0.4.10 - 2026-07-15

- Added hover explanations for Auto, Protect, Light, Balanced, Deep, tier badges, cooldown, skip, admin, and OK action badges in the Live Manager.
- Included the root site build manifest so production deployment can find the static site build entrypoint.

## 0.4.9 - 2026-07-15

- Fixed update popup button alignment and prevented the automatic update toggle text from wrapping.

## 0.4.8 - 2026-07-15

- Fixed the update popup JavaScript so the automatic update toggle can switch off/on correctly.
- Made the update check action explicit and clickable from the popup.

## 0.4.7 - 2026-07-15

- Fixed the automatic update preference so the popup can switch between on/off immediately and persist correctly.
- Removed the PC Profile snapshot label from the launcher.
- Added the static-site package manifest required by the deployment platform.

## 0.4.6 - 2026-07-15

- Added an official GitHub Releases update checker inside the launcher with update, manual check, ignore-this-version controls, and a user-managed automatic-check preference.
- Added a public landing site that pulls the latest release and recent repository changes from GitHub automatically.
- Updated trust documentation so the network model is explicit: no telemetry and no user data uploads; update checks only read official GitHub release metadata.
- Fixed the first-run language selector labels so multilingual choices render cleanly.

## 0.4.5 - 2026-07-15

- Added Behavior Engine, a local per-app profiler that learns from aggregate app behavior instead of treating every child process as a separate app.
- Behavior profiles track CPU sample, memory footprint, private memory, handle/thread pressure, burst history, working-set trim result, refault after trim, and foreground wake events.
- Nap tier decisions can now use behavior confidence to soften apps that wake often or refault memory, and to deepen apps proven to be idle and efficient to trim.
- Fixed tray tooltip refresh so hovering/opening the tray menu requests fresh RAM/app/purge data instead of feeling frozen.
- Added Behavior Engine telemetry and badges to the WebView2 launcher.
- Refined the dashboard intelligence section so core behavior profiling and optional Smart Learning are presented clearly without crowding the control center.
- Reworked the WebView2 launcher frame with a dark custom window surface, reliable native drag handling, responsive layout fixes, and a clearer clickable Start with Windows control.

## 0.4.4 - 2026-07-15

- Fixed GPU VRAM detection by preferring driver-reported video memory when Windows exposes capped adapter-memory values.
- Fixed CPU frequency display: the dashboard now labels base clock correctly and calculates live effective clock from processor performance counters when available.
- Removed misleading frozen base-clock style output when Windows only exposes static CPU clock data.
- Fixed the native maximize button so the WebView2 launcher fills the Windows work area instead of opening in a half-sized capped window.
- GPU driver detail now shows vendor-friendly labels when safely inferable instead of exposing raw OS driver identifiers as the primary display value.

## 0.4.3 - 2026-07-15

- Added live CPU clock telemetry using native Windows power information so the dashboard no longer shows a frozen base frequency.
- Expanded the PC Profile panel with GPU VRAM, driver/display details, pagefile availability, memory load, and richer system memory summary.
- Added a polished GitHub social preview banner at `docs/images/smart-nap-social-preview.png` and updated the README hero image.
- Embedded the new social preview asset in the single EXE runtime so the local README view resolves correctly.

## 0.4.2 - 2026-07-15

- Added a dark native Windows frame for the WebView2 launcher so the title bar no longer appears as a bright white strip on dark systems.
- Added a PC Profile panel with CPU, RAM, GPU, OS, installed memory, free memory, module count, RAM speed, and module model when Windows exposes those details.
- Added a richer tray tooltip with free RAM, managed app count, and reclaimed memory from the last optimization pass.
- Cached hardware discovery so the launcher can show system specs without keeping a heavy monitor running in the background.
- Refined dashboard spacing for the new telemetry block while preserving native move/resize behavior.

## 0.4.1 - 2026-07-15

- Grouped Live Manager and Nap Score entries by app identity, so multi-process apps such as browsers appear once with an instance count instead of repeating every process.
- Updated apply summaries to count unique apps as `targets` while keeping the touched process count available as `processes`.
- Kept per-process actions under the hood, so the engine still tunes each child process safely.

## 0.4.0 - 2026-07-13

- Added Intent Engine telemetry for Desktop, Gaming, Media/Call, Download/Install, and Memory Pressure sessions.
- Added Foreground Switch Accelerator state to detect apps that are brought back often and protect fast-wake targets more intelligently.
- Added per-game profile state so gaming sessions can learn pressure patterns without using broad power-plan or driver tweaks.
- Added Contention Radar JSON output and dashboard telemetry for CPU, memory, burst, guard, and managed-process pressure.
- Added Media/Call Protection and Download/Launcher Guard to avoid false positives on active voice, media, launcher, and install/update workloads.
- Added Memory Pressure Governor 2.0 with Normal, Moderate, Elevated, and Critical thresholds.
- Added per-app policies from the Live Manager: Auto, Protect, Light, Balanced, and Deep.
- Added policy, role, guard, intent, and fast-wake badges to the WebView2 Live Manager.
- Versioned the extracted runtime folder so updates can use a fresh engine even if an older runtime folder has restrictive permissions.
- Fixed a PowerShell `$PID` collision in foreground switch tracking.
- Improved status output so protected/guarded apps are visible during diagnostics.

## 0.3.6 - 2026-07-13

- Rebuilt the GitHub README as a professional product overview with a clearer pitch, visual tour, trust model, and install flow.
- Replaced the old SVG preview images with polished PNG product artwork.
- Added a reproducible README image renderer under `tools/art`.
- Embedded the README artwork in the EXE runtime so the local README shortcut can resolve the new images.
- Updated SEO and repository metadata copy for the refreshed positioning.

## 0.3.5 - 2026-07-13

- Fixed Smart Learning persistence when the runtime config is refreshed without the learning key.
- Added a dedicated local Smart Learning preference file and automatic sync back into the nap engine config.
- Added a writable per-user config override so older runtime config files with restrictive permissions cannot disable Smart Learning.
- Added migration from the latest learning toggle event in the local log, so existing users keep their last choice after updating.
- The apply path now syncs Smart Learning before each manual or automatic optimization pass.

## 0.3.4 - 2026-07-13

- Added optional Smart Learning mode as an extra power toggle inside the launcher.
- Smart Learning builds local per-app profiles from memory pressure, CPU bursts, nap tier outcomes, and foreground wake events.
- Learned fast-wake apps stay lighter so frequent Alt+Tab targets can recover faster.
- Heavy idle background apps can receive stronger nap decisions when system memory pressure rises.
- Added an in-app explanation/confirmation panel before enabling Smart Learning.
- Added dashboard telemetry for learned profiles and current memory pressure.
- Added Permission Guard: the launcher lists apps that refused process changes and can request one UAC administrator pass for them.
- Config extraction now merges new default settings without overwriting existing user choices.

## 0.3.3 - 2026-07-13

- Migrated the main launcher to .NET 9 with a WebView2 dashboard.
- Added a modern embedded web UI with live manager, telemetry, event stream, responsive layout, and language picker.
- Added first-run and persistent UI language support for Portuguese BR, English, Russian, Spanish, French, and German.
- Added adaptive nap tiers: Light, Balanced, and Deep.
- Added foreground restore through a native fast path for priority, memory priority, I/O priority, and EcoQoS restore.
- Reduced foreground wake latency for quicker app switching.
- Added cooldown-aware working-set trimming to avoid repeatedly hammering the same process.
- Improved fullscreen-aware and burst-aware scoring.
- Released WebView2 resources when the dashboard is closed or minimized to tray so the background helper stays lighter during games.
- Updated the single-EXE build path to `net9.0-windows`.

## 0.1.3 - 2026-07-12

- Added Foreground Wake Restore from the tray when the active window changes.
- Added temporary protection for newly foreground and active high-CPU apps.
- Added fullscreen-aware thresholds for safer aggressive passes during games or fullscreen workloads.
- Added burst history for repeated background CPU spikes.
- Added Nap Score JSON reports and app menu access.
- Kept the watcher lightweight: no persistent PowerShell worker is left running.

## 0.1.2 - 2026-07-12

- Removed external social references from the app, docs, license, SEO copy, release material, and dashboard preview image.
- Added optional low process I/O priority for safe background apps to reduce disk contention during gaming and multitasking.
- Added I/O priority state capture and restore support.
- Updated security documentation and safety report language for the new process-level I/O setting.

## 0.1.1 - 2026-07-12

- Added product/version metadata and an `asInvoker` Windows manifest.
- Added an in-app safety report with executable SHA-256, runtime path, task status, and security posture.
- Added a public security model document for advanced audits.
- Automatic mode now uses a managed per-user startup copy for the single-EXE release.
- Expanded release notes around Windows trust, privacy, and local-only behavior.

## 0.1.0 - 2026-07-12

Initial public release.

- Added the all-in-one `SmartBackgroundNap.exe` dashboard.
- Added single-file release packaging with embedded runtime scripts, config, README text, and icon asset.
- Added toggle-based automatic mode and startup controls.
- Added optimize-now, restore, logs, config, folder, README, and GitHub actions.
- Added inline action progress and result feedback.
- Added single-instance behavior so opening the EXE brings up the existing tray app.
- Added built-in "start with Windows" tray startup control.
- Updated scheduled tasks to call the EXE directly.
- Moved logs and restore snapshots into the app folder for portable releases.
- Added Smart Background Nap automatic scheduled optimizer.
- Added safe background process classification.
- Added protected app, system, and game path rules.
- Added active high-CPU workload protection.
- Added low memory priority, below-normal process priority, EcoQoS, and working set trim support.
- Added tray indicator with compiled C# WinForms executable.
- Added icon assets.
- Added browser-only fallback mode.
- Added manual, automatic, watch, status, restore, install, and uninstall commands.
