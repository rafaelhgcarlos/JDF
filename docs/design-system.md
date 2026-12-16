# Design System JDF

Execute `npm ci` e `npm run dev`. Abra `http://localhost:5173/dev/design-system` ou use a porta informada pelo Vite. A demonstração usa dados fictícios. O import da rota depende de `import.meta.env.DEV` e é eliminado do JavaScript gerado por `npm run build`.

## Identidade visual

A marca usa azul profundo em superfícies institucionais, laranja com texto escuro nas ações principais e amarelo em detalhes e no foco sobre azul. O azul institucional sustenta as ações secundárias. Superfícies claras, bordas discretas e sombras leves organizam informações compartilhadas pelo site público e pelo painel.

| Cor | Hex | Papel |
|---|---|---|
| Azul profundo | `#102A56` | Marca e superfícies institucionais. |
| Azul institucional | `#356B99` | Ações secundárias com texto branco. |
| Laranja | `#FF7816` | Ações principais com texto azul escuro. |
| Amarelo elétrico | `#FFCC00` | Destaques e foco em superfícies de marca. |
| Branco | `#FFFFFF` | Cartões, formulários e sobreposições. |
| Fundo secundário | `#F5F7FA` | Fundo da aplicação. |

### Assinaturas e gradientes oficiais

Os arquivos mestres em `src/assets/brand/` são usados sem filtros, cortes ou alterações de proporção. `BrandLogo` (`@/shared/ui/brand-logo`) oferece as variantes `institutional`, `orange`, `blue`, `white`, `black`, `lightning` e `auto`. Para `auto`, informe a superfície (`light`, `dark`, `theme`, `institutional` ou `compact`): superfícies claras recebem a arte preta, escuras recebem a arte laranja, as institucionais/azuis recebem a arte laranja e espaços compactos usam o símbolo do raio. A superfície `theme` acompanha o tema efetivo fornecido pelo `ThemeProvider`; sempre use `institutional` no painel azul, que permanece azul nos temas Claro, Escuro e Sistema.

Os logotipos horizontais preservam a proporção 1920 × 772; os ativos quadrados, 1080 × 1080. Use o raio em espaços pequenos com nome acessível no controle envolvente. A arte azul tem subtítulo branco e, portanto, deve ficar em superfície escura. Em fundo claro, use a arte preta. No painel azul do login, prefira a arte laranja, sem repetir em texto o subtítulo que já está no arquivo.

| Token | Gradiente oficial |
|---|---|
| `--brand-gradient-blue` | `#436D90` → `#263063` |
| `--brand-gradient-orange` | `#F1911F` → `#E85D3A` |
| `--brand-gradient-yellow` | `#F9C914` → `#F1911F` |
| `--brand-gradient-white` | `#FFFFFF` → `#DADADA` |

Esses gradientes são tokens de identidade visual para composições estratégicas; não substituem os tokens semânticos de ação, foco, contraste e feedback. Não aplique filtros, contornos, sombras, rotação, distorção ou recorte aos arquivos oficiais. O raio também alimenta `public/favicon.webp`; o arquivo quadrado `jdf-profile.webp` fica reservado para avatares e compartilhamento futuro da US-020.

O manual completo está em `docs/brand/jdf-identidade-visual.pdf` e permanece fora do build público. A página `/dev/design-system` apresenta as variantes e fundos, o símbolo, os gradientes, códigos HEX, tamanhos e orientações de uso.

## Aparência

O `ThemeProvider` na raiz da aplicação expõe a preferência (`light`, `dark` ou `system`), o tema efetivo (`light` ou `dark`) e `setPreference` pelo hook `useTheme`. O primeiro acesso usa **Sistema**. O navegador guarda somente a opção em `localStorage` na chave `jdf:theme`. Quando o acesso ao armazenamento falha, a escolha continua disponível na sessão. Valores inválidos usam Sistema. Sem `matchMedia`, o modo Sistema usa Claro.

Use `ThemeSelector` de `@/shared/ui/theme-selector` dentro do provedor. O botão **Alterar tema** mostra o ícone da preferência escolhida. Tab leva o foco ao botão. Enter, Espaço ou Seta para baixo abrem o menu. Use as setas para navegar e Enter ou Espaço para escolher. Escape fecha o menu e devolve o foco ao botão. A opção selecionada tem um ícone de confirmação e estado de rádio acessível. O botão informa o tema efetivo a leitores de tela quando segue o dispositivo.

Um script síncrono no `<head>` define o `data-theme` e o `color-scheme` do elemento `html` antes da primeira pintura. O provedor mantém os atributos sincronizados e observa mudanças do dispositivo durante o modo Sistema. CSS, controles nativos e componentes renderizados em portais herdam a aparência da raiz. As transições de superfície começam após a montagem da aplicação e seguem a preferência por movimento reduzido.

| Uso | Claro | Escuro |
|---|---|---|
| Fundo | `#F5F7FA` | `#080F1C` |
| Cartão | `#FFFFFF` | `#111C2E` |
| Diálogos, menus e notificações | `#FFFFFF` | `#18263B` |
| Borda decorativa | `#DCE4EF` | `#263750` |
| Texto | `#081A36` | `#F1F5F9` |
| Texto de apoio | `#4A5D75` | `#A3B4CC` |
| Ação principal | `#FF7816` | `#FF852E` |
| Destaque | `#FFCC00` | `#FFD43B` |

## Tokens

Declare cores em `src/shared/styles/tokens.css`. Aplique os nomes semânticos no Tailwind e mantenha a escala de tons dentro do tema. Combine primeiro o fundo com seu token de texto.

| Papel | Tokens e utilitários |
|---|---|
| Ação primária | `bg-primary text-primary-foreground`, `primary-hover`, `primary-active` |
| Ação secundária | `bg-secondary text-secondary-foreground`, `secondary-hover`, `secondary-active` |
| Destaque | `bg-accent text-accent-foreground` |
| Base e superfícies | `bg-background`, `bg-surface`, `bg-surface-elevated`, `text-foreground` |
| Apoio | `bg-muted`, `text-muted-foreground` |
| Bordas e campos | `border-border` para separação decorativa, `border-input` para delimitar controles |
| Interação | `text-interactive` e `text-interactive-hover` para links e ícones. `control-selected` para seleção em checkbox e switch |
| Feedback | `text-success`, `text-warning`, `text-destructive-text` com suas superfícies `*-surface`. Use `bg-destructive text-destructive-foreground` para a ação destrutiva |
| Foco | `--focus`, contorno global com 2 px. `on-brand` aplica o foco amarelo em superfícies escuras |

Use a escala de 4 px do Tailwind para espaçamentos. As superfícies usam `rounded-control` (12 px), `rounded-panel` (18 px) e `rounded-feature` (24 px). `shadow-raised` eleva cartões e `shadow-overlay` distingue sobreposições. Use `duration-standard` (160 ms) para transições de cor e estado.

Use `theme-colors` em superfícies que mudam de cor com o tema. `on-brand` adapta localmente superfícies, texto, feedback e foco à base azul da marca. A paleta da demonstração mostra os tokens do tema ativo. Teste componentes novos nas duas aparências e em áreas institucionais quando forem usados sobre azul.

## Tipografia

Plus Jakarta Sans e Inter são servidas localmente em WOFF2 variável, com subconjunto latino. A classe de tamanho controla o estilo visual. Escolha o nível de título pela estrutura do documento.

| Escala | Utilitário | Tamanho |
|---|---|---|
| Display | `text-display` | 2,625–5 rem, fluido |
| H1 | `text-h1` | 2–3,5 rem, fluido |
| H2 | `text-h2` | 1,625–2,375 rem, fluido |
| H3 | `text-h3` | 1,25–1,625 rem, fluido |
| H4, H5, H6 | `text-h4`, `text-h5`, `text-h6` | 1,125 / 1 / 0,875 rem |
| Texto grande | `text-body-lg` | 1,0625–1,25 rem, fluido |
| Texto padrão e pequeno | `text-body`, `text-body-sm` | 1 / 0,875 rem |
| Rótulo e legenda | `text-label`, `text-caption` | 0,875 / 0,75 rem |

## Componentes

Importe o módulo em `@/shared/ui/<componente>`. A implementação segue a composição do shadcn/ui, com código local e primitivas Radix. `components.json` aponta o CLI para a estrutura do projeto. Ao adicionar itens do registro, revise a adaptação aos tokens da JDF.

| Grupo | Componentes |
|---|---|
| Ações e informação | Button, IconButton, Badge, Card, Separator, Avatar, Skeleton, Spinner |
| Formulários | Input, Textarea, Select nativo, Checkbox, Switch, Label (em `field.tsx`) |
| Interação | Dialog, AlertDialog, Sheet, DropdownMenu, Tooltip, Tabs, Accordion, Toast, ThemeSelector |
| Estrutura | Container, Section, SectionHeading e PageHeader (em `layout.tsx`) |
| Feedback | EmptyState, ErrorState e LoadingState (em `feedback.tsx`) |

`Button` oferece `primary`, `secondary`, `outline`, `ghost`, `destructive` e `link`, com tamanhos `sm`, `md`, `lg` e `icon`. `loading` impede novas ativações e informa espera com `aria-busy`. Use `buttonVariants()` em um link quando a ação navega. Use `IconButton` com um `label` explícito e marque o ícone como decorativo.

```tsx
<Input
  label="E-mail"
  name="email"
  type="email"
  hint="Use seu e-mail comercial."
  error={emailError}
  required
/>
<Button type="submit" loading={saving}>Salvar</Button>
```

Os campos aceitam `hint`, `error` e `success`. O componente vincula o texto ao campo e atualiza `aria-invalid`. Para Checkbox e Switch, associe `Label` pelo `id` e vincule mensagens auxiliares com `aria-describedby`.

```tsx
<Dialog>
  <DialogTrigger asChild><Button>Ver detalhes</Button></DialogTrigger>
  <DialogContent>
    <DialogTitle>Detalhes</DialogTitle>
    <DialogDescription>Confira os dados do exemplo.</DialogDescription>
    <DialogFooter>
      <DialogClose asChild><Button variant="outline">Voltar</Button></DialogClose>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

Use AlertDialog para confirmar ações que causam perda de dados e inclua a opção Cancelar. O foco inicial vai para a ação segura. Dialog e Sheet restauram o foco ao acionador. Dê título e descrição a cada sobreposição. Para Tooltip, monte um `TooltipProvider` perto da raiz da área que usa o componente. Use tooltip como informação complementar a um controle que já tem nome acessível.

Monte um `Toast` por área e chame `toast.success()`, `toast.warning()` ou `toast.error()`. Mensagens que exigem uma correção também devem aparecer junto ao campo ou à seção envolvida. Use `LoadingState` ou um status anunciado com skeletons decorativos. Ofereça recuperação no `ErrorState` quando houver uma ação disponível.

## Responsividade e acessibilidade

- Comece com uma coluna e amplie a grade quando o conteúdo couber. Use `Container` para limitar a área de conteúdo a 77 rem e respeitar as áreas seguras da tela.
- Mantenha alvos de toque interativos com pelo menos 44 px. Reserve espaço para contornos de foco e permita que grupos de ações quebrem linha.
- Use HTML semântico e verifique o fluxo com Tab, Shift+Tab, Enter e Espaço. Em menus e abas, confira as setas. Em sobreposições, confira Escape e restauração do foco.
- Use texto ou um ícone com nome acessível para cada estado comunicado. Confirme contraste de pelo menos 4,5:1 para texto normal e 3:1 para texto grande e elementos visuais necessários ao controle.
- Use `prefers-reduced-motion` para animações CSS e `useReducedMotion` onde Motion for empregado.

## Roteiro de validação

1. Abra a demonstração em 320, 360, 390, 430, 768, 1024, 1280, 1440 e 1920 px. Confira colunas, agrupamento de ações e ausência de rolagem lateral.
2. No formulário, valide o valor inicial `marina@`. Confira a mensagem e o foco no e-mail, corrija para `marina@exemplo.com` e valide de novo.
3. Use Tab até **Abrir diálogo**, Enter para abrir e Escape para fechar. Confirme a volta do foco. Repita por toque e teste a ação segura na confirmação destrutiva.
4. Explore botões, menu, abas, acordeão e notificações. Confira o erro e a ação de recuperação em **Feedback**. Repita com movimento reduzido.
5. Execute `npm run lint`, `npm run typecheck`, `npm test` e `npm run build`. Em `npm run preview`, a URL da demonstração deve exibir a página de endereço desconhecido.
6. Em 360, 768 e 1440 px, alterne Claro, Escuro e Sistema pelo teclado e por toque no topo da demonstração. Confira o seletor também no layout público. Compare a paleta, os controles, o foco, os estados de validação e as sobreposições.
7. Recarregue com uma escolha explícita e verifique o tema já no carregamento. Em Sistema, mude a preferência de cor do navegador e confirme que a interface acompanha a mudança. Repita com uma escolha explícita para verificar a persistência e com movimento reduzido para conferir as transições.

Referências de composição e acabamento. [Leroy Merlin](https://www.leroymerlin.com.br/) · [Bosch Professional](https://www.bosch-professional.com/br/pt/) · [Tramontina](https://www.tramontina.com.br/) · [Apple](https://www.apple.com/br/) · [Vercel Geist](https://vercel.com/geist/introduction)
