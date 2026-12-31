# Auditoria de performance do painel JDF · US-021

## Resultado

Em produção, com 500 categorias e CPU 4× mais lenta, a mediana entre o clique e o segundo callback de animação caiu de **178,5 para 95,2 ms**. O fechamento passou de **59,1 para 32,0 ms**. A abertura atingiu a meta de 100 ms na mediana, com pico de 138 ms. Ainda houve tarefas longas e intervalos irregulares entre quadros.

## Método

Usei Chrome 159.0.8154.113 headless no Windows, Playwright e Chrome DevTools Protocol. A simulação de CPU usou `Emulation.setCPUThrottlingRate` com fator 4. O navegador executou a interface administrativa com React StrictMode, um roteador em memória e serviços simulados. A compilação de produção usou o Vite do projeto com uma entrada temporária para as fixtures. O build normal também foi verificado separadamente.

- Cada módulo usou registros fictícios. O carregamento simulado da coleção levou 100 ms. As configurações indicavam catálogo desligado. As chamadas aos serviços medem invocações da aplicação, sem estimar tráfego, custo ou latência do Firebase.
- A medição de abertura e fechamento começou após um ciclo de aquecimento. Para cada clique, medi do timestamp do evento até o segundo `requestAnimationFrame`. Esse intervalo inclui uma oportunidade de pintura e serve como aproximação da resposta visual. Ele não mede o instante exato de apresentação na tela nem o fim da animação.
- O ensaio principal teve 20 ciclos, com 220 ms de espera após abrir e 90 ms após fechar. As esperas pertencem ao teste. O Chrome registrou `longtask`, intervalos entre callbacks e eventos de `devtools.timeline`. O React Profiler foi usado apenas em desenvolvimento.
- O teste de digitação enviou 45 caracteres com intervalo solicitado de 8 ms. Em seguida, alternou a visibilidade 10 vezes. As amostras de imagens incluem a primeira seleção e uma substituição do mesmo JPEG sintético de 3200 × 2400, com 6.176.127 bytes. O envio foi simulado.
- Os resultados descrevem uma execução por condição. A comparação de blur usou cinco ciclos por variante. O Chrome headless apresentou intervalos de callback de 5,6 ms na mediana. Essa cadência não permite afirmar que o dispositivo exibiu 60 FPS.

## Produção com CPU 4×

| Cenário | Abertura antes | Abertura depois | Fechamento antes | Fechamento depois |
|---|---:|---:|---:|---:|
| Categorias, 500, 1440 px, claro, 20 ciclos | 178,5 ms | 95,2 ms | 59,1 ms | 32,0 ms |
| Marcas, 10, 390 px, escuro, 5 ciclos | 124,0 ms | 65,9 ms | 44,5 ms | 29,9 ms |
| Categorias, 100, 360 px, claro, 5 ciclos | 154,5 ms | 76,9 ms | 50,8 ms | 27,4 ms |
| Marcas, 500, 1440 px, escuro, 5 ciclos | 168,4 ms | 86,2 ms | 51,9 ms | 27,9 ms |

Os valores são medianas. Repeti os dois ensaios móveis depois de limitar a reserva de espaço para a barra de rolagem ao desktop. Também conferi abertura, fechamento, foco, bloqueio da rolagem de fundo e ausência de rolagem horizontal em 320, 360, 390, 768, 1440 e 1920 px nos dois temas. Nos 20 ciclos principais, o máximo de abertura passou de 194,4 para 138 ms. A quantidade de tarefas acima de 50 ms caiu de 49 para 22, com máximo de 177 e 121 ms, respectivamente. O número de intervalos entre callbacks acima de 25 ms passou de 65 para 62. A duração dos ensaios variou com o tempo de resposta e as animações.

| Categorias, 500 registros | Antes | Depois |
|---|---:|---:|
| Digitação, mediana | 11,8 ms | 11,5 ms |
| Digitação, percentil 95 | 53,2 ms | 19,5 ms |
| Digitação, máximo | 111,5 ms | 55,1 ms |
| Visibilidade, mediana | 21,7 ms | 23,1 ms |
| Visibilidade, máximo | 31,8 ms | 29,8 ms |
| Leituras de configuração até o fim dos 20 ciclos, incluindo aquecimento | 21 | 1 |
| Recalcular estilos, soma dos eventos | 3.353 ms | 1.902 ms |
| Layout, soma dos eventos | 166 ms | 277 ms |
| Paint, soma dos eventos | 706 ms | 1.004 ms |

As somas de eventos do Chrome incluem trabalho em diferentes etapas e podem se sobrepor. Layout e Paint aumentaram nesta execução. A queda no tempo de resposta não se repetiu em todas as métricas. No teste de Marcas com 10 registros, a digitação teve mediana de 9,1 ms e um pico de 102,2 ms após as mudanças.

## Desenvolvimento com CPU 4×

| Categorias, 500 registros | Antes | Depois |
|---|---:|---:|
| Abertura, mediana de 5 ciclos | 545,8 ms | 150,9 ms |
| Fechamento, mediana de 5 ciclos | 357,4 ms | 70 ms |
| Digitação, mediana de 45 caracteres | 50 ms | 39,4 ms |
| Digitação, máximo | 474,8 ms | 134,9 ms |
| Alternância de visibilidade, mediana | 65,7 ms | 55,8 ms |
| Commits da listagem nos 5 ciclos | 10 | 0 |
| Commits do componente de imagem durante digitação | 46 | 0 |

O ambiente de desenvolvimento inclui instrumentação, verificações adicionais do React e a segunda execução de efeitos pelo StrictMode. O custo do Profiler também faz parte desses tempos. Para avaliar a experiência de uso, priorize a coluna de produção.

## Diagnóstico e intervenções

- **React**. Na abertura e no fechamento, a página recalculava a pesquisa, criava uma nova fatia de registros e recriava funções. Em cinco ciclos no desenvolvimento, o Profiler registrou 10 commits de `CatalogRows` com mediana de 237,5 ms. O primeiro caractere também provocava um commit de 265,7 ms ao registrar a edição pendente. A listagem passou a receber referências estáveis. O estado continua local ao editor, e a imagem mantém suas propriedades durante a digitação.
- **Validação**. A cada renderização, o formulário filtrava todos os outros itens e normalizava seus nomes novamente. Agora a página cria índices por nome e identificador quando a coleção muda. A pesquisa reutiliza os nomes normalizados. A validação de gravação continua independente e detecta duplicatas antigas. A digitação do nome e a prévia do slug seguem imediatas.
- **Firestore**. O StrictMode executava duas leituras da coleção na montagem e duas das configurações por abertura. A montagem agora compartilha apenas a promessa em andamento. A configuração é consultada por carregamento ou atualização da lista. Alterações feitas em outra sessão podem exigir atualizar a lista para refletir a nova visibilidade. O controle transacional de gravações permanece ativo.
- **Estilos e foco**. No perfil intermediário, o Chrome registrou recálculos de estilo atingindo 1.191 e 1.069 elementos na abertura, inclusive ao focar o nome. Um teste isolado da folha de bloqueio de rolagem mostrou custo relevante. O painel usa uma regra CSS de bloqueio enquanto o editor está aberto. O conteúdo do Radix continua responsável pelo foco, Escape e interação externa.
- **Efeitos**. Em produção, a mediana de abertura em cinco ciclos sem blur foi 169,2 ms antes e 86,2 ms depois. Com 2 px, foi 166,3 e 80,2 ms. O teste principal com 4 px usou 20 ciclos. A amostra curta e a variação entre execuções não demonstram um ganho consistente ao retirar o efeito. Mantive o blur fixo em 4 px.
- **Animações**. O overlay usa opacidade por 120 ms. O modal usa transformação e opacidade em 150 ms na entrada e 120 ms na saída. Botões e hover usam 100 ms e switches usam 120 ms. Os controles compartilham tokens de duração e curva. A sombra da área de upload muda sem interpolação. O modo de movimento reduzido continua disponível.

## Imagens

| Intervalo até o serviço simulado | Antes | Depois |
|---|---:|---:|
| Marca, seleção e substituição | 2.198 / 2.125 ms | 1.100 / 1.078 ms |
| Categoria, seleção e substituição | 2.724 / 2.947 ms | 1.329 / 1.352 ms |

O editor já carregava o componente pesado sob demanda. O processamento agora libera o canvas intermediário e usa a biblioteca local de compressão em Web Worker quando o navegador dispõe de Worker e OffscreenCanvas. O Chrome registrou quatro workers nas quatro operações, contra zero antes. Os tamanhos de saída se repetiram nas duas versões, com 1.053.029 bytes para a marca e 1.115.025 para a categoria.

Ainda houve tarefas de até 312 ms no ensaio de imagens. O recorte e o preparo inicial usam canvas na thread principal. A medição inclui a leitura da fixture, a prévia e a compressão, portanto não atribui o pico inteiro a uma operação específica. As URLs de prévia foram revogadas. Após as quatro operações, restou uma URL de script reutilizada pela biblioteca ao longo da sessão.

## Memória

Coleta de lixo solicitada via CDP após o aquecimento e a cada cinco ciclos. Valores de heap JS em KiB.

| Versão | Inicial | 5 | 10 | 15 | 20 |
|---|---:|---:|---:|---:|---:|
| Antes | 8.915 | 10.051 | 10.268 | 10.454 | 10.498 |
| Depois | 8.418 | 9.362 | 9.561 | 9.668 | 9.717 |

O número de nós DOM e listeners permaneceu em 1.115 e 411 em todas as coletas do ensaio principal. O crescimento do heap desacelerou, mas ainda ocorreu até o ciclo 20. A amostra não permite excluir retenção de memória. O heap JS também não inclui toda a memória de imagens, GPU ou processos auxiliares.

## Componentes compartilhados

A inspeção de código encontrou transição de largura na sidebar, removida para evitar recalcular o espaço do conteúdo em cada quadro. A seta continua animada. Os outros diálogos e drawers usam a base de Radix com bloqueio de rolagem próprio e podem ter custo semelhante. Dropdowns e tooltips usam posicionamento em portal. O seletor é nativo. As rotas administrativas não têm uma animação geral de página. Esses componentes foram inspecionados, sem atribuir a eles os tempos medidos no editor.

## Limitações e próximos gargalos

O teste móvel usa dimensões emuladas. Não cobre GPU, bateria, teclado virtual ou rolagem de um aparelho físico. O build de medição usa uma entrada isolada, sem a navegação inicial, autenticação real, Firestore ou ImageKit. Os dados de produção simulados não incluíram miniaturas nas listas. Os testes com imagem usaram um arquivo sintético e não mediram a rede.

Uma sessão mais longa com snapshots de heap pode distinguir caches de retenção. Para reduzir os picos restantes, as áreas prioritárias são o desenho do recorte, a montagem de componentes Radix e o custo de estilo em listas extensas. O modo de organização com todas as linhas simultâneas merece medição própria.

## Verificações e arquivos

- `npm run lint`, `npm run typecheck` e `npm run build` passaram, incluindo a verificação do build.
- `npm test -- --maxWorkers=4` passou com 231 testes. `npm run test:firebase` passou com 111 testes nos emuladores locais.
- Catálogo em `src/modules/catalog` com alterações em `CatalogPage.tsx`, `CatalogEditor.tsx`, `classification-model.ts`, `classification-store.ts` e `CatalogPage.test.tsx`.
- Design system em `src/shared/ui` com alterações em `admin-editor.tsx`, `admin-editor.css`, `admin-image.css`, `button-variants.ts` e `switch.tsx`. Os tokens ficam em `src/shared/styles/tokens.css`.
- Compressão em `src/shared/images/prepare-image.ts` e navegação em `src/modules/admin-panel/AdminLayout.tsx`.

A auditoria foi local, sem deploy.
