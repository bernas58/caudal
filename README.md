# Caudal

Um site para aprender finanças do zero, com aulas curtas, revisão espaçada, simuladores e dados sobre a inflação. O conteúdo é educativo e não recomenda compras.

O progresso fica no navegador em que usas o site. Para o levar para outro aparelho, usa **Definições, Exportar cópia**, ou liga a sincronização, que está desligada por defeito.

## Abrir no portátil

Precisas do [Node.js](https://nodejs.org), versão 24 ou mais recente. Na pasta do projeto:

```powershell
npm install
npm run dev
```

Abre `http://localhost:4321`. O `npm install` só é preciso da primeira vez.

## Abrir no telemóvel

Liga o portátil e o telemóvel à mesma rede Wi-Fi de confiança e corre:

```powershell
npm run dev -- --host
```

O terminal mostra um endereço em `Network`. Abre-o no telemóvel. Se o Windows perguntar, permite o acesso só em redes privadas. O progresso do telemóvel é separado do do portátil.

## Usar como app

Depois de publicado num endereço HTTPS, o Caudal instala-se no ecrã principal: em **Definições, Usar como app** estão os passos para Android e iPhone. Depois da primeira visita abre também sem internet, com os últimos dados recolhidos. O build escreve o `sw.js`, que guarda só ficheiros públicos do site. Em `npm run dev` isso está desligado.

## Gerir as tuas contas

Em **Gerir** registas movimentos, saldos, objetivos e dívidas, vês o que resolver primeiro e escreves o teu plano.

- **Palavra-passe:** os dados ficam cifrados neste navegador. Se te esqueceres dela, ninguém os recupera. O cofre fecha ao fim de 10 minutos sem uso e sempre que recarregas a página.
- **Cópias:** em **Situação, Cópias e palavra-passe**, exporta uma cópia cifrada de vez em quando e guarda-a noutro sítio. A cópia do curso, em Definições, não inclui estes dados.
- **Extrato do banco:** em **Poupanças, Importar um extrato em CSV**, escolhes que coluna é qual. Ficheiros Excel têm de ser gravados primeiro como CSV.
- **Telemóvel:** o gestor só abre em `localhost` ou num endereço HTTPS. Pela rede Wi-Fi de casa, o resto do site funciona, mas o gestor não.

Os números usados nas regras e nos planos estão em `src/dados/parametros-gestor.json`, com a fonte ou com `null` quando são uma escolha do projeto. Nunca juntes extratos nem cópias ao repositório: o Git já os ignora.

## Sincronizar o telemóvel com o computador

Em **Definições, Sincronizar**, um dispositivo cria um código e os outros ligam-se com ele. Vão as aulas, o XP, as revisões e o objetivo semanal. As contas de **Gerir** e a escolha do som não são enviadas.

- O código tem 128 bits ao acaso. Dele saem a morada da cópia e a chave que a cifra (HKDF e AES-GCM). A chave nunca é enviada.
- O servidor, em `servidor/`, guarda um bloco ilegível, o resumo da morada e um número de versão. Não escreve registos. O Cloudflare vê o endereço IP, a hora e o tamanho de cada pedido.
- Quem tiver o código lê o progresso. Em **Trocar de código**, o antigo deixa de servir.
- O endereço do servidor está em `PUBLICADO`, em `src/lib/sincronizar/servidor.ts`. Vazio, a secção desaparece do site.

### Pôr o servidor no ar

Precisas de uma conta gratuita no [Cloudflare](https://dash.cloudflare.com/sign-up). Na pasta `servidor`, um comando de cada vez:

```powershell
npx wrangler@4 login
npx wrangler@4 d1 create caudal --jurisdiction=eu
npx wrangler@4 d1 execute caudal --remote --file esquema.sql
npx wrangler@4 deploy
```

O segundo mostra um `database_id`: põe-no em `wrangler.jsonc` antes de continuar, no lugar do que lá está. A União Europeia só se pode escolher nesse momento. O último mostra o endereço do servidor, que vai para `PUBLICADO`.

O servidor aceita pedidos só do endereço publicado do Caudal e guarda no máximo 50 cópias. Os dois limites estão em `wrangler.jsonc`. O primeiro trava outros sites, mas não quem faça pedidos fora de um navegador.

## Acrescentar uma aula

1. Cria `src/content/aulas/M-NN.mdx` e `src/content/perguntas/M-NN.yaml`. Usa a aula 1.4 como modelo.
2. Põe o título em `src/content/modulos.yaml`, se ainda não estiver lá.
3. Se usares `<Termo id="…">`, o termo tem de existir em `src/content/glossario.yaml`.
4. Corre `npm run validar`. Diz-te o que falta: tipos de cartão, fontes, perguntas, termos ou valores legais.

## Atualizar um valor legal

Taxas, impostos e limites estão todos em `src/dados/valores-legais.json`. Abre a fonte oficial, confirma o valor e muda `valor` e `verificadoEm`. Passados 6 meses sem verificação, as aulas que o usam mostram um aviso. O texto das aulas nunca muda sozinho, por isso relê os exemplos dessas aulas.

O que falta confirmar está em `docs/por-confirmar.md`.

## Atualizar os dados da inflação, das ações e das criptomoedas

```powershell
npm run recolher
```

Demora até uns minutos, porque o Banco Central Europeu às vezes responde devagar. As fontes são o Eurostat, o Banco Mundial, a OCDE, a Coin Metrics e o Banco Central Europeu. Nenhuma pede chave. Os dados da Coin Metrics têm a licença CC BY-NC 4.0: não podem ser usados com fins comerciais.

Se uma fonte falhar ou mandar valores estranhos, ficam os últimos valores bons e o painel mostra a falha.

## Testar

```powershell
npm run verificar
npm run test:e2e
```

O primeiro confirma tipos, cálculos e conteúdo. O segundo abre o site no Edge e usa-o como uma pessoa.

## Publicação

O site está em <https://bernas58.github.io/caudal/>. Cada envio para o ramo `main` publica uma versão nova. A recolha dos dados corre uma vez por dia no GitHub Actions e só trata dados públicos.
