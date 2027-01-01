# Renovar o design do Caudal: plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** dar à app inteira o design aprovado, em que a água corre e mostra o progresso, sem mudar funções, aulas, cálculos nem dados guardados.

**Architecture:** primeiro as variáveis de design, depois os ecrãs, fase a fase. O site continua a ter uma página por endereço. Abrir e fechar aulas usa a *View Transitions API* entre páginas, com `clip-path` centrado na válvula. O traçado do tubo é uma função pura, testada, que recebe as posições reais das válvulas.

**Tech Stack:** a atual (Astro 7, React 19, CSS, SVG, Vitest, Playwright, axe). Nenhuma biblioteca nova.

**Spec:** `PEDIDO-CLAUDE-CODE.md` (no ambiente de trabalho) e as duas imagens aprovadas do ecrã Aprender. Não entram no repositório, que é público.

---

# Parte A. Resultado da Fase 0

## A1. Ecrãs (15 tipos de página)

| Ecrã | Ação principal | Fase |
|---|---|---|
| Aprender (mapa dos 9 módulos) | Começar ou continuar a próxima aula | 1 |
| Aula (132 páginas) | Seguinte; no fim, "Concluir aula" | 2 |
| Caso final (9) e Diagnóstico (9) | Começar; depois, Seguinte | 2 |
| Rever | Responder; sem nada devido, voltar ao mapa | 2 |
| Dados: Inflação, Ações, Criptomoedas | Ler o valor mais recente | 3 |
| Simular: lista, Juros, Crédito | Abrir um simulador; ler o resultado | 4 |
| Gerir: entrada, Situação, Poupanças, Plano | Abrir o cofre; seguir a recomendação do momento | 4 |
| Pesquisa, Glossário, Definições | Procurar; ajustar | 4 |

Os estilos estão em 5 ficheiros CSS e em blocos dentro dos componentes, com cerca de 535 medidas escritas à mão. Só 4 cores estão fora das variáveis.

## A2. Problemas da secção 6

| # | Resultado | Causa | Correção |
|---|---|---|---|
| 1 | **Confirmado.** | O seletor de país só muda o segundo gráfico (anual). O mensal é sempre Portugal e Zona Euro. Não há série mensal dos EUA: esses dados são anuais, do Banco Mundial. | O seletor passa para junto do gráfico anual. O período, que muda os dois, fica acima de ambos. |
| 2 | **Confirmado.** | A barra mede só o nível atual: (646 − 600) ÷ (1000 − 600) = 11,5%. O texto mostra o XP total. | "Faltam 354 XP para o nível 5". A barra fica igual. |
| 3 | **Confirmado.** | O texto é sempre "feitas de objetivo". | "Objetivo cumprido" e, mais discreto, "13 sessões esta semana". Abaixo do objetivo: "1 de 3 sessões". |
| 4 | **Confirmado em parte.** | A data de recolha existe, mas em letra pequena por baixo do gráfico. | Estado visível junto do valor principal. |

**A atualização diária está a correr.** Última execução com sucesso: **01/01/2027, 14:59 UTC**, com publicação às 15:00. As 8 execuções mais recentes, de 25/12 a 01/01, correram todas bem. Está marcada para as 06:17 UTC, mas o GitHub tem-na começado entre as 13:07 e as 16:42.

| Dados | Última recolha | Último valor |
|---|---|---|
| Inflação mensal (Eurostat) | 01/01/2027 | novembro de 2026 |
| Inflação anual (Banco Mundial) | 01/01/2027 | 2025; Estados Unidos, 2024 |
| **Ações (OCDE)** | 01/01/2027 | novembro de 2026 |
| Criptomoedas (Coin Metrics) | 01/01/2027 | 31/12/2026 |

As Ações são **médias mensais**. Não têm fecho diário.

## A3. O que no pedido não encaixa, e como resolvo

1. **Rodar a válvula 90° não se vê.** Uma cruz rodada 90° fica igual. A válvula roda e, no fim, a cruz passa a um visto. Por baixo do nome aparece "Feita", "Próxima", "A meio" ou "Saltada". As fechadas ficam sem texto visível, como na imagem, mas com "Fechada" para leitores de ecrã.
2. **No modo claro, as cores das fases têm pouco contraste com o fundo** (1,62:1 a 2,35:1; o pedido exige 3:1). Válvula feita: disco da cor da fase com o visto em `#15242d` (6,3:1 ou mais). Próxima: disco branco com aro e cruz na versão escura da fase. Barras e números também usam a versão escura.
3. **As cores do pedido não são exatamente as da app.** Por exemplo, Base é hoje `#35c794` no escuro. Uso as do pedido.
4. **"Inclui o fecho de 31/12/2026" só é verdade nas criptomoedas.** Nas Ações fica "Em dia. Inclui a média de novembro de 2026."
5. **"Próximo valor do Eurostat a 06/01/2027" confirma-se** no calendário oficial: é a estimativa rápida de dezembro. O valor final sai a 19/01. Como a recolha não pode mudar, as datas ficam num ficheiro à parte, com fonte e dia de verificação. Quando acabarem, a frase deixa de mostrar a próxima data.
6. **"Tentar de novo" não pode lançar a recolha.** Isso exigia uma chave secreta no browser. O botão vê se o site já publicou dados mais recentes e, se sim, carrega-os.
7. **"Concluir aula" muda o momento do registo.** Hoje a aula fica feita ao chegar ao último cartão com tudo respondido. Passa a ficar feita ao tocar no botão, porque "Fechar" não pode contar. O XP não muda: é dado por pergunta. Quem fechar no último cartão volta a esse cartão.
8. **Código de referência da aula.** O exemplo põe a aula dentro do mapa. Aqui cada aula já tem a sua página, e é isso que garante o endereço, o atualizar e o retroceder. Uso a mesma curva, duração e círculo na passagem entre páginas. Num navegador sem esta função, a aula abre de imediato.
9. **A app não tem "carteira".** O ponto 9 do pedido verifica progresso, XP e o cofre: movimentos, saldos, objetivos, dívidas e planos.
10. **Texto dos gráficos no telemóvel.** Encolhe com o desenho e fica com cerca de 8 px. Passa a 13 px ou mais.
11. **Cor nos ecrãs sem fase** (Rever, Simular, Dados, Gerir): usam a cor da última fase escolhida. As linhas dos gráficos mantêm as suas três cores, que passam nos testes de daltonismo sobre as superfícies novas.

## A4. Decisões que são tuas

1. **Procurar, Definições e tema no telemóvel.** A imagem não os mostra. Recomendo um botão redondo "Mais", ao lado de "Fase 4 de 9", que abre uma folha com os três. Alternativa: no fim da página, depois do mapa.
2. **Publicar.** Recomendo publicar só no fim, para o site não ficar meio antigo, meio novo. Aprovas cada fase no PC e, pelo Wi-Fi de casa, no telemóvel. Alternativa: publicar cada fase aprovada.

---

# Parte B. Plano

## Global Constraints

- Ramo `design-agua`, criado a partir de `origin/main`. Nada é publicado sem autorização.
- Não mudam: `src/content/**`, `src/lib/xp.ts`, `src/lib/gestor/**`, `src/lib/progresso/esquema.ts`, `scripts/recolha/**`, `.github/**`. No fim de cada fase, `git diff --stat origin/main -- <estes caminhos>` tem de sair vazio, exceto dados diários.
- Cores, medidas e tempos: os das secções 3 e 4 do pedido, sempre por variável.
- Texto normal ≥ 17 px; nenhum texto < 13 px. Toque ≥ 48 × 48 px. Grelha de 4 px. Cartões com raio 32 a 36 px. Sem sombras, gradientes ou contornos a toda a volta.
- Texto ≥ 4,5:1; ícones e válvulas ≥ 3:1.
- Com `prefers-reduced-motion: reduce`, tudo muda de imediato e a água fica parada.
- Textos em pt-PT, curtos. O repositório é público: nenhuma cópia real do utilizador entra nele, nem capturas com dados dele.
- No fim de cada fase: `npm run tipos`, `npm test`, `npm run build`, `npm run test:e2e`, commit, capturas antes e depois, e **parar para aprovação**.

## Review Focus

1. Voltar ao mapa com o botão do sistema, com a página guardada em memória (bfcache): o mapa mostra o progresso novo, não o antigo.
2. Toques rápidos durante a abertura ou o fecho: a animação acaba logo e o toque conta.
3. Aula aberta por endereço direto, pesquisa ou instalação: "Fechar" vai ao mapa do módulo, e não para fora do site.
4. Texto a 200%, com nomes em 3 ou 4 linhas: a água continua a acabar na válvula certa.
5. Sem internet ou com dados antigos em cache: o estado diz "Atrasado", nunca "Em dia".

## Ficheiros novos

| Ficheiro | Responsabilidade |
|---|---|
| `src/styles/movimento.css` | Durações, curvas, transição entre páginas e movimento reduzido |
| `src/lib/tubo.ts` | Traçado do tubo e comprimento até cada válvula |
| `src/components/jogo/Agua.ts` | Desenha o tubo, pausa a corrente e anima o avanço |
| `src/components/jogo/Deposito.astro` | Depósito com onda e nível |
| `src/components/base/Navegacao.astro` | Cápsula no PC, barra inferior no telemóvel |
| `src/lib/passagem.ts` | Válvula de origem, sentido e aula acabada de concluir |
| `src/components/base/transicao.ts` | Liga `passagem` à View Transitions API |
| `src/lib/estado-dados.ts` e `src/dados/calendario.json` | "Em dia" ou "Atrasado", e próximas datas |
| `src/lib/transicao-grafico.ts` | Valores intermédios entre duas linhas |
| `scripts/capturas.mjs` | Capturas antes e depois |

---

## Fase 1. Sistema, navegação e Aprender

### Task 1: Rede de segurança

**Files:** Create `tests/fixos/progresso-v1.json`, `tests/fixos/cofre-v1.json`, `tests/unit/guardado.test.ts`, `scripts/capturas.mjs`

O utilizador exporta uma cópia em Definições e outra em Gerir, no PC e no telemóvel, antes de a versão nova ser instalada. Ficam com ele.

- [ ] Gerar os dois ficheiros com a versão atual e dados inventados: 31 aulas, um caso final, revisões, e um cofre com movimento, saldo, objetivo, dívida e plano.
- [ ] Escrever os testes. Devem passar já, porque descrevem o que não pode mudar:

```ts
test('o progresso antigo abre igual', () => {
  const r = lerFicheiro(texto('progresso-v1.json'));
  expect(r.ok && r.progresso).toEqual(JSON.parse(texto('progresso-v1.json')).progresso);
  expect(r.ok && xpTotal(r.progresso)).toBe(646);
});
test('o cofre antigo abre com a palavra-passe', async () => { /* decifrar(cofre-v1) é igual ao conteúdo de origem */ });
test.skipIf(!process.env.CAUDAL_COPIA)('a cópia verdadeira abre', () => { /* lerFicheiro(CAUDAL_COPIA).ok; só no PC do utilizador */ });
```

- [ ] `node scripts/capturas.mjs <pasta> [--base URL]`: os 15 ecrãs a 360, 768, 1280 e 1920 px, claro e escuro, em paralelo, para uma pasta ignorada pelo git. Correr agora, para o "antes".
- [ ] Commit.

### Task 2: Variáveis de design

**Files:** Modify `src/styles/tokens.css`, `src/styles/base.css`, `src/components/base/Pagina.astro`, `src/pages/manifest.webmanifest.ts`; Create `src/styles/movimento.css`, `tests/unit/cores.test.ts`

**Produces:** `--fundo --superficie --texto --texto-suave --tubo-vazio --deposito --valvula-fundo --valvula-traco`; `--fase-1…9`, `--fase-escura-1…9`; `--fase`, `--fase-tinta` (claro: versão escura; escuro: a própria cor), `--sobre-fase: #15242d`; `--e1…--e16` (4 a 64 px); `--raio-cartao: 32px`; `--t-premir --t-aula --t-agua --t-nivel --t-valvula --t-grafico --t-separador` e as curvas `--c-*`.

Versões escuras (≥ 4,6:1 sobre `#e3eaed`): `#31744f #2869ab #80621e #9e5425 #754bd5 #b63470 #b43f3a #596e23 #2a707c`.

- [ ] Teste que lê `tokens.css` e calcula os contrastes: texto e texto suave sobre fundo e superfície ≥ 4,5; `#15242d` sobre cada fase ≥ 4,5; cada fase escura sobre `#f4f7f8`, `#ffffff` e `#e3eaed` ≥ 4,5; traço da válvula fechada sobre o seu fundo ≥ 3. Falha por faltarem as variáveis.
- [ ] Segundo teste: nenhum `#rrggbb` fora de `tokens.css`, com exceção de `theme-color` e do manifesto, que têm de ser iguais a `--fundo`.
- [ ] Escrever as variáveis. Os nomes antigos (`--cor`, `--cor-modulo-N`, `--conduta-vazia`, `--linha`) ficam como sinónimos até à Fase 4, para nenhum ecrã partir a meio.
- [ ] Botões, campos e cartões de `base.css` com as formas novas. Premir: `scale(.96)`.
- [ ] Testes a passar. Commit.

### Task 3: Traçado do tubo

**Files:** Create `src/lib/tubo.ts`, `tests/unit/tubo.test.ts`

**Produces:** `tracado(valvulas: {x: number; y: number}[], origem: {x: number; y: number}, folga?: number): { d: string; ate: number[] }`. Na mesma altura, liga a direito. Com `x` igual e `y` diferente, dá a volta para fora, com raio de metade da distância e `folga` (5) antes e depois. Na primeira linha vertical, e no telemóvel (`folga: 0`), desce a direito.

- [ ] Testes com os números do pedido e uma terceira linha:

```ts
// x = 130, 345, 560, 775, 990; y = 370, 560 e 750; origem (130, 220)
expect(ate[0]).toBeCloseTo(150, 1); expect(ate[4]).toBeCloseTo(1010, 1);
expect(ate[5]).toBeCloseTo(1318.5, 1); expect(ate[9]).toBeCloseTo(2178.5, 1);
expect(ate[10]).toBeCloseTo(2486.9, 1); // Gestão tem 15 aulas e um caso final
// telemóvel: x = 72, uma válvula a cada 88 px
expect(tracado(coluna(3), { x: 72, y: 0 }, 0).ate).toEqual([44, 132, 220]);
```

- [ ] Ver falhar, implementar, ver passar. Commit.

### Task 4: Mapa com água

**Files:** Modify `src/components/jogo/Mapa.astro`, `mapa-vivo.ts`, `src/pages/index.astro`; Create `Agua.ts`, `Deposito.astro`; Test `tests/e2e/mapa-agua.spec.ts`

**Consumes:** `tracado`. **Produces:** `class Agua { constructor(mapa: HTMLElement); medir(): void; ate(indice: number, animar: boolean): void; pausar(sim: boolean): void }`

- [ ] Testes: a água acaba na próxima aula por fazer (`stroke-dasharray` igual a `ate[i]`, com erro até 1 px) a 360, 768 e 1280 px, em Gestão (15) e Economia (17); o mesmo com texto a 200%; "Feita", "Próxima" e "Fechada" existem como texto; a corrente está parada com movimento reduzido, com o separador escondido e com o mapa fora do ecrã; depósito a zero tem nível visível (6%).
- [ ] `Agua` mede as posições reais com `ResizeObserver` e usa `IntersectionObserver` e `visibilitychange` para pausar.
- [ ] PC como na imagem: 5 por linha, em serpentina; o depósito liga à primeira válvula. Telemóvel: linha vertical, tubo de 16 px, válvulas de 60 px, 88 px no mínimo entre elas.
- [ ] O caso final mantém a válvula quadrada, no fim do tubo.
- [ ] Testes a passar. Commit.

### Task 5: Navegação, fases e resumo

**Files:** Create `src/components/base/Navegacao.astro`; Modify `Pagina.astro`, `index.astro`, `Hoje.tsx`; Test `tests/e2e/navegacao.spec.ts`, `tests/unit/hoje.test.ts`

**Produces:** `textoDoNivel(xp: number): string` em `src/lib/xp-texto.ts`; `textoDaSemana(r): { titulo: string; nota: string }` em `src/lib/semana.ts`

- [ ] Testes: `textoDoNivel(646)` é `'Faltam 354 XP para o nível 5'`; 13 sessões com objetivo 3 dá `{ titulo: 'Objetivo cumprido', nota: '13 sessões esta semana' }`; 1 com objetivo 3 dá `{ titulo: 'Esta semana', nota: '1 de 3 sessões' }`; pausa mantém os textos atuais.
- [ ] PC: nome à esquerda, cápsula ao centro, procura, definições e tema à direita; 9 círculos numa linha, só o atual com nome, os outros com nome acessível e visível com rato ou foco.
- [ ] Telemóvel: "Fase 4 de 9" abre a lista das fases num `<dialog>`; ação principal fixa em baixo; barra com cinco separadores; área segura respeitada; "Mais" conforme a decisão A4.1. Nível, semana, diagnóstico e revisões ficam depois do mapa.
- [ ] Testes: toque ≥ 48 px em todos os controlos; `Esc` fecha a lista e devolve o foco; sem deslocamento horizontal a 360 px; a ação fixa não tapa a última aula; axe sem falhas nos dois temas.
- [ ] Fecho da fase: testes todos, capturas, `npx astro preview --host` para o telemóvel. **Parar: o utilizador aprova aspeto e movimento.**

---

## Fase 2. Aulas e Rever

### Task 6: Abrir e fechar

**Files:** Create `src/lib/passagem.ts`, `src/components/base/transicao.ts`, `tests/unit/passagem.test.ts`, `tests/e2e/abrir-aula.spec.ts`; Modify `Pagina.astro`, `movimento.css`, `mapa-vivo.ts`

**Produces:** `guardarOrigem(aula: string, x: number, y: number): void`; `lerOrigem(): {aula, x, y} | null`; `marcarConcluida(aula: string): void`; `consumirConcluida(): string | null` (devolve uma só vez). Usam `sessionStorage` e toleram que falhe.

- [ ] Testes de unidade: origem guardada e lida; concluída consumida uma vez; sem armazenamento devolve `null`.
- [ ] `@view-transition { navigation: auto }`. Ao abrir, o círculo cresce sobre a página nova em 750 ms; ao fechar, encolhe a antiga para a mesma válvula. Entre separadores principais, 250 ms. As outras passagens são imediatas.
- [ ] `::view-transition { pointer-events: none }`, e um toque chama `skipTransition()`.
- [ ] Testes de navegador: o endereço muda; atualizar mantém o cartão; retroceder volta ao mapa sem concluir; foco no título ao abrir e na válvula ao fechar; dois toques rápidos funcionam; por endereço direto, "Fechar" vai a `/#modulo-N`; com movimento reduzido não há animação.
- [ ] Commit.

### Task 7: Ecrã da aula e conclusão

**Files:** Modify `src/pages/aula/[id].astro`, `aula.css`, `progresso-aula.ts`, `Fecho.tsx`, `mapa-vivo.ts`; Test `tests/e2e/aula.spec.ts`, `progresso.spec.ts`

- [ ] Testes: chegar ao fim e "Fechar" deixa a aula `em-curso`, no último cartão, com o XP intacto; "Concluir aula" deixa-a `feita`, com uma sessão; com perguntas por responder, o botão não aparece e vê-se quantas faltam; rever uma aula feita não muda nada.
- [ ] Título sobre a cor da fase; cartões, fórmulas e gráficos sobre a superfície. Nada se mexe enquanto se lê: sai a animação de entrada dos cartões.
- [ ] No mapa, `consumirConcluida()` pinta primeiro o estado anterior e só depois roda a válvula, avança a água e sobe o depósito. Em `pageshow` com `persisted`, volta a pintar.
- [ ] Textos atuais "Sair da aula" e "Terminar por hoje" passam a "Fechar" e "Concluir aula" na aula. Atualizar os testes que os usam.
- [ ] Commit.

### Task 8: Rever, caso final e diagnóstico

**Files:** Modify `Rever.tsx`, `Boss.tsx`, `Diagnostico.tsx` e respetivas páginas

- [ ] Mesmo sistema, com uma ação principal por ecrã. Os testes atuais de XP e revisão passam sem alterações.
- [ ] Fecho da fase: `guardado.test.ts`, testes todos, capturas. **Parar para aprovação.**

---

## Fase 3. Dados

### Task 9: Estado da atualização

**Files:** Create `src/lib/estado-dados.ts`, `src/dados/calendario.json`, `src/pages/dados/estado.json.ts`, `tests/unit/estado-dados.test.ts`; Modify `Origem.tsx`, `src/pwa/guardar.mjs`

**Produces:** `estadoDosDados(fonte: EstadoFonte, ultimoPeriodo: string, hoje: Dia, proxima?: Dia): { emDia: boolean; texto: string }`

Atrasado quando a última recolha falhou; quando não há recolha boa há mais de 3 dias; ou quando o último valor é velho demais: 3 dias nas criptomoedas, 3 meses completos no Eurostat e na OCDE, 2 anos no Banco Mundial.

Datas do Eurostat verificadas a 01/01/2027: 06/01, 19/01, 02/02, 24/02, 02/03, 17/03 e 01/04/2027.

- [ ] Testes com os textos exatos: `'Em dia. Próximo valor do Eurostat a 06/01/2027.'`; `'Em dia. Inclui o fecho de 31/12/2026.'`; `'Em dia. Inclui a média de novembro de 2026.'`; `'Em dia. Último ano: 2025.'`; `'Atrasado. Último valor de 28/12/2026.'`; sem data futura no calendário, `'Em dia. Inclui novembro de 2026.'`
- [ ] "Tentar de novo" pede `dados/estado.json` sem cache. Se for mais recente, recarrega. Se não, diz: "Ainda não há valores mais recentes. A recolha corre uma vez por dia." Sem rede: "Não consegui ligar. Tenta quando tiveres internet." Este ficheiro fica fora da cópia guardada no aparelho.
- [ ] Commit.

### Task 10: Gráficos e ecrãs

**Files:** Create `src/lib/transicao-grafico.ts`, `tests/unit/transicao-grafico.test.ts`; Modify `GraficoLinhas.tsx`, `Painel.tsx`, `Acoes.tsx`, `Cripto.tsx`, `grafico.css`; Test `tests/e2e/dados.spec.ts`, `mercado.spec.ts`

**Produces:** `reamostrar(valores: (number | null)[], n: number): (number | null)[]`; `entre(a, b, t): (number | null)[]`

- [ ] Antes de mexer, guardar num teste os valores das tabelas atuais de cada período e país. Têm de ficar iguais.
- [ ] Testes: `entre(a, b, 0)` dá `a` e `entre(a, b, 1)` dá `b`, exatamente; `null` nunca passa a zero; com movimento reduzido há só o estado final.
- [ ] Linha e eixo mudam juntos em 800 ms, com `requestAnimationFrame`; uma nova escolha parte do ponto em que está. Os números e a tabela mostram logo os valores finais.
- [ ] O cursor segue o dedo (`touch-action: pan-y`, para a página continuar a deslizar) e abre no valor mais recente. Na comparação anual, abre no último ano com os dois países.
- [ ] Texto dos eixos ≥ 13 px reais a 360 px.
- [ ] Valor principal em grande, com uma frase. Nas Ações e nas criptomoedas, a frase descreve, sem aconselhar.
- [ ] Seletor de país junto do gráfico anual. Teste: escolher "Estados Unidos" muda o gráfico que está por baixo do seletor.
- [ ] Fecho da fase. **Parar para aprovação.**

---

## Fase 4. Simular, Gerir e restantes

### Task 11: Simular

**Files:** Modify `src/pages/simular/*.astro`, `Juros.tsx`, `Credito.tsx`, `campo.tsx`

- [ ] Resultado em destaque, campos mais discretos. Os testes de cálculo passam sem alterações. Commit.

### Task 12: Gerir

**Files:** Modify `gestor.css`, `Situacao.tsx`, `Objetivos.tsx`, `Entrada.tsx`, `Gestor.tsx`, `Plano.tsx`

- [ ] A recomendação do momento é a ação principal da Situação. Os tanques que já existem passam a usar o desenho de `Deposito`, com os valores reais do cofre. Sem dados, mostram "?", como hoje.
- [ ] Os testes de `tests/unit/gestor/` passam sem alterações. A página continua sem falar com o servidor. Commit.

### Task 13: Pesquisa, Glossário, Definições e limpeza

- [ ] Mesmo sistema nos três ecrãs.
- [ ] Apagar os sinónimos da Task 2 e os estilos sem uso. Teste: nenhum `var(--cor-modulo`, `--conduta` ou `--linha` em `src/`.
- [ ] Fecho da fase. **Parar para aprovação.**

---

## Fase 5. Verificação final

### Task 14: Acessibilidade e tamanhos

- [ ] `tests/e2e/ecras.spec.ts`: os 15 ecrãs a 360, 768, 1280 e 1920 px, claro e escuro: sem deslocamento horizontal, sem texto cortado, axe sem falhas, toque ≥ 48 px.
- [ ] Texto a 200%, percurso completo só com teclado e foco visível.

### Task 15: Desempenho

- [ ] Medir LCP, CLS e a duração das interações com o processador abrandado 4 vezes: LCP ≤ 2,5 s, interações ≤ 200 ms, CLS ≤ 0,1, no mapa, numa aula e nos dados. Uma medição no PC não prova o resultado num Android: dizê-lo.
- [ ] Contar imagens por segundo durante a abertura da aula e o avanço da água. Abaixo de 60, simplificar primeiro a onda e depois a corrente.

### Task 16: Entrega

- [ ] Revisão do ramo completo, `guardado.test.ts` com a cópia verdadeira no PC do utilizador, e correção do que for importante.
- [ ] Lista honesta do que não foi testado, em `docs/por-confirmar.md`.
- [ ] Pedir autorização para publicar. Depois: juntar a `origin/main`, publicar, confirmar o site e a instalação no PC. O utilizador confirma no Android, incluindo o botão de retroceder.

---

## O que não consigo testar sozinho

- Um Android verdadeiro: fluidez, toque, botão e gesto de retroceder, instalação.
- Safari e iPhone.
- O progresso real guardado nos teus aparelhos, sem a cópia exportada por ti.
