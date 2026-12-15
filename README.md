# Frontend-Engine

Frontend-Engine é um template React para criar e manter aplicações com assistência de IA. O código, as convenções e as verificações ficam no mesmo repositório para facilitar a adaptação do produto e a retomada do trabalho em sessões independentes. Instalação, desenvolvimento, testes e build funcionam sem o Codex.

A aplicação de referência, **Caderno de Campo** em português e **Field Journal** em inglês, demonstra um tema editorial em Material UI, navegação entre lista e detalhe, dados por HTTP e preferências de idioma e aparência.

## Desenvolvimento local

Use Node.js 24 (24.15 ou superior na linha 24) e o npm distribuído com ele. Execute os comandos na raiz do projeto.

```sh
npm ci
npm run dev
```

Abra <http://localhost:5173> ou o endereço informado pelo Vite. O cabeçalho permite escolher o idioma e a aparência. **Sistema** acompanha as mudanças do dispositivo em tempo real. **Claro** e **Escuro** mantêm a escolha explícita. As preferências persistem no navegador.

| Comando                | Uso                                                                        |
| ---------------------- | -------------------------------------------------------------------------- |
| `npm run typecheck`    | Verifica os tipos da aplicação, dos testes e das configurações TypeScript. |
| `npm run lint`         | Executa o ESLint.                                                          |
| `npm run format:check` | Confere a formatação.                                                      |
| `npm run format`       | Aplica a formatação com Prettier.                                          |
| `npm test`             | Executa a suíte Vitest.                                                    |
| `npm run test:e2e`     | Compila a aplicação e executa os fluxos em Chromium com checagens do axe.  |
| `npm run build`        | Gera a aplicação em `dist/`.                                               |
| `npm run preview`      | Serve localmente o último build de `dist/`.                                |

## Dados e hospedagem

Por padrão, a aplicação solicita `/api/field-records.json`. A [fixture estática](public/api/field-records.json) permite executar o fluxo sem um servidor de aplicação. Para usar outra API compatível, defina `VITE_API_BASE_URL` com a base que serve `field-records.json`.

Para experimentar respostas simuladas pelo MSW, adicione esta linha a `.env.local` na raiz e reinicie o Vite.

```dotenv
VITE_API_MODE=mock
```

Remova a linha e reinicie o servidor para voltar ao HTTP padrão. Os mocks de navegador só são ativados em desenvolvimento. Valores `VITE_*` são públicos e entram no build quando utilizados. Mantenha segredos fora dessas variáveis.

Ao hospedar a SPA, sirva `index.html` para as rotas da aplicação, preservando os arquivos estáticos e a API. Verifique a abertura direta e a recarga de um detalhe como [`/records/ATL-014`](http://localhost:5173/records/ATL-014).

## Testes de navegador e revisão visual

Instale o Chromium headless do Playwright antes da primeira execução dos testes de navegador.

```sh
npx playwright install chromium --only-shell
npm run test:e2e
```

No Linux, se faltarem bibliotecas do sistema, use `npx playwright install chromium --with-deps --only-shell`, como no [workflow do GitHub Actions](.github/workflows/ci.yml).

O Playwright inicia o Vite com MSW na porta 4175 e um preview com HTTP estático na 4176. A compilação em `artifacts/http-build/` é independente de `dist/`. O diretório `artifacts/` reúne resultados locais e fica fora do Git.

Com o servidor de desenvolvimento ativo, uma captura simples pode ser feita com a CLI do Playwright.

```sh
npx playwright screenshot --viewport-size="390,844" --full-page http://localhost:5173 artifacts/visual/mobile.png
```

No Codex, use `$review-interface` e informe a tela ou o fluxo que deseja revisar. A [skill](.agents/skills/review-interface/SKILL.md) orienta a inspeção das telas renderizadas e das interações pertinentes.

## Como adaptar o template

No GitHub, escolha **Use this template → Create a new repository** e clone a cópia. Cada aplicação tem histórico e ciclo de manutenção próprios. [Guia do GitHub](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template)

1. Defina o nome do projeto em `package.json` e atualize o lockfile com `npm install --package-lock-only`. Adapte os textos e metadados em `src/locales/`, a imagem em `src/assets/` e o tema em `src/theme.ts`.
2. Use chaves de persistência próprias do produto, especialmente se várias aplicações usarem a mesma origem no desenvolvimento. Troque `frontend-engine-language` em `lookupLocalStorage` de `src/i18n.ts` e `frontend-engine-appearance` em `modeStorageKey` de `src/main.tsx`. Ajuste os controles em `src/Preferences.tsx`.
3. Substitua a estrutura, a navegação e as rotas de `src/App.tsx`, os estilos de `src/styles.css` e a funcionalidade em `src/features/field-records/`. Atualize a fixture e os handlers em `src/mocks/`. Remova dependências e configurações que o produto dispensar.
4. Substitua os testes de referência por fluxos do produto. Se os modos de integração mudarem, revise os servidores em `playwright.config.ts` e o workflow.
5. Atualize este README, a [arquitetura](ARCHITECTURE.md) e o [AGENTS.md](AGENTS.md) com as decisões e instruções da aplicação.
