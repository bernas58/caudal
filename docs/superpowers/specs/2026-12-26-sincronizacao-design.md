# Sincronizar entre dispositivos: proposta

Estado: aprovado em 2026-12-26. A etapa 1 está construída e testada, e o servidor está no ar desde o mesmo dia. A etapa 2 não começou.

## Porquê

O progresso feito no telemóvel não aparece no computador. Cada dispositivo guarda só o seu.

## O que tem de cumprir

- Os dados saem do dispositivo já cifrados. O servidor nunca consegue lê-los.
- Nada pessoal no GitHub, em registos ou no GitHub Actions.
- Sem conta, email ou nome dentro do Caudal.
- Desligado por defeito. Sem internet, a app funciona como hoje.
- Nunca se perde progresso por sincronizar.

## Caminhos considerados

| Caminho | A favor | Contra |
|---|---|---|
| **A. Serviço próprio no Cloudflare (recomendado)** | Plano gratuito com folga para uma pessoa. A base de dados pode ficar na União Europeia. Funciona sozinho depois de emparelhar. | É preciso criar uma conta no Cloudflare e manter um pequeno programa. |
| B. Dropbox ou Google Drive | Os ficheiros ficam numa conta da própria pessoa. | É preciso registar a app no serviço. No Google, a autorização dura pouco e tem de ser repetida. |
| C. Supabase | Base de dados pronta a usar. | O plano gratuito pausa o projeto ao fim de 1 semana sem uso. |
| D. Continuar com o ficheiro de cópia | Já existe e não envolve servidores. | É manual. |

## Como funcionaria (A)

1. No computador: Definições, "Sincronizar", "Criar código". Aparece um código longo e um QR.
2. No telemóvel: lê o QR ou escreve o código. Está feito.
3. A partir daí, cada dispositivo envia e recebe ao abrir a app e no fim de cada aula.

O código é gerado ao acaso no dispositivo. Dele saem duas coisas: a morada da cópia no servidor e a chave que a cifra. A chave nunca é enviada.

Quando os dois dispositivos mudaram, o progresso junta-se com a regra que já existe e já tem testes (`src/lib/progresso/juntar.ts`): fica o melhor de cada aula e nenhum XP conta duas vezes.

## O que o servidor sabe

Um bloco ilegível, o seu tamanho e quantas vezes mudou. O Cloudflare vê também a hora e o endereço IP de cada pedido, como qualquer site. O programa não guarda registos.

## Duas etapas

1. **Aulas, XP e revisões.** A junção já existe.
2. **O gestor (contas e movimentos).** Hoje um cofre substitui o outro por inteiro. Para juntar sem perder movimentos, cada registo precisa de uma data de alteração e de uma marca de apagado. É um trabalho à parte. A palavra-passe do cofre continuaria a ser pedida.

## Riscos

- Quem tiver o código lê os dados. Por isso, há um botão para criar um código novo e outro para apagar a cópia do servidor.
- Se todos os dispositivos e o código se perderem, a cópia não se recupera.
- Se o serviço falhar ou o plano gratuito mudar, cada dispositivo continua com os seus dados.

## Testes previstos

Dois dispositivos com alterações ao mesmo tempo, sem internet, código errado, cópia estragada, envio repetido, apagar a cópia, e confirmar que nenhum pedido leva dados legíveis.

## O que depende do dono do projeto

- Aprovar esta proposta.
- Criar a conta no Cloudflare. Não confirmei se pede cartão no registo.
- Autorizar a publicação do serviço e do site.
