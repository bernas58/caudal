# Desenho: site de literacia financeira

Data: 24 de dezembro de 2026. Estado: aprovado a 24 de dezembro de 2026.
Lista de aulas: `docs/lista-de-aulas.md`.

As marcas dizem de onde vem cada decisão: **[tu]** foi pedido ou escolhido por ti; **[proposta]** é uma escolha minha, que podes mudar.

## 1. Para quê

**[tu]** Um curso pessoal, em português de Portugal, que te leve do zero ao avançado em economia, gestão e finanças, para compreenderes o mundo e decidires melhor. Estás à vontade com matemática; os termos financeiros explicam-se de raiz. Usas no portátil e no telemóvel.

**Corre bem se:** abres com gosto, cada sessão acaba, e semanas depois ainda sabes aplicar a matéria.

**Falha, mesmo que funcione, se:** prender em vez de ensinar, tiver um número ou uma fonte inventados, ou perder o teu progresso.

## 2. Âmbito desta fase

**Entra:** estrutura do site, módulo 1 (14 aulas e boss), diagnóstico do módulo 1, XP, revisão espaçada, objetivo semanal, pesquisa, glossário, modo claro/escuro, exportar e importar, simuladores de juros compostos e de crédito, painel com inflação.

**Fica para depois:** modo história, carteira virtual, simuladores de VAL/TIR e de carteira, outros indicadores, módulos 2 a 9 (aparecem no mapa como "em preparação").

**Nunca entra [tu]:** contas de utilizador, servidor, scroll infinito, notificações insistentes, recompensas aleatórias, mensagens de culpa, recomendações de compra.

## 3. Alternativas consideradas

| Opção | Contrapartida | Resultado |
|---|---|---|
| GitHub público + Pages | Grátis e acessível no telemóvel; código e aulas visíveis a todos | **Escolhida [tu]** |
| GitHub privado + Pages | Exige plano pago | Rejeitada |
| Só no portátil | Sem recolha diária garantida nem acesso fora de casa | Rejeitada |

Escolher o GitHub público **não autoriza a publicação**. Tudo é construído e testado no portátil; a criação do repositório e a publicação têm autorização própria.

**Técnica [tu]:** Astro, aulas em MDX, React só nas partes interativas, KaTeX, localStorage. Concordo: as páginas são quase todas texto, por isso abrem depressa e não há servidor para manter.

## 4. Aspeto

**[proposta] Nome provisório: "Caudal".** O dinheiro comporta-se como um fluido num sistema: entra, sai e acumula-se. É uma imagem que um engenheiro mecânico reconhece, e é economicamente correta (fluxos e stocks). Não verifiquei se há marcas com este nome.

- O mapa é uma rede de condutas. Cada módulo é um reservatório que enche à medida que o dominas; cada aula é uma válvula.
- Cor forte por módulo sobre um fundo neutro. A cor nunca é a única pista: há sempre ícone ou texto.
- Animações abaixo de 1 segundo ao acertar e ao subir de nível, desligadas se o sistema pedir menos movimento.
- Som opcional, desligado por defeito **[tu]**.

```
 CAUDAL        Aprender  Rever (6)  Simular  Dados      [procurar] [tema]
 ------------------------------------------------------------------------
  Hoje: aula 1.5 e 6 revisões, cerca de 9 min            [Começar]

  (1) BASE              ======= 4 de 14
   |--(ok) 1.4 Juro simples e composto
   |--(>)  1.5 Ler uma taxa de juro
   |--( )  1.6 Poupar todos os meses
   '--[#]  Boss: O primeiro ano de trabalho
  (2) ECONOMIA          em preparação
```

O primeiro ecrã construído (mapa e um cartão de aula) é-te mostrado antes de se fazer o resto.

## 5. Uma aula

Entre 10 e 14 cartões, por esta ordem **[tu, quanto ao conteúdo]**:

1. Objetivos e pré-requisitos
2. Explicação, com a justificação de cada ideia
3. Exemplo numérico resolvido passo a passo
4. Erros comuns
5. Exercícios com resolução
6. Quiz, com explicação do porquê de **cada** opção
7. Fontes: título, entidade, link, secção exata e data de consulta

- Há uma interação a cada 2 ou 3 cartões: pergunta, valor a calcular, ordenar ou mexer num parâmetro.
- Avança-se deslizando, com botões ou com as setas do teclado.
- "Aprofundar" abre por baixo do cartão, com a matéria completa, e não conta para os 5 a 8 minutos.
- Se saíres a meio, voltas ao mesmo cartão.
- A aula acaba num ecrã de fecho: o que aprendeste, o XP ganho e "Terminar por hoje" como botão principal.

## 6. Regras do jogo

Os valores são **[proposta]**; os princípios são **[tu]**.

**XP**
- Pergunta de aula: 5, 10 ou 15 XP conforme a dificuldade, na primeira vez que a acertas. Se falhaste antes de acertar, vale metade, arredondada para baixo.
- Cada pergunta de aula só dá XP uma vez, para sempre. Repetir a aula dá zero.
- Revisão no dia devido: 5 XP se acertares. Fora do calendário podes praticar, sem XP.
- Boss: 100 XP, uma vez.
- Nível *n* começa em 50·n·(n−1) XP: 100, 300, 600, 1000…

**Revisão espaçada**
- Cada pergunta do quiz entra na revisão no dia seguinte.
- Acertar avança por 1, 3, 7, 21 e 60 dias. Acertar na revisão dos 60 dias marca-a como consolidada e sai da fila.
- Errar volta ao intervalo de 1 dia. Um erro durante a aula também faz a pergunta reaparecer no fim dessa aula.
- O intervalo conta-se a partir do dia em que respondeste. Atrasos não têm castigo.
- Cada sessão tem no máximo 15 revisões; as mais atrasadas primeiro. O que sobra fica para outro dia, sem contador alarmante.

**Desbloqueio**
- As aulas abrem por ordem e os módulos também. O boss abre com todas as aulas feitas ou saltadas.
- O boss passa-se com 70%. Falhar não tira nada, e a repetição traz outros números.
- Diagnóstico: 2 perguntas por aula. Acertar nas duas permite saltá-la. Aulas saltadas não dão XP, continuam abertas, e as suas perguntas entram na revisão a 3 dias, para confirmar.

**Objetivo semanal**
- Escolhes de 1 a 7 sessões por semana (3 por defeito). Uma sessão é uma aula ou uma ronda de revisões terminada.
- Podes pausar as semanas que quiseres. Vê-se o que fizeste, nunca uma sequência "perdida".

## 7. Progresso guardado

- Fica no navegador, em localStorage, com número de versão para poder evoluir sem se perder.
- Guarda-se um **registo de XP** em que cada ganho tem um identificador único, e não apenas um total. É isto que permite juntar dois dispositivos sem contar a dobrar.
- **Exportar** cria um ficheiro JSON.
- **Importar** mostra primeiro um resumo e deixa escolher **Juntar** (por defeito) ou **Substituir**. Antes, guarda uma cópia do estado atual. Um ficheiro inválido é recusado sem tocar em nada.
- Ao juntar, em cada pergunta fica o registo mais recente.
- Não há sincronização automática: exige servidor. Limpar os dados do navegador apaga o progresso, por isso o site sugere uma exportação no fim de cada módulo.

## 8. Conteúdo e fontes

- Cada aula é um ficheiro MDX, com perguntas num ficheiro ao lado. Acrescentar uma aula não exige mexer no código.
- Aulas e perguntas têm identificadores que nunca mudam, porque o progresso depende deles.
- A construção do site **falha** se faltar a uma aula uma das partes obrigatórias, uma fonte completa ou a explicação de alguma opção.
- Cada fonte é aberta e lida antes de ser citada. Preferência: Banco de Portugal, INE, CMVM, BCE, Eurostat, Diário da República e manuais abertos. O que não se confirmar fica marcado e é-te dito.
- O texto é original: as fontes são citadas, não copiadas.

**Valores legais [tu]:** um único ficheiro com valor, unidade, data de início, fonte oficial, link, secção e data de verificação. As aulas vão lá buscar o número pelo nome. O ficheiro só muda à mão, nunca por automatismo. O aviso dos 6 meses é calculado no navegador, no dia em que abres a aula.

## 9. Simuladores

Os cálculos são funções separadas da interface, com testes escritos primeiro.

- **Juros compostos:** capital inicial, reforço mensal, taxa, prazo, capitalização, inflação e, opcional, imposto sobre juros. Mostra valor nominal, valor real, total investido e juros.
- **Crédito:** montante, prazo, TAN e comissões. Mostra prestação, TAEG, montante total, mapa de amortização, efeito de uma subida da taxa e efeito de amortizar antes.
- Os dois explicam a fórmula usada e avisam que são simulações educativas.

## 10. Painel de dados: inflação

| Gráfico | Séries | Fonte | Frequência |
|---|---|---|---|
| Inflação mês a mês | Portugal e Zona Euro | Eurostat, `prc_hicp_minr` | Mensal, variação homóloga |
| Comparação mundial | Portugal, Zona Euro, EUA, China e mundo | Banco Mundial, `FP.CPI.TOTL.ZG` | Anual |

São **dois gráficos separados** porque os dados medem coisas diferentes (IHPC mensal e IPC anual). Juntá-los induzia em erro. O BCE entra na fase dos juros e câmbios: a sua série de inflação vem do Eurostat, por isso repeti-la não acrescentava uma confirmação independente.

**Recolha diária**
1. Pede os dados, um país de cada vez no Banco Mundial (os pedidos com vários países ficaram sem resposta nos testes de 24/12/2026), com tempo limite e novas tentativas espaçadas.
2. Valida: formato, unidade, país, datas sem repetições, números plausíveis e histórico que não encolhe.
3. Se passar, grava. Se um valor antigo foi revisto pela fonte, regista a revisão.
4. Se falhar, mantém os últimos valores e assinala a fonte com problema. Uma fonte falhada não afeta a outra.
5. Grava a data da última verificação, junta tudo num commit e volta a publicar o site.

O gráfico mostra fonte, período e data de atualização. Se a última verificação tiver mais de 3 dias, o próprio navegador avisa que a recolha parou.

**Condições de uso**
- [Eurostat](https://ec.europa.eu/eurostat/about/policies/copyright): reutilização livre com indicação da fonte e das alterações. Resposta imediata [até 500 000 células](https://ec.europa.eu/eurostat/web/user-guides/data-browser/api-data-access/api-detailed-guidelines/asynchronous-api).
- [Banco Mundial](https://data.worldbank.org/summary-terms-of-use): em geral CC BY 4.0, com atribuição. As condições próprias deste indicador são confirmadas na construção. Não encontrei limite numérico de pedidos.
- [BCE](https://www.ecb.europa.eu/stats/ecb_statistics/governance_and_quality_framework/html/usage_policy.en.html), para fases futuras: reutilização gratuita, com fonte e sem alterar os dados.

**O que esta fase não prova:** a recolha é testada no portátil com as API reais e com falhas simuladas. A execução diária no GitHub só se confirma depois de autorizares a publicação. O GitHub [desliga recolhas em repositórios públicos após 60 dias sem atividade](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows); não confirmei se os commits automáticos contam como atividade.

## 11. Qualidade

- **Testes automáticos:** simuladores (comparados com valores calculados por outra via), XP, revisão espaçada, desbloqueio, importar/juntar, validação dos dados e aviso dos 6 meses.
- **Testes no navegador:** fazer uma aula do início ao fim, rever, exportar e importar, em tamanho de portátil e de telemóvel.
- **Acessibilidade:** objetivo WCAG 2.2 AA; tudo utilizável por teclado; contraste verificado nos dois temas.
- **Privacidade:** sem estatísticas de visitas nem pedidos a terceiros; os tipos de letra são servidos pelo próprio site.

## 12. O que fica ao critério de quem constrói

Bibliotecas auxiliares, tipos de letra, cores exatas, organização das pastas, motor de pesquisa local e forma dos ícones, desde que cumpram o que está acima.

## 13. Fases seguintes [proposta]

2. Módulo 2, com os restantes indicadores do painel
3. Módulos 3 e 4, com o modo história
4. Módulo 5, com o simulador de VAL/TIR
5. Módulos 6 e 7, com a carteira virtual e o seu simulador
6. Módulos 8 e 9

Seguem a ordem dos módulos que definiste.
