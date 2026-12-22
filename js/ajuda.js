// ajuda.js — textos do botão "?" de cada tela, em português simples.
// Cada tela chama montarTela({ ajuda: 'chave' }). Chave que não existe aqui mostra 'geral'.

const AJUDA = {
  geral: {
    titulo: 'Como usar',
    texto: 'O menu de baixo leva às partes do app: Início, Orçamentos, Dinheiro (Recebidos e Finanças) e Impostos. Dá para trocar a qualquer hora.\n' +
      'O botão "+" no meio do menu lança qualquer coisa de qualquer tela: orçamento novo, dinheiro que recebeu, gasto ou dia do parceiro.\n' +
      'A seta ← no alto volta para a tela anterior. A engrenagem ⚙ abre Meus dados e preços e o Backup.\n' +
      'Quando uma tela tem um botão laranja fixo embaixo (Próximo, Salvar), é ele que segue.'
  },
  inicio: {
    titulo: 'Tela inicial',
    texto: 'O painel mostra o mês: quanto recebeu, quanto falta receber e o seu dinheiro. Os três botões logo abaixo lançam o que é de todo dia. Toque em qualquer número para ver o detalhe.\n' +
      '"Posso gastar hoje" é quanto dá para gastar no dia a dia sem faltar para as contas.\n' +
      'A barra é o limite do MEI no ano: o quanto você ainda pode faturar sem sair do MEI.\n' +
      '"Hoje" mostra a obra e os compromissos do dia.\n' +
      '"Precisa de atenção" junta tudo o que vence ou está atrasado: DAS, relatório, notas, contas da casa, datas de obra e backup.'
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
    texto: 'Aqui você muda os seus dados, os preços e os gastos do mês. Tudo é salvo sozinho, na hora.\n' +
      'No fim da tela, em Cor da tela, dá para deixar o app claro, escuro ou igual ao celular.'
  },
  perfil: {
    titulo: 'Meus dados',
    texto: 'Esses dados aparecem no orçamento que vai para o cliente.\n' +
      'CPF e chave Pix são opcionais. Com a chave Pix, o app faz o QR Code com o valor já preenchido. Embaixo do campo aparece o que o app entendeu: confira se está certo.\n' +
      'A logo é uma foto ou desenho que aparece no alto do orçamento.'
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
      'Se perder o celular sem ter feito cópia (backup), perde tudo. Faça a cópia em Meus dados e preços → Backup, uma vez por semana.\n' +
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
      'O telefone serve para mandar o orçamento e a cobrança pelo WhatsApp.\n' +
      'Nota fiscal: cliente pessoa física só precisa se pedir. Se ele pediu, marque "Este cliente quer nota fiscal" e coloque o CPF.'
  },
  'orc-obra': {
    titulo: 'Obra e transporte',
    texto: 'Diga mais ou menos quantos quilômetros a obra fica da sua casa (só a ida). Se não souber, escolha Perto, Médio ou Longe.\n' +
      'O app calcula o gasto de ida e volta em todos os dias de serviço.\n' +
      'Somar sem mostrar: o gasto entra no preço de cada etapa. Mostrar à parte: aparece "Deslocamento" no PDF. Não cobrar: sai do seu bolso.'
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
      'O PDF mostra as etapas e o valor de cada uma. Se o parceiro trabalha junto, o PDF avisa que o pagamento é em Pix separados (um para você, outro direto para ele), sem mostrar quanto é de cada um.\n' +
      'Entrada, material e validade são opcionais: toque em "Mudar" se precisar.'
  },
  'etapa-editar': {
    titulo: 'Etapa',
    texto: 'Tudo da etapa numa tela só: o nome, os serviços, quem trabalha e quanto cada um recebe.\n' +
      'Serviços: por m² (piso, reboco), por dia ou preço fechado. Em cada um, diga mais ou menos quantos dias leva. A etapa soma os dias.\n' +
      'Quem trabalha: só você; você e o parceiro juntos; ou o parceiro com um ajudante, enquanto você vai para outra obra.\n' +
      'O cliente paga a parte do parceiro direto para ele (dias × diária dele). O resto é seu. Toque em "❓ Como é a conta" para ver o passo a passo.'
  },
  'etapa-item': {
    titulo: 'Serviço',
    texto: 'Para medir a área, toque em Calcular a área. No piso, meça a largura e o comprimento de cada cômodo. Na parede, o comprimento e a altura.\n' +
      'Portas e janelas podem ser descontadas.\n' +
      'No preço fechado, o app mostra quantas diárias suas aquele valor paga.\n' +
      'Os dias: quanto tempo esse serviço leva, mais ou menos. Se deixar em 0, o app calcula pela sua diária.'
  },
  orcamentos: {
    titulo: 'Orçamentos',
    texto: 'No alto: quanto tem em obra, quanto está esperando resposta e quantos orçamentos os clientes aprovam.\n' +
      'Rascunho abre no resumo, onde dá para mudar qualquer parte direto.\n' +
      'Toque em um orçamento para ver, mudar, mandar de novo ou cobrar uma etapa.\n' +
      'A Agenda mostra qual obra é em cada dia. Clientes mostra quanto cada um já pagou e quanto falta. "Quanto rende cada obra" compara o que sobra por dia.'
  },
  clientes: {
    titulo: 'Clientes',
    texto: 'Todos os clientes do app. Quem tem alguma coisa para pagar aparece primeiro, com o valor.\n' +
      'Toque no nome para ver as obras, o que ele já pagou, ligar, mandar WhatsApp ou abrir o mapa.\n' +
      'O cliente também entra aqui sozinho quando você faz um orçamento para ele.'
  },
  cliente: {
    titulo: 'Cliente',
    texto: 'Já pagou: tudo o que você marcou como recebido dele. Falta pagar: o que já foi cobrado e ainda não caiu, mais a entrada combinada.\n' +
      'Ligar, WhatsApp e Mapa usam o telefone e o endereço dele. Para mudar, abra "Dados do cliente".\n' +
      'Toque num pagamento para mandar o recibo em PDF.\n' +
      'Só dá para apagar um cliente que não tem orçamento.'
  },
  extra: {
    titulo: 'Serviço a mais',
    texto: 'O cliente pediu uma coisa que não estava no orçamento? Escreva o que é, o valor e os dias a mais, e mande para ele aprovar.\n' +
      'A mensagem mostra o total novo da obra. Quando ele responder SIM, toque em Aprovou.\n' +
      'O serviço pode entrar numa etapa que está aberta (o cliente paga junto com ela) ou numa etapa nova, cobrada separado.\n' +
      'Na cobrança, ele aparece escrito como serviço extra. A entrada que o cliente já deu continua valendo do mesmo jeito.\n' +
      'Enquanto a etapa não foi cobrada, dá para tirar da obra.'
  },
  fotos: {
    titulo: 'Fotos da obra',
    texto: 'Escolha se a foto é de antes, durante ou depois e toque em Tirar foto. As que já estão no celular entram por Escolher da galeria, várias de uma vez.\n' +
      'Toque numa foto para ver grande, mandar, salvar no celular, mudar de lugar ou apagar.\n' +
      'Com uma de antes e uma de depois, o app monta uma imagem só com as duas e o seu nome e telefone.\n' +
      'A foto tirada por aqui fica só no app. Se a câmera fechar o app antes de guardar, tire com a câmera do celular e escolha da galeria.\n' +
      'As fotos não vão no backup normal. Em Backup tem a cópia só delas.'
  },
  agenda: {
    titulo: 'Agenda',
    texto: 'Você só marca o dia em que a obra começa. O app põe as etapas nos dias certos, pulando domingo, feriado e sábado.\n' +
      'Choveu ou faltou material? Toque em "Hoje não deu para trabalhar": todas as datas andam um dia. Marcou errado? Toque em "Trabalhei hoje, sim" ou no dia do calendário.\n' +
      'Cada obra tem uma letra e uma cor. Letra só com o contorno: quem está lá é o parceiro. Dia com borda vermelha: dois serviços no mesmo dia.\n' +
      '"Semana livre" é o primeiro dia com 5 dias de trabalho seguidos sem obra. Serve para responder o cliente na hora.\n' +
      'Quando a etapa termina, cobre a etapa: a agenda usa esse dia como fim dela.'
  },
  lucro: {
    titulo: 'Quanto rende',
    texto: 'Mostra quanto sobra para você por dia em cada obra: a mão de obra, menos o parceiro, o ajudante, o transporte, os gastos lançados na obra e a parte do DAS e das ferramentas.\n' +
      'O risco tracejado é a sua diária. Barra depois do risco: a obra paga mais que a diária.\n' +
      'Para a conta ficar certa, lance o que gastar na obra em "Lançar". Sem lançamento, o app usa o que estava previsto.\n' +
      'Obra terminada: confira quantos dias você trabalhou de verdade.'
  },
  material: {
    titulo: 'Calcular material',
    texto: 'Escolha o serviço e coloque a área: o app diz quantos blocos, sacos de cimento, areia, argamassa e rejunte comprar.\n' +
      'As quantidades já têm a perda normal e são arredondadas para o que a loja vende (saco inteiro, meio metro de areia).\n' +
      'É uma estimativa: traço e grossura mudam de obra para obra. Para piso e argamassa, confira também a embalagem.\n' +
      'Aberta de um orçamento, ela puxa as áreas dele e põe tudo na lista de material do cliente.'
  },
  'orc-ver': {
    titulo: 'Orçamento',
    texto: 'Quando o cliente responder, toque em Cliente aprovou ou Cliente não quis.\n' +
      'Aprovou? Marque o dia em que a obra começa: ela entra na agenda.\n' +
      'Com a obra andando: marque os dias do parceiro e, quando a etapa terminar, toque em Etapa terminou: cobrar.\n' +
      '"Quanto deve render" mostra o que sobra para você por dia nesta obra.'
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
      'O código Pix vai sozinho em outra mensagem: o cliente copia, cola no app do banco e o valor já aparece. Se ele está perto de você, é só apontar a câmera do banco para o QR Code.\n' +
      'O app não fica sabendo do pagamento: quando o dinheiro cair no banco, marque Recebi na aba Dinheiro.\n' +
      'Cada um emite a sua própria nota fiscal. Se errou, toque em Destravar para corrigir.'
  },
  recebimentos: {
    titulo: 'Dinheiro recebido',
    texto: 'Em A receber ficam as etapas cobradas. Quando o dinheiro cair, toque em Recebi. Para cobrar, toque em Cobrar com Pix: aparece o QR Code com o valor. Se o cliente pagou só uma parte, escolha Recebi só uma parte: o resto continua a receber.\n' +
      'Só o que você marcou como recebido conta no limite do MEI.\n' +
      'O gráfico mostra quanto entrou em cada mês do ano. Toque num mês para ver o valor.\n' +
      'Fez um servicinho sem orçamento? Toque em Recebi de um serviço sem orçamento.\n' +
      'Toque num recebimento para mudar o dia, o cliente ou marcar a nota fiscal.\n' +
      'Se você trabalhou na obra de outra pessoa, ela manda um arquivo de recibo pelo WhatsApp. Toque em Receber recibo do parceiro e escolha o arquivo.'
  },
  recebimento: {
    titulo: 'Recebimento',
    texto: 'Aqui você confere o dinheiro que entrou: o que foi feito, o valor, o dia, como recebeu e o cliente.\n' +
      'Nota fiscal: cliente pessoa física só precisa se pedir. Se pediu, toque em "Pediu nota"; depois de emitir, marque "Sim, já emiti" e coloque o número.\n' +
      '"Mandar recibo" faz um PDF dizendo que o cliente pagou. O recibo não substitui a nota fiscal.\n' +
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
    texto: 'Aqui ficam só os recebimentos em que o cliente pediu nota (pessoa física só precisa se pedir; empresa, sempre).\n' +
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
      'Faça uma vez por semana. O app avisa na tela inicial quando passar de 7 dias.\n' +
      'As fotos das obras pesam e têm uma cópia separada, no fim desta tela. Trazer as fotos de volta não apaga nada.'
  },
  financas: {
    titulo: 'Finanças',
    texto: 'Aqui você controla o dinheiro em duas contas: a da empresa (PJ, o seu MEI) e a sua (PF).\n' +
      'O cliente paga na PJ (entra sozinho, pelo que você marca em Recebidos). Da PJ você passa um salário fixo para a PF. Da PF saem as contas da casa.\n' +
      'Plano do mês: salário − contas essenciais − parcelas das dívidas = o que sobra. Se faltar, o app avisa o que fazer.\n' +
      'Contas do mês: toque na conta quando pagar.\n' +
      'Para onde foi o dinheiro: os gastos do mês por tipo, do maior para o menor. Toque num deles para ver a lista.'
  },
  gastar: {
    titulo: 'Posso gastar hoje',
    texto: 'É quanto dá para gastar no dia a dia (mercado, lanche, lazer) sem faltar para as contas.\n' +
      'Você diz quanto tem agora. O app tira as contas, as parcelas e o DAS que vencem até a véspera do seu salário e divide o que sobra pelos dias.\n' +
      'O que você lança em "Gastei" desconta sozinho. Se gastar menos hoje, amanhã dá para gastar mais.\n' +
      'O número só é certo se o "Você tem" estiver certo. De vez em quando, confira no app do banco e toque em "Corrigir".'
  },
  reserva: {
    titulo: 'Dinheiro guardado',
    texto: 'Aqui você anota o que separou: a reserva para os meses com pouco serviço e o dinheiro do DAS.\n' +
      'Quando você marca "Recebi", o app sugere quanto separar. É melhor guardar um pouco sempre, assim que o dinheiro entra, do que esperar sobrar.\n' +
      'O app não mexe no seu dinheiro: passe o valor no banco para uma conta ou caixinha separada.\n' +
      'Ao marcar o DAS como pago, o que estava separado para ele sai daqui sozinho.'
  },
  movimento: {
    titulo: 'Lançar',
    texto: 'Gasto: dinheiro que saiu (mercado, luz, combustível da obra…). Escolha com o quê e de qual conta saiu.\n' +
      'Se o gasto é da obra (combustível, ajudante, material), diga de qual: o app mostra quanto ela rendeu de verdade.\n' +
      'Entrada: dinheiro que entrou que não é de cliente (bico, benefício, ajuda).\n' +
      'PJ → PF: quando você passa dinheiro da conta da empresa para a sua.'
  },
  retirada: {
    titulo: 'Meu salário',
    texto: 'É quanto você passa todo mês da conta da empresa para a sua. O app sugere pela média do que você recebeu, tirando o DAS, os gastos da obra e uma reserva para os meses fracos.\n' +
      'Fixo e no mesmo dia: assim as contas da casa ficam previsíveis.'
  },
  contas: {
    titulo: 'Contas fixas',
    texto: 'Contas que vêm todo mês: aluguel, luz, água, internet, escola. Coloque uma vez com o dia do vencimento.\n' +
      'Essencial é o que não dá para ficar sem. No aperto, corte primeiro as que não são essenciais.'
  },
  dividas: {
    titulo: 'Dívidas',
    texto: 'Coloque tudo o que deve, com o saldo de hoje, a parcela e os juros por mês.\n' +
      'Mais cara primeiro: paga menos juros no total. Menor primeiro: acaba uma mais rápido e dá ânimo. Nos dois, pague a parcela de todas e ponha o que sobrar na primeira da lista.\n' +
      'Em "Quando você fica livre", coloque quanto a mais dá para pagar por mês. O gráfico compara: a linha cinza é só com as parcelas; a laranja, com o valor a mais. Passe o dedo nele para ver cada mês.'
  },
  impostos: {
    titulo: 'Impostos',
    texto: 'Resumo dos impostos do MEI: o DAS do mês, o limite do ano, as notas para emitir e a estimativa do imposto de renda.\n' +
      'Em "Para fazer" aparece o que vence logo ou já venceu. Os guias explicam cada coisa.'
  },
  ir: {
    titulo: 'Imposto de renda',
    texto: 'O app pega o que você recebeu no ano e os gastos lançados na conta PJ, calcula o lucro, a parte isenta (32% para serviço) e a parte tributável.\n' +
      'Diz se você precisa declarar e se deve pagar. É uma estimativa: para casos com outros rendimentos, confirme com um contador.'
  },
  'virar-me': {
    titulo: 'Passou do limite do MEI',
    texto: 'Se passar do limite do ano em até 20%, você continua MEI até dezembro, paga um DAS a mais sobre o que passou e vira microempresa (ME) em janeiro.\n' +
      'Se passar mais de 20%, perde o MEI desde o começo do ano e paga como ME o ano todo.\n' +
      'A tela mostra quanto pagaria como ME (DAS da obra + INSS do pró-labore + contador), compara com MEI e autônomo, e tem o passo a passo e os documentos. Marque o que já fez.'
  },
  autonomo: {
    titulo: 'Impostos sem MEI',
    texto: 'Sem MEI, quem trabalha por conta própria paga: INSS (11% do salário mínimo ou 20% do que ganhou), carnê-leão (o imposto de renda de cada mês, que fica zero até uns R$ 5 mil no mês) e o ISS da prefeitura.\n' +
      'O app pega o que você lançou em Recebimentos, faz a conta de cada mês e compara com quanto pagaria com o MEI (só o DAS fixo).\n' +
      'Ajuste o plano do INSS e o ISS da sua cidade em "Como você paga". Tudo é estimativa: confirme com a prefeitura e o Sebrae.'
  },
  aprender: {
    titulo: 'Guias',
    texto: 'Textos curtos sobre o caminho do dinheiro (cliente → PJ → PF), receber, pagar contas, organizar com dívidas, impostos do MEI, imposto de renda e como pagar menos imposto do jeito certo.'
  },
  'em-breve': {
    titulo: 'Em breve',
    texto: 'Esta parte do app ainda está sendo feita e chega numa próxima atualização.'
  }
};

export function textoAjuda(chave) {
  return AJUDA[chave] || AJUDA.geral;
}
