// ajuda.js — textos do botão "?" de cada tela, em português simples.
// Cada tela chama montarTela({ ajuda: 'chave' }). Chave que não existe aqui mostra 'geral'.

const AJUDA = {
  geral: {
    titulo: 'Como usar',
    texto: 'Toque nos botões grandes para escolher o que fazer.\n' +
      'O botão Voltar fica sempre embaixo, à esquerda. O botão para seguir fica embaixo, à direita.\n' +
      'O botão Ouvir, lá em cima, lê a tela em voz alta.'
  },
  inicio: {
    titulo: 'Tela inicial',
    texto: 'Aqui você vê quanto já recebeu no ano e o limite do MEI.\n' +
      'MEI é o seu CNPJ de microempreendedor. Ele tem um limite de quanto pode receber por ano. Se passar do limite, você paga mais imposto.\n' +
      'Os quatro botões grandes levam para os orçamentos, o dinheiro recebido e as obrigações do mês.'
  },
  'assistente-nome': {
    titulo: 'Seu nome',
    texto: 'Escreva o seu nome do jeito que quer que apareça no orçamento que vai para o cliente.'
  },
  'assistente-mei': {
    titulo: 'O que é MEI',
    texto: 'MEI é o microempreendedor individual: um CNPJ simples para quem trabalha por conta própria.\n' +
      'Com ele você paga um boleto fixo por mês (o DAS), tem aposentadoria pelo INSS e pode dar nota fiscal.'
  },
  'assistente-abrir-mei': {
    titulo: 'Abrir ou reabrir o MEI',
    texto: 'É de graça e feito pelo site do governo, com a sua conta gov.br.\n' +
      'Cuidado com sites que cobram para abrir MEI: o certo é o Portal do Empreendedor, do governo.\n' +
      'Se você já teve MEI antes, veja se ficaram boletos atrasados. A dívida antiga não some: ela passa para o seu CPF. Dá para parcelar.'
  },
  'assistente-cnpj': {
    titulo: 'CNPJ',
    texto: 'CNPJ é o número da sua empresa MEI. Ele está no Certificado do MEI (CCMEI), que você recebe quando abre o MEI.\n' +
      'Tem 14 números. Os CNPJ novos podem ter letras também.'
  },
  'assistente-abertura': {
    titulo: 'Data de abertura',
    texto: 'É o dia em que o MEI foi aberto. Está no Certificado do MEI (CCMEI).\n' +
      'O app usa essa data para calcular o seu limite do ano: quem abre no meio do ano tem um limite menor naquele ano.'
  },
  'assistente-telefone': {
    titulo: 'Telefone',
    texto: 'O número que o cliente usa para falar com você. Ele aparece no orçamento.'
  },
  'assistente-cidade': {
    titulo: 'Cidade',
    texto: 'A cidade onde você trabalha. Aparece no orçamento.'
  },
  'assistente-diaria': {
    titulo: 'Diária',
    texto: 'Diária é quanto você cobra por um dia inteiro de trabalho.\n' +
      'Os números entram da direita para a esquerda, como numa calculadora: para R$ 250,00 digite 2, 5, 0, 0, 0.'
  },
  'assistente-dias': {
    titulo: 'Dias por mês',
    texto: 'Quantos dias você trabalha num mês normal, mais ou menos. O app usa isso para dividir os seus gastos fixos pelos dias de trabalho.'
  },
  'assistente-servicos': {
    titulo: 'Preço por metro quadrado',
    texto: 'Metro quadrado (m²) é a medida da área: largura vezes comprimento.\n' +
      'Coloque quanto você cobra por metro quadrado de cada serviço. Pode deixar em branco o que não faz e preencher depois.'
  },
  'assistente-custos': {
    titulo: 'Gastos do mês',
    texto: 'São os gastos que você tem todo mês, trabalhando ou não.\n' +
      'O DAS é o boleto mensal do MEI. O app já calcula o valor sozinho.\n' +
      'Coloque também quanto gasta de transporte (gasolina, ônibus), ferramentas que gastam ou quebram, e outros gastos.'
  },
  'assistente-pronto': {
    titulo: 'Pronto',
    texto: 'O app já sabe os seus preços. Tudo pode ser mudado depois, no botão Meus dados e preços.'
  },
  configuracoes: {
    titulo: 'Meus dados e preços',
    texto: 'Aqui você muda os seus dados, os preços e os gastos do mês. Tudo é salvo sozinho, na hora.'
  },
  perfil: {
    titulo: 'Meus dados',
    texto: 'Esses dados aparecem no orçamento que vai para o cliente.\n' +
      'CPF e chave Pix são opcionais. A logo é uma foto ou desenho que aparece no alto do orçamento.'
  },
  precos: {
    titulo: 'Meus preços',
    texto: 'Diária é quanto você cobra por um dia. Metro quadrado (m²) é largura vezes comprimento.\n' +
      'Os valores entram da direita para a esquerda, como numa calculadora.'
  },
  custos: {
    titulo: 'Gastos do mês',
    texto: 'DAS é o boleto mensal do MEI, que vence no dia 20.\n' +
      'O app soma os seus gastos do mês e divide pelos dias de trabalho. Assim você sabe quanto cada dia precisa render a mais para pagar esses gastos.'
  },
  dados: {
    titulo: 'Onde ficam os seus dados',
    texto: 'Tudo o que você coloca no app fica só neste celular. Não vai para a internet.\n' +
      'Se perder o celular sem ter feito cópia (backup), perde tudo. A cópia de segurança chega numa próxima atualização do app.'
  },
  'em-breve': {
    titulo: 'Em breve',
    texto: 'Esta parte do app ainda está sendo feita e chega numa próxima atualização.'
  }
};

export function textoAjuda(chave) {
  return AJUDA[chave] || AJUDA.geral;
}
