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
      'Se perder o celular sem ter feito cópia (backup), perde tudo. A cópia de segurança chega numa próxima atualização do app.\n' +
      'O exemplo coloca dados de mentira para você ver o app funcionando. Tire o exemplo antes de usar de verdade.'
  },
  parceiro: {
    titulo: 'Meu parceiro',
    texto: 'Parceiro é quem trabalha com você em algumas obras, por diária (por exemplo, o seu irmão).\n' +
      'Ele também precisa ter MEI. Coloque o nome, o CNPJ, a chave Pix e quanto ele cobra por dia.\n' +
      'O cliente paga a parte dele direto no Pix dele. Assim cada um emite a sua nota e o dinheiro dele não conta no seu limite do MEI.'
  },
  'orc-cliente': {
    titulo: 'Cliente',
    texto: 'Escolha para quem é o orçamento, ou toque em Cliente novo.\n' +
      'O telefone serve para mandar o orçamento e a cobrança pelo WhatsApp. O CPF só é preciso para a nota fiscal.'
  },
  'orc-distancia': {
    titulo: 'Distância da obra',
    texto: 'Diga mais ou menos quantos quilômetros a obra fica da sua casa, só a ida.\n' +
      'O app calcula o gasto de ida e volta em todos os dias de serviço. Se não souber, escolha Perto, Médio ou Longe.'
  },
  'orc-deslocamento': {
    titulo: 'Gasto de transporte',
    texto: 'Somar no preço: o gasto de ida e volta entra no valor de cada etapa e o cliente não vê separado.\n' +
      'Mostrar separado: aparece uma linha "Deslocamento" no orçamento.\n' +
      'Não cobrar: o gasto sai do seu bolso.'
  },
  'orc-etapas': {
    titulo: 'Etapas da obra',
    texto: 'Divida a obra em partes, por exemplo: Fundação, Alvenaria, Reboco.\n' +
      'O cliente paga no fim de cada etapa. Assim você não espera a obra inteira acabar para receber.\n' +
      'Uma obra pequena pode ter uma etapa só.'
  },
  'orc-entrada': {
    titulo: 'Entrada',
    texto: 'Entrada é um dinheiro que o cliente paga antes de começar.\n' +
      'Ela é descontada aos poucos de cada etapa, de forma proporcional. Quem recebe a entrada é você.'
  },
  'orc-material': {
    titulo: 'Material',
    texto: 'Coloque o material que o cliente vai comprar. Vai no orçamento como lista de compras, sem preço.\n' +
      'Se o cliente já tem o material, só toque em Próximo.'
  },
  'orc-finalizar': {
    titulo: 'Validade e observações',
    texto: 'Validade é por quantos dias o preço vale. Depois disso você pode mudar o preço.\n' +
      'Nas observações escreva combinados, como "água e luz por conta do cliente".'
  },
  'orc-resumo': {
    titulo: 'Resumo do orçamento',
    texto: 'Confira os valores e toque em Enviar PDF pelo WhatsApp. Escolha o WhatsApp e o contato do cliente.\n' +
      'O PDF mostra só as etapas e o valor de cada uma. A parte do parceiro não aparece.'
  },
  'etapa-nome': {
    titulo: 'Nome da etapa',
    texto: 'Escreva um nome curto que o cliente entenda, por exemplo "Reboco da garagem".'
  },
  'etapa-itens': {
    titulo: 'Serviços da etapa',
    texto: 'Por metro quadrado: para piso, reboco, contrapiso. O app ajuda a medir.\n' +
      'Por dia: quando cobra pelas diárias.\n' +
      'Preço fechado: um valor só para o serviço todo (empreitada).\n' +
      'Pode misturar os três na mesma etapa.'
  },
  'etapa-item': {
    titulo: 'Serviço',
    texto: 'Para medir a área, toque em Calcular a área. No piso, meça a largura e o comprimento de cada cômodo. Na parede, o comprimento e a altura.\n' +
      'Portas e janelas podem ser descontadas.\n' +
      'No preço fechado, o app mostra quantas diárias suas aquele valor paga.'
  },
  'etapa-dias': {
    titulo: 'Dias da etapa',
    texto: 'Quantos dias você acha que vai levar. Não precisa ser exato.\n' +
      'O app usa isso para calcular o transporte e para ver se o preço paga a sua diária.'
  },
  'etapa-parceiro': {
    titulo: 'Parceiro na etapa',
    texto: 'Se o parceiro vai trabalhar nesta etapa, escolha ele e diga mais ou menos quantos dias.\n' +
      'Os dias de verdade você marca no calendário durante a obra. No fim, o app divide: a parte dele é os dias vezes a diária dele, o resto é seu.'
  },
  'etapa-resumo': {
    titulo: 'Resumo da etapa',
    texto: 'Em cima está o valor que o cliente vai ver.\n' +
      'Embaixo está a conta só sua: tirando o parceiro e o transporte, quanto sobra por dia para você. Se ficar vermelho, o preço está baixo.'
  },
  orcamentos: {
    titulo: 'Meus orçamentos',
    texto: 'Aqui ficam todos os orçamentos, separados em: em andamento, esperando o cliente e terminados.\n' +
      'Toque em um orçamento para ver, mudar, mandar de novo ou cobrar uma etapa.'
  },
  'orc-ver': {
    titulo: 'Orçamento',
    texto: 'Quando o cliente responder, toque em Cliente aprovou ou Cliente não quis.\n' +
      'Com a obra andando: marque os dias do parceiro e, quando a etapa terminar, toque em Etapa terminou: cobrar.'
  },
  dias: {
    titulo: 'Dias do parceiro',
    texto: 'Toque nos dias em que o parceiro trabalhou nesta etapa. Toque de novo para desmarcar.\n' +
      'O botão grande marca o dia de hoje. Dá para ver os meses anteriores nas setas.\n' +
      'No fim da etapa, a parte dele é os dias marcados vezes a diária dele.'
  },
  cobrar: {
    titulo: 'Cobrar etapa',
    texto: 'O app mostra quanto o cliente paga para você e quanto paga direto para o parceiro.\n' +
      'Confira os dias e toque em Confirmar cobrança. Depois mande a mensagem ou o PDF para o cliente pelo WhatsApp e o recibo para o parceiro.\n' +
      'Cada um emite a sua própria nota fiscal. Se errou, toque em Destravar para corrigir.'
  },
  recebimentos: {
    titulo: 'Dinheiro recebido',
    texto: 'Em A receber ficam as etapas cobradas. Quando o dinheiro cair, toque em Recebi este dinheiro. Se o cliente pagou só uma parte, escolha Recebi só uma parte: o resto continua a receber.\n' +
      'Só o que você marcou como recebido conta no limite do MEI.\n' +
      'Fez um servicinho sem orçamento? Toque em Recebi de um serviço sem orçamento.\n' +
      'Toque num recebimento para mudar o dia, o cliente ou marcar a nota fiscal.\n' +
      'Se você trabalhou na obra de outra pessoa, ela manda um arquivo de recibo pelo WhatsApp. Toque em Receber recibo do parceiro e escolha o arquivo.'
  },
  recebimento: {
    titulo: 'Recebimento',
    texto: 'Aqui você confere o dinheiro que entrou: o que foi feito, o valor, o dia, como recebeu e o cliente.\n' +
      'Se já emitiu a nota fiscal, toque em Sim, já emiti e coloque o número. Isso separa o relatório do mês entre com nota e sem nota.\n' +
      'O valor de uma etapa cobrada não muda aqui: para corrigir, use Desfazer e destrave a etapa.'
  },
  relatorio: {
    titulo: 'Relatório do mês',
    texto: 'Todo MEI tem que guardar, todo mês, um relatório com quanto recebeu. É obrigação da lei.\n' +
      'O app faz a conta sozinho com o dinheiro que você marcou como recebido, separando com nota e sem nota.\n' +
      'No começo de cada mês, abra o mês anterior, toque em Mandar o relatório e guarde o PDF (ou imprima e assine). Não precisa mandar para o governo.'
  },
  obrigacoes: {
    titulo: 'Obrigações do mês',
    texto: 'Aqui ficam as coisas que todo MEI tem que fazer.\n' +
      'Todo mês, até o dia 20: pagar o DAS (o boleto do MEI) e guardar o relatório do mês anterior.\n' +
      'Todo ano, até 31 de maio: mandar a declaração anual (DASN) com quanto recebeu no ano anterior. O app já soma para você.\n' +
      'E emitir a nota fiscal de cada dinheiro recebido.\n' +
      'Quando fizer, marque aqui. Vermelho é atrasado; amarelo está chegando.'
  },
  notas: {
    titulo: 'Notas para emitir',
    texto: 'Cada dinheiro que você recebe pede uma nota fiscal de serviço.\n' +
      'O app não emite a nota. Ele mostra o passo a passo do site do governo e deixa tudo pronto para copiar e colar.'
  },
  nota: {
    titulo: 'Emitir a nota',
    texto: 'Abra o site, siga os passos e, em cada campo, toque em Copiar aqui no app e depois cole no site (aperte em cima do campo e escolha Colar).\n' +
      'No fim, coloque o número da nota e toque em Já emiti a nota.'
  },
  das: {
    titulo: 'Pagar o DAS',
    texto: 'O DAS é o boleto do MEI. Vence todo dia 20 e é o valor do mês anterior.\n' +
      'Copie o CNPJ, cole no site do PGMEI, gere o boleto do mês e pague pelo Pix ou pelo código de barras no app do banco.\n' +
      'Depois marque Já paguei.'
  },
  dasn: {
    titulo: 'Declaração anual',
    texto: 'Uma vez por ano, até 31 de maio, o MEI declara quanto recebeu no ano anterior.\n' +
      'O app já somou todo o dinheiro que você marcou como recebido. Copie o valor e cole no site.'
  },
  backup: {
    titulo: 'Backup',
    texto: 'Backup é uma cópia de segurança de tudo do app.\n' +
      'Toque em Fazer backup agora e mande o arquivo para você mesmo no WhatsApp, ou salve no Google Drive.\n' +
      'Se trocar de celular: instale o app no novo, baixe o arquivo Backup_Coelho do WhatsApp ou do Drive e toque em Escolher o arquivo do backup.\n' +
      'Faça uma vez por semana. O app avisa na tela inicial quando passar de 7 dias.'
  },
  'em-breve': {
    titulo: 'Em breve',
    texto: 'Esta parte do app ainda está sendo feita e chega numa próxima atualização.'
  }
};

export function textoAjuda(chave) {
  return AJUDA[chave] || AJUDA.geral;
}
