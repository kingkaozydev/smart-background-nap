# Smart Nap 0.12.0

Esta atualização consolida a nova interface React do Smart Nap e aproxima o launcher de uma experiência desktop nativa, com materiais reais do Windows, controles mais fluidos e fallback seguro para computadores sem suporte visual moderno.

## Principais novidades

- Substitui a interface HTML legada por um frontend oficial em React, TypeScript e Vite, incorporado ao executável .NET 9.
- Adiciona Mica e Acrylic nativos via DWM no Windows 11, Acrylic compatível no Windows 10 e fallback sólido automático quando composição, transparência ou materiais não estão disponíveis.
- Mantém a legibilidade em Light e Dark com superfícies neutras, transparência restrita ao shell e materiais sólidos nos blocos de conteúdo.
- Adiciona a escolha persistente `Sistema`, `Mica`, `Acrílico` ou `Sólido` na aparência do launcher.
- Reconstrói o menu da bandeja como um flyout WPF compacto, com Acrylic, cantos nativos, teclado, acessibilidade e fechamento correto ao clicar fora ou pressionar Esc.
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
- Mantém serviço, Session Agent, tray e tarefa automática apontando para a cópia gerenciada em `%LOCALAPPDATA%\Programs\SmartBackgroundNap`.
- Preserva fallback seguro para Windows sem Mica, Alto Contraste, sessão remota ou falha na composição DWM.

## Validação executada

- 41 verificações estáticas do tray, materiais, fechamento externo, comandos e fallback: OK.
- Contrato frontend/backend: 292 campos e 46 ações: OK.
- TypeScript, UTF-8, contraste, empacotamento e seletor da topbar: OK.
- 26 cenários visuais em Light e Dark: OK.
- Flyout nativo: Acrylic DWM, canto arredondado, captura 336 x 581 e fechamento por perda de foco: OK.
- Matriz nativa com 12 cenários de Mica, Acrylic e Sólido para Windows 10/11 e materiais indisponíveis: OK.
- Build .NET 9 Release sem avisos: OK.
- Instalação local, serviço, Session Agent, tray e telemetria: OK.

## Artefato

- Arquivo: `SmartBackgroundNap.exe`
- Versão: `0.12.0`
- Tamanho: `8.104.350 bytes`
- SHA-256: `DB65624EC1B7B7899300042EADDEC16B2876FEAC1676F8ABE5E48C26BCC5DF3A`
- Assinatura: `NotSigned`

## Escopo

Esta atualização moderniza launcher, instalação e experiência visual. Não altera as políticas centrais de CPU, RAM, I/O, EcoQoS, Zero Ping, ShaderBoost, presets, detecção de jogos ou IPC do motor.
