# Acesso administrativo da JDF

## Rotas e fluxo

| Rota | Comportamento |
|---|---|
| `/admin/login` | Entrada por e-mail e senha. Administradores já autorizados seguem para o painel. |
| `/admin/recuperar-senha` | Solicita o e-mail de recuperação do Firebase. A confirmação tem o mesmo texto para contas encontradas ou ausentes. |
| `/admin/acesso-negado` | Orienta o usuário sem permissão e oferece retorno ao login. |
| `/admin` | Página administrativa inicial, disponível após confirmação da autorização, com ação **Sair**. |

O módulo `admin-auth` é carregado ao abrir uma rota sob `/admin`. `AdminAuthProvider` inicia um observador de identidade do Firebase Auth. O controlador `createAdminSession` centraliza a inicialização, a autenticação, a verificação do papel, o acesso autorizado ou restrito e a indisponibilidade temporária. A página pública continua independente do Firebase.

Ao entrar, a opção **Manter conectado** vem desmarcada e usa `browserSessionPersistence`. Ao marcá-la, a entrada usa `browserLocalPersistence`. O Firebase restaura a identidade conforme a persistência selecionada. A JDF delega ao SDK o armazenamento da sessão. Depois de entrar pelo redirecionamento da rota protegida, o retorno aceita somente o caminho `/admin`, com sua query ou fragmento quando presentes. [Persistência de autenticação do Firebase](https://firebase.google.com/docs/auth/web/auth-state-persistence)

Uma única assinatura observa `admins/{uid}` enquanto esse UID estiver na área administrativa. A autorização exige `role: 'ADMIN'` e `active: true` em uma leitura confirmada pelo servidor. Snapshots de cache e escritas locais pendentes ficam fora da decisão. Se a permissão for removida, o painel sai da tela, a sessão é encerrada e a interface abre **Acesso restrito**. Se a leitura falhar ou a confirmação demorar mais de 12 segundos, a interface oferece nova tentativa e o painel permanece bloqueado. O Firebase pode reconectar e entregar uma confirmação atualizada quando o listener ainda estiver ativo. O Firestore aplica as regras a cada operação, inclusive fora da interface. [Listeners do Firestore](https://firebase.google.com/docs/firestore/query-data/listen) · [Permissões da JDF](firestore-security.md)

O Firebase prepara a mensagem em português e hospeda o fluxo de redefinição. Após a confirmação, o botão de reenvio espera 60 segundos na página por conveniência. A limitação de abuso fica a cargo do Firebase. [Recuperação de senha do Firebase](https://firebase.google.com/docs/auth/web/manage-users#send_a_password_reset_email)

## Testar com um administrador fictício

1. Instale as dependências com `npm ci`. Com JDK 25 ou superior, execute `npm run emulators`. Confira o projeto `demo-jdf` em `http://127.0.0.1:4000`.
2. Em **Authentication** na interface dos emuladores, adicione um usuário fictício, por exemplo `admin@jdf.example.test`. Use uma senha descartável de pelo menos seis caracteres e copie o UID atribuído à conta.
3. Em **Firestore** na mesma interface, crie `admins/{uid}` com o UID copiado. Defina `role` como string `ADMIN`, `active` como booleano `true`, e `createdAt` e `updatedAt` como timestamps. Esse passo usa a interface local autorizada do emulador.
4. Em outro terminal, configure `VITE_USE_FIREBASE_EMULATORS=true` no ambiente ou em `.env.local` e execute `npm run dev`. Abra a URL do Vite em `/admin`. Faça login com a conta fictícia, recarregue e use **Sair**.
5. Para verificar revogação, entre, mude `active` para `false` na interface local e aguarde **Acesso restrito**. Para verificar uma conta comum, crie uma segunda conta sem documento em `admins`. Para simular um cadastro inválido, use papel diferente de `ADMIN` ou `active` do tipo string no documento fictício.
6. Solicite uma recuperação e abra o link de redefinição gerado no terminal do emulador. O emulador simula a entrega. Redefina a senha nesse link e teste a entrada com a nova senha. [Emulação do Firebase Authentication](https://firebase.google.com/docs/emulator-suite/connect_auth)

Para validar automaticamente, encerre a sessão de emuladores iniciada manualmente e rode `npm run test` e `npm run test:firebase`. A suíte de integração cria e apaga contas e documentos fictícios no projeto local.

## Configuração futura no Firebase

1. No projeto autorizado, habilite **Authentication → Sign-in method → Email/Password** e confira **Templates → Password reset**. Ative a proteção contra enumeração de e-mails nas configurações do Authentication quando disponível para o projeto.
2. Em **Authentication → Settings → Authorized domains**, confira o domínio da aplicação, o domínio de autenticação e qualquer domínio aprovado para links de retorno. Use o domínio definitivo do Pages ou o domínio personalizado aprovado. A configuração de produção pertence somente ao ambiente Production. Projetos novos podem exigir incluir `localhost` explicitamente se houver um fluxo autorizado que retorne para esse endereço. Use `demo-jdf` para desenvolvimento rotineiro. [Domínios e ações de e-mail](https://firebase.google.com/docs/auth/web/passing-state-in-email-actions) · [Proteção contra enumeração](https://cloud.google.com/identity-platform/docs/admin/email-enumeration-protection)
3. Provisione o primeiro administrador por UID e gerencie futuras revogações no ambiente confiável, seguindo o [roteiro de segurança do Firestore](firestore-security.md#provisionar-e-revogar-um-administrador). Configure o SDK Web de acordo com o [guia Firebase](firebase-setup.md). Teste o envio real de recuperação apenas no ambiente autorizado.

## Diagnóstico

| Sintoma | Verificação |
|---|---|
| E-mail ou senha inválidos | Confira os dados usados e se o provedor e-mail/senha está habilitado. No emulador, confira se a conta ainda existe na sessão local. |
| Acesso restrito | Confira se o ID de `admins/{uid}` coincide com o UID autenticado e se `role` e `active` têm o valor e tipo esperados. |
| Não foi possível verificar permissões | Confira a conexão ao Firestore, o ambiente escolhido e a regra que permite buscar o registro próprio. |
| Serviço temporariamente indisponível | Confira os dois emuladores e as variáveis locais. Em um build autorizado, confira a configuração Web do Firebase para o ambiente. |
| Sessão perdida ao fechar a aba | Entre com **Manter conectado** se for apropriado usar persistência local naquele dispositivo. |
| Nenhum e-mail recebido | No emulador, abra o link mostrado no terminal. No serviço real, confira spam, o template e o destino autorizado. A confirmação da interface evita informar se a conta existe. |

A imagem institucional é o WebP de ferramentas incorporado ao protótipo, reutilizado como ilustração no desktop. O layout móvel mantém a marca e o seletor de aparência com prioridade para o formulário.


## Login local com o Firebase real

Para validar a conta administrativa real em http://localhost:5173/admin/login, configure VITE_USE_FIREBASE_EMULATORS=false e os cinco valores do SDK Web do projeto JDF no .env.local. Reinicie o Vite. Esse modo usa o Auth e o Firestore reais; os testes automatizados continuam obrigatoriamente nos emuladores. Confira também se localhost está em Authentication → Authorized domains.
