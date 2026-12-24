/** Cinco perguntas de resposta certa, em vez de perguntar "quanto sabes?". `aula` a null: ainda não há aula sobre o tema. */
type Opcao = { texto: string; certa?: true; porque: string };
export const PERGUNTAS: { id: string; texto: string; aula: string | null; opcoes: Opcao[] }[] = [
  { id: 'composto', aula: '1-04', texto: 'Tens 1 000 € a render 5% ao ano e não mexes em nada. Quanto tens ao fim de 2 anos, sem impostos?', opcoes: [
    { texto: '1 100 €', porque: 'Isso é juro simples. No segundo ano, os 50 € do primeiro também rendem.' },
    { texto: '1 102,50 €', certa: true, porque: 'No segundo ano, os 5% contam sobre 1 050 €: mais 52,50 €.' },
    { texto: '1 050 €', porque: 'Esse é o valor ao fim do primeiro ano.' }] },
  { id: 'inflacao', aula: '1-08', texto: 'A tua poupança rende 2% e os preços sobem 3%. Ao fim de um ano, com esse dinheiro compras…', opcoes: [
    { texto: 'mais do que antes', porque: 'Tens mais euros, mas os preços subiram ainda mais.' },
    { texto: 'o mesmo', porque: 'Só seria o mesmo se a taxa e a inflação fossem iguais.' },
    { texto: 'menos do que antes', certa: true, porque: 'O rendimento real é negativo, perto de 1% ao ano.' }] },
  { id: 'diversificar', aula: null, texto: 'O que é que ter ações de muitas empresas, de vários setores e países, consegue reduzir?', opcoes: [
    { texto: 'O risco de uma só empresa te levar grande parte do dinheiro', certa: true, porque: 'Se uma falhar, pesa pouco no conjunto.' },
    { texto: 'O risco de o mercado inteiro cair', porque: 'Numa queda geral, quase todas descem ao mesmo tempo. Diversificar não evita isso.' },
    { texto: 'Qualquer risco de perder dinheiro', porque: 'Nenhuma carteira de ações elimina o risco de perda.' }] },
  { id: 'prazo', aula: null, texto: 'Vais precisar de 8 000 € daqui a 1 ano. Qual é o maior problema de os ter em ações?', opcoes: [
    { texto: 'As ações rendem sempre menos do que os depósitos', porque: 'Podem render mais ou menos. O problema é não saberes qual, na data em que precisas.' },
    { texto: 'Podem estar em queda precisamente quando precisas do dinheiro', certa: true, porque: 'Com pouco tempo, podes não conseguir esperar por uma recuperação, que também não é certa.' },
    { texto: 'Não se podem vender antes de 1 ano', porque: 'Em geral podem vender-se num dia de bolsa. O que não sabes é a que preço.' }] },
  { id: 'liquidez', aula: '1-14', texto: 'Qual destes sítios serve melhor para dinheiro de que podes precisar amanhã?', opcoes: [
    { texto: 'Um depósito que não se pode levantar antes de 2 anos', porque: 'Pode render mais, mas amanhã não o consegues usar.' },
    { texto: 'Uma casa', porque: 'Pode valer muito, mas demora meses a transformar em dinheiro.' },
    { texto: 'Uma conta que se pode levantar em qualquer altura', certa: true, porque: 'Liquidez é isso: ter o dinheiro disponível sem perder valor.' }] },
];
