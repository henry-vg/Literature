# Arquitetura

## Aplicação independente

O site é uma aplicação React convencional na raiz do repositório, derivada do template Frontend-Engine. Código, ferramentas e instruções versionadas ficam juntos para que a aplicação evolua por conta própria.

O site usa React, TypeScript estrito, Material UI com Emotion e o React Router em modo framework, sobre o Vite. A configuração em `react-router.config.ts` usa `ssr: false` com `prerender`: o build lê o acervo no Node, executa os `loader` das rotas e grava o HTML completo de cada página, com os estilos do Emotion inline, e os dados de cada rota em arquivos `.data`. O resultado em `build/client/` é estático e dispensa servidor. Cada página chega pronta para leitura, indexação e pré-visualização de links, e o JavaScript só a hidrata.

O prerender cobre a Leitura, o Arquivo, cada página de cada texto e os arquivos de dados. Um endereço desconhecido recebe `404.html`, cópia do HTML de fallback gerado pelo React Router, que mostra a página de não encontrado. A página do texto declara um `clientLoader` que repassa o `loader` do build. Sem ele, o React Router não carregaria dados ao abrir pelo fallback um endereço como `/textos/inexistente`; com ele, a busca pelo arquivo `.data` ausente resulta em 404 e na mensagem de texto não encontrado.

`src/entry.server.tsx` renderiza com `renderToReadableStream` e aguarda `allReady`, para que o HTML gravado contenha a página inteira e os dados que o React Router transmite junto dela, sem depender do runtime de Node do React Router. As flags `v8_` estão ativas, exceto `v8_trailingSlashAwareDataRequests`: hospedagens que redirecionam `/arquivo` para `/arquivo/` precisam que os dois endereços leiam o mesmo `arquivo.data`. Reavalie essa escolha ao atualizar para a versão 8.

Prefira composição React e os mecanismos das bibliotecas adotadas. Introduza dependências e abstrações quando houver um problema concreto.

## Organização e navegação

Use inglês em arquivos, diretórios, identificadores, comentários de código, chaves de tradução, nomes e descrições de testes e nomes de skills. A documentação e os endereços públicos ficam em português.

- `src/root.tsx` monta o documento, as fontes, o tema e o tratamento de erros. `src/routes.ts` declara as rotas e `src/paths.ts` centraliza os endereços, inclusive os dos arquivos de dados.
- `src/SiteFrame.tsx` é a estrutura compartilhada: barra lateral com a marca, a navegação e o controle de aparência, e a área principal.
- `src/features/texts/` reúne o modelo, a leitura e a validação do acervo, a paginação, a ordenação, as datas, a página do texto e a rota que publica cada página em JSON. `src/features/reading/` contém a Leitura. `src/features/archive/` contém o Arquivo, dividido entre a página, que reúne os resultados, `useArchiveFilters`, que traduz os filtros de e para a URL, o formulário `ArchiveFilters` e o item `ArchiveEntry`, além da busca e seu índice.
- Módulos com sufixo `.server` só rodam no build e no servidor de desenvolvimento. O React Router impede que entrem no código do navegador.

A cada troca de página, a área principal recebe o foco sem rolar, e `ScrollRestoration` restaura a posição ao voltar. No Arquivo, busca, campo, tipo, ano e ordem estão na URL, atualizada com `replace`. Na Leitura, o tipo e a ordem ficam na URL. As duas páginas leem e alteram a URL por `useHydratedSearchParams`. O HTML gerado é o mesmo para qualquer query string, então o hook só aplica os parâmetros depois da hidratação, indicada por `useHydrated`, e o primeiro render coincide com o HTML. As alterações são transições com `useTransition`, e o hook informa quando a página ainda não mostra os parâmetros pedidos.

O estado que deve sobreviver à volta e à recarga sem aparecer na URL fica em `useEntryState`, que o guarda no `sessionStorage` por entrada do histórico, pela `location.key`. Na Leitura, ele guarda a semente da ordem aleatória e a quantidade de textos carregados; no Arquivo, a quantidade de resultados exibidos. Assim, voltar de um texto reencontra os mesmos textos na mesma ordem e posição. Gravar esse estado no histórico com `navigate` cancelaria uma navegação em andamento, como o clique num texto enquanto a lista cresce.

`useProgressiveList` exibe as listas em blocos: cinco textos por vez na Leitura e vinte no Arquivo, quando o fim da lista se aproxima. O botão **Mostrar mais textos** faz o mesmo pelo teclado e leva o foco ao primeiro item novo. A quantidade exibida fica em `useEntryState`.

## Dados

Os `loader` rodam no build e entregam a cada página só o que ela mostra. A Leitura e o Arquivo recebem os metadados de todos os textos: slug, título, tipo, data e número de palavras, e o Arquivo também o resumo de cada um. A página do texto recebe só as seções da página aberta. A Leitura já traz a abertura dos cinco textos mais recentes, que formam a primeira tela na ordem padrão. As demais aberturas vêm de `/dados/textos/<slug>/1.json`, publicado por uma rota de recurso, quando o texto entra na lista.

`loadData` guarda a promessa de cada arquivo, e os componentes a leem com `use`. As páginas não têm `<Suspense>`: toda atualização que pode suspender é uma transição ou um valor adiado com `useDeferredValue`, e assim a tela anterior permanece até os dados chegarem. Uma atualização urgente que suspenda quebraria a tela, por isso novas atualizações que carreguem dados devem seguir o mesmo caminho. A espera aparece numa barra de 2 px na cor de destaque, fixa no topo da janela durante a rolagem, com o `LinearProgress` do MUI. Ela surge após 250 ms, para não piscar em respostas rápidas, e fica estática com movimento reduzido. `LoadingBarProvider`, em `SiteFrame`, mostra a barra durante as navegações do React Router e enquanto alguma página informar uma espera por `useLoadingBar`: a mudança de filtros, ordem ou busca e o próximo bloco de uma lista. Os `loader` da Leitura e do Arquivo não revalidam, porque o conteúdo só muda a cada build.

## Acervo

`collection.server.ts` lê os arquivos de `content/texts/`, ou do diretório em `CONTENT_DIR`. O Vitest e o Playwright usam `tests/fixtures/texts/`, com títulos e corpos em lorem ipsum e exemplos de prosa, poesia, capítulos e blocos mistos. Os 30 textos permitem exercitar o carregamento em blocos na Leitura e no Arquivo. Os testes de busca dependem de termos específicos nesse material. `tests/integration/content.test.ts` valida o acervo real. No servidor de desenvolvimento, o acervo é relido a cada requisição, mas a lista de páginas é calculada ao iniciar.

`parseText` valida cada arquivo com o próprio `content/text.schema.json`, pelo Ajv, e interrompe o build e o servidor de desenvolvimento com a mensagem `Invalid text "<arquivo>": <campo> <motivo>`. O schema é a única definição do formato. O código só verifica o que o JSON Schema não expressa, se a data existe no calendário, e normaliza o texto em NFC. `parseTextFiles` recusa slugs repetidos. O modelo normalizado tem seções, opcionalmente com título, formadas por blocos: um texto é um parágrafo e uma lista de textos é uma estrofe, em qualquer tipo.

O schema também orienta os editores e fornece a lista de tipos pelo `enum` de `type`. O nome de cada tipo fica nas traduções, e um teste exige que todos tenham nome. O filtro de tipo da Leitura e do Arquivo usa o mesmo seletor e deriva o valor na URL do nome traduzido, sem acentos. Na Leitura e na página de cada texto, os parágrafos de prosa usam alinhamento justificado e recuo de primeira linha de 1,5 em. As estrofes preservam a disposição dos versos, inclusive em textos de prosa.

Um texto com mais de 4.000 palavras é paginado. As páginas têm alvo de 2.500 palavras, recalculado a cada quebra para equilibrar as restantes, e quebram em parágrafos ou estrofes inteiros. Um capítulo começa em página nova quando a página atual já passou da metade do alvo. Uma seção que continua de outra página não repete o título nem o filete. A navegação entre páginas calcula os itens com `usePagination` do MUI e mostra sempre sete: a primeira, a última, a atual com as vizinhas e reticências no lugar das demais, para caber em uma linha. Na Leitura, um texto longo aparece até o bloco que completa 250 palavras.

A ordenação de títulos usa `Intl.Collator`, e a aleatória usa uma semente para ser reproduzível.

## Busca

A busca do Arquivo usa um índice dividido, gerado no build, para que o custo de uma consulta não cresça com o acervo. As palavras são normalizadas sem acentos e em minúsculas, e as de uma letra ficam fora. Cada palavra pertence ao fragmento das suas duas primeiras letras, e cada campo tem seus fragmentos em `/dados/busca/titulo/<chave>.json` e `/dados/busca/conteudo/<chave>.json`. Um fragmento de título relaciona cada palavra aos textos que a contêm. No de conteúdo, cada texto vem acompanhado da primeira página em que a palavra aparece. Os textos são identificados pela posição na lista ordenada por slug.

Uma consulta carrega só os fragmentos dos seus termos, nos campos escolhidos, e reconhece as palavras que começam por cada termo. O resultado é a interseção dos termos. O `loader` do Arquivo informa as chaves existentes, para que um termo sem fragmento não gere requisição. O resultado de cada consulta fica em memória durante a visita.

O destaque usa a mesma regra no texto original: marca o início das palavras que correspondem a um termo, convertendo as posições do texto normalizado de volta ao original. O trecho exibido vem da primeira página com ocorrência no conteúdo e parte da primeira ocorrência; sem ela, aparece o resumo do texto.

## Identidade e aparência

O logo de `public/logo.svg` acompanha o nome no cabeçalho. A interface usa o SVG como máscara para aplicar as cores do tema. Os favicons `public/favicon.svg` e `public/favicon-dark.svg` usam a mesma forma com um traço reforçado e fundo branco ou preto. Antes da hidratação, a preferência do sistema seleciona o favicon. Depois, ele acompanha o modo efetivo do site.

A identidade é tipográfica. Newsreader compõe os títulos, Literata o corpo dos textos e Inter a assinatura, os controles e os metadados. Como as fontes não trazem versaletes, a assinatura os compõe com a inicial de cada palavra em tamanho normal e as demais letras em maiúsculas menores e um pouco mais pesadas. As três são fontes variáveis do Fontsource, servidas com a aplicação. A medida tem cerca de 70 caracteres por linha. A coluna marginal aparece por container query quando a área de leitura tem espaço, e a data e os metadados ficam nela como anotações. Abaixo de 960 px, a barra lateral se torna um cabeçalho compacto. Separadores têm 1 px. Só os textos e os títulos deles aceitam seleção, para que copiar um trecho não leve junto a interface. Não há sombras nem cantos arredondados, e as animações são só funcionais e respeitam `prefers-reduced-motion`.

`src/theme.ts` reúne as decisões de design: os esquemas claro e escuro em `colorSchemes`, com uma única cor de destaque, as famílias tipográficas em `fontFamily`, o tamanho do texto, a medida e a coluna marginal em `layout`, e o ajuste dos componentes do MUI usados, como seletores e menus. O MUI publica cada valor como variável CSS, como `--mui-layout-marginColumn`. `src/styles.css` dá a elas nomes curtos, como `--margin-column`, e as folhas de estilo de cada funcionalidade só as aplicam. Os pontos de quebra ficam no CSS, porque `@media` e `@container` não aceitam variáveis. Um número no tema vira variável em pixels, então uma proporção sem unidade, como `textSizesPerLine`, é declarada como texto. O seletor por atributo permite trocar o esquema em tempo de execução. [Tematização do MUI](https://mui.com/material-ui/customization/theming/)

O `ThemeProvider` usa `defaultMode="system"`. Sem escolha salva, o site acompanha o sistema. `InitColorSchemeScript`, no início do `<body>`, aplica o esquema salvo ou o do sistema antes da primeira pintura, e a meta `color-scheme` do documento evita o clarão. O controle de aparência só aparece após a hidratação, mostra o modo oposto ao efetivo e, ao ser usado, salva a escolha explícita. A meta `theme-color` acompanha o esquema efetivo. [Esquemas de cor do MUI](https://mui.com/material-ui/customization/dark-mode/)

## Textos da interface

O site é publicado só em português e não expõe troca de idioma. Mesmo assim, todo texto da interface, inclusive nomes acessíveis e metadados, fica em `src/locales/pt-BR.json` e é lido com i18next e react-i18next. Cada página declara pelo `PageMeta` a descrição e os metadados Open Graph, com o próprio título em `og:title`. O `<title>` da aba é o mesmo em todas as páginas, o nome do site e a assinatura. O React os move para o `<head>`, inclusive no HTML gerado no build. A tradução é inicializada de forma síncrona para estar pronta no build e na hidratação. Use interpolação e pluralização do i18next e `Intl` com o locale ativo para datas e números. As datas dos textos são formatadas em UTC a partir de suas partes, com a precisão informada. Para acrescentar um idioma, registre o recurso em `src/i18n.ts` e decida como o idioma será escolhido.

## Verificação e trabalho assistido

- Mantenha testes unitários, de componentes, hooks e integrações específicas junto ao código, com sufixo `.test.ts` ou `.test.tsx`. Reserve `tests/integration/` para integrações transversais, como a validação do acervo.
- Nos testes de páginas, `src/renderRoute.tsx` monta num roteador em memória as rotas declaradas em `src/routes.ts`, carregadas por `src/routeModules.ts`. `src/testSetup.ts` responde às requisições de `/dados/` com as rotas de recurso da mesma lista, sobre o acervo de `tests/fixtures/texts/`. Uma rota nova entra nos testes sem outra declaração.
- Use `tests/e2e/*.spec.ts` para fluxos de navegador. O Playwright gera o site uma vez com os textos de teste e testa o resultado estático. Vitest e Playwright têm descoberta e execução independentes.
- O CI usa a versão de Node indicada em `.nvmrc`, `npm ci` e o lockfile versionado. Executa tipos, lint, formatação, Vitest e Playwright.
- Em pushes na `main`, o job `build` empacota e envia o site após as verificações. O job `deploy` começa depois do upload e usa o nome do artefato recebido do build, inclusive quando só o deploy é reexecutado. Executar o upload num job anterior dá ao GitHub Actions tempo para disponibilizar o artefato na listagem.
- Combine axe com inspeção visual, foco e operação por teclado. Com um menu do MUI aberto, desative só a regra `region` do axe: o menu é modal, fica fora dos landmarks e oculta o restante da página. O [AGENTS.md](AGENTS.md) reúne orientações para as sessões dos agentes (Codex e Claude Code, que lê o arquivo por meio do [CLAUDE.md](CLAUDE.md)) e a [skill de revisão](.agents/skills/review-interface/SKILL.md) descreve o procedimento visual.
