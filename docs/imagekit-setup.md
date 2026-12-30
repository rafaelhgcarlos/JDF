# ImageKit e Cloudflare Pages

A demonstração em `/dev/design-system#imagens` usa a sessão de `/admin/login` e mantém uma imagem por administrador e pasta. A Pages Function consulta o Firebase Authentication e o registro `admins/{uid}` a cada operação. O Firestore guarda somente URL, `fileId`, largura, altura e texto alternativo em `imageDemos/{uid}/images/{pasta}`. As mídias ficam em `/jdf/design-system/{pasta}/{uid}` no ImageKit e têm URL pública. Use somente fotos de teste autorizadas na demonstração.

## Desenvolvimento

1. Use um projeto Firebase de teste separado e uma conta ImageKit de teste. Configure o Firebase Web em `.env.local`, com `VITE_USE_FIREBASE_EMULATORS=false`. Publique as regras **nesse projeto de teste** e provisione uma conta administrativa seguindo o [guia do Firebase](firebase-setup.md). O endpoint real valida tokens emitidos pelo Firebase Authentication. Para testes automatizados sem credenciais, use os emuladores e os serviços simulados.
2. Preencha as três variáveis de servidor de `.env.example` em `.env.local` ou `.dev.vars` na raiz. Preencha `FIREBASE_PROJECT_ID` e `FIREBASE_WEB_API_KEY` com o mesmo projeto Web. Use uma chave privada do ImageKit com leitura e escrita de mídia em `IMAGEKIT_PRIVATE_KEY`. O Vite lê essas variáveis somente no servidor e dá preferência às presentes em `.dev.vars`. Os arquivos locais são ignorados pelo Git. [Chaves do ImageKit](https://imagekit.io/docs/api-keys)
3. Inicie o Vite. A rota `/api/images` executa a mesma função de upload usada no Pages.

   ```sh
   npm run dev
   ```

4. No endereço exibido pelo Vite, entre em `/admin/login` e abra `/dev/design-system#imagens`. Envie uma foto, recarregue a página, substitua a foto e remova-a. Em janela anônima, confira que o formulário de envio está indisponível. Para simular falha de substituição, bloqueie `/api/images` nas ferramentas de rede após carregar a imagem atual. Confira a foto anterior e, após desbloquear a rota, use **Tentar novamente**.

Para verificar a aplicação compilada no runtime do Cloudflare, configure os bindings em `.dev.vars`, execute os comandos abaixo e abra diretamente o endereço da porta 8788. [Desenvolvimento local do Pages](https://developers.cloudflare.com/pages/functions/local-development/)

```sh
npm run build
npx wrangler pages dev dist --port 8788 --compatibility-date 2025-06-01
```

## Fotos de serviços

O editor usa `POST /api/images?folder=servicos&target=service` com a mesma verificação de administrador ativo e validação de arquivo da demonstração. As fotos vão para `/jdf/servicos` no ImageKit. Ao gravar o serviço, o Firestore recebe até quatro imagens na ordem da galeria. A primeira é a capa.

As URLs do ImageKit são públicas para quem já as conhece. Envie apenas fotos autorizadas para divulgação. Remover uma foto da galeria ou cancelar a edição pode deixar um arquivo no ImageKit. Confirme que o arquivo está sem referências antes de excluí-lo na biblioteca.

## Fotografias de banners

Em `/admin/banners`, o editor usa `POST /api/images?folder=banners&target=banner` com as mesmas verificações administrativas. A fotografia é recortada em 5:2 e enviada à pasta `/jdf/banners`. O componente compartilhado usa a mesma foto na prévia panorâmica e na vertical. A substituição e a remoção alteram a referência ao salvar o banner. Antes de excluir arquivos na biblioteca, verifique as referências existentes, inclusive de banners duplicados.

Também é possível soltar uma fotografia diretamente sobre a prévia e abrir o recorte. O histórico local do editor permite recuperar a referência anterior após substituir ou remover a imagem. Os arquivos permanecem disponíveis no ImageKit até uma limpeza de referências autorizada.

## Fotografias de portfólio

O editor em `/admin/portfolio` utiliza `POST /api/images?folder=portfolio&target=portfolio`. Cada foto é recortada em 4:3 e enviada à pasta `/jdf/portfolio` com as mesmas verificações administrativas. O Firestore conserva a foto anterior até que o administrador confirme a atualização do trabalho.

O documento do portfólio fica protegido enquanto estiver em rascunho, arquivado ou sem autorização. As URLs de mídia do ImageKit permanecem públicas para quem as conhece, inclusive antes da publicação ou após arquivamento. Utilize somente fotos autorizadas para divulgação e mantenha comprovantes e dados internos fora da biblioteca pública. Verifique referências antes de excluir arquivos sem uso.

## Produção

No projeto Cloudflare Pages, em **Settings → Variables and Secrets → Production**, configure `FIREBASE_PROJECT_ID`, `FIREBASE_WEB_API_KEY` e o segredo `IMAGEKIT_PRIVATE_KEY`. Mantenha a chave privada fora de qualquer variável `VITE_*` e use a configuração Web do mesmo projeto Firebase. Publique as regras de Firestore da versão no projeto correspondente. O build integra `functions/api/images.ts` ao worker de `dist/`. Mantenha Preview sem os bindings reais. A rota visual da demonstração é exclusiva do Vite em desenvolvimento. [Bindings do Cloudflare Pages](https://developers.cloudflare.com/pages/functions/bindings/) · [Autenticação REST do Firestore](https://firebase.google.com/docs/firestore/use-rest-api)

Em **Settings → Runtime**, use a data de compatibilidade `2025-06-01` ou posterior para que a função receba arquivos multipart como objetos `File`. A chave Web usada na função precisa permitir chamadas à API Identity Toolkit a partir do servidor. `public/_routes.json` exclui os assets versionados, o favicon e a imagem social. O worker trata as páginas e encaminha `/api/images` ao upload. [Compatibilidade do runtime](https://developers.cloudflare.com/workers/configuration/compatibility-flags/#formdata-parsing-supports-file) · [Rotas das Pages Functions](https://developers.cloudflare.com/pages/functions/routing/)

Ao expor a API em um domínio próprio gerenciado pela Cloudflare, configure no WAF um limite por IP para `http.request.uri.path eq "/api/images"` e aplique a mesma proteção a todos os hosts por onde a API estiver disponível. Uma regra da zona do domínio próprio não cobre o endereço `*.pages.dev`. [Rate limiting no Cloudflare](https://developers.cloudflare.com/waf/rate-limiting-rules/)

O navegador limita o arquivo original a 20 MiB e prepara o recorte com até 2400 px por lado. A função limita o envio a 5 MiB, verifica MIME e assinatura do arquivo e confere as dimensões retornadas pelo ImageKit. A substituição grava os metadados antes de tentar excluir a foto anterior. Em caso de resposta incerta do Firestore ou falha de limpeza, compare a pasta da demonstração com os `fileId` gravados antes de limpar arquivos pela biblioteca do ImageKit. A remoção na biblioteca pode deixar a URL publicada disponível no cache do ImageKit até expirar ou ser purgada. [API do ImageKit](https://imagekit.io/docs/api-reference/digital-asset-management-dam/managing-assets/delete-file)

## Categorias e marcas

Em `/admin/categorias` e `/admin/marcas`, o painel envia arquivos pelo mesmo endpoint autenticado. Use `POST /api/images?folder=categorias&target=category` para fotos com recorte quadrado e `POST /api/images?folder=marcas&target=brand` para logotipos com proporção original. As pastas são `/jdf/categorias` e `/jdf/marcas`. O upload prepara a imagem e o salvamento do formulário confirma a referência no Firestore. Falhas de envio ou gravação preservam a imagem anterior. Arquivos que ficaram sem referência precisam ser revisados antes da limpeza no ImageKit.
