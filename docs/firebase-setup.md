# Firebase na JDF

A US-003 prepara o SDK Web de Authentication e Firestore e os emuladores. A US-006 define [a autorização, os contratos de dados e o provisionamento de administradores](firestore-security.md). O site público e a demonstração visual abrem sem configuração do Firebase. O SDK inicializa quando uma funcionalidade pede Auth ou Firestore.

## Ambientes

| Ambiente | Configuração e efeito |
|---|---|
| Desenvolvimento visual | Execute `npm run dev` e abra `/dev/design-system`. O Vite serve a interface sem credenciais e sem iniciar o SDK. |
| Desenvolvimento com emuladores | Use `VITE_USE_FIREBASE_EMULATORS=true`. O SDK fixa o projeto em `demo-jdf` e usa apenas endpoints de loopback. |
| Login local com Firebase real | Use `VITE_USE_FIREBASE_EMULATORS=false` e os cinco campos do SDK Web. Authentication e Firestore usam o projeto configurado. |
| Testes de integração | `npm run test:firebase` inicia, usa e encerra os emuladores de `demo-jdf`. As fixtures usam os mesmos endpoints locais. |
| Build de produção com Firebase | Defina `VITE_USE_FIREBASE_EMULATORS=false` e forneça os cinco campos do SDK Web. A configuração é validada quando uma funcionalidade solicita o Firebase. |

O seletor aceita apenas `true` ou `false`, com espaços e maiúsculas normalizados. Desenvolvimento aceita `true` para emuladores ou `false` explícito para o Firebase real; testes automatizados exigem `true` e ficam isolados no projeto fictício. A inicialização com configuração ausente, inválida ou incompatível lança `FirebaseConfigurationError`. Um emulador fora do ar continua sendo o destino das operações e retorna erro de conexão.

## Preparar o Windows e o WebStorm

1. Instale a versão de Node.js indicada em [`.nvmrc`](../.nvmrc) e npm 10+. Use o mesmo interpretador Node no terminal e nas configurações npm do WebStorm.
2. Instale um JDK 25 ou superior. Confirme `java -version` no terminal que iniciará a CLI. Se um Java antigo aparecer primeiro no PATH, configure a sessão do PowerShell com o diretório real do JDK.

   ```powershell
   $env:JAVA_HOME = 'C:\caminho\para\jdk-25'
   $env:Path = "$env:JAVA_HOME\bin;$env:Path"
   java -version
   ```

3. Na raiz do projeto, execute `npm ci`. A CLI será instalada pelo lockfile. Na primeira execução, ela pode precisar baixar os binários do emulador. O projeto fictício pode ser usado sem login na CLI. [Instalação e configuração da Emulator Suite](https://firebase.google.com/docs/emulator-suite/install_and_configure)
4. Crie `.env.local` a partir do exemplo somente se ele ainda não existir.

   ```powershell
   if (-not (Test-Path -LiteralPath .env.local)) {
     Copy-Item -LiteralPath .env.example -Destination .env.local
   }
   ```
   Mantenha `VITE_USE_FIREBASE_EMULATORS=true` e deixe os campos do SDK Web em branco para usar a configuração fictícia. Para validar a conta administrativa real pelo localhost, use `VITE_USE_FIREBASE_EMULATORS=false` e configure os cinco campos do SDK Web do projeto JDF. Esse modo envia autenticação e operações Firestore ao projeto real; não use essa opção nos testes automatizados. Reinicie o Vite depois de alterar o ambiente. Se o PowerShell bloquear `npm.ps1`, use `npm.cmd` com os mesmos argumentos.

## Comandos e verificação local

| Comando | Efeito |
|---|---|
| `npm run emulators` | Inicia Auth em 9099, Firestore em 8080 e Emulator UI em 4000, todos em `127.0.0.1`. |
| `npm run emulators:export` | Exporta Auth e Firestore da sessão ativa para `.firebase/emulator-data`. Use `npm run emulators:export -- --force` para substituir um snapshot anterior. |
| `npm run emulators:import` | Inicia Auth e Firestore com o conteúdo de um export existente. Execute após parar a sessão anterior. |
| `npm test` | Executa testes unitários e da interface independentemente dos emuladores. |
| `npm run test:firebase` | Executa a integração via `emulators:exec`. Reserve as portas 9099 e 8080 encerrando primeiro a sessão manual. |

Abra `http://127.0.0.1:4000` e confira o identificador `demo-jdf` e as abas Authentication e Firestore. Inicie `npm run dev` em outro terminal se também estiver trabalhando na interface. O export fica em um diretório ignorado pelo Git. A suíte de integração prepara fixtures fictícias em um contexto privilegiado e verifica as operações permitidas e negadas para cada perfil de cliente. Execute-a com uma sessão de emuladores dedicada, pois ela limpa os dados fictícios entre os casos. [Projetos fictícios e exportação de dados](https://firebase.google.com/docs/emulator-suite/connect_firestore)

## Configurar futuramente o Firebase Console

1. No [Firebase Console](https://console.firebase.google.com/), adicione um projeto dedicado à JDF. Mantenha o plano **Spark** e desative o Analytics se não for usá-lo. Spark dispensa informações de pagamento e o projeto utiliza a cota gratuita de Auth por e-mail e Firestore. [Planos do Firebase](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans)
2. Nas configurações gerais do projeto, registre uma aplicação **Web**. Copie os campos `apiKey`, `authDomain`, `projectId`, `messagingSenderId` e `appId` da configuração do SDK da mesma aplicação. [Registro de aplicação Web](https://firebase.google.com/docs/web/setup)
3. Em **Authentication**, abra **Método de login**, habilite **E-mail/senha** e salve. O acesso administrativo exige o registro de papel ativo próprio no Firestore. Siga o [roteiro de provisionamento](firestore-security.md#provisionar-e-revogar-um-administrador). [Authentication por senha](https://firebase.google.com/docs/auth/web/password-auth)
4. Em **Firestore**, crie o banco `(default)` na edição **Standard** e selecione **modo de produção**. Esse modo começa com leituras e gravações bloqueadas para clientes. Escolha a localização antes de criar o banco, considerando proximidade dos usuários, disponibilidade e requisitos de armazenamento. Para uma operação concentrada no Brasil, avalie São Paulo (`southamerica-east1`). A localização fica vinculada ao banco. [Criação do Firestore](https://firebase.google.com/docs/firestore/quickstart) · [Localizações do Firestore](https://firebase.google.com/docs/firestore/locations)

### Variáveis Web

| Variável | Valor quando houver integração com um projeto real |
|---|---|
| `VITE_FIREBASE_API_KEY` | `apiKey` do SDK Web |
| `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` sem protocolo, porta ou caminho |
| `VITE_FIREBASE_PROJECT_ID` | `projectId` do projeto real |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` numérico |
| `VITE_FIREBASE_APP_ID` | `appId` da aplicação Web |
| `VITE_USE_FIREBASE_EMULATORS` | `false` para ativar o projeto real em um build de produção |
| `VITE_FIREBASE_EMULATOR_HOST` | `127.0.0.1` no modo local. `localhost` também é aceito e resolvido para `127.0.0.1`. |
| `VITE_FIREBASE_AUTH_EMULATOR_PORT` | `9099` por padrão no modo local |
| `VITE_FIREBASE_FIRESTORE_EMULATOR_PORT` | `8080` por padrão no modo local |

Para emulação, preencha `.env.local` conforme o exemplo da seção de Windows. Para um eventual build de produção local habilitado, mantenha o `.env.local` de desenvolvimento e use o arquivo ignorado `.env.production.local` com os valores Web do projeto e o seletor `false`. As variáveis `VITE_` compõem o código entregue ao navegador. A chave `apiKey` do aplicativo Web identifica o projeto e as Security Rules controlam o acesso aos dados. Contas de serviço, chaves privadas e segredos administrativos ficam fora do repositório e desse prefixo. [Chaves de API do Firebase](https://firebase.google.com/docs/projects/api-keys)

### Cloudflare Pages

Configure os cinco valores Web e o seletor `false` somente em Production, quando o projeto real estiver pronto. O build de Preview exclui as variáveis `VITE_`. Se o fluxo de Authentication precisar de domínios autorizados, cadastre os domínios aprovados no Firebase Console. Siga o [guia de deploy](deployment.md) para conectar o repositório e gerar um novo build após mudanças no painel.

## Convenções para as próximas histórias

- Importe `getFirebaseAuth()` e `getFirebaseFirestore()` de `@/lib/firebase`. A inicialização central conecta os dois serviços antes de expô-los e reaproveita a sessão da aplicação durante HMR. Quando houver um consumidor de sessão, assine `onAuthStateChanged` perto do fluxo de acesso e desinscreva no encerramento. `describeFirebaseAuthError` traduz erros conhecidos para mensagens de interface.
- Mantenha os repositórios nos módulos de funcionalidade quando suas consultas forem implementadas. Use `FIRESTORE_COLLECTIONS` para nomes de coleções e `PUBLIC_SETTINGS_ID` para `settings/public`.
- Use o UID do Authentication como ID em `admins/{uid}`. Para novos conteúdos, gere o ID no Firestore e mantenha o `slug` como campo próprio. Obtenha o ID da referência ou do snapshot.
- Use `CONTENT_STATUS` para `DRAFT`, `PUBLISHED` e `ARCHIVED`. Na criação, grave `createdAt` e `updatedAt` com `serverTimestamp()`. Em uma edição, atualize apenas `updatedAt`. Converta `Timestamp` para `Date` na fronteira do repositório com `firestoreTimestampToDate` e trate `null` enquanto o valor do servidor estiver pendente.
- Planeje consultas sob demanda, com limite, cursor e cache na funcionalidade que as usar. Adicione índices ao manifesto quando houver uma consulta que os exija. Mantenha a coleção de dados internos fora das consultas públicas.

O SDK Web 12 e o pacote de testes de regras 5 mantêm a compatibilidade com o Node.js da JDF. O lockfile fixa versões corrigidas de `@grpc/grpc-js` e do `tar` usado pela CLI. Revise os overrides ao atualizar o SDK ou a CLI.

## Solução de problemas

| Sintoma | Verificação |
|---|---|
| `auth/invalid-api-key` | Em emulação, confirme o seletor `true` e reinicie o Vite para carregar a chave fictícia. Em um build conectado ao Firebase, use a `apiKey` do mesmo projeto que forneceu os outros campos. Confira restrições da chave e refaça o build após ajustar o ambiente. |
| `firebase/configuration` | Leia as variáveis indicadas na mensagem. Para uso local, habilite a emulação. Em produção, confirme os cinco valores Web e a seleção explícita `false`. |
| `auth/network-request-failed` ou Firestore `unavailable` | Confirme que o emulador está rodando e que o host e as portas do Vite correspondem ao `firebase.json`. |
| `permission-denied` no cliente | Confira papel e estado em `admins/{uid}`, campos da gravação ou filtros da consulta, estado publicado e chave do catálogo conforme a [matriz de permissões](firestore-security.md#matriz-de-permissões-no-sdk-web). |
| Porta em uso | Encerre a sessão de emuladores que já estiver na porta. O teste espera as portas declaradas no repositório. |
| `EPERM` durante o export no Windows | O comando da JDF recupera o snapshot se a CLI tiver gerado um conjunto novo e completo. Se a recuperação também falhar, feche os observadores de arquivos e repita o comando com os emuladores ativos. |
| Java incompatível | Confira `java -version` no mesmo terminal que executa npm. Ajuste `JAVA_HOME` e a ordem do PATH para o JDK atual. |
| `504 Outdated Optimize Dep` no Vite após instalar dependências | Reinicie o Vite com `npm run dev -- --force` e recarregue o navegador. [Cache do Vite](https://vite.dev/guide/dep-pre-bundling#caching) |
