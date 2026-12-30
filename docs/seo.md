# SEO técnico e local da JDF

O domínio principal é `https://jdfmateriais.com.br`. O build do Vite produz o cliente e o worker do Cloudflare Pages em `dist/_worker.js`. O worker usa os componentes públicos do React Router para entregar HTML completo a cada requisição. O cliente aproveita os dados iniciais para evitar a segunda leitura do Firestore e mantém as interações existentes. O mesmo worker encaminha `/api/images` à função de upload. [Modo avançado do Pages](https://developers.cloudflare.com/pages/functions/advanced-mode/)

## Configuração

1. Publique as regras de `firestore.rules` e confira os índices de `firestore.indexes.json` no projeto do Firebase antes de disponibilizar o painel atualizado. A revisão pública depende de `settings/revision`. Somente administradores ativos podem gravar o horário do servidor nesse documento.
2. Use o comando `npm run build` e a saída `dist`. Configure as variáveis públicas do SDK Web conforme o [guia de publicação](deployment.md). A leitura REST do worker usa o ID de `VITE_FIREBASE_PROJECT_ID` e as permissões de visitante. Mantenha os bindings de upload descritos no [guia do ImageKit](imagekit-setup.md).
3. Em **Workers & Pages → projeto → Custom domains**, associe `jdfmateriais.com.br` e aguarde a ativação do HTTPS. Confira os dados publicados em **Configurações**. O nome, a descrição e os contatos alimentam os metadados. O endereço estruturado e os horários semanais permitem gerar `PostalAddress` e `OpeningHoursSpecification`. A área de atendimento informada é Guaratinguetá e região. Valores ausentes ou campos de contato desativados são omitidos.
4. Mantenha o cache de HTML do domínio em modo padrão, respeitando `Cache-Control: no-store`. As prévias usam dados vazios, `noindex` e `Disallow: /`. O domínio principal só habilita indexação com o ID do Firebase configurado. Em desenvolvimento, o HTML de entrada do Vite inclui `noindex`.

## Redirecionamentos permanentes

No painel da conta Cloudflare, abra **Bulk Redirects** e crie uma lista com os dois registros abaixo. Substitua `<projeto>` pelo subdomínio de produção exibido no Pages. Use o host de produção sem protocolo na origem e o destino HTTPS sem caminho adicional.

| Origem | Destino | Código |
| --- | --- | --- |
| `www.jdfmateriais.com.br` | `https://jdfmateriais.com.br` | 301 |
| `<projeto>.pages.dev` | `https://jdfmateriais.com.br` | 301 |

Ative **Preserve query string**, **Subpath matching** e **Preserve path suffix** em ambos. Deixe **Include subdomains** desativado para manter os endereços de prévia de branches e commits. Crie e habilite uma **Bulk Redirect Rule** associada à lista. Em **DNS**, confira se `www` está com proxy ativo. Se o registro estiver ausente, crie um registro A para `www` com o endereço reservado `192.0.2.1` e proxy ativo, conforme a orientação do Pages. [Redirecionamento de www](https://developers.cloudflare.com/pages/how-to/www-redirect/) · [Redirecionamento de pages.dev](https://developers.cloudflare.com/pages/how-to/redirect-to-custom-domain/)

Use `curl -I` nos dois hosts com o caminho `/servicos?utm_source=teste&ref=1`. Confira o status 301 e o cabeçalho `Location` com `https://jdfmateriais.com.br/servicos?utm_source=teste&ref=1`. A URL de destino deve responder diretamente, sem ciclo. O canonical de serviços remove os parâmetros de campanha.

### Operação pela API v4

O script [jdf-redirects.mjs](../scripts/jdf-redirects.mjs) usa `CLOUDFLARE_ACCOUNT_ID` e `CLOUDFLARE_API_TOKEN`. Execute-o na raiz do projeto com Node.js 24. Quando as variáveis estiverem ausentes, o terminal solicita os valores sem exibir os caracteres. Use um token restrito à conta da JDF com permissão de edição de listas e Bulk Redirects. [API de Bulk Redirects](https://developers.cloudflare.com/rules/url-forwarding/bulk-redirects/create-api/)

- `node scripts/jdf-redirects.mjs --check` consulta a lista e a fase de redirecionamento.
- `node scripts/jdf-redirects.mjs --apply` cria as entradas ausentes, aguarda as operações assíncronas e habilita a regra. Uma configuração idêntica dispensa novas gravações.
- `node scripts/jdf-redirects.mjs --rollback` usa o registro local em `.wrangler/jdf-redirects/` para remover a regra criada ou restaurar seu estado anterior, retirar as entradas adicionadas e excluir a lista criada se estiver vazia. Mantenha esse registro local para a reversão. A fase permanece disponível para outras regras.

### Verificação em produção

Em 30/12/2026, a API confirmou a lista `jdf_redirects` com duas entradas e a regra ativa `ae209e52092f47b389e3fb67054b6886` na fase de conta `http_request_redirect`. A expressão é `http.request.full_uri in $jdf_redirects`. As origens sem protocolo cobrem HTTP e HTTPS. As duas entradas preservam caminho e parâmetros, com subdomínios excluídos.

Após a propagação, os 20 pedidos GET sem seguir redirecionamentos retornaram 301 com o `Location` esperado. Foram testados `www.jdfmateriais.com.br` e `jdf-materiais.pages.dev` nos dois protocolos, com os caminhos `/`, `/servicos`, `/portfolio`, `/sobre` e `/servicos?utm_source=teste&ref=1`. Os destinos retornaram 200 diretamente, com canônicos sem parâmetros de campanha. O sitemap e o robots.txt retornaram 200. A URL de deployment `613917e0.jdf-materiais.pages.dev` permaneceu acessível com `noindex`. Nenhum deployment de preview estava disponível para teste.

## Atualização automática

As transações do painel atualizam a revisão junto com uma alteração pública de configurações, apresentação institucional, serviços, banners ou portfólio. Publicações, edições de conteúdo publicado, arquivamentos e mudanças de ordem dos banners publicados entram nesse fluxo. Rascunhos isolados dispensam a atualização. A consulta REST filtra status, atividade, autorização e seções habilitadas. A data de vigência dos banners é avaliada ao renderizar.

O cache do Cloudflare guarda a revisão por 30 segundos e os dados públicos por até cinco minutos, com chaves que incluem a revisão. A primeira visita após a expiração da revisão verifica o Firestore. Uma mudança cria novas chaves e renova o HTML e o sitemap sem outro build. A propagação depende de cada ponto de presença. Alterações externas ao painel que não atualizam a revisão podem levar até cinco minutos. Não há agendamento de rebuilds, assinaturas em tempo real nem chaves administrativas no worker. [Cache do Workers](https://developers.cloudflare.com/workers/runtime-apis/cache/)

O sitemap inclui as páginas institucionais ativas e os serviços publicados. As páginas de produtos e categorias ainda em preparação recebem `noindex`. Os links de compartilhamento de trabalhos usam o parâmetro `trabalho` e têm metadados próprios. O sitemap usa o endereço principal do portfólio para evitar uma leitura de todos os trabalhos. O painel permite acesso do rastreador à diretiva `noindex` e a API fica fora da rastreabilidade em `robots.txt`.

## Verificação

- Execute `npm test -- tests/seo.test.ts` para inspecionar o HTML sem executar JavaScript, analisar o XML, conferir JSON-LD, imagem institucional, canonical, Open Graph, Twitter Cards e respostas de erro.
- Execute `npm run test:firebase` para reproduzir, com dados fictícios, a publicação, edição e retirada de um serviço. O teste simula a expiração da revisão e verifica o HTML, o sitemap e os códigos 200 e 404.
- Execute `npm run build` e `npx wrangler pages dev dist` para conferir o worker local. O Vite Preview serve arquivos estáticos. A configuração local sem domínio principal usa conteúdo vazio e `noindex`.
- Na homologação, confira o HTML bruto em `/`, `/sobre`, `/contato`, `/portfolio`, `/servicos` e em um serviço publicado. Veja se `/jdf.png` retorna PNG de 1200 × 630 e `/favicon.webp` retorna WebP. Valide os dados estruturados com o [validador do Schema.org](https://validator.schema.org/). Revalide a prévia social após a publicação, pois cada plataforma mantém seu próprio cache.
- Confira `/robots.txt`, `/sitemap.xml`, `/admin/login`, uma rota inexistente e um serviço arquivado. Em falha da origem, a resposta é 503 com `Retry-After` e `noindex`. Monitore as franquias de leituras, requisições e CPU do plano gratuito no painel da Cloudflare e do Firebase.
