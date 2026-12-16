# CI e publicação da JDF

O GitHub Actions valida o código. A integração Git do Cloudflare Pages compila e publica o site. Ambos executam `npm run build`, que valida `dist` no `postbuild` e propaga falhas ao serviço que o chamou. Use o plano gratuito do Pages e a franquia disponível de minutos do GitHub Actions. O workflow usa permissões `contents: read`, cancela execuções antigas do mesmo ref e termina com erro quando uma etapa falha.

## Criar o projeto no Cloudflare Pages

1. No painel da Cloudflare, abra **Workers & Pages**, escolha **Create application**, selecione **Pages** e entre em **Connect to Git**.
2. Selecione **GitHub**, instale ou autorize o aplicativo Cloudflare na conta que possui o repositório privado e conceda acesso somente à JDF. Em uma organização, solicite a aprovação do administrador caso a instalação esteja restrita. Se o repositório não aparecer, revise a seleção de repositórios nas configurações do aplicativo no GitHub.
3. Selecione o repositório JDF e configure o projeto conforme a tabela. **Save and Deploy** pode publicar a `main` imediatamente. Confira o commit e as variáveis antes de salvar. [Integração GitHub](https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/) · [Configuração de build](https://developers.cloudflare.com/pages/configuration/build-configuration/)

| Campo | Valor |
|---|---|
| Preset | React (Vite) |
| Production branch | `main` |
| Root directory | Raiz do repositório, deixe o campo vazio |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Build image | v3 |
| Node.js | Versão exata de [`.nvmrc`](../.nvmrc) |

4. Deixe `NODE_VERSION` sem configuração para usar `.nvmrc`. Se o painel já tiver uma substituição, remova-a ou iguale o valor ao arquivo nos dois ambientes. Confira a versão no log de build. O GitHub Actions lê o mesmo arquivo pelo `setup-node`. [Imagem de build](https://developers.cloudflare.com/pages/configuration/build-image/)
5. Em **Settings → Build → Branch control**, confirme a `main` como branch de produção e habilite previews para as branches desejadas. PRs de branches do próprio repositório recebem prévias. PRs originados de forks podem rodar o CI conforme as regras do GitHub, enquanto o Pages gera prévias apenas para branches do próprio repositório. [Pré-visualizações](https://developers.cloudflare.com/pages/configuration/preview-deployments/)

## Configurar ambientes e variáveis

| Ambiente | Firebase e comportamento |
|---|---|
| Development | Execute `npm run dev`. `/dev/design-system` fica disponível. Para testar Auth e Firestore use JDK 25 ou superior e `npm run emulators` com o projeto `demo-jdf`. |
| Preview | Build otimizado e site público utilizável sem Firebase. Use apenas dados fictícios quando houver fixtures. O Vite exclui as variáveis `VITE_` em builds Pages de branches diferentes de `main`, inclusive se `CF_PAGES_BRANCH` estiver ausente. O Pages envia `X-Robots-Tag: noindex` automaticamente nas URLs de prévia. |
| Production | Build otimizado da `main`. Quando configurado, o SDK usa o projeto Firebase real. `/dev/design-system` apresenta a página de rota inexistente em ambos os builds publicados. |

O site público funciona sem variáveis. Quando algum consumidor solicita o Firebase e a configuração está ausente ou inválida, a inicialização falha antes de abrir conexão. Configure cada ambiente em **Settings → Variables and Secrets** e gere um novo deployment para incorporar as mudanças. Mantenha Preview sem variáveis Firebase. Use o escopo Production quando a integração real estiver pronta. [Variáveis de build](https://developers.cloudflare.com/pages/configuration/build-configuration/#environment-variables) · [Guia Firebase da JDF](firebase-setup.md)

| Variável | Onde e quando preencher |
|---|---|
| `VITE_USE_FIREBASE_EMULATORS` | `true` em `.env.local` no desenvolvimento com emuladores. `false` somente no build que habilitar o Firebase real. |
| `VITE_FIREBASE_API_KEY` | `apiKey` do SDK Web em Production. |
| `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` sem protocolo ou caminho em Production. |
| `VITE_FIREBASE_PROJECT_ID` | `projectId` da aplicação Firebase em Production. |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` numérico em Production. |
| `VITE_FIREBASE_APP_ID` | `appId` da aplicação Web em Production. |
| `VITE_FIREBASE_EMULATOR_HOST` | Opcional em desenvolvimento, padrão `127.0.0.1`. |
| `VITE_FIREBASE_AUTH_EMULATOR_PORT` | Opcional em desenvolvimento, padrão `9099`. |
| `VITE_FIREBASE_FIRESTORE_EMULATOR_PORT` | Opcional em desenvolvimento, padrão `8080`. |

`CF_PAGES` e `CF_PAGES_BRANCH` são fornecidas pelo Pages. O CI roda sem credenciais do Firebase, ImageKit ou Cloudflare e usa Auth e Firestore locais com `demo-jdf`. As variáveis `VITE_` disponíveis no build de produção devem conter apenas configuração pública do SDK Web. Mantenha chaves administrativas, credenciais privadas e tokens fora do build e do ambiente de Preview. Se uma prévia precisar de acesso restrito, configure o Cloudflare Access, considerando também os aliases de branches. [Acesso às prévias](https://developers.cloudflare.com/pages/configuration/preview-deployments/#customize-preview-deployments-access)

## Proteger a `main` no GitHub

1. Em **Actions → CI**, execute o workflow uma vez ou faça um PR elegível para que a verificação **Validar JDF** esteja disponível.
2. Em **Settings → Branches** ou **Settings → Rules → Rulesets**, crie uma regra para `main`. Se disponível no plano do repositório, exija PR e ative **Require status checks to pass before merging**. Selecione **Validar JDF**, com origem GitHub Actions. Você pode exigir que a branch esteja atualizada com a base e que o PR tenha uma aprovação.
3. Restrinja os bypasses conforme a equipe. Em repositórios privados, a disponibilidade depende do plano. Se o recurso estiver indisponível, revise manualmente a conclusão verde de **Validar JDF** antes de cada merge. [Proteção de branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)

O Pages e o CI são disparados pelo Git de forma independente. Um push direto à `main` pode iniciar a publicação antes de o CI terminar. A verificação obrigatória na entrada da `main` protege o fluxo de merge.

As actions estão fixadas por SHA. Ao atualizá-las, use o SHA completo da release estável no repositório oficial e atualize o comentário de versão no workflow. [Referências de actions](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/find-and-customize-actions)

## Rotas, segurança e cache

Sem `404.html` na raiz de `dist`, o Pages entrega `index.html` ao abrir uma rota diretamente ou atualizar a página. O React Router decide o que renderizar. Para uma rota desconhecida, a interface exibe “Página não encontrada” e o documento SPA pode voltar com HTTP 200. A aplicação atual possui a home, a rota de desenvolvimento e o tratamento de caminhos desconhecidos. Ao adicionar Pages Functions, declare os endpoints sob `/api` e trate os status HTTP nas próprias funções. [Fallback SPA](https://developers.cloudflare.com/pages/configuration/serving-pages/) · [Rotas de Functions](https://developers.cloudflare.com/pages/functions/routing/)

`public/_headers` acompanha o build. A CSP protege contra incorporação em frames, bases externas e objetos incorporados. Ela permite que o script inline inicial defina o tema antes da renderização e é compatível com as fontes locais e com as conexões do Firebase e do ImageKit. A `Permissions-Policy` desabilita geolocalização e microfone, preservando o uso futuro da câmera. A entrada HTML em / e /index.html usa Cache-Control: no-cache para revalidar a versão antes de reutilizá-la. `/assets/*` é reservado a arquivos versionados pelo Vite e usa cache imutável de um ano. `/admin` e seus caminhos usam `private, no-store`. Respostas de futuras Pages Functions devem definir seus próprios headers e usar `no-store` para dados administrativos. [Headers do Pages](https://developers.cloudflare.com/pages/configuration/headers/)

## Verificar uma entrega

```sh
npm ci
npm run lint
npm run typecheck
npm run test
npm run test:firebase
npm run build
npm run preview
```

1. Na URL indicada pelo Vite, abra `/`, entre diretamente em `/rota-inexistente` e atualize com F5. Confira a mensagem, siga **Voltar ao início** e use voltar e avançar do navegador. Abra `/dev/design-system` e confira a mesma mensagem de rota inexistente. Teste Claro, Escuro e Sistema, incluindo a persistência após recarregar. Veja se JS, CSS e fontes carregam no painel Network.
2. Em um PR de branch do próprio repositório, abra o link da prévia no check do Pages ou em **Deployments**. Repita o roteiro com a URL do Pages, preferencialmente com uma rota interna existente quando o projeto passar a oferecer uma. Aponte `curl -I` para a prévia e para um asset versionado, confira `X-Robots-Tag: noindex`, os headers de segurança e as políticas de cache. Confira a ausência de chamadas ao Firebase de produção no Network.
3. Para reproduzir uma falha localmente sem alterar arquivos fonte, rode `npm run build -- --config arquivo-inexistente.ts`. O comando deve sair com código diferente de zero. Depois, rode novamente `npm run build`. `npm run test` cobre também a rejeição de um asset ausente ou arquivo de ambiente em um `dist` fictício. Para comprovar a falha no GitHub e no Pages, use uma branch descartável no próprio repositório com uma referência inválida no build, confira os dois logs e feche o PR sem merge.

Para validar `_headers` localmente, sirva o build com `npx wrangler pages dev dist` e confira a rota direta, um caminho sob `/admin` e um asset versionado. A URL de Preview publicada é necessária para verificar o `X-Robots-Tag` aplicado pelo Pages. [Emulação local do Pages](https://developers.cloudflare.com/pages/functions/local-development/)

## Operar e diagnosticar deployments

- Em **Workers & Pages → JDF → Deployments**, abra o deployment e confira o commit, ambiente, URL, estado e logs de build. No GitHub, abra **Actions → CI → Validar JDF** para encontrar a primeira etapa com falha.
- Se o build falhar, compare a versão de Node com `.nvmrc`, confira o lockfile, o comando, o diretório raiz e a existência de `dist/index.html`. Execute `npm ci` e `npm run build` localmente. Para testes Firebase, confira Java e as portas locais do [guia Firebase](firebase-setup.md).
- Se uma rota responder 404 no refresh, confirme que `dist` foi publicado, que a raiz ficou sem `404.html` e que nenhuma regra ou Function intercepta a rota. Se um asset falhar, confira o caminho `/assets/`, hash, tipo de resposta, commit do deployment e políticas de cache aplicadas no domínio. Prefira a URL imutável da prévia para comparar builds. Se um módulo versionado falhar em uma aba que já estava aberta, a página oferece recarregamento explícito para buscar a entrada atual.
- Para voltar a uma versão, abra **Deployments**, encontre um deployment de produção bem-sucedido e selecione **Rollback to this deployment** no menu. Confirme o resultado na URL de produção. O rollback troca o deployment ativo e não reverte a branch `main`. Corrija a origem no Git para o próximo deploy. [Rollback de Pages](https://developers.cloudflare.com/pages/configuration/rollbacks/)
- Quando houver um domínio aprovado, abra **Custom domains → Set up a custom domain**. Para um domínio raiz, use uma zona Cloudflare com seus nameservers. Para um subdomínio, siga o registro DNS indicado pelo painel depois de associá-lo ao projeto. Aguarde a ativação e confira HTTPS, rotas e domínios autorizados do Firebase quando aplicável. [Domínios personalizados no Pages](https://developers.cloudflare.com/pages/configuration/custom-domains/)
