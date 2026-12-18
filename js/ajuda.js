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
  'assistente-transporte': {
    titulo: 'Transporte',
    texto: 'Escolha como você costuma ir para a obra.\n' +
      'O app não pede um valor fixo por mês: em cada orçamento ele pergunta a distância da obra e calcula o gasto de ida e volta. Obra longe sai mais cara, obra perto não.'
  },
  'assistente-veiculo': {
    titulo: 'Gasto com o transporte',
    texto: 'Coloque o preço do litro da gasolina, que você vê no posto.\n' +
      'Quilômetros por litro é quanto o carro ou a moto anda com um litro. Se não souber, deixe o número que já está.\n' +
      'De ônibus: quanto gasta de passagem num dia, ida e volta.'
  },
  'assistente-custos': {
    titulo: 'Gastos do mês',
    texto: 'São os gastos que você tem todo mês, trabalhando ou não.\n' +
      'O DAS é o boleto mensal do MEI. O app já calcula o valor sozinho.\n' +
      'Ferramentas e EPI o app também calcula sozinho, com uma lista de ferramentas comuns de pedreiro. Você não precisa saber esse valor.\n' +
      'Outros gastos é opcional: deixe em branco se não tiver.'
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
      'Ferramentas e EPI: o app pega uma lista de ferramentas comuns e divide o preço de cada uma pelos meses que ela dura.\n' +
      'O app soma os gastos do mês e divide pelos dias de trabalho. Assim você sabe quanto cada dia precisa render a mais para pagar esses gastos.\n' +
      'O transporte não entra aqui: ele é calculado em cada orçamento, pela distância da obra.'
  },
  ferramentas: {
    titulo: 'Ferramentas e EPI',
    texto: 'EPI é o equipamento de proteção: botina, luva, óculos, máscara.\n' +
      'Toda ferramenta gasta ou quebra um dia. O app divide o preço de cada uma pelos meses que ela dura. Exemplo: uma botina de 120 reais que dura 6 meses custa 20 reais por mês.\n' +
      'Toque no nome para marcar ou desmarcar. Os preços são aproximados; se souber o preço certo, toque em Mudar preço.'
  },
  transporte: {
    titulo: 'Transporte até a obra',
    texto: 'Escolha como você vai para a obra.\n' +
      'Em cada orçamento o app pergunta quantos quilômetros a obra fica da sua casa e calcula o gasto de ida e volta em todos os dias de serviço.\n' +
      'Quilômetros por litro é quanto o carro ou a moto anda com um litro de gasolina.'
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
