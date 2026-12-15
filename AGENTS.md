# Desenvolvimento da JDF

Leia README.md, docs/JDF-Projeto.md e a história correspondente em docs/issues. Use a issue vigente como fonte de alterações de escopo. US é o identificador funcional, independente do número que o GitHub gerar.

- Trabalhe em uma história por vez. Verifique os pré-requisitos no código. Preserve alterações locais e mantenha o protótipo isolado da aplicação.
- Faça os commits deste projeto diretamente na branch `main`, salvo instrução explícita para usar outra branch.
- Use português brasileiro na interface. A aplicação será React com TypeScript estrito, Vite e Tailwind. Instale somente dependências necessárias para a tarefa. Respeite o gerenciador e o lockfile do projeto.
- Mantenha o catálogo opcional. Nenhum cliente deve precisar de conta. O orçamento abre uma mensagem editável sem confirmar uma compra.
- Não publique contatos, depoimentos, preços ou localidades ilustrativos como fatos. Use fixtures locais.
- Proteja os dados nas regras e funções. Use emuladores para testes. Nunca grave credenciais, chaves privadas, arquivos .env reais ou dados de produção. Mantenha segredos fora do bundle e do prefixo VITE_.
- Em alterações visuais, valide teclado, foco, estados de espera, erro, vazio e larguras 360, 768 e 1440 px. Não dependa apenas da cor para transmitir estado.
- Teste critérios de aceite e regressões. Rode os scripts aplicáveis de lint, tipos, testes e build. Documente limitações reais. Não faça deploy de produção por conta própria.
- No relatório de entrega, liste arquivos, critérios atendidos, comandos executados e pendências. Em PR, use Closes #N com o número real da issue.
