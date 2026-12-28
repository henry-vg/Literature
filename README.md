# Henry Galletto — literatura

Site dos textos literários de Henry Galletto, pensado como uma publicação independente que combina tipografia, espaço em branco e uma assinatura gráfica. A página inicial reúne o acervo em duas visualizações: a **Leitura** apresenta os textos um após o outro, inteiros ou em sua abertura, e o **Índice** os lista de forma compacta. As duas compartilham a busca, os filtros por tipo e ano e a ordenação. Cada texto tem uma página própria, paginada quando é longo.

É uma aplicação React convencional, derivada do template Frontend-Engine. Instalação, desenvolvimento, testes e build funcionam sem agentes de IA. As instruções para agentes ficam em [AGENTS.md](AGENTS.md), lido pelo Codex e, via [CLAUDE.md](CLAUDE.md), pelo Claude Code. As decisões técnicas estão na [arquitetura](ARCHITECTURE.md).

## Desenvolvimento local

Use Node.js 24 (24.15 ou superior na linha 24) e o npm distribuído com ele. Execute os comandos na raiz do projeto.

```sh
npm ci
npm run dev
```

O servidor usa o acervo de `content/texts/` por padrão. Abra o endereço informado pelo React Router, que pode escolher outra porta se a 5173 estiver ocupada. Alterações em textos existentes aparecem ao recarregar a página. Ao adicionar um texto ou mudar um slug, reinicie o servidor, que calcula a lista de páginas ao iniciar. Para desenvolver com os textos de teste, use `CONTENT_DIR=tests/fixtures/texts npm run dev`. Para forçar o acervo real em um terminal com outra configuração, use `CONTENT_DIR=content/texts npm run dev`.

| Comando                | Uso                                                                        |
| ---------------------- | -------------------------------------------------------------------------- |
| `npm run typecheck`    | Verifica os tipos da aplicação, dos testes e das configurações TypeScript. |
| `npm run lint`         | Executa o ESLint.                                                          |
| `npm run format:check` | Confere a formatação.                                                      |
| `npm run format`       | Aplica a formatação com Prettier.                                          |
| `npm test`             | Executa a suíte Vitest, incluindo a validação dos textos do acervo.        |
| `npm run test:e2e`     | Compila a aplicação e executa os fluxos em Chromium com checagens do axe.  |
| `npm run build`        | Valida os textos e gera o site estático em `build/client/`.                |
| `npm run preview`      | Serve localmente o último build de `build/client/`.                        |

O [Makefile](Makefile) oferece atalhos para os mesmos comandos. Execute `make` para listar os alvos. `make dev-fixtures` usa os textos de teste, e `make check` roda tipos, lint, checagem de formatação e Vitest. Para os testes de navegador, use `make install-browser` na primeira vez e depois `make test-e2e`.

## Textos

Cada texto é um arquivo JSON em [`content/texts/`](content/texts/). O campo `slug` define o endereço: `"slug": "sobre-o-tempo"` publica o texto em `/texts/sobre-o-tempo`. O nome do arquivo não aparece no site, mas convém repetir o slug para encontrar o texto com facilidade.

| Campo      | Conteúdo                                                                                 |
| ---------- | ---------------------------------------------------------------------------------------- |
| `slug`     | Endereço do texto, único, em minúsculas, números e hífens.                               |
| `title`    | Título do texto.                                                                         |
| `type`     | Tipo do texto: `prose` para prosa ou `poem` para poema.                                  |
| `date`     | Data de publicação: `AAAA-MM-DD`, `AAAA-MM` ou `AAAA`.                                   |
| `content`  | Corpo de um texto sem capítulos.                                                         |
| `chapters` | Usado no lugar de `content`: lista de capítulos com `content` e, opcionalmente, `title`. |

O corpo é uma lista de blocos. Um texto entre aspas é um parágrafo, e uma lista de textos é uma estrofe, com um verso por item. Espaços no início de um verso são preservados como recuo. Qualquer tipo aceita os dois blocos, o que permite, por exemplo, uma epígrafe em verso num texto em prosa.

```json
{
  "$schema": "../text.schema.json",
  "slug": "o-que-resta-da-tarde",
  "title": "O que resta da tarde",
  "type": "poem",
  "date": "2026-12",
  "content": [
    ["Primeiro verso da primeira estrofe,", "  segundo verso, recuado."],
    ["Primeiro verso da segunda estrofe."]
  ]
}
```

```json
{
  "$schema": "../text.schema.json",
  "slug": "os-lugares-que-inventamos",
  "title": "Os lugares que inventamos",
  "type": "prose",
  "date": "2026-11-08",
  "chapters": [
    {
      "title": "I. A cidade de dentro",
      "content": ["Parágrafo.", "Parágrafo."]
    },
    { "content": ["Capítulo sem título, separado por um filete."] }
  ]
}
```

A linha `$schema` aponta para [`content/text.schema.json`](content/text.schema.json) e ativa o preenchimento e a validação no editor. O build valida os textos com o mesmo schema, e `npm test` valida todo o acervo. Um arquivo inválido ou um slug repetido interrompem o build e o servidor de desenvolvimento com uma mensagem que indica o arquivo e o campo, como `Invalid text "tarde.json": /type must be equal to one of the allowed values: prose, poem`.

Para criar um tipo, acrescente seu identificador ao `enum` de `type` no schema e o nome exibido em `textType` de [`src/locales/pt-BR.json`](src/locales/pt-BR.json). O filtro de tipo passa a oferecê-lo, com o identificador do schema na URL, como `?type=poem`. `npm test` falha se faltar o nome de algum tipo.

Um texto com mais de 4.000 palavras é dividido em páginas de cerca de 2.500 palavras. Quando possível, um capítulo começa em página nova.

Na Leitura, cada texto ocupa no máximo a altura de 24 linhas do corpo, contando o espaço de parágrafos, estrofes, títulos de capítulo e separadores. O texto que cabe aparece inteiro. O que passa termina na última linha inteira dentro desse espaço, sem partir um verso, seguido de [...] numa linha própria, como na supressão de uma citação, e de **Continuar a leitura** com o tempo de leitura. O corte acompanha a largura da tela e não depende da paginação. O limite fica em `feedLines`, no `layout` de [`src/theme.ts`](src/theme.ts). No Índice, cada texto traz a data, o tipo, o tempo de leitura e um trecho de até duas linhas visíveis, conforme a largura da tela.

## Páginas e endereços

| Endereço                 | Página                                                                                                                                                                                                                                      |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                      | Acervo na Leitura ou, com `view=index`, no Índice. `search=` com o termo, `field=title` ou `field=content`, `type=prose` ou `type=poem`, `year=` e `order=`, que aceita `newest`, `oldest`, `a-z`, `z-a`, `shortest`, `longest` e `random`. |
| `/texts/<nome>`          | Texto completo ou sua primeira página.                                                                                                                                                                                                      |
| `/texts/<nome>/<página>` | Páginas seguintes de um texto longo, a partir da 2.                                                                                                                                                                                         |

Uma busca de uma só palavra aceita o início dela, como `esper` para encontrar `esperança`. Para frases, a busca procura primeiro as palavras completas e consecutivas. Se não encontrar a frase, tenta completar apenas a última palavra. Use aspas duplas para exigir a correspondência exata. A busca ignora acentos e maiúsculas e aceita quebras de linha no corpo do texto. Espaços consecutivos equivalem a um espaço, e a pontuação dentro da frase é literal. Trocar de visualização mantém a busca, os filtros e a ordem, inclusive a ordem aleatória, que só muda em **Sortear de novo**.

## Publicação

O build lê os textos e gera o site em `build/client/`: o HTML de cada página, com título, descrição e metadados para pré-visualização de links, e os arquivos de dados em `/data/`, carregados sob demanda.

Para conferir localmente o mesmo build estático que o CI publica, gere o site com o acervo real e sirva o resultado.

```sh
env -u CONTENT_DIR -u BUILD_DIRECTORY npm run build && npm run preview -- --port 4173
```

Abra <http://localhost:4173>.

O site é publicado no GitHub Pages, em [henrygalletto.com.br](https://henrygalletto.com.br). A cada push na `main`, o workflow `.github/workflows/ci.yml` roda as verificações e, se todas passarem, gera o build e o publica. Para publicar um texto novo, adicione o arquivo em `content/texts/` e envie-o à `main`. Se algum texto for inválido, o build falha e o site no ar continua como estava. O domínio é configurado em Settings → Pages do repositório e no DNS do Registro.br.

Em outra hospedagem, sirva `build/client/` como site estático. O servidor deve resolver um endereço como `/texts/<nome>` para `texts/<nome>/index.html`, com ou sem barra no final, e responder com `404.html` aos endereços que não existem. Netlify, Cloudflare Pages e GitHub Pages fazem isso sem configuração. Verifique a abertura direta e a recarga de um endereço como `/texts/<nome>/2`.

## Testes de navegador e revisão visual

Instale o Chromium headless do Playwright antes da primeira execução dos testes de navegador.

```sh
npx playwright install chromium --only-shell
npm run test:e2e
```

No Linux, se faltarem bibliotecas do sistema, use `npx playwright install chromium --with-deps --only-shell`, como no [workflow do GitHub Actions](.github/workflows/ci.yml). Em máquinas com pouca memória, `npm run test:e2e -- --workers=1` evita que os testes disputem recursos.

O Playwright compila a aplicação com os textos de [`tests/fixtures/texts/`](tests/fixtures/texts/) em `artifacts/e2e-build/` e serve o resultado na porta 4175. O diretório `artifacts/` reúne resultados locais e fica fora do Git.

Com o servidor de desenvolvimento ativo, uma captura simples pode ser feita com a CLI do Playwright.

```sh
npx playwright screenshot --viewport-size="390,844" --full-page http://localhost:5173 artifacts/visual/mobile.png
```

No Codex, use `$review-interface`; no Claude Code, use `/review-interface`. Informe a tela ou o fluxo que deseja revisar. A [skill](.agents/skills/review-interface/SKILL.md) orienta a inspeção das telas renderizadas e das interações pertinentes. `.claude/skills` é um symlink para `.agents/skills/`.
