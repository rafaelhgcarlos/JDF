# Segurança do Firestore

As permissões são avaliadas pelo Firestore a cada operação do cliente. A autenticação identifica o usuário. A autorização administrativa exige um documento `admins/{uid}` com `role` igual a `ADMIN` e `active` igual a `true`. A regra consulta o registro do próprio UID e respeita sua revogação em operações subsequentes, inclusive para quem já tem uma sessão aberta.

## Matriz de permissões no SDK Web

| Caminho | Visitante | Autenticado sem privilégio ativo¹ | Administrador ativo |
|---|---|---|---|
| `admins/{uid}` | Negado | `get` apenas do próprio UID | `get` apenas do próprio UID |
| `settings/public` | `get` | `get` | `get`, criar e editar |
| `institutional/public/parts/{part}` | `get`, lista limitada a 3 | `get`, lista limitada a 3 | Buscar, listar, criar e editar |
| `institutional/draft/parts/{part}` | Negado | Negado | Buscar, listar, criar e editar |
| `services/{id}` | Leitura pública² | Leitura pública² | Buscar, listar, criar e editar |
| `serviceSlugs/{slug}` | Negado | Negado | Buscar, reservar e liberar ao alterar o slug do serviço |
| `portfolio/{id}`, `testimonials/{id}` | Leitura pública² com `authorized == true` | Leitura pública² com `authorized == true` | Buscar, listar, criar, editar e excluir |
| `banners/{id}` | Leitura pública² | Leitura pública² | Buscar, listar, criar, editar e excluir |
| `products/{id}` | Leitura pública² com catálogo ativo | Leitura pública² com catálogo ativo | Buscar, listar, criar e editar |
| `categories/{id}`, `brands/{id}` | Leitura pública² com catálogo ativo | Leitura pública² com catálogo ativo | Buscar, listar, criar, editar e excluir sem vínculos |
| `catalogState/{kind}`, `catalogSlugs/{kind}/keys/{slug}`, `catalogUsage/{kind}/items/{id}` | Negado | Negado | Buscar por ID e gravar conforme o contrato do catálogo |
| `promotions/{id}` | Leitura pública² com catálogo ativo | Leitura pública² com catálogo ativo | Buscar, listar, criar, editar e excluir |
| `auditLogs/{id}` | Negado | Negado | Buscar e listar |
| Outros documentos de `settings`, coleções desconhecidas e subcoleções | Negado | Negado | Negado |

¹ Inclui conta comum, registro administrativo ausente, desativado ou com papel ou estado inválido. O próprio `get` administrativo pode retornar um documento inexistente para uma conta sem registro.

² Exige `status == 'PUBLISHED'` e `active == true`. Listagens públicas exigem `limit` de até 50. Para uma seção institucional, um valor `false` em `settings/public.sections` bloqueia consulta direta e lista. Uma seção institucional sem configuração permanece disponível para itens elegíveis. O indicador `contact` é usado para apresentação, pois `settings/public` é lido como um documento inteiro.

`settings/public.catalogEnabled` precisa ser exatamente o booleano `true`. Valor inválido, campo ausente ou documento inexistente fecha produtos, categorias, marcas e promoções para visitantes e contas comuns. O administrador pode consultar e preparar todo o catálogo, inclusive rascunhos, antes de abri-lo.

## Contratos dos documentos

As regras verificam o documento completo resultante da escrita e usam listas explícitas de campos. Em `settings/public` e nas oito coleções de conteúdo, grave `createdAt` e `updatedAt` com `serverTimestamp()` na criação. Em atualizações, preserve `createdAt` e envie `updatedAt: serverTimestamp()`. Para manter documentos referenciáveis, use `ARCHIVED` ou `active: false` em serviços, produtos, categorias e marcas. A exclusão pelo cliente permanece bloqueada para serviços e produtos. Para categorias e marcas, consulte o contrato abaixo.

| Caminho | Campos obrigatórios além das datas | Campos opcionais |
|---|---|---|
| `admins/{uid}` | `role: 'ADMIN'`, `active: boolean` e datas de gerenciamento previstas no provisionamento | O registro próprio contém somente campos adequados à leitura desse usuário |
| `settings/public` | `catalogEnabled: boolean` | `name`, `description`, `phone`, `whatsapp`, `address`, `hours`, `mapUrl`, `logo`, `socialLinks`, `sections` |
| `institutional/{public,draft}/parts/{identity,capabilities,references}` | `revision`, `order`, `sections` | Cada seção pode ter uma imagem HTTPS validada |
| `products/{id}` | `status`, `active`, `name`, `slug` | `reference`, `categoryId`, `brandId`, `description`, `specifications`, `unit`, `images`, `priceCents`, `available`, `featured` |
| `categories/{id}`, `brands/{id}` | `status`, `active`, `name`, `slug` | `image`, `order` |
| `services/{id}` | `status`, `active`, `name`, `slug` | `summary`, `description`, `images`, `featured` |
| `portfolio/{id}` | `status`, `active`, `title`, `authorized` | `serviceId`, `description`, `layout`, `image`, `beforeImage`, `afterImage`, `imageCaption`, `beforeCaption`, `afterCaption` |
| `banners/{id}` | `status`, `active`, `title` | `subtitle`, `image`, `destination`, `buttonLabel`, `alignment`, `overlay`, `background`, `order`, `startsAt` e `endsAt` em par |
| `promotions/{id}` | `status`, `active`, `productId`, `priceCents`, `startsAt`, `endsAt` | — |
| `testimonials/{id}` | `status`, `active`, `displayName`, `text`, `authorized` | — |
| `auditLogs/{id}` | Contrato de gravação reservado à US-032 | As regras atuais protegem a coleção contra escrita por qualquer cliente |

- `status` aceita `DRAFT`, `PUBLISHED` ou `ARCHIVED`. `active`, `authorized`, `available` e `featured` são booleanos. Disponibilidade de venda é independente da visibilidade. Um produto indisponível pode continuar publicado.
- A apresentação institucional separa três documentos por versão, com três seções em cada documento para respeitar o limite de expressões das regras. A revisão e a ordem completa são gravadas em uma transação única; o visitante consulta somente a versão pública em uma lista limitada a três documentos. A administração compara a revisão do rascunho antes de salvar/publicar para evitar sobrescrita concorrente. Os grupos, as nove seções, seus campos e limites são validados pelas regras. Imagens seguem o envio autorizado ao ImageKit em `/jdf/institucional`; trocar ou remover uma imagem no rascunho conserva o arquivo da publicação anterior.
- `name`, `title` e `displayName`, quando obrigatórios, aceitam de 1 a 120 caracteres. `reference` tem até 120, `phone`, `whatsapp` e `unit` até 40, `summary`, `subtitle`, `address` e `hours` até 500, `text` do depoimento de 1 a 2.000, `description` e `specifications` até 8.000. `slug` tem até 120 caracteres, com letras minúsculas ASCII, números e hífens entre segmentos. IDs de referência são segmentos de documento, sem barras.
- `priceCents` e `order` são inteiros não negativos dentro da faixa segura do JavaScript. Omita `priceCents` para indicar preço sob consulta. `startsAt` e `endsAt` são timestamps e início deve anteceder fim.
- Uma imagem é um mapa com `url` HTTPS, `id` de 1 a 300 caracteres, `alt` de até 300 e `width` e `height` inteiros positivos. Os campos de URL e destino têm até 2.048 caracteres. Nos banners, `destination` aceita HTTPS com domínio e sem credenciais ou caminhos públicos da JDF previstos no mapa de rotas. A renderização revalida o destino. Registros legados conservam o destino na atualização até que ele seja editado. `images` aceita até quatro itens, todos validados, para manter a avaliação das regras dentro do limite de expressões.
- Banners antigos recebem os padrões de apresentação `buttonLabel: "Saiba mais"`, `alignment: "left"` e `overlay: 75`. O texto do botão tem até 40 caracteres, o alinhamento aceita `left`, `center` ou `right` e a intensidade é um inteiro de 0 a 100. O fundo opcional aceita `classic`, `institutional`, `promotion`, `services` ou `products`. A ausência do campo mantém o fundo clássico. Ausência de destino oculta o botão.
- `socialLinks` aceita somente `instagram` e `facebook` com URL HTTPS ou string vazia. `mapUrl` segue a mesma restrição. `sections` aceita `banners`, `services`, `portfolio`, `testimonials` e `contact` como chaves booleanas. Campos ainda não confirmados de `settings/public` podem ficar ausentes ou vazios quando textuais.
- O painel mantém `hours` e `address` como strings. A edição semanal grava uma linha por dia informado, como `Segunda-feira: 08:00 às 18:00 (intervalo de 12:00 às 13:00)` ou `Domingo: Fechado`. A edição estruturada de endereço grava cada componente informado em uma linha rotulada, como `Cidade: Cidade fictícia`. Registros em texto livre continuam editáveis até que o administrador opte pela edição estruturada.
- `authorized` é o indicador público de consentimento. Guarde comprovantes, contatos pessoais e anotações internas em ambiente confiável. Para retirar o acesso ao portfólio ou depoimento, atualize `authorized` para `false`, arquive ou desative o item.
- No portfólio, `layout` indica `single` ou `comparison`. A publicação ativa exige serviço existente, autorização explícita e uma imagem única ou ambas as fotografias do comparativo, cada uma com texto alternativo descritivo. As legendas públicas opcionais têm até 500 caracteres. Rascunhos podem ficar incompletos e registros anteriores ainda podem ser arquivados ou ter a autorização revogada. O editor deduz o formato a partir das imagens quando o campo `layout` está ausente.

Os tipos em [`src/types/firebase.ts`](../src/types/firebase.ts) representam documentos persistidos. A configuração Web do Firebase é pública. Credenciais, chaves privadas, comprovantes e informações de gestão devem ficar fora de qualquer documento legível pelos visitantes. A proteção tem granularidade de documento e o Firestore retorna todos os seus campos. A lista de campos e os tipos controlam a gravação. Textos de apresentação continuam sujeitos à revisão de quem publica. [Controle de acesso a campos](https://firebase.google.com/docs/firestore/security/rules-fields)

Ao gravar um serviço, o painel reserva o slug em `serviceSlugs/{slug}` na mesma transação. As Rules verificam o vínculo entre os dois documentos e impedem que outra gravação tome a reserva. Arquivar preserva a reserva. Trocar o slug libera o endereço anterior.

O painel consulta também os serviços anteriores sem reserva e registra o vínculo na primeira edição. Em bases com registros legados, verifique duplicidades e reserve os slugs existentes antes de habilitar outros gravadores administrativos.

O editor salva a formatação como Markdown no campo `description`. A listagem administrativa carrega os serviços para aplicar a busca por nome e slug, os filtros e a paginação no navegador.

O painel de banners utiliza transações para editar e reordenar registros, verificando `updatedAt` para detectar alterações concorrentes. A duplicação cria um rascunho independente, reutilizando a referência de imagem e limpando o agendamento. A ordem ausente em documentos legados equivale a zero e os empates são resolvidos pela data de criação e pelo ID.

Os modelos aplicam sugestões de texto, destino e aparência como uma operação de edição local, mantendo a fotografia e o agendamento. Desfazer e refazer operam sobre a edição ainda não salva. O seletor de WhatsApp usa o telefone validado de `settings/public.whatsapp` para gravar a URL HTTPS correspondente em `destination`, da mesma forma que outros destinos. Ao trocar o número comercial, revise os banners que usam o endereço anterior.

O editor converte datas civis no fuso `America/Sao_Paulo` em timestamps. A programação inclui o instante inicial e exclui o final. A vitrine consulta banners publicados e ativos em páginas de até 50 e aplica o período de exibição, mantendo o banner institucional padrão quando não há itens elegíveis e a seção está ativa. Os banners programados são conteúdo público desde a publicação no Firestore.

O painel de portfólio grava os metadados das fotos selecionadas e as legendas em uma transação, preservando a versão anterior em falhas de envio ou edição concorrente. Alterar uma fotografia ou o formato reinicia a confirmação de autorização. As consultas dos visitantes continuam exigindo `status == 'PUBLISHED'`, `active == true` e `authorized == true`, além da seção habilitada.

## Consultas e índices

O Firestore decide se uma consulta pode retornar documentos privados antes de executá-la. Envie todos os filtros de visibilidade. Para detalhes por slug, use os mesmos filtros com `where('slug', '==', slug)` e `limit(1)`. Um `get` direto por ID é decidido pelo documento e pelos controles de seção ou catálogo. Para configurações, use `getDoc(doc(db, 'settings', 'public'))`. Para verificar a sessão administrativa, use `getDocFromServer(doc(db, 'admins', uid))` e avalie o registro recebido. As regras protegem as operações mesmo se a interface exibir uma sessão antiga. [Regras e consultas](https://firebase.google.com/docs/firestore/security/rules-query)

```ts
const produtos = query(
  collection(db, 'products'),
  where('status', '==', 'PUBLISHED'),
  where('active', '==', true),
  where('categoryId', '==', categoriaId),
  orderBy('name'),
  limit(25),
)

const depoimentos = query(
  collection(db, 'testimonials'),
  where('status', '==', 'PUBLISHED'),
  where('active', '==', true),
  where('authorized', '==', true),
  limit(25),
)
```

Use `startAfter(ultimoDocumento)` com os mesmos filtros e ordenação para avançar. Em `portfolio`, inclua o filtro `authorized` da mesma forma que em `testimonials`. Para promoções de um produto, acrescente `where('productId', '==', produtoId)` aos dois filtros de publicação. Listagens administrativas podem usar `orderBy('updatedAt', 'desc')` ou `orderBy('createdAt', 'desc')` com um cursor e limite escolhido pelo cliente.

| Coleção | Índices compostos do manifesto | Consulta atendida |
|---|---|---|
| `products` | Cinco pares, cada um de `status`, `active`, `categoryId`, `brandId` e `featured` com `name ASC` | Vitrine por nome, categoria, marca, categoria e marca combinadas e destaques. O Firestore pode combinar os índices dos filtros de igualdade que compartilham a ordenação por nome. |
| `categories`, `brands`, `banners` | Um por coleção com `status`, `active` e `order ASC` | Listas públicas ordenadas e paginadas. Defina `order` nos itens destinados a essas consultas, pois `orderBy` omite documentos sem o campo. |
| `services` | `status`, `active`, `name ASC` | Listagem pública de serviços por nome com cursor. |
| `portfolio` | `status`, `active`, `authorized`, `createdAt DESC`; e os mesmos campos com `serviceId` antes da data | Galeria autorizada, com ou sem filtro por serviço, ordenada por data de criação imutável e ID decrescente. Cada consulta solicita até sete documentos para exibir seis e determinar se há outra página. |

A consulta administrativa por uma única data usa os índices automáticos. Busca por slug e filtros públicos exclusivamente de igualdade, incluindo consentimento e produto de uma promoção, usam índices automáticos e sua combinação. O emulador valida as regras dessas consultas, mas a exigência e a construção de índices compostos precisam ser confirmadas quando o manifesto for publicado no Firestore. [Índices e combinação de filtros](https://firebase.google.com/docs/firestore/query-data/index-overview) · [Diferenças do emulador](https://firebase.google.com/docs/emulator-suite/connect_firestore#how_the_cloud_firestore_emulator_differs_from_production)

## Consumo no plano Spark

O caminho público verifica estado e filtros antes de consultar `settings/public`. Uma leitura de conteúdo elegível pode acrescentar uma leitura desse documento por requisição. Uma leitura pública autorizada evita consultar `admins/{uid}`. A autorização administrativa lê o próprio registro e, se uma tentativa também avaliar um controle público antes do caminho administrativo, pode consultar a configuração. A leitura de `settings/public` e do registro próprio em `admins` ocorre sem consulta auxiliar. Essas leituras podem consumir cota mesmo quando a operação é negada. O Firestore pode reutilizar acessos ao mesmo documento durante uma operação. A divisão em páginas por cursor reduz leituras desnecessárias. Para lotes, observe os limites de 10 acessos auxiliares por operação e 20 no conjunto. [Acessos auxiliares e cobrança](https://firebase.google.com/docs/firestore/security/rules-conditions#access_calls_and_pricing)

## Provisionar e revogar um administrador

1. Em um ambiente confiável, abra o projeto autorizado no Firebase Console. Em Authentication, habilite e-mail/senha, crie ou localize a conta do operador e confirme seu UID antes de atribuir o papel.
2. Com uma conta de operação que tenha permissão IAM para o Firestore, crie `admins/{uid}` com `role` igual a `ADMIN` como string, `active` igual a `true` como booleano e `createdAt` e `updatedAt` como timestamps. No console, informe as datas da operação. Em um ambiente de servidor com credenciais autorizadas, use timestamps do servidor. O documento contém apenas os dados necessários à decisão de acesso.
3. Confirme que a conta pode buscar seu próprio registro e acessar conteúdo administrativo no ambiente autorizado. Para revogar, altere `active` para `false` e atualize `updatedAt` no ambiente confiável. Para encerrar também o acesso ao Authentication, desative a conta nesse serviço. Uma revogação impede novas operações privilegiadas do cliente, mas dados já baixados podem continuar no dispositivo. [Autenticação por senha](https://firebase.google.com/docs/auth/web/password-auth) · [Regras e IAM](https://firebase.google.com/docs/firestore/security/rules-conditions)

## Testar e publicar futuramente

Execute `npm run test:firebase` com JDK 25 ou superior e as portas 9099 e 8080 livres. O script usa `demo-jdf`, carrega as regras via `firebase.json` e inicia e encerra os emuladores. As suítes usam fixtures fictícias, limpam o Firestore entre casos e testam permissões com `@firebase/rules-unit-testing`. [Guia Firebase local](firebase-setup.md)

Em uma publicação autorizada, confira o ID e o banco de destino, revise o manifesto contra os índices existentes e valide as consultas numa instância de homologação antes da liberação ao público. A CLI publica a partir dos arquivos versionados. Acompanhe a compilação dos índices e a propagação das regras no console. [Publicação de regras](https://firebase.google.com/docs/rules/manage-deploy) · [Gerenciamento de índices](https://firebase.google.com/docs/firestore/query-data/indexing)

```sh
npm exec -- firebase deploy --only firestore:rules,firestore:indexes --project ID_DO_PROJETO_AUTORIZADO
```

## Limites de responsabilidade

- O SDK de servidor e o Console acessam o Firestore por IAM e podem ignorar as Security Rules. Aplique os mesmos contratos em importações e gravações administrativas confiáveis. Um documento fora do contrato inserido por IAM com marcadores públicos válidos pode aparecer em consultas públicas. Revise esses dados antes de ligar o catálogo ou publicar seções. [Acesso por regra e por IAM](https://firebase.google.com/docs/firestore/security/rules-fields)
- As datas de banners e promoções têm validação estrutural. A US-011 aplica a janela dos banners na apresentação pública, e o Firestore protege os rascunhos e arquivados. Publique apenas os registros cujo conteúdo pode ser lido diretamente. A ativação por horário das promoções e o histórico protegido pertencem às histórias correspondentes.

## Revisão da vitrine

O documento `settings/revision` aceita leitura pública individual e gravação por administrador ativo. O único campo aceito é `updatedAt`, igual ao horário da gravação no servidor. O painel grava a revisão na mesma transação da mudança pública. Veja o [fluxo de atualização](seo.md#atualização-automática).

## Categorias e marcas

O painel consulta a revisão privada em `catalogState/{kind}` antes da lista de categorias ou marcas. A transação verifica essa revisão e os timestamps para evitar sobrescrever alterações concorrentes. O nome é comparado sem acentos, diferenças de caixa ou espaços repetidos. Cada slug tem uma reserva exclusiva na coleção correspondente. A edição preserva o ID. Ocultar grava `DRAFT` e `active: false`, mantendo os vínculos. Mudanças em categorias visíveis também atualizam a revisão pública usada pelo Pages.

A busca, os filtros e a paginação usam a lista administrativa em memória. Organizar mostra a lista inteira e grava somente as posições alteradas ao confirmar. A transação aceita até 498 posições alteradas. Antes de excluir, o painel busca um produto com o ID correspondente sem filtrar status. Os índices automáticos de `categoryId` e `brandId` atendem essa consulta.

A US-022 deve usar `writeProductLinks` na mesma transação do produto. A função mantém um mapa de IDs vinculados em `catalogUsage/{kind}/items/{id}`. As regras conferem o estado resultante do produto e permitem alterar apenas a chave correspondente. A exclusão da classificação exige que a reserva e o mapa estejam ausentes ao final da operação. Um mapa com vínculos impede sua própria exclusão. O índice do mapa está desativado para evitar uma entrada por produto. Observe o limite de 1 MiB do documento.

Antes de ativar as regras em uma base com produtos legados, confira a correspondência entre os vínculos existentes e os mapas privados. A consulta do painel inclui esses produtos, mas as regras do Firestore não conseguem executar consultas por campo. Para proteção também contra gravações externas ao painel, os registros legados precisam de uma migração dos vínculos por um processo confiável. Use o mesmo contrato em importações por IAM.
