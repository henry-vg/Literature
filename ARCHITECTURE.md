# Arquitetura

## Aplicação independente

O Frontend-Engine é uma aplicação React convencional na raiz do repositório. O template reúne código, ferramentas e instruções versionadas para que uma aplicação possa começar com decisões coerentes e evoluir por conta própria. As cópias divergem ao longo do tempo. Quando uma mudança da base for útil a outro projeto, compare as revisões e adapte-a às decisões daquele produto.

A SPA usa React, TypeScript estrito, Material UI com Emotion e Vite. A hospedagem estática com acesso a APIs atende ao fluxo de referência. O servidor deve entregar o HTML da aplicação nas URLs de página para permitir acesso direto e recarga. Reavalie a estratégia de renderização quando o produto exigir HTML por rota ou por requisição.

Prefira composição React e os mecanismos das bibliotecas adotadas. Introduza dependências e abstrações quando houver um problema concreto, como coordenação de cache, validação de contratos complexos ou compartilhamento de estado entre áreas.

## Organização e navegação

Use inglês em arquivos, diretórios, identificadores, comentários de código, chaves de tradução, nomes e descrições de testes e nomes de skills. A documentação pode permanecer em português.

- `src/main.tsx` aguarda a tradução e, em desenvolvimento com mocks, o worker antes de montar a aplicação. O tema e o roteador envolvem a mesma árvore React.
- `src/App.tsx` reúne a estrutura compartilhada e as rotas declarativas do React Router. Uma página pequena pode ficar junto à rota. Crie diretórios compartilhados quando houver conteúdo que os justifique.
- Agrupe componentes, estilos, hooks, tipos, operações HTTP e testes específicos em `src/features/<feature>/`. A proximidade facilita substituir uma funcionalidade sem procurar suas partes pelo projeto.

Use âncoras para destinos na mesma página e links do roteador entre páginas. Preserve o foco e a posição de leitura ao navegar. No Caderno, o detalhe recebe foco ao abrir. O retorno aponta para a seção de registros e a listagem ajusta a rolagem após o carregamento somente se a seção ainda tiver foco. Uma rota desconhecida exibe uma página própria sem consultar a API.

## Identidade e aparência

A identidade vem das necessidades do produto. Defina paletas, tipografia, espaçamento e decisões recorrentes em `createTheme`. Use os componentes e as opções de tema do MUI, `sx` para ajustes locais e CSS para a composição das páginas. Mantenha estilos específicos perto da funcionalidade. [Tematização do MUI](https://mui.com/material-ui/customization/theming/)

O tema editorial em `src/theme.ts` define os esquemas claro e escuro em `colorSchemes`. O seletor por atributo permite trocar o esquema em tempo de execução. As variáveis CSS do MUI levam a paleta ativa às superfícies, ao texto e ao foco, inclusive nos menus renderizados fora do cabeçalho.

O `ThemeProvider` usa `defaultMode="system"` e `noSsr` porque a aplicação renderiza no cliente. O MUI armazena a escolha e acompanha o sistema. Em `Preferences`, `useColorScheme` fornece o modo selecionado para o controle e o esquema efetivo para a cor do navegador. Os dois seletores usam `Select` e `MenuItem`. [Esquemas de cor do MUI](https://mui.com/material-ui/customization/dark-mode/)

## Internacionalização

Use i18next e react-i18next diretamente. A configuração em `src/i18n.ts` registra os recursos locais de `src/locales/`. O detector consulta a preferência salva e os idiomas do navegador. O inglês é o fallback para idiomas sem suporte e traduções ausentes. As chaves de persistência de idioma e aparência devem identificar o produto, pois o armazenamento é compartilhado por origem.

Use chaves semânticas em inglês, `useTranslation` nos componentes e `Trans` para preservar marcação React. Inclua todo texto traduzível, inclusive nomes acessíveis, abreviações, mensagens, textos alternativos e metadados. A troca de idioma atualiza o atributo `lang`. Cada página declara um único `<title>` e uma descrição com `<meta>` no JSX. O React os posiciona no cabeçalho do documento.

Use interpolação e pluralização do i18next e `Intl` com o locale ativo para datas, números, unidades e moedas. Datas civis dos registros são formatadas em UTC para preservar o dia em diferentes fusos. Dados externos mantêm seu valor original. Os nomes e as notas dos tipos conhecidos são traduzidos. [react-i18next](https://react.i18next.com/latest/usetranslation-hook)

## Dados e mocks

A listagem e o detalhe usam o mesmo recurso HTTP. A API de referência oferece uma lista pequena, por isso o detalhe localiza o registro pelo ID na resposta. A função de acesso usa `fetch` e valida a resposta antes de exibi-la. O hook cancela requisições obsoletas com `AbortController` e permite tentar novamente em caso de erro.

Cada registro contém `id`, `kind`, `observedOn` e `distanceKm`. O ID deve ser único, não vazio e preservado como parâmetro de rota. O link codifica o valor com `encodeURIComponent` e o detalhe utiliza o parâmetro entregue pelo roteador. Segmentos especiais, sequências ambíguas de barra codificada, caracteres de controle e Unicode malformado invalidam a resposta.

A fixture em `public/api/` exercita o caminho HTTP do build. Em desenvolvimento, o plugin do MSW para Vite serve o worker e a aplicação importa os mocks somente quando solicitados. O Vitest usa MSW em Node para controlar as respostas por teste. Os comandos e as variáveis públicas estão no [README](README.md#dados-e-hospedagem).

## Verificação e trabalho assistido

- Mantenha testes unitários, de componentes, hooks e integrações específicas junto ao código, com sufixo `.test.ts` ou `.test.tsx`. Reserve `tests/integration/` para integrações transversais.
- Use `tests/e2e/*.spec.ts` para fluxos de navegador. Vitest e Playwright têm descoberta e execução independentes. Verifique comportamentos observáveis, incluindo carregamento, sucesso, vazio, erro e recuperação quando pertinentes.
- O CI usa a versão de Node indicada em `.nvmrc`, `npm ci` e o lockfile versionado. Executa tipos, lint, formatação e Vitest. O Playwright compila a aplicação uma vez e exercita o build HTTP e o servidor de desenvolvimento com mocks.
- Combine axe com inspeção visual, foco e operação por teclado. O [AGENTS.md](AGENTS.md) reúne orientações para as sessões do Codex e a [skill de revisão](.agents/skills/review-interface/SKILL.md) descreve o procedimento visual. Os [comandos do projeto](README.md#desenvolvimento-local) são independentes dessas instruções.
