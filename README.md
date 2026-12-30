# JDF · Materiais e Serviços Elétricos

Site da loja com gestão pelo celular, catálogo opcional e orçamentos pelo WhatsApp.

- [Escopo, arquitetura e versões](docs/JDF-Projeto.md)
- [Protótipo navegável](docs/JDF-Prototipo.html) — baixe e abra no navegador. Dados de demonstração, sem persistência.
- [Instruções para o Codex](AGENTS.md)
- [SEO, pré-renderização e redirecionamentos](docs/seo.md)
- [CI e publicação no Cloudflare Pages](docs/deployment.md)
- [ImageKit e envio administrativo de imagens](docs/imagekit-setup.md)
- [Segurança e contratos do Firestore](docs/firestore-security.md)
- [Acesso administrativo e contas de teste](docs/admin-authentication.md)

A primeira história cria a aplicação. O protótipo é uma referência visual. Comece por US-001 e siga as dependências. As histórias P0 compõem a versão institucional, P1 amplia o catálogo e P2 depende do uso da loja.

## Desenvolvimento local

Use a versão de Node.js fixada em [`.nvmrc`](.nvmrc) e npm 10+. Com nvm, execute `nvm install` e `nvm use`. No Windows, informe a versão do arquivo ao seu gerenciador ou configure o interpretador no WebStorm. A aplicação inicial funciona sem variáveis de ambiente.

```sh
npm ci
npm run dev
```

Abra o endereço exibido pelo Vite (por padrão, `http://localhost:5173`). A rota `/` apresenta a JDF. Uma URL local inexistente, como `/pagina-inexistente`, exibe uma mensagem com um link de retorno.

| Comando | O que verifica ou executa |
|---|---|
| `npm ci` | Instala as versões registradas no lockfile. |
| `npm run dev` | Inicia o servidor de desenvolvimento. |
| `npm run lint` | Analisa o código com ESLint. |
| `npm run typecheck` | Verifica os tipos sem gerar arquivos. |
| `npm test` | Executa os testes do Vitest uma vez. |
| `npm run test:firebase` | Inicia Auth e Firestore no projeto fictício, executa os testes de integração e encerra os emuladores. |
| `npm run emulators` | Inicia Auth, Firestore e a interface local dos emuladores. |
| `npm run emulators:export` | Exporta a sessão ativa para `.firebase/emulator-data`. Use `-- --force` para substituir um export existente. |
| `npm run emulators:import` | Inicia os emuladores com os dados do último export local. |
| `npm run build` | Verifica os tipos, compila e valida os arquivos de publicação em `dist/`. |
| `npm run verify:build` | Valida a estrutura de `dist/`, verifica padrões de credenciais e informa os tamanhos dos bundles. |
| `npm run preview` | Serve localmente o build já gerado. |

A inicialização está em `src/main.tsx`, as rotas e os estilos globais em `src/app/`, e a página inicial em `src/modules/institutional/`. Os testes de navegação ficam junto às rotas. O protótipo continua em `docs/`.

Em desenvolvimento, abra `/dev/design-system` para experimentar os componentes. A [documentação do Design System](docs/design-system.md) reúne os tokens, as convenções e o roteiro de validação.

O site e o Design System abrem sem configuração do Firebase. Para trabalhar com Auth e Firestore localmente, use o projeto fictício `demo-jdf` e Java 21 ou superior. Consulte o [guia de configuração do Firebase](docs/firebase-setup.md) para preparar o ambiente e executar os testes de emulação.

Abra `/admin` para entrar no painel. No ambiente local, crie uma conta fictícia e o registro `admins/{uid}` no emulador com o [roteiro de autenticação administrativa](docs/admin-authentication.md#testar-com-um-administrador-fictício).

## Integração contínua e publicação

O GitHub Actions valida PRs destinados à `main`, pushes na `main` e execuções manuais. Após conectar o repositório ao Cloudflare Pages, a integração Git gera prévias de branches do próprio repositório e publica a `main`. Veja as configurações e o roteiro de homologação no [guia de deploy](docs/deployment.md).

## Prompt inicial para o Codex

> Implemente a US-001 seguindo AGENTS.md e docs/issues/US-001.md. Leia o escopo e preserve a documentação. Execute as verificações previstas, resolva falhas e informe como iniciar a aplicação. Não avance para outras histórias.

## Histórias

- [#1](https://github.com/rafaelhgcarlos/JDF/issues/1) · [P0 · US-001 · Inicializar projeto](docs/issues/US-001.md) — Nenhuma
- [#2](https://github.com/rafaelhgcarlos/JDF/issues/2) · [P0 · US-002 · Criar identidade e componentes](docs/issues/US-002.md) — US-001
- [#3](https://github.com/rafaelhgcarlos/JDF/issues/3) · [P0 · US-003 · Configurar Firebase](docs/issues/US-003.md) — US-001
- [#4](https://github.com/rafaelhgcarlos/JDF/issues/4) · [P0 · US-004 · Integrar imagens](docs/issues/US-004.md) — US-003, US-006, US-007
- [#5](https://github.com/rafaelhgcarlos/JDF/issues/5) · [P0 · US-005 · Automatizar deploy](docs/issues/US-005.md) — US-001
- [#6](https://github.com/rafaelhgcarlos/JDF/issues/6) · [P0 · US-006 · Proteger dados](docs/issues/US-006.md) — US-003
- [#7](https://github.com/rafaelhgcarlos/JDF/issues/7) · [P0 · US-007 · Acessar painel](docs/issues/US-007.md) — US-002, US-003, US-006
- [#8](https://github.com/rafaelhgcarlos/JDF/issues/8) · [P0 · US-008 · Navegar no painel](docs/issues/US-008.md) — US-002, US-007
- [#9](https://github.com/rafaelhgcarlos/JDF/issues/9) · [P0 · US-009 · Editar dados da empresa](docs/issues/US-009.md) — US-008
- [#10](https://github.com/rafaelhgcarlos/JDF/issues/10) · [P0 · US-010 · Manter serviços](docs/issues/US-010.md) — US-004, US-008
- [#11](https://github.com/rafaelhgcarlos/JDF/issues/11) · [P0 · US-011 · Gerenciar banners](docs/issues/US-011.md) — US-004, US-008
- [#12](https://github.com/rafaelhgcarlos/JDF/issues/12) · [P0 · US-012 · Publicar trabalhos](docs/issues/US-012.md) — US-004, US-008, US-010
- [#13](https://github.com/rafaelhgcarlos/JDF/issues/13) · [P1 · US-013 · Consultar dashboard](docs/issues/US-013.md) — US-008, US-010, US-022, US-028
- [#14](https://github.com/rafaelhgcarlos/JDF/issues/14) · [P0 · US-014 · Navegar no site](docs/issues/US-014.md) — US-002, US-009
- [#15](https://github.com/rafaelhgcarlos/JDF/issues/15) · [P0 · US-015 · Exibir início dinâmico](docs/issues/US-015.md) — US-011, US-014, US-016, US-017
- [#16](https://github.com/rafaelhgcarlos/JDF/issues/16) · [P0 · US-016 · Consultar serviços](docs/issues/US-016.md) — US-010, US-014, US-019
- [#17](https://github.com/rafaelhgcarlos/JDF/issues/17) · [P0 · US-017 · Explorar portfólio](docs/issues/US-017.md) — US-012, US-014
- [#18](https://github.com/rafaelhgcarlos/JDF/issues/18) · [P0 · US-018 · Conhecer e localizar a loja](docs/issues/US-018.md) — US-009, US-014
- [#19](https://github.com/rafaelhgcarlos/JDF/issues/19) · [P0 · US-019 · Pedir orçamento](docs/issues/US-019.md) — US-009, US-014
- [#20](https://github.com/rafaelhgcarlos/JDF/issues/20) · [P0 · US-020 · Ser encontrado em buscas](docs/issues/US-020.md) — US-005, US-015, US-018
- [#21](https://github.com/rafaelhgcarlos/JDF/issues/21) · [P1 · US-021 · Organizar categorias e marcas](docs/issues/US-021.md) — US-004, US-008
- [#22](https://github.com/rafaelhgcarlos/JDF/issues/22) · [P1 · US-022 · Cadastrar produtos](docs/issues/US-022.md) — US-021
- [#23](https://github.com/rafaelhgcarlos/JDF/issues/23) · [P1 · US-023 · Explorar catálogo](docs/issues/US-023.md) — US-015, US-022
- [#24](https://github.com/rafaelhgcarlos/JDF/issues/24) · [P1 · US-024 · Pesquisar e filtrar](docs/issues/US-024.md) — US-023
- [#25](https://github.com/rafaelhgcarlos/JDF/issues/25) · [P1 · US-025 · Consultar produto](docs/issues/US-025.md) — US-023
- [#26](https://github.com/rafaelhgcarlos/JDF/issues/26) · [P1 · US-026 · Montar lista](docs/issues/US-026.md) — US-025
- [#27](https://github.com/rafaelhgcarlos/JDF/issues/27) · [P1 · US-027 · Solicitar cotação](docs/issues/US-027.md) — US-019, US-026
- [#28](https://github.com/rafaelhgcarlos/JDF/issues/28) · [P1 · US-028 · Programar promoção](docs/issues/US-028.md) — US-022, US-025
- [#29](https://github.com/rafaelhgcarlos/JDF/issues/29) · [P2 · US-029 · Exibir avaliações](docs/issues/US-029.md) — US-008, US-015
- [#30](https://github.com/rafaelhgcarlos/JDF/issues/30) · [P2 · US-030 · Instalar como PWA](docs/issues/US-030.md) — US-005, US-008, US-015
- [#31](https://github.com/rafaelhgcarlos/JDF/issues/31) · [P2 · US-031 · Acompanhar interesse](docs/issues/US-031.md) — US-019, US-027
- [#32](https://github.com/rafaelhgcarlos/JDF/issues/32) · [P2 · US-032 · Auditar alterações](docs/issues/US-032.md) — US-006, US-008, US-010
- [#33](https://github.com/rafaelhgcarlos/JDF/issues/33) · [P0 · US-033 · Revisar acessibilidade e desempenho](docs/issues/US-033.md) — US-015, US-018, US-020
- [#34](https://github.com/rafaelhgcarlos/JDF/issues/34) · [P0 · US-034 · Homologar lançamento](docs/issues/US-034.md) — US-005, US-033
