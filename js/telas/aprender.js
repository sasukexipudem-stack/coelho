// aprender.js (tela) — guia financeiro (#/aprender e #/aprender/<tema>): caminho do dinheiro, receber, pagar,
// impostos do MEI, imposto de renda, como pagar menos imposto e como organizar as contas com dívidas.
// Texto geral, não é consultoria. Números do ano vêm de config-fiscal.js (regras()).
import { h, botao, montarTela, ir, itemLista, lista } from '../ui.js';
import { regras } from '../dados.js';
import { dasMensal } from '../calculos.js';
import { brl } from '../formato.js';

const p = (...t) => h('p', {}, ...t);
const li = (...t) => h('li', {}, ...t);
const ul = (...itens) => h('ul', {}, ...itens);
const ol = (...itens) => h('ol', {}, ...itens);
const h3 = (t) => h('h3', {}, t);
const b = (t) => h('strong', {}, t);
const dica = (classe, ...t) => h('div', { class: 'aviso ' + classe }, p(...t));
const ligar = (ico, texto, rota) => botao(ico, texto, () => ir(rota), 'btn-pequeno');

function fluxo() {
  const no = (t, s) => h('div', { class: 'no' }, h('strong', {}, t), s);
  const seta = () => h('span', { class: 'seta' }, '→');
  return h('div', { class: 'fluxo' }, no('👷 Cliente', 'paga o serviço'), seta(), no('🏢 Conta PJ', 'do seu MEI'), seta(), no('🏠 Conta PF', 'seu salário'), seta(), no('🧾 Contas', 'da casa'));
}

const TEMAS = {
  caminho: {
    ico: '🔀', titulo: 'O caminho do dinheiro: cliente → PJ → PF',
    sub: 'Separar a empresa de você',
    corpo: (r) => [
      fluxo(),
      p('Pense que existem duas pessoas: a ', b('empresa'), ' (o seu MEI, com CNPJ) e ', b('você'), ' (com CPF). Cada uma tem a sua conta no banco.'),
      h3('1. Abra a conta PJ (da empresa)'),
      ul(li('Quase todo banco digital abre conta de MEI de graça pelo celular. Precisa do CNPJ e do certificado do MEI (CCMEI), que baixa no Portal do Empreendedor.'),
        li('Cadastre o CNPJ como chave Pix dessa conta. É por ela que o cliente paga.'),
        li('Escolha conta sem mensalidade. Taxa todo mês come o lucro.')),
      h3('2. Todo dinheiro de cliente entra na PJ'),
      ul(li('Entrada, parcelas, etapas: tudo na conta da empresa. Assim fica fácil provar quanto você faturou (declaração anual e relatório).'),
        li('Lance no app em Recebidos. Ele soma o limite do MEI e monta o relatório.')),
      h3('3. A empresa paga as contas dela'),
      ul(li(`DAS (${brl(dasMensal(r))} por mês) — dá para pôr no débito automático da conta PJ.`),
        li('Gastos da obra: combustível para ir à obra, ferramenta, disco de corte, EPI. Peça nota no CNPJ: isso ajuda no imposto de renda.')),
      h3('4. Passe um salário fixo para você'),
      ul(li('Todo mês, no mesmo dia (ex.: dia 5), transfira um valor fixo da PJ para a sua conta. O app sugere quanto em Finanças → Meu salário.'),
        li('O que sobra fica na PJ: é a reserva para os meses fracos, chuva, férias, ferramenta que quebra.'),
        li('Esse dinheiro que você passa para você, no MEI, é lucro. Até o limite do lucro isento, não paga imposto de renda.')),
      h3('5. As contas da casa saem da PF'),
      ul(li('Aluguel, mercado, luz, água, escola, parcelas: tudo da sua conta pessoal.'),
        li('Não pague conta da casa direto com o dinheiro da empresa. Se precisar, faça uma transferência para você e lance como "Empresa → você".')),
      dica('info', 'Por que isso tudo? Porque misturando você não sabe se está ganhando ou perdendo, gasta o dinheiro do DAS sem perceber e complica o imposto de renda.'),
      h('div', { class: 'atalhos' }, ligar('💵', 'Calcular meu salário', 'retirada'), ligar('🐷', 'Guardar para os meses fracos', 'reserva'))
    ]
  },
  receber: {
    ico: '💰', titulo: 'Recebendo do cliente',
    sub: 'Entrada, etapas, nota e cobrança',
    corpo: () => [
      h3('Antes de começar a obra'),
      ul(li('Mande o orçamento pelo app (PDF) com as etapas e o valor de cada uma.'),
        li('Combine uma entrada (sinal). Ela cobre os primeiros dias e mostra que o cliente está comprometido.'),
        li('Deixe claro que o material o cliente compra direto na loja: o app já põe isso no PDF.')),
      h3('Durante a obra'),
      ul(li('Cobre por etapa terminada (alvenaria, reboco, piso…). Assim você não trabalha semanas sem receber.'),
        li('No app: Orçamentos → a obra → Cobrar etapa. Ele manda a mensagem com o valor e a chave Pix.'),
        li('Recebeu? Marque em Recebidos. Recebeu só uma parte? Marque "Recebi só uma parte": o resto fica como a receber.')),
      h3('Nota fiscal'),
      ul(li('Cliente pessoa física: a nota fiscal de serviço (NFS-e) só é obrigatória se ele pedir. Empresa (CNPJ): sempre. Quando pedirem, o app mostra o passo a passo com os dados prontos para copiar.'),
        li('Para o MEI, a nota não aumenta o imposto: o DAS é fixo.')),
      h3('Cliente atrasou?'),
      ol(li('Mande uma mensagem educada lembrando o valor e a data combinada.'),
        li('Ofereça dividir o que falta em 2 ou 3 vezes, com data marcada.'),
        li('Não comece a próxima etapa sem receber a anterior.'),
        li('Guarde o orçamento aprovado e as mensagens: servem de prova se precisar cobrar no Juizado Especial (até 20 salários mínimos não precisa de advogado).')),
      ligar('💰', 'Abrir Recebidos', 'recebimentos')
    ]
  },
  pagar: {
    ico: '🧾', titulo: 'Pagando as contas sem se enrolar',
    sub: 'Calendário, débito automático, comprovantes',
    corpo: () => [
      h3('Monte o calendário do mês'),
      ul(li('Coloque em Finanças → Contas fixas tudo o que vem todo mês, com o dia do vencimento.'),
        li('O app mostra todo mês o que já pagou e o que falta. Toque na conta quando pagar.')),
      h3('Combine os vencimentos com o seu salário'),
      ul(li('Se o seu salário cai dia 5, peça para mudar o vencimento das contas para depois do dia 5 (luz, água, cartão e escola costumam deixar escolher).'),
        li('DAS vence dia 20: deixe no débito automático da conta PJ.')),
      h3('Ordem quando não dá para pagar tudo'),
      ol(li('Moradia, água, luz e gás.'), li('Comida e remédio.'), li('Transporte para trabalhar e o DAS (sem eles você não trabalha nem tem INSS).'),
        li('Parcelas de dívidas — mas antes de atrasar, ligue e negocie.'), li('O resto.')),
      h3('Guarde os comprovantes'),
      ul(li('Tire print do Pix e do boleto pago. Guarde numa pasta do celular ou no Drive.'),
        li('Da empresa (DAS, notas de compra no CNPJ): guarde por 5 anos.')),
      dica('', 'Cartão de crédito não é dinheiro a mais: é o salário do mês que vem gasto antes. Use só o que já cabe no Plano do mês e pague a fatura inteira.'),
      ligar('🗓️', 'Minhas contas fixas', 'contas')
    ]
  },
  impostos: {
    ico: '🧾', titulo: 'Os impostos do MEI',
    sub: 'DAS, nota, relatório, declaração e limite',
    corpo: (r) => [
      p('O MEI é o jeito mais barato de ter empresa no Brasil. Você paga ', b('um boleto fixo por mês'), ', o DAS, e mais nada de imposto sobre o que fatura (dentro do limite).'),
      h3(`DAS — ${brl(dasMensal(r))} por mês`),
      ul(li(`INSS: ${Math.round(r.das.inss * 100)}% do salário mínimo. Conta para a aposentadoria por idade, auxílio-doença, salário-maternidade e pensão para a família.`),
        li('ISS (imposto da prefeitura): R$ 5,00 por ser serviço.'),
        li(`Vence todo dia ${r.das.vencimentoDia}, referente ao mês anterior. Paga mesmo nos meses sem trabalho.`),
        li('Atrasou? Tem multa (0,33% por dia, até 20%) e juros. Pior: o mês atrasado não conta para o INSS até ser pago.')),
      h3('Obrigações'),
      ul(li(b('Todo mês: '), 'pagar o DAS e guardar o relatório mensal de receitas (o app gera em PDF).'),
        li(b('Quando o cliente pedir (ou for empresa): '), 'nota fiscal de serviço (o app guia).'),
        li(b(`Até ${r.dasnPrazo} de todo ano: `), 'declaração anual (DASN-SIMEI) com quanto recebeu no ano anterior. O app soma.')),
      h3(`O limite: ${brl(r.tetoAnualMEI)} por ano`),
      ul(li('No ano em que abriu o MEI, o limite é proporcional aos meses.'),
        li(`Passou até ${Math.round(r.toleranciaExcesso * 100)}%: paga um imposto extra sobre o que passou e vira microempresa (ME) no ano seguinte, com imposto maior.`),
        li('Passou mais que isso: o MEI pode ser cancelado desde o começo do ano, com imposto sobre tudo. Se a barra estiver amarela, converse com um contador antes de aceitar mais obra.')),
      ligar('📅', 'Ver minhas obrigações', 'obrigacoes')
    ]
  },
  ir: {
    ico: '🦁', titulo: 'Imposto de renda da pessoa física',
    sub: 'O que é isento e quando declarar',
    corpo: (r) => [
      p('O DAS é o imposto da empresa. O ', b('imposto de renda (IR)'), ' é da pessoa física — você. O que importa é quanto do que a empresa ganhou foi lucro.'),
      h3('A conta'),
      ol(li(b('Lucro'), ' = o que recebeu dos clientes − gastos da empresa (combustível da obra, ferramentas, EPI, DAS).'),
        li(b('Parte isenta'), ` = ${Math.round(r.ir.presuncaoServicos * 100)}% de tudo o que recebeu (para serviço). Essa parte não paga IR nunca.`),
        li(b('Parte tributável'), ' = lucro − parte isenta. Essa entra na tabela do IR junto com outros rendimentos (salário, aluguel).')),
      h3('Exemplo'),
      h('table', { class: 'tabela' },
        h('tr', {}, h('td', {}, 'Recebeu no ano'), h('td', { class: 'num' }, 'R$ 70.000,00')),
        h('tr', {}, h('td', {}, 'Gastos da empresa'), h('td', { class: 'num' }, '− R$ 6.000,00')),
        h('tr', {}, h('td', {}, b('Lucro')), h('td', { class: 'num' }, b('R$ 64.000,00'))),
        h('tr', {}, h('td', {}, 'Isento (32% de 70 mil)'), h('td', { class: 'num' }, 'R$ 22.400,00')),
        h('tr', {}, h('td', {}, b('Tributável')), h('td', { class: 'num' }, b('R$ 41.600,00')))),
      p(`Desde 2026, quem tem até ${brl(r.ir.isencaoAnual)} de rendimento tributável no ano (R$ 5 mil por mês) não paga IR. No exemplo, não paga nada — mas `, b('precisa declarar'), `, porque passou de ${brl(r.ir.limiteDeclaracao)}.`),
      h3('Convênio e dependentes'),
      p('Na declaração há dois jeitos: o ', b('simplificado'), ` (desconto automático de 20%, até ${brl(r.ir.descontoSimplificadoMax)}) e o `, b('completo'), ' (abate gastos de verdade).'),
      ul(li(b('Plano de saúde / convênio: '), 'abate tudo, sem limite, no modelo completo. Vale para você e para os seus dependentes.'),
        li(b('Esposa: '), `para abater o convênio dela, ela entra como sua dependente (cônjuge). Cada dependente abate mais ${brl(r.ir.deducaoDependente)} por ano. Se ela tiver renda, a renda entra na sua declaração.`),
        li(b('Comprovante: '), 'guarde os boletos pagos. Em fevereiro o plano manda o informe com o total do ano.')),
      p('O app calcula os dois jeitos e mostra o melhor. O programa da Receita também compara no fim.'),
      h3('Quando declarar'),
      ul(li(`Tributável no ano acima de ${brl(r.ir.limiteDeclaracao)} (valor que muda todo ano).`),
        li('Ou: bens acima de R$ 800 mil, rendimentos isentos acima de R$ 200 mil, venda de bem com lucro, entre outros.'),
        li('A declaração é feita de março a maio, pelo programa ou pelo app "Meu Imposto de Renda", entrando com a conta gov.br.')),
      dica('info', 'Não confunda: a DASN-SIMEI (declaração do MEI, até 31/05) é da empresa. A declaração de IR é sua. São duas coisas.'),
      ligar('🧮', 'Calcular o meu', 'ir')
    ]
  },
  reduzir: {
    ico: '✂️', titulo: 'Como pagar menos imposto (do jeito certo)',
    sub: 'Economia legal, sem risco',
    corpo: (r) => [
      p('Pagar menos imposto pode e deve: é planejamento. O que não pode é esconder dinheiro — isso sai muito mais caro depois.'),
      h3('1. Fique no MEI enquanto couber'),
      p(`O MEI paga ${brl(dasMensal(r))} por mês, trabalhe muito ou pouco. Uma microempresa de obra paga porcentagem de cada nota e mais INSS. Acompanhe a barra do limite na tela inicial e, se for passar, converse com um contador antes, para escolher a melhor saída.`),
      h3('2. Gastos da obra no CNPJ'),
      p('Combustível para ir à obra, ferramenta, disco de corte, EPI, celular de trabalho: compre com nota no CNPJ e lance como gasto da empresa (PJ) no app. Isso diminui o lucro e, com ele, a parte do IR que poderia ser tributada.'),
      h3('3. Tire o dinheiro como lucro'),
      p(`No MEI você não é obrigado a ter pró-labore. O que você passa da empresa para você é lucro, e a parte isenta (${Math.round(r.ir.presuncaoServicos * 100)}% do faturamento, ou mais com livro caixa de contador) não paga IR.`),
      h3('4. Use as deduções no IR'),
      p('Na declaração, dependentes (filhos, cônjuge sem renda), gastos com médico, dentista, plano de saúde e escola diminuem o imposto. Guarde os recibos com CPF/CNPJ de quem atendeu. O programa escolhe sozinho o modelo (simplificado ou completo) que paga menos.'),
      h3('5. Pague o DAS em dia'),
      p('Multa e juros de atraso são dinheiro jogado fora. Débito automático resolve.'),
      h3('❌ O que não fazer'),
      ul(li('Receber de cliente na conta pessoal para "não aparecer": a Receita recebe dos bancos as movimentações de Pix e cartão. Dá malha fina e multa.'),
        li('Deixar de emitir nota quando o cliente pede (ou quando o cliente é empresa): é obrigação e não diminui o DAS.'),
        li('Pedir nota no CPF de gasto da empresa (perde o benefício) ou no CNPJ de gasto da casa (é irregular).')),
      dica('info', 'Isto é orientação geral. Para o seu caso, o Sebrae atende o MEI de graça (0800 570 0800) e muitos contadores fazem a declaração de IR por um valor pequeno.'),
      ligar('🧮', 'Calcular o meu IR', 'ir')
    ]
  },
  organizar: {
    ico: '📋', titulo: 'Organizar o dinheiro quando está apertado',
    sub: 'Passo a passo para quem tem dívidas',
    corpo: () => [
      p('Dívida não é vergonha: é um problema de conta, e conta tem solução. O segredo é ', b('ver tudo'), ' e ', b('seguir um plano'), '.'),
      h3('Semana 1 — ver tudo'),
      ol(li('Coloque as contas fixas da casa (Finanças → Contas fixas).'),
        li('Coloque todas as dívidas, com o saldo e os juros (Finanças → Dívidas). Use o Registrato do Banco Central para achar todas no seu CPF.'),
        li('Durante 30 dias, lance tudo o que gastar (Finanças → Gasto). Leva 10 segundos.')),
      h3('Semana 2 — o plano'),
      ol(li('Defina o seu salário fixo da empresa para você (Finanças → Meu salário).'),
        li('Olhe o Plano do mês: salário − contas essenciais − parcelas = sobra ou falta.'),
        li('Faltou? Corte primeiro o que não é essencial (assinaturas, delivery, lazer pago). Depois, negocie as dívidas para parcelas menores.'),
        li('Sobrou? Junte uma pequena reserva (comece com R$ 500) e depois coloque o resto na dívida mais cara.')),
      h3('Todo dia e toda semana'),
      ul(li('Todo dia: olhe no Início o "Posso gastar hoje". Ele já tira as contas que ainda vão vencer.'),
        li('Domingo: abra Finanças, veja o que pagou, o que falta e quanto sobrou.'),
        li('Antes de comprar algo parcelado: a parcela cabe na sobra do Plano do mês? Se não, não compre.')),
      h3('Regras de ouro'),
      ul(li('Gastar menos do que entra — sempre.'),
        li('Não pegar dívida nova para pagar dívida velha, a não ser com juros bem menores.'),
        li('Reserva de emergência antes de qualquer "investimento".'),
        li('Cada dívida quitada: a parcela dela passa a ir para a próxima.')),
      h('div', { class: 'atalhos' }, ligar('🗓️', 'Contas fixas', 'contas'), ligar('💳', 'Dívidas', 'dividas'), ligar('💵', 'Meu salário', 'retirada'), ligar('🛒', 'Posso gastar hoje', 'gastar'), ligar('🐷', 'Reserva', 'reserva'))
    ]
  }
};

export const ORDEM_TEMAS = ['caminho', 'receber', 'pagar', 'organizar', 'impostos', 'ir', 'reduzir'];

export async function mostrar([tema]) {
  const r = regras();
  const t = TEMAS[tema];
  if (!t) {
    montarTela({
      titulo: 'Aprenda',
      ajuda: 'aprender',
      corpo: [
        h('p', { class: 'instrucao' }, 'Guias curtos para organizar o dinheiro da obra e da casa, e entender os impostos.'),
        lista(ORDEM_TEMAS.map(id => itemLista({ ico: TEMAS[id].ico, titulo: TEMAS[id].titulo, sub: TEMAS[id].sub, acao: () => ir('aprender/' + id) }))),
        h('p', { class: 'pequeno' }, 'Orientação geral, não substitui contador. Valores do ano de ' + r.ano + '.')
      ],
      voltar: { acao: () => history.back() }
    });
    return;
  }
  const i = ORDEM_TEMAS.indexOf(tema);
  const prox = ORDEM_TEMAS[i + 1];
  montarTela({
    titulo: t.titulo.split(':')[0],
    ajuda: 'aprender',
    corpo: [
      h('article', { class: 'artigo' }, h('h2', {}, `${t.ico} ${t.titulo}`), ...t.corpo(r)),
      prox ? h('div', { class: 'cartao' }, h('p', { class: 'pequeno' }, 'Próximo guia'), itemLista({ ico: TEMAS[prox].ico, titulo: TEMAS[prox].titulo, sub: TEMAS[prox].sub, acao: () => ir('aprender/' + prox) })) : null,
      botao('📚', 'Todos os guias', () => ir('aprender'), 'btn-pequeno')
    ],
    voltar: { acao: () => history.back() }
  });
}
