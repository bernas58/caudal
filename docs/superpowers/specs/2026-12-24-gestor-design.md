# Desenho: gestor e tutor financeiro, primeira fase

Data: 24 de dezembro de 2026. Estado: aprovado e construído a 24 de dezembro de 2026.
Completa o desenho do site: `2026-12-24-literacia-financeira-design.md`.

**[tu]** foi pedido ou escolhido por ti. **[proposta]** é uma escolha minha, que podes mudar.

## 1. Para quê

**[tu]** Aplicar às tuas contas o que aprendes no curso: ver a tua situação, juntar para objetivos, ter um plano escrito e saber, com as contas à vista, o que fazer primeiro.

**Corre bem se** percebes cada recomendação ao ponto de a poderes contestar.

**Falha, mesmo que funcione, se** os teus dados saírem do aparelho, se recomendar com dados velhos ou em falta, ou se parecer mais certo do que é.

## 2. Âmbito

**Entra [tu]:** poupanças (ponto 1), o meu plano (ponto 2), e as regras do fundo de emergência e da dívida cara (parte do ponto 5), com testes.

**Fica para depois [tu]:** carteira, mercado, comparação das API, restantes regras, tutor, diário de decisões e opções de chat com IA.

**Nunca entra [tu]:** credenciais bancárias, transações, previsões de preços, promessas de retorno, ordens de compra ou venda de um ativo específico. O plano fala de classes de ativos, nunca de produtos. É um cálculo educativo com regras visíveis, não aconselhamento profissional.

## 3. Alternativas consideradas

A chave que abre os dados só deve existir na memória da página. No Caudal, mudar de página recarrega tudo e apaga a memória. É isto que separa as opções.

| Opção | Contrapartida | Resultado |
|---|---|---|
| Uma só página, `/gerir/`, com separadores lá dentro | A chave nunca é guardada. Recarregar obriga a escrever a palavra-passe outra vez | **Proposta** |
| Várias páginas, com a chave guardada no navegador | Navegação igual ao resto do site, mas outra página do mesmo endereço podia usar a chave | Rejeitada |
| Várias páginas, a pedir a palavra-passe em cada uma | Seguro, mas insuportável no dia a dia | Rejeitada |

As aulas ligadas a uma recomendação abrem noutro separador, para não fechares o cofre.

## 4. O cofre

- **[tu]** Abre com palavra-passe. **[proposta]** Mínimo de 12 caracteres, sem outras exigências. O ecrã de criação diz claramente que uma palavra-passe esquecida não se recupera e pede para confirmares que percebeste.
- Cifra do próprio navegador (Web Crypto): AES-GCM de 256 bits, com chave derivada por PBKDF2-HMAC-SHA256 e 600 000 iterações, o valor [recomendado pela OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). Sal aleatório por cofre e vetor novo em cada gravação.
- Fica em IndexedDB, num só bloco cifrado, separado do progresso das aulas. O progresso e a cópia do curso nunca contêm dados do gestor.
- Fecha sozinho ao fim de 10 minutos sem uso **[proposta]** e tem um botão "Fechar cofre".
- Mudar a palavra-passe volta a cifrar tudo. Apagar tudo pede confirmação escrita.
- **Dois separadores abertos:** cada gravação verifica o número da versão guardada. Se outro separador gravou entretanto, não escreve por cima e pede para recarregar.
- Se a gravação falhar, o ecrã diz que não guardou e mantém o que escreveste até tentares de novo ou exportares.

**Cópia cifrada [tu].** Exportar cria `caudal-gestor-AAAA-MM-DD.json`, que só se abre com a palavra-passe usada nesse momento. Importar pede essa palavra-passe, mostra um resumo e **substitui** o cofre, com opção de desfazer. Juntar dois cofres não entra nesta fase: podia duplicar movimentos.

**Limites que deves conhecer**
- A cifra do navegador [só funciona em ligações seguras](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto): `localhost` ou HTTPS. **No telemóvel, pela rede de casa, o gestor não abre**; funciona depois de o site ser publicado. Nesse caso o ecrã explica porquê.
- O Safari pode [apagar os dados de um site ao fim de 7 dias sem uso](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria). O gestor pede armazenamento persistente e lembra a data da última cópia.
- Com o cofre aberto, os dados estão em memória. A palavra-passe não protege de um computador infetado nem de extensões maliciosas.
- Se publicares, o melhor é um endereço só para o Caudal, porque todos os sites em `nome.github.io` partilham o mesmo armazenamento.

**Para nada sair do aparelho:** a página tem uma política que proíbe pedidos a outros endereços; um teste percorre o gestor e falha se houver algum; nenhum dado vai para a consola; os testes só usam dados inventados; e o Git ignora `*.csv` e `caudal-gestor-*.json`.

## 5. Poupanças

Os valores guardam-se em cêntimos inteiros, para as somas baterem certo.

**Movimentos.** Data, descrição, valor, categoria e tipo:
- *Receita* e *despesa* contam para a taxa de poupança.
- *Transferência* entre contas tuas não conta. Receber um empréstimo também é transferência, porque não é rendimento.

Cada categoria tem a marca "essencial", que podes mudar. É dela que sai o cálculo do fundo de emergência.

**Saldos.** Registas quanto tens em cada sítio, com data, a taxa que rende depois de impostos, se podes levantar já e a que se destina: fundo de emergência, um objetivo ou nada. A evolução desenha-se com estes registos. Cada euro só tem um destino.

**Taxa de poupança.** (receitas − despesas) ÷ receitas, por mês completo e na média dos últimos 12. A prestação de um crédito conta como despesa, como na aula 1.2. Um mês sem receitas mostra "sem rendimento", não uma percentagem.

**Objetivos.** Valor, data desejada, já juntado, reforço mensal e taxa suposta, que é 0% por defeito. Mostra em que mês lá chegas, quanto terias de pôr por mês para cumprir a data, e a diferença entre o reforço planeado e o que tens conseguido juntar. É uma projeção com as tuas hipóteses e está escrito assim.

**Dívidas.** Saldo e data, TAN, prestação mínima, tipo de crédito e comissão por pagar antes.

**Importar CSV**
1. O ficheiro é lido no navegador e nunca é guardado.
2. Deteta a codificação (UTF-8 ou Windows-1252), o separador e o formato dos números. Tu confirmas a linha dos títulos e que coluna é a data, a descrição e o valor, ou débito e crédito em separado.
3. Mostra as linhas lidas, as que têm problemas e as que parecem repetidas. Só grava quando confirmas.
4. Guarda as escolhas desse banco para a próxima vez.
5. Reimportar um período sobreposto não duplica. Dois movimentos iguais no mesmo dia mantêm-se os dois, porque se conta quantas vezes aparecem.
6. Podes criar regras simples, como "descrição contém CONTINENTE → Comida", e desfazer uma importação inteira.

Limites: 5 MB e 20 000 linhas. Ficheiros Excel têm de ser gravados antes como CSV. Não encontrei documentação pública das colunas de cada banco português, por isso não prometo reconhecimento automático do teu.

## 6. O meu plano

**Questionário.** Segue as [orientações da ESMA](https://www.esma.europa.eu/sites/default/files/2023-04/ESMA35-43-3172_Guidelines_on_certain_aspects_of_the_MiFID_II_suitability_requirements.pdf) (n.º 46): perguntas concretas, em vez de te pedir que avalies o teu próprio perfil.
- **Horizonte:** daqui a quantos anos vais precisar deste dinheiro.
- **Rendimento:** estável, variável ou incerto; quantos rendimentos há em casa; quem depende de ti.
- **Perda:** de uma quantia concreta, quantos euros podias perder num ano sem mudares a tua vida. Uma segunda pergunta mostra uma queda e pede o que farias. Vale a resposta mais prudente.
- **Conhecimentos:** 5 perguntas de resposta certa, com as aulas relacionadas.

**Cálculo da alocação [proposta].** Só para dinheiro de longo prazo, em três classes: ações, obrigações e depósitos.

1. **Teto de ações pelo prazo:** menos de 3 anos, 0%; de 3 a menos de 5, 20%; de 5 a menos de 10, 50%; 10 ou mais, 80%.
2. **Outros tetos:** rendimento incerto, 40%; menos de 4 respostas certas, 20%. Vale o mais baixo.
3. **O resto:** com menos de 3 anos, tudo em depósitos; com 3 ou mais, metade em obrigações e metade em depósitos.
4. **Teste da perda:** supõe que as ações caem 58% e as obrigações 20% ao mesmo tempo. Se isso passar da perda que suportas, ações e obrigações descem na mesma proporção até caber, e a diferença vai para depósitos.
5. **Arredondamento:** ações e obrigações para baixo, a múltiplos de 5%.

*Exemplo:* 12 anos, rendimento estável, 5 respostas certas, perda máxima de 20%. Começa em 80/10/10. A queda suposta é 0,80 × 58% + 0,10 × 20% = 48,4%. Reduz por 20/48,4: 33,1% e 4,1%. Arredondado, fica **30% ações, 0% obrigações, 70% depósitos**, com queda suposta de 17,4%.

O plano diz sempre qual foi o limite que mandou. Os tetos são convenções minhas: não conheço uma tabela oficial. As quedas supostas têm fonte (secção 9). Tudo fica num único ficheiro de parâmetros, visível no plano, e as quedas podem ser alteradas por ti. Uma queda real pode ser pior do que a suposta.

**O documento.** Situação, prioridades por ordem, objetivos, alocação e porquê, hipóteses, o que me faria mudar o plano e data de revisão, 12 meses depois.
- Nasce como rascunho. Podes mudar as percentagens; se passares o limite calculado, avisa e pede o motivo por escrito.
- Só passa a "aprovado" quando o aprovas, com data. As versões anteriores ficam guardadas.
- Nunca muda sozinho. Se os teus dados mudarem o resultado, aparece "o teu plano pode estar desatualizado".

## 7. Recomendações

Cada regra é uma função separada, sem acesso ao ecrã nem à rede, que devolve um de quatro resultados: **recomenda**, **cumprida**, **não se aplica** ou **sem dados**. As regras futuras encaixam no mesmo formato.

**Ordem entre as duas [proposta]:** primeiro 1 mês de despesas essenciais em reserva, depois as dívidas caras, depois o resto do fundo. Sem reserva nenhuma, o próximo imprevisto cria outra dívida cara.

**Fundo de emergência**
- Alvo: despesas essenciais por mês × meses. Sugere 3 meses, mais 1 por cada fator: rendimento não estável, um só rendimento em casa, alguém a teu cargo. Tu escolhes o número. Não há um valor certo para toda a gente, como diz a aula 1.13.
- As despesas essenciais são a média de 3 a 12 meses completos, ou um valor que escreves.
- Só conta dinheiro destinado ao fundo e que possas levantar.
- Mostra quanto falta e em quantos meses lá chegas com o que te sobra.

**Dívida cara**
- É cara quando a TAN passa em 5 pontos ou mais o que a tua poupança segura rende, depois de impostos (a melhor taxa entre os saldos que podes levantar; sem nenhuma preenchida, o resultado é "sem dados"). A margem é minha e podes mudá-la. Usa a TAN e não a TAEG, porque os custos já pagos não se recuperam.
- Usa o que tens acima de 1 mês de reserva e o que te sobra por mês, sem tocar no dinheiro de objetivos.
- Compara pagar só os mínimos com pagar primeiro a taxa mais alta: meses, juros poupados e comissão. Se a comissão comer a poupança, não recomenda.
- Num crédito à habitação sem comissão preenchida, mostra o máximo da lei e pede para confirmares no contrato.
- Se o que te sobra não chegar para os mínimos, não sugere pagar mais: mostra o que falta e a parte da aula 1.12 sobre falar com o banco.

**Cada recomendação mostra [tu]:** a regra, os cálculos com os teus números, os riscos, as alternativas, a aula relacionada e a data dos dados.

**Quando não recomenda [tu].** Diz o que falta ou está velho e leva-te ao sítio de o corrigir. Prazos **[proposta]**: saldos e dívidas com mais de 45 dias; menos de 3 meses completos de movimentos sem valor escrito à mão; respostas com mais de 12 meses; valores legais usados há mais de 6 meses sem verificação.

## 8. Aspeto e qualidade

- Mesmo visual, com três separadores: **Situação**, **Poupanças** e **Plano**. As recomendações vivem na Situação, que é o primeiro ecrã.
- No menu entra "Gerir" e sai "Glossário", porque no telemóvel não cabem seis. O glossário continua na pesquisa e nas aulas.
- Sem XP, níveis ou celebrações por poupar: dinheiro verdadeiro não é jogo.

```
 Situação | Poupanças | Plano                          [Fechar cofre]
 Taxa de poupança  18%      Fundo  1,6 de 4 meses      Dívidas  1 500 €
 ----------------------------------------------------------------------
 A seguir: pagar mais ao cartão de crédito
   Poupas cerca de N € em juros.   [Ver a regra e as contas]
 Não avaliado: resto do fundo. O saldo da conta tem 52 dias. [Atualizar]
```

**Testes, escritos antes do código:** cifra e palavra-passe errada; cópia alterada recusada; dois separadores; CSV com cada codificação, separador e formato, repetidos e linhas estragadas; taxa de poupança e objetivos; a alocação, incluindo que nunca passa a perda escolhida e que menos prazo nunca dá mais ações; cada regra nos quatro resultados e em cima de cada limite. No navegador: percurso completo só com o teclado, contraste, dois tamanhos de ecrã e nenhum pedido para fora.

## 9. Por confirmar antes de construir o plano

- **Quedas supostas (58% e 20%), confirmadas a 24/12/2026.** Ações: [ficha da MSCI](https://www.msci.com/documents/10199/255599/msci-acwi-net.pdf), MSCI World em dólares, 57,82% entre 31/10/2007 e 9/3/2009. Obrigações: [FTSE Russell, página 9](https://www.lseg.com/content/dam/ftse-russell/en_us/documents/market-insights/fixed-income/fixed-income-insight-report-january-2023-eurozone.pdf), dívida pública a 7-10 anos da Alemanha, Itália, Espanha e França, entre 18,78% e 19,91% em 2022. O desenho aprovado dizia 55% nas ações; subi para 58% para não ficar abaixo do que já aconteceu.
- **Tetos por prazo, meses do fundo, margem de 5 pontos e prazo de 45 dias.** São escolhas de desenho, não regras oficiais.
- **O formato do CSV do teu banco.** Ajuda ter um exemplo com valores e descrições inventados. Não me envies um extrato verdadeiro.

## 10. Avisos para as fases seguintes

- **Ativos que segues:** se o GitHub os recolher num repositório público, a lista fica pública. Terá de ser uma lista genérica, ou outra solução.
- **Cotações:** muitas API limitam a republicação dos dados. As condições serão comparadas antes de escolher.
- **Chat com IA:** uma chave fora do navegador exige um servidor, que o desenho atual exclui. As opções serão apresentadas com custos e privacidade.
