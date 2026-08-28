# Smart Nap 0.12.2

Esta atualização aprofunda a confiabilidade do motor, elimina concorrência entre passes, limita logs e snapshots, protege processos contra troca de PID e torna `Status` e `Ver análise` realmente passivos. Ela também preserva o novo menu da bandeja, a inicialização automática moderna, a interface React e os materiais reais do Windows.

## Principais novidades

- Substitui a interface HTML legada por um frontend oficial em React, TypeScript e Vite, incorporado ao executável .NET 9.
- Adiciona Mica e Acrylic nativos via DWM no Windows 11, Acrylic compatível no Windows 10 e fallback sólido automático quando composição, transparência ou materiais não estão disponíveis.
- Mantém a legibilidade em Light e Dark com superfícies neutras, transparência restrita ao shell e materiais sólidos nos blocos de conteúdo.
- Adiciona a escolha persistente `Sistema`, `Mica`, `Acrílico` ou `Sólido` na aparência do launcher.
- Reconstrói o menu da bandeja como um flyout WPF compacto, com Acrylic, cantos nativos, teclado, acessibilidade e fechamento correto ao clicar fora ou pressionar Esc.
- Abre o flyout tanto no clique normal quanto no clique direito e recupera o foco quando a barra do Windows tenta fechá-lo durante a própria abertura.
- Corrige definitivamente a camada invisível que bloqueava opções como `English` e `Claro` na topbar.
- Refaz o arraste da janela para iniciar somente após movimento real, sem transformar clique simples no topo em restauração da janela.

## Interface e organização

- Reorganiza Dashboard, atividade, modos, gerenciador, biblioteca, presets, sistema e configurações para aproveitar melhor a área útil e reduzir scroll desnecessário.
- Remove retângulos, brilhos e fundos herdados que apareciam atrás de cards, botões e regiões da topbar.
- Melhora contraste, tipografia, estados selecionados, motion, sidebar, controles segmentados e botões nos dois temas.
- Corrige textos com mojibake, símbolos quebrados e termos técnicos que não deveriam aparecer para o consumidor.
- Simplifica a aba Sistema para apresentar saúde, recomendações e condições do Windows em linguagem de produto.
- Refina o preset guiado para separar conteúdo rolável e ações sem criar uma placa quadrada atrás de `Aplicar preset`.

## Inicialização e compatibilidade

- Corrige o botão `Iniciar com o Windows` para usar o registro do usuário sem depender de elevação.
- Corrige a verificação pós-instalação para reconhecer essa inicialização moderna, em vez de exigir a antiga tarefa do tray.
- Remove rotinas antigas que apagavam o registro de inicialização logo após um reparo bem-sucedido.
- Mantém serviço, Session Agent, tray e tarefa automática apontando para a cópia gerenciada em `%LOCALAPPDATA%\Programs\SmartBackgroundNap`.
- Preserva fallback seguro para Windows sem Mica, Alto Contraste, sessão remota ou falha na composição DWM.

## Motor e confiabilidade

- Serializa passes manuais, automáticos e do Browser Nap, impedindo execuções sobrepostas e filas duplicadas em trocas rápidas de janela.
- Revalida identidade, caminho, início e foco antes de aplicar ou restaurar ajustes, evitando agir sobre PID reutilizado ou app recém-ativado.
- Restringe a restauração rápida à árvore real do aplicativo em foco e libera os handles usados nesse fluxo.
- Centraliza estados em escrita atômica entre processos, com retry, flush durável, recuperação controlada e limpeza de temporários antigos.
- Limita o log operacional e cada histórico a 8 MB, inclusive arquivos legados maiores; consultas passam a ler somente o trecho final necessário.
- Remove a escrita duplicada do Session Agent, corrige a repetição de eventos do ShaderBoost e limita snapshots históricos a 20 por worker.
- Faz `Status` não alterar nenhum arquivo, política ou observação e permite que `Ver análise` grave somente seu snapshot dedicado.
- Corrige o score da análise e protege o Browser Nap contra PID reutilizado, mudança tardia de foco e restauração de processos sem relação.

## Validação executada

- 44 verificações estáticas do tray, materiais, fechamento externo, comandos e fallback: OK.
- Contrato frontend/backend: 292 campos e 46 ações: OK.
- TypeScript, UTF-8, contraste, empacotamento e seletor da topbar: OK.
- 26 cenários visuais em Light e Dark: OK.
- Flyout nativo: Acrylic DWM, canto arredondado, captura 336 x 581 e fechamento por perda de foco: OK.
- Ciclo real do host WPF: primeira abertura, fechamento, segunda abertura e segundo fechamento: OK.
- Matriz nativa com 12 cenários de Mica, Acrylic e Sólido para Windows 10/11 e materiais indisponíveis: OK.
- Build .NET 9 Release sem avisos: OK.
- Instalação local, serviço, Session Agent, tray e telemetria: OK.
- Guards do motor, sintaxe Windows PowerShell e proibição dos caminhos legados de I/O: OK.
- Smoke isolado de `Status`, Browser Nap e `Ver análise`: OK.
- Smoke .NET com 48 gravações concorrentes, rotação acima de 8 MB, leitura limitada e zero temporários residuais: OK.

## Artefato

- Arquivo: `SmartBackgroundNap.exe`
- Versão: `0.12.2`
- Tamanho: `8.137.118 bytes`
- SHA-256: `0E8146FD33BEFFF08CBFA7B0AC5F22CA51D492E30CA25167EF71587C57BE6971`
- Assinatura: `NotSigned`

## Escopo

Esta atualização não muda os limiares ou a intenção das políticas de CPU, RAM, I/O, EcoQoS, Zero Ping, ShaderBoost e presets. Ela reforça a execução, persistência, observação, restauração e concorrência dessas políticas.
