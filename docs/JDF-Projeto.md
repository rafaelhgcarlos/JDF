# JDF Materiais e Serviços Elétricos

**Proposta de produto e backlog inicial · 15/12/2026**  
Referência da marca — [@jdf.eletricagta](https://www.instagram.com/jdf.eletricagta/) · “Crescendo junto com você!”

A JDF divulga materiais elétricos, hidráulicos, ferragens e manutenção elétrica. O site deve transformar uma visita pelo Instagram ou por uma busca local em uma conversa de orçamento. O lojista deve publicar uma novidade pelo celular sem depender do desenvolvedor.

## Decisões de lançamento

| Versão | Entrega | Como validar |
|---|---|---|
| 1.0 · P0 | Institucional, serviços, portfólio, contato e administração | O lojista publica uma foto pelo celular e um visitante abre o WhatsApp com o serviço identificado. |
| 1.5 · P1 | Catálogo opcional, ofertas e lista de orçamento | O visitante encontra itens, ajusta quantidades e revisa o pedido antes de abrir a conversa. |
| Incrementos · P2 | Depoimentos, instalação como app, métricas e histórico | Priorizar conforme o uso da loja. |
| 2.0 · Em avaliação | Estoque, pedidos, pagamentos e entrega | Definir operação, custos e responsáveis antes de assumir vendas online. |

A vitrine pode estrear com o catálogo desligado. O protótipo mostra também recursos da versão 1.5 para facilitar a avaliação. Os exemplos de produtos e serviços precisam de aprovação. Confirmar com o proprietário o número comercial, endereço, município, horários, área atendida, serviços efetivos, fotos autorizadas e política de preços. Pedir o logotipo original em vetor.

## Experiência e conteúdo

- **Início** — marca, navegação, chamada comercial, orçamento e acesso a serviços. Categorias, destaques, portfólio, depoimentos e localização aparecem quando houver conteúdo publicado. Evitar espaços vazios.
- **Serviço** — problema atendido, descrição, fotos, área de atendimento e botão “Pedir orçamento”. A mensagem deve indicar o serviço. Exemplo a validar com a loja — manutenção de ventiladores.
- **Catálogo** — busca por nome ou referência, filtros de marca e categoria, fotos, unidade, disponibilidade e preço opcional. Começar com elétrica, hidráulica, ferragens, ferramentas, iluminação, fios e cabos. Adicionar outras categorias conforme o estoque.
- **Lista de orçamento** — não exige login. Persistir no aparelho apenas identificadores e quantidades. Conferir disponibilidade ao abrir a lista. Se o preço estiver ausente, exibir “Sob consulta”. Não tratar uma consulta como reserva ou venda.
- **Painel** — atalhos para novo serviço, produto e promoção. Fluxo de edição com foto da câmera ou galeria, recorte, compressão, prévia, rascunho e publicação. Permitir ocultar sem excluir e confirmar ações destrutivas.
- **Configurações** — editar marca, textos, redes, WhatsApp, endereço, mapa, horários e visibilidade por seção. Permitir troca de senha e saída da conta.

### Exemplo de mensagem para revisão pelo cliente

> Olá, JDF! Gostaria de consultar o preço e a disponibilidade destes materiais.
>
> - 10 m de cabo flexível 2,5 mm²
> - 3 tomadas de 20 A
> - 5 lâmpadas LED de 12 W
>
> Vocês têm esses itens para retirada?

### Identidade visual

| Uso | Cor proposta |
|---|---|
| Cabeçalho e base | Azul profundo `#102A56` |
| Elementos institucionais | Azul `#356B99` |
| Ações principais | Laranja `#FF7816` com texto escuro |
| Raio e detalhes | Amarelo `#FFCC00` |
| Superfícies | Branco `#FFFFFF` e cinza `#F5F7FA` |

Usar Plus Jakarta Sans nos títulos e Inter nos textos na implementação final. Priorizar fotos reais, foco visível, contraste, botões com área de toque de pelo menos 44 px e animações curtas que respeitem a preferência por movimento reduzido. Em telas pequenas, substituir tabelas largas por cartões e manter ações de edição ao alcance do polegar.

## Implementação proposta

| Camada | Escolha |
|---|---|
| Aplicação | React, TypeScript estrito, Vite, React Router e Tailwind CSS |
| Interface | shadcn/ui, Lucide React e Sonner. Motion e Embla Carousel quando houver benefício real |
| Dados e formulários | TanStack Query, React Hook Form e Zod. Zustand para lista local |
| Administração | TanStack Table para tabelas, dnd-kit para ordenação |
| Imagens | React Easy Crop, browser-image-compression e ImageKit |
| Infraestrutura | Firebase Authentication por e-mail e senha, Firestore no Spark, Cloudflare Pages e Pages Functions |
| Qualidade | GitHub Issues, GitHub Actions, Vitest, Firebase Emulator Suite e Playwright |

Instalar dependências conforme as histórias. Separar as funcionalidades em módulos de domínio e carregar o painel sob demanda. Criar ambientes distintos de teste e produção. Versionar regras e índices do Firestore, exemplos de variáveis sem valores sensíveis e instruções de implantação.

### Mapa de rotas

| Área | Rotas |
|---|---|
| Institucional | `/`, `/sobre`, `/contato`, `/portfolio` |
| Serviços | `/servicos`, `/servicos/:slug` |
| Catálogo | `/produtos`, `/categorias/:slug`, `/produtos/:slug`, `/orcamento` |
| Acesso | `/admin/login`, `/admin`, `/admin/conta` |
| Conteúdo | `/admin/servicos`, `/admin/portfolio`, `/admin/banners`, `/admin/institucional`, `/admin/configuracoes` |
| Comércio | `/admin/produtos`, `/admin/categorias`, `/admin/marcas`, `/admin/promocoes` |
| Complementos | `/admin/avaliacoes`, `/admin/historico` |

### Firestore

| Coleção | Campos e decisões |
|---|---|
| `admins/{uid}` | Papel e status ativo. Provisionar o primeiro administrador em ambiente confiável. Bloquear alterações pelo cliente. |
| `settings/public` | Nome, contatos, horários, localização e seções ativas. Somente dados públicos. |
| `institutional/{draft,public}/parts/{part}` | Textos, imagens, ordem e visibilidade da apresentação institucional. Rascunho privado e revisão pública publicada atomicamente. |
| `services` | Nome, slug, resumo, descrição, fotos e destaque. |
| `portfolio` | Título, serviço relacionado, fotos de antes e depois, descrição e autorização de uso registrada separadamente. |
| `banners` | Título, subtítulo, imagem, destino, ordem e período. |
| `products` | Nome, slug, referência, categoria, marca, descrição, especificações, unidade, fotos, preço opcional em centavos, disponibilidade e destaque. |
| `categories`, `brands` | Nome, slug, imagem e ordem. Impedir remoção com produtos dependentes. |
| `promotions` | Produto, preço em centavos, início e fim. Usar o horário da loja na exibição. |
| `testimonials` | Nome de exibição e depoimento autorizado. |
| `auditLogs` | Autor, ação, alvo e data. Escrita por operação confiável, leitura administrativa. |

Padronizar status de conteúdo em `DRAFT`, `PUBLISHED` e `ARCHIVED`, com datas de criação e atualização. Manter informações internas fora de documentos públicos. Paginar listas e consultar apenas publicados. Ocultar links não protege dados. Negar acesso direto a rascunhos e restringir o catálogo desativado nas regras. Testar com visitante, usuário comum, administrador ativo e administrador revogado.

Os campos aceitos, as consultas públicas e a matriz de permissões estão no [contrato de segurança do Firestore](firestore-security.md).

### Imagens e orçamento operacional

1. Validar tipo, dimensões e peso. Recortar e comprimir a foto no aparelho.
2. A Pages Function verifica o token do Firebase e a permissão de administrador. Manter a chave privada do ImageKit exclusivamente no servidor. Aplicar limite de requisições e validar o arquivo no fluxo protegido.
3. Enviar ao ImageKit. Guardar URL, identificador, dimensões e texto alternativo. Manter a foto anterior até confirmar a atualização e remover arquivos órfãos com segurança.
4. Entregar variantes responsivas e carregar imagens fora da primeira tela sob demanda. Não usar Base64 no Firestore. A codificação aumenta o volume em cerca de um terço e cada documento comporta até 1 MiB.

Meta inicial de R$ 0 por mês dentro das franquias, sem domínio próprio. O Cloud Storage for Firebase exige Blaze. Conferir preços e cotas ao implantar.

| Serviço e referência oficial | Franquia de referência |
|---|---|
| [Firestore](https://firebase.google.com/docs/firestore/quotas) | 1 GiB, 50 mil leituras e 20 mil gravações por dia |
| [ImageKit](https://imagekit.io/plans/) | 3 GB de mídia e 20 GB de transferência mensal |
| [Pages Functions](https://developers.cloudflare.com/pages/functions/pricing/) | Estáticos gratuitos e 100 mil requisições diárias de funções compartilhadas com Workers no plano gratuito |
| [Firebase Storage](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024) | Excluído da arquitetura Spark |

Monitorar consumo. Uma página com 20 documentos lidos em 500 visitas sem cache consome 10 mil leituras. Preferir consultas pontuais, limitar destaques e evitar assinaturas em tempo real para a vitrine.

## Backlog para GitHub Issues

Cada linha corresponde a uma história proposta. Usar o título com o código da US, o épico como etiqueta e a versão como marco. P0 é necessário para abrir a loja, P1 acompanha o catálogo e P2 depende de priorização. A numeração identifica a história, sem impor a sequência de desenvolvimento.

### 01 · Fundação

| US | Prioridade | Entrega | Critério de aceite |
|---|---|---|---|
| 001 | P0 | Inicializar projeto | Instalação limpa passa em lint, tipos, testes e build. |
| 002 | P0 | Criar identidade e componentes | Botões, campos, cartões, diálogos e estados de erro funcionam por teclado e toque. |
| 003 | P0 | Configurar Firebase | Emuladores iniciam e dados de teste não chegam à produção. |
| 004 | P0 | Integrar imagens | Administrador envia e substitui foto. Visitante não obtém autorização de envio. |
| 005 | P0 | Automatizar deploy | PR gera prévia e a versão aprovada abre em rota interna após atualização da página. |
| 006 | P0 | Proteger dados | Testes comprovam que visitantes não gravam, usuários não se promovem e rascunhos ficam privados. |

### 02 · Administração

| US | Prioridade | Entrega | Critério de aceite |
|---|---|---|---|
| 007 | P0 | Acessar painel | Login, recuperação e saída funcionam. Conta sem permissão recebe acesso negado. |
| 008 | P0 | Navegar no painel | Menu adaptável permite voltar à loja e alerta sobre alterações não salvas. |
| 009 | P0 | Editar dados da empresa | Alterar contato e desligar catálogo atualiza a vitrine sem deploy. |
| 010 | P0 | Manter serviços | Criar, visualizar, editar, publicar e arquivar pelo celular. |
| 011 | P0 | Gerenciar banners | Reordenar banners, validar destinos e ocultar os expirados. |
| 012 | P0 | Publicar trabalhos | Fotos têm descrição e o layout funciona com uma foto ou com antes e depois. |
| 013 | P1 | Consultar dashboard | Totais refletem status e atalhos abrem os cadastros correspondentes. |

### 03 · Site institucional

| US | Prioridade | Entrega | Critério de aceite |
|---|---|---|---|
| 014 | P0 | Navegar no site | Cabeçalho, menu móvel e rodapé levam somente a seções ativas. |
| 015 | P0 | Exibir início dinâmico | Carregar conteúdo publicado e ocultar blocos vazios mesmo sem catálogo. |
| 016 | P0 | Consultar serviços | Cada serviço publicado abre por URL direta e oferece orçamento contextual. |
| 017 | P0 | Explorar portfólio | Ampliar fotos e fechar galeria por toque ou teclado. |
| 018 | P0 | Conhecer e localizar a loja | Mostrar apenas contatos confirmados e abrir mapa quando configurado. |
| 019 | P0 | Pedir orçamento | Abrir WhatsApp com número validado e mensagem editável. Não enviar automaticamente. |
| 020 | P0 | Ser encontrado em buscas | Entregar metadados, sitemap, prévia social e HTML público pré-renderizado atualizado após publicação. Excluir painel da indexação. |

### 04 · Catálogo

| US | Prioridade | Entrega | Critério de aceite |
|---|---|---|---|
| 021 | P1 | Organizar categorias e marcas | Editar, ordenar e ocultar sem quebrar vínculos. |
| 022 | P1 | Cadastrar produtos | Duplicar como rascunho, anexar fotos e publicar com ou sem preço. |
| 023 | P1 | Explorar catálogo | Paginar e diferenciar produtos sob consulta e indisponíveis. |
| 024 | P1 | Pesquisar e filtrar | Combinar nome ou código, categoria e marca. Limpar filtros recupera resultados. |
| 025 | P1 | Consultar produto | Link direto mostra galeria, unidade, especificações e disponibilidade. |
| 026 | P1 | Montar lista | Somar itens repetidos, alterar quantidade, remover e restaurar após recarregar. |
| 027 | P1 | Solicitar cotação | Conferir lista, sinalizar itens indisponíveis e gerar texto com quantidades e unidades. |
| 028 | P1 | Programar promoção | Validar preço e intervalo. Restaurar valor normal ao fim da oferta. |

### 05 · Experiência e qualidade

| US | Prioridade | Entrega | Critério de aceite |
|---|---|---|---|
| 029 | P2 | Exibir avaliações | Apenas depoimentos autorizados e publicados ficam visíveis. |
| 030 | P2 | Instalar como PWA | Instalação em navegador compatível e aviso offline sem dados privados em cache. |
| 031 | P2 | Acompanhar interesse | Medir cliques em orçamento sem guardar mensagens nem contabilizar venda. |
| 032 | P2 | Auditar alterações | Consultar autor, ação e horário sem permitir edição do histórico pelo navegador. |
| 033 | P0 | Revisar acessibilidade e desempenho | Validar teclado, contraste, imagens dimensionadas e ausência de rolagem lateral em 360, 768 e 1440 px. |
| 034 | P0 | Homologar lançamento | Testar login, edição, publicação, URL direta e contato em celular e desktop. Repetir para o catálogo na versão 1.5. |

### Sequência sugerida

1. Preparar 001–003 e 005. Trabalhar 006, 007 e 004 antes de permitir envios reais.
2. Construir 008–012 e 014–020 com dados de demonstração. Executar 033 e 034 antes da abertura.
3. Implementar 021–028 e 013 sob a chave de ativação do catálogo. Repetir os testes de acesso, desempenho e orçamento.
4. Priorizar 029–032 com base no retorno do lojista.

### Modelo para abrir uma issue

~~~md
## US-010 · Gerenciar serviços
Como administrador, quero publicar um serviço pelo celular para receber pedidos de orçamento.

## Aceite
- [ ] Salvar título, resumo, descrição e foto em rascunho.
- [ ] Conferir a prévia e publicar sem editar código.
- [ ] Arquivar e verificar que a URL pública deixa de exibir o serviço.
- [ ] Preservar o formulário se o envio da imagem falhar.

## Dependências
US-004, US-006, US-007 e US-008.

## Evidências
Testes automatizados, captura móvel e desktop e roteiro de validação.
~~~

**Definição de pronto** — critérios verificados, estados vazio, carregando e erro tratados, testes relevantes aprovados, revisão de permissões, documentação atualizada e prévia conferida. A publicação no GitHub e a implantação na Cloudflare são etapas posteriores a esta proposta.
