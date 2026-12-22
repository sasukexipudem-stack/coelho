// exemplo.js — "dados de exemplo" para ver todas as telas funcionando sem digitar nada.
// Tudo o que é criado aqui leva `exemplo: true` (ou reciboId "exemplo-…") e sai com apagarExemplo().
// Perfil, preços e o estado do assistente são copiados antes e voltam ao apagar.
import { todos, gravar, apagar, novoId } from './db.js';
import { lerPerfil, salvarPerfil, lerConfig, salvarConfig, lerMeta, salvarMeta, regras } from './dados.js';
import { valorEtapa, entradaPorEtapa, dividirEtapa, tetoDoAno } from './calculos.js';
import { hojeISO } from './formato.js';
import { reciboEtapa } from './documentos.js';
import { listarObrigacoes, somarMeses } from './obrigacoes.js';
import { dasMensal } from './calculos.js';
import { fotosDeExemplo } from './exemplo-fotos.js';
import { METAS_DO_EXEMPLO } from './backup.js';

const PRECOS = { 'Assentamento de piso': 45_00, Reboco: 35_00, Contrapiso: 30_00, 'Alvenaria de bloco': 48_00, Chapisco: 12_00, 'Azulejo (revestimento de parede)': 50_00 };

/** Data a n dias de hoje (n negativo = passado). */
function dia(n, base = hojeISO()) {
  const [a, m, d] = base.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10);
}
const instante = (iso) => `${iso}T12:00:00.000Z`;

export async function temExemplo() {
  return !!(await lerMeta('exemplo')).carregado;
}

/** Carrega o exemplo. Devolve false se já estava carregado. */
export async function carregarExemplo() {
  if (await temExemplo()) return false;
  const hoje = hojeISO();
  const ano = Number(hoje.slice(0, 4));
  const perfil = await lerPerfil();
  const config = await lerConfig();
  const metas = {};
  for (const m of METAS_DO_EXEMPLO) metas[m] = structuredClone(await lerMeta(m));
  await salvarMeta('exemplo', {
    carregado: true, em: new Date().toISOString(), ...metas,
    perfil: structuredClone(perfil), config: structuredClone(config),
    assistente: structuredClone(await lerMeta('assistente')),
    obrigacoes: structuredClone(await lerMeta('obrigacoes'))
  });

  // perfil e preços: completa o que falta; MEI aberto há tempo para a barra do limite aparecer
  Object.assign(perfil, {
    nome: perfil.nome || 'José da Silva', temMEI: true,
    cnpj: perfil.cnpj || '11.222.333/0001-81', dataAbertura: '2024-05-02',
    telefone: perfil.telefone || '(11) 91234-5678', cidade: perfil.cidade || 'Campinas - SP',
    pix: perfil.pix || '11912345678'
  });
  await salvarPerfil(perfil);
  config.diaria = config.diaria || 250_00;
  for (const s of config.servicos) if (!s.preco) s.preco = PRECOS[s.nome] || 40_00;
  if (!config.transporte.modo) config.transporte.modo = 'carro';
  await salvarConfig(config);
  await salvarMeta('assistente', { concluido: true, concluidoEm: hoje });

  const ex = { exemplo: true };
  const parceiro = { id: novoId(), nome: 'Carlos (exemplo)', cnpj: '12.345.678/0001-95', pix: 'carlos@exemplo.com', diaria: 200_00, criadoEm: new Date().toISOString(), ...ex };
  await gravar('parceiros', parceiro);

  const clientes = {};
  for (const [chave, nome, tel, end, cpf] of [
    ['ana', 'Ana Ribeiro', '(19) 99111-2233', 'Rua das Palmeiras, 45', ''],
    ['roberto', 'Roberto Lima', '(19) 99222-3344', 'Av. Brasil, 1200', ''],
    ['fernanda', 'Fernanda Costa', '(19) 99333-4455', 'Rua Sete, 7', ''],
    ['paulo', 'Paulo Mendes', '(19) 99444-5566', 'Rua do Campo, 300', '123.456.789-09'],
    ['maria', 'Maria Souza', '(19) 99555-6677', 'Rua das Flores, 10', '987.654.321-00'],
    ['sergio', 'Sérgio Alves', '(19) 99666-7788', 'Rua Nova, 88', '111.444.777-35']
  ]) {
    clientes[chave] = { id: novoId(), nome, telefone: tel, endereco: end, cpf, pedeNota: chave === 'sergio', ...ex };
    await gravar('clientes', clientes[chave]);
  }

  const servico = (nome) => config.servicos.find(s => s.nome === nome) || { nome, unidade: 'm²', preco: PRECOS[nome] || 40_00 };
  const m2 = (nome, q, dias = 0) => { const s = servico(nome); return { id: novoId(), tipo: 'm2', descricao: s.nome, quantidade: q, unidade: s.unidade, precoUnit: s.preco, servicoId: s.id || null, dias }; };
  const diarias = (q, desc = 'Diárias') => ({ id: novoId(), tipo: 'diaria', descricao: desc, quantidade: q, unidade: '', precoUnit: config.diaria });
  const fechado = (desc, v) => ({ id: novoId(), tipo: 'empreitada', descricao: desc, quantidade: 1, unidade: '', precoUnit: v });
  const etapa = (nome, itens, dias, extra = {}) => ({
    id: novoId(), nome, itens, diasEstimados: dias, deslocamento: dias * 37_80, equipe: 'eu', parceiroId: null, diasParceiroEstimados: 0,
    diasParceiro: [], situacao: 'aberta', divisao: null, cobradaEm: null, reciboEnviado: false, ...extra
  });
  let numero = 900;
  const orcamento = (cliente, situacao, etapas, extra = {}) => ({
    id: novoId(), numero: ++numero, criadoEm: instante(dia(-40)), clienteId: cliente.id, situacao, validadeDias: 15, km: 30,
    deslocamentoModo: 'embutido', entrada: { valor: 0, recebimentoId: null }, etapas,
    materiais: [{ nome: 'Cimento', quantidade: '10 sacos' }, { nome: 'Areia', quantidade: '2 m³' }], observacoes: 'Água e luz por conta do cliente.', ...ex, ...extra
  });
  const recebimento = (campos) => ({
    id: novoId(), criadoEm: new Date().toISOString(), orcamentoId: null, etapaId: null, descricao: '', valor: 0,
    situacao: 'a-receber', data: null, forma: null, notaEmitida: false, numeroNota: '', tomador: { nome: '', cpf: '' },
    origem: 'proprio', reciboId: null, ...ex, ...campos
  });
  const recebs = [];
  const comParceiro = (e, dias) => Object.assign(e, { equipe: 'juntos', parceiroId: parceiro.id, diasParceiroEstimados: dias, diasEu: e.diasEstimados, diasAjustados: dias !== e.diasEstimados });
  /** Cobra a etapa como a tela "Cobrar" faz e devolve o recebimento a receber. */
  const cobrar = (orc, e, quando, cliente) => {
    const div = dividirEtapa({ valorEtapa: valorEtapa(e, orc.deslocamentoModo), descontoEntrada: entradaPorEtapa(orc)[orc.etapas.indexOf(e)],
      dias: e.parceiroId ? e.diasParceiro.length : 0, diariaParceiro: e.parceiroId ? parceiro.diaria : 0 });
    const { bloqueio, ...guardar } = div;
    Object.assign(e, { situacao: 'cobrada', cobradaEm: instante(quando), divisao: { ...guardar, parceiroNome: e.parceiroId ? parceiro.nome : null }, reciboEnviado: !!e.parceiroId });
    const r = recebimento({ orcamentoId: orc.id, etapaId: e.id, descricao: `Orçamento Nº ${orc.numero} — etapa ${e.nome}`, valor: div.parteResponsavel, tomador: { nome: cliente.nome, cpf: cliente.cpf } });
    e.recebimentoId = r.id;
    recebs.push(r);
    return r;
  };
  const diasUteis = (de, ate) => { const l = []; for (let n = de; n <= ate; n++) { const d = dia(n); const s = new Date(d).getUTCDay(); if (s !== 0 && s !== 6) l.push(d); } return l; };

  const orcs = [];
  // 1. rascunho
  orcs.push(orcamento(clientes.ana, 'rascunho', [
    etapa('Piso', [m2('Assentamento de piso', 32, 4)], 4),
    etapa('Reboco da sala', [m2('Chapisco', 60, 1), m2('Reboco', 60, 4)], 5,
      { equipe: 'parceiro', parceiroId: parceiro.id, diasParceiroEstimados: 5, diasAjudante: 5, diasEu: 0, diariaAjudante: 120_00, ajudantePagoPor: 'eu' })
  ], { criadoEm: instante(dia(-1)) }));
  // 2. enviado, esperando resposta
  orcs.push(orcamento(clientes.roberto, 'enviado', [
    etapa('Alvenaria', [m2('Alvenaria de bloco', 60)], 10),
    etapa('Chapisco e reboco', [m2('Chapisco', 120), m2('Reboco', 120)], 12)
  ], { enviadoEm: instante(dia(-3)), entrada: { valor: 1500_00, recebimentoId: null }, deslocamentoModo: 'linha' }));
  // 3. recusado
  orcs.push(orcamento(clientes.fernanda, 'recusado', [etapa('Muro', [fechado('Muro de divisa, 12 m', 3800_00)], 8)], { enviadoEm: instante(dia(-25)) }));
  // 4. aprovado: entrada ainda não recebida; começa antes de a obra 5 acabar (a agenda avisa que as datas batem)
  const e4a = comParceiro(etapa('Contrapiso', [m2('Contrapiso', 45)], 4), 3);
  orcs.push(orcamento(clientes.paulo, 'aprovado', [e4a, etapa('Piso', [m2('Assentamento de piso', 45), diarias(1, 'Rodapé e acabamento')], 5)],
    { enviadoEm: instante(dia(-10)), entrada: { valor: 1000_00, recebimentoId: null }, inicio: dia(9) }));
  // 5. em andamento: entrada recebida, 1ª etapa cobrada (a receber), 2ª aberta com dias do parceiro
  const o5 = orcamento(clientes.maria, 'andamento', [], { enviadoEm: instante(dia(-30)), entrada: { valor: 800_00, recebimentoId: null }, inicio: dia(-27) });
  const e5a = comParceiro(etapa('Alvenaria', [m2('Alvenaria de bloco', 70), diarias(2, 'Vergas e ajustes')], 12), 8);
  e5a.diasParceiro = diasUteis(-24, -10).slice(0, 7);
  const e5b = comParceiro(etapa('Chapisco e reboco', [m2('Chapisco', 140), m2('Reboco', 140)], 14), 10);
  e5b.diasParceiro = diasUteis(-8, -1);
  o5.etapas = [e5a, e5b];
  const ent5 = recebimento({ orcamentoId: o5.id, etapaId: 'entrada', descricao: `Entrada — orçamento Nº ${o5.numero}`, valor: 800_00, situacao: 'recebido', data: dia(-27), forma: 'pix', tomador: { nome: clientes.maria.nome, cpf: clientes.maria.cpf } });
  o5.entrada.recebimentoId = ent5.id;
  recebs.push(ent5);
  cobrar(o5, e5a, dia(-9), clientes.maria);
  o5.extras = [{ id: novoId(), descricao: 'Tampar o vão da janela velha e rebocar', valor: 450_00, dias: 1, situacao: 'enviado', criadoEm: instante(dia(-1)), enviadoEm: instante(dia(-1)) }];
  orcs.push(o5);
  // 6. concluído: as duas etapas cobradas e recebidas, com nota
  const o6 = orcamento(clientes.sergio, 'concluido', [], { enviadoEm: instante(dia(-80)) });
  const e6a = etapa('Demolição', [diarias(3, 'Demolição do banheiro')], 3);
  const e6b = comParceiro(etapa('Azulejo', [m2('Azulejo (revestimento de parede)', 28), m2('Assentamento de piso', 6)], 6), 4);
  e6b.diasParceiro = diasUteis(-60, -50).slice(0, 4);
  o6.etapas = [e6a, e6b];
  Object.assign(cobrar(o6, e6a, dia(-70), clientes.sergio), { situacao: 'recebido', data: dia(-68), forma: 'pix', notaEmitida: true, numeroNota: '12' });
  Object.assign(cobrar(o6, e6b, dia(-48), clientes.sergio), { situacao: 'recebido', data: dia(-46), forma: 'transferencia', notaEmitida: true, numeroNota: '15' });
  orcs.push(o6);
  for (const o of orcs) { o.alteradoEm = new Date().toISOString(); await gravar('orcamentos', o); }
  try {
    for (const { obra, dias, ...f } of await fotosDeExemplo()) {
      await gravar('fotos', { ...f, id: novoId(), orcamentoId: (obra === 'emObra' ? o5 : o6).id, data: dia(dias), criadoEm: instante(dia(dias)), ...ex });
    }
  } catch { /* sem as fotos o exemplo funciona igual */ }

  // trabalho na obra de outra pessoa (veio do recibo), ainda a receber
  recebs.push(recebimento({ descricao: 'Etapa Telhado — obra de Lúcia Prado (com Antônio)', valor: 1000_00, origem: 'recibo-parceiro', reciboId: 'exemplo-telhado',
    tomador: { nome: 'Lúcia Prado', cpf: '' }, detalhe: { dias: [], diaria: 200_00, responsavel: { nome: 'Antônio' } } }));

  // serviços pequenos ao longo do ano até a barra do limite ficar amarela (~74%)
  const teto = tetoDoAno(regras(ano), ano, perfil.dataAbertura) || 81000_00;
  const jaRecebido = recebs.filter(r => r.situacao === 'recebido' && r.data.startsWith(String(ano))).reduce((s, r) => s + r.valor, 0);
  let falta = Math.round(teto * 0.74) - jaRecebido;
  const servicos = ['Conserto de calçada', 'Reboco de muro', 'Troca de piso da cozinha', 'Pequenos reparos', 'Contrapiso da garagem', 'Assentamento de porta', 'Churrasqueira'];
  const tomadores = ['Dona Cida', 'Seu Antônio', 'Marcos Paulo', 'Luciana', 'Condomínio Primavera', 'Pedro Henrique'];
  const ultimoDia = Number(hoje.slice(5, 7)) === 1 ? Math.max(1, Number(hoje.slice(8, 10)) - 1) : 28;
  const datas = [];
  for (let m = 1; m <= Number(hoje.slice(5, 7)); m++) {
    for (const d of [5, 18]) {
      const iso = `${ano}-${String(m).padStart(2, '0')}-${String(Math.min(d, ultimoDia)).padStart(2, '0')}`;
      if (iso < hoje) datas.push(iso);
    }
  }
  datas.forEach((data, i) => {
    if (falta <= 0) return;
    const valor = i === datas.length - 1 ? falta : Math.min(falta, Math.round(falta / (datas.length - i) / 10_00) * 10_00);
    falta -= valor;
    const comNota = tomadores[i % tomadores.length] === 'Condomínio Primavera' || i % 7 === 0;
    recebs.push(recebimento({ pedeNota: comNota, descricao: servicos[i % servicos.length], valor, situacao: 'recebido', data,
      forma: ['pix', 'dinheiro', 'pix', 'transferencia'][i % 4], notaEmitida: comNota, numeroNota: comNota ? String(i + 1) : '',
      tomador: { nome: tomadores[i % tomadores.length], cpf: '' } }));
  });
  // notas: só quem pediu. O cliente da obra 6 pediu (notas emitidas); a última obra recebida deste mês ficou para emitir
  const ultimoRecebido = recebs.filter(r => r.situacao === 'recebido' && !r.notaEmitida).sort((a, b) => b.data.localeCompare(a.data))[0];
  if (ultimoRecebido) ultimoRecebido.pedeNota = true;
  for (const r of recebs) if (r.notaEmitida) r.pedeNota = true;
  for (const r of recebs) await gravar('recebimentos', r);

  // obrigações: desde janeiro, quase tudo feito; o relatório de 2 meses atrás ficou atrasado; o atual fica para fazer
  const desde = `${ano}-01`;
  await salvarMeta('obrigacoes', { desde });
  const feitosAntes = new Set((await todos('checklist')).map(x => x.id));
  const lista = listarObrigacoes({ hoje, abertura: perfil.dataAbertura, desde, regrasDe: regras });
  const atrasado = `relatorio-${somarMeses(hoje.slice(0, 7), -2)}`;
  for (const o of lista) {
    if (o.prazo >= hoje || o.id === atrasado || feitosAntes.has(o.id)) continue;
    await gravar('checklist', { id: o.id, feito: true, feitoEm: o.prazo, exemplo: true });
  }
  await salvarMeta('agenda', { sabado: false, folgas: [], extras: [], compromissos: [{ id: novoId(), dia: dia(2), hora: '17:00', texto: 'Medir a obra do Roberto', diaTodo: false }] });
  await exemploFinancas(hoje, { emObra: o5.id, terminada: o6.id });
  return true;
}

/** Finanças de exemplo: contas fixas, dívidas e 3 meses de lançamentos (salário, contas pagas, gastos). */
async function exemploFinancas(hoje, obra) {
  const ex = { exemplo: true };
  const contas = [
    { nome: 'Aluguel', valor: 950_00, dia: 10, categoria: 'moradia', essencial: true },
    { nome: 'Luz', valor: 160_00, dia: 15, categoria: 'agua-luz', essencial: true },
    { nome: 'Água', valor: 85_00, dia: 18, categoria: 'agua-luz', essencial: true },
    { nome: 'Internet e celular', valor: 120_00, dia: 25, categoria: 'celular', essencial: false },
    { nome: 'Material escolar / van', valor: 220_00, dia: 5, categoria: 'escola', essencial: true }
  ].map(c => ({ id: novoId(), conta: 'pf', ativa: true, ...c, ...ex }));
  for (const c of contas) await gravar('contas', c);

  const dividas = [
    { credor: 'Cartão de crédito', tipo: 'cartao', saldo: 3200_00, parcela: 400_00, jurosMes: 13, dia: 12, atrasada: true, observacao: 'Pedir parcelamento da fatura' },
    { credor: 'Carnê da loja de móveis', tipo: 'crediario', saldo: 1150_00, parcela: 190_00, jurosMes: 5.5, dia: 8 },
    { credor: 'Empréstimo do cunhado', tipo: 'pessoa', saldo: 1500_00, parcela: 0, jurosMes: 0, dia: 30 }
  ].map(d => ({ id: novoId(), atrasada: false, observacao: '', criadaEm: dia(-90, hoje), ...d, ...ex }));
  for (const d of dividas) await gravar('dividas', d);

  const das = dasMensal(regras(Number(hoje.slice(0, 4))));
  const mov = (campos) => gravar('movimentos', { id: novoId(), descricao: '', criadoEm: new Date().toISOString(), ...campos, ...ex });
  const diaHoje = Number(hoje.slice(8, 10));
  for (const n of [-2, -1, 0]) {
    const mes = somarMeses(hoje.slice(0, 7), n);
    const em = (d) => `${mes}-${String(d).padStart(2, '0')}`;
    const passou = (d) => n < 0 || d <= diaHoje;
    if (passou(5)) await mov({ tipo: 'retirada', conta: 'pf', categoria: 'retirada', valor: 3000_00, data: em(5), descricao: 'Salário do mês' });
    for (const c of contas) if (passou(c.dia) && !(n === 0 && c.categoria === 'celular')) await mov({ tipo: 'saida', conta: 'pf', categoria: c.categoria, valor: c.valor, data: em(c.dia), descricao: c.nome, contaId: c.id });
    if (passou(20) && n < 0) await mov({ tipo: 'saida', conta: 'pj', categoria: 'das', valor: das, data: em(20), descricao: 'DAS' });
    for (const [d, cat, v, desc, conta] of [[3, 'mercado', 420_00, 'Mercado do mês', 'pf'], [12, 'combustivel', 180_00, 'Gasolina — obras', 'pj'], [14, 'mercado', 260_00, 'Mercado', 'pf'], [16, 'ferramentas', 95_00, 'Discos de corte', 'pj'], [22, 'saude', 70_00, 'Farmácia', 'pf'], [26, 'lazer', 120_00, 'Pizza com a família', 'pf']]) {
      if (n < 0 || d < diaHoje) await mov({ tipo: 'saida', conta, categoria: cat, valor: v, data: em(d), descricao: desc });
    }
    if (passou(12)) await mov({ tipo: 'saida', conta: 'pf', categoria: 'dividas', valor: 400_00, data: em(12), descricao: 'Parcela — Cartão de crédito', dividaId: dividas[0].id });
    if (passou(8)) await mov({ tipo: 'saida', conta: 'pf', categoria: 'dividas', valor: 190_00, data: em(8), descricao: 'Parcela — Carnê da loja', dividaId: dividas[1].id });
  }
  // gastos ligados a uma obra (aparecem em "Quanto rende")
  await mov({ tipo: 'saida', conta: 'pj', categoria: 'ajudante', valor: 240_00, data: dia(-12, hoje), descricao: 'Ajudante, 2 dias', orcamentoId: obra.emObra });
  await mov({ tipo: 'saida', conta: 'pj', categoria: 'ferramentas', valor: 65_00, data: dia(-20, hoje), descricao: 'Aluguel do andaime', orcamentoId: obra.emObra });
  await mov({ tipo: 'saida', conta: 'pj', categoria: 'material', valor: 88_00, data: dia(-55, hoje), descricao: 'Rejunte que faltou', orcamentoId: obra.terminada });
  await salvarMeta('financas', { salario: 3000_00, diaSalario: 5, metodo: 'avalanche', extraDividas: 150_00 });

  // reserva: um pouco de cada recebimento, um uso num mês fraco e parte do próximo DAS separada
  const mesHoje = hoje.slice(0, 7);
  const guardar = (valor, data, campos = {}) => data <= hoje ? mov({ tipo: 'reserva', para: 'reserva', sentido: 'guardar', conta: 'pj', categoria: 'reserva', valor, data, descricao: 'Guardado para mês fraco', ...campos }) : null;
  for (const n of [-3, -2, -1, 0]) for (const [d, v] of [[6, 250_00], [19, 180_00]]) await guardar(v, `${somarMeses(mesHoje, n)}-${String(d).padStart(2, '0')}`);
  await guardar(320_00, `${somarMeses(mesHoje, -1)}-27`, { sentido: 'tirar', conta: 'pf', descricao: 'Usei da reserva' });
  await guardar(40_00, hoje, { para: 'das', ref: mesHoje, descricao: 'Separado para o próximo DAS' });
  await salvarMeta('reserva', { pct: 10, das: true, lembrar: true, meta: 3000_00, inicial: 0 });
  await salvarMeta('historicoDividas', Object.fromEntries([[-5, 8240_00], [-4, 7900_00], [-3, 7380_00], [-2, 6910_00], [-1, 6390_00]].map(([n, v]) => [somarMeses(mesHoje, n), v])));
  await salvarMeta('saldo', { valor: 812_00, dia: hoje, quando: new Date().toISOString(), ate: '' });
}

/** Apaga tudo o que o exemplo criou e devolve perfil, preços e assistente como estavam. */
export async function apagarExemplo() {
  const meta = await lerMeta('exemplo');
  for (const store of ['orcamentos', 'clientes', 'parceiros', 'recebimentos', 'checklist', 'movimentos', 'contas', 'dividas', 'fotos']) {
    for (const x of await todos(store)) {
      if (x.exemplo || (store === 'recebimentos' && String(x.reciboId || '').startsWith('exemplo-'))) await apagar(store, x.id);
    }
  }
  if (meta.perfil) await salvarPerfil(meta.perfil);
  if (meta.config) await salvarConfig(meta.config);
  if (meta.assistente) await gravar('meta', { ...meta.assistente, id: 'assistente' });
  if (meta.obrigacoes?.desde) await gravar('meta', { ...meta.obrigacoes, id: 'obrigacoes' });
  else await apagar('meta', 'obrigacoes');
  for (const m of METAS_DO_EXEMPLO) {
    if (meta[m] && Object.keys(meta[m]).length > 1) await gravar('meta', { ...meta[m], id: m });
    else await apagar('meta', m);
  }
  await apagar('meta', 'exemplo');
}

/** Recibo de exemplo (arquivo .txt) para testar "Receber recibo do parceiro". */
export function reciboDeExemplo() {
  const agora = new Date().toISOString();
  const { blob, nome, recibo } = reciboEtapa({
    perfil: { nome: 'Antônio (exemplo)', cnpj: '98.765.432/0001-98', telefone: '(19) 98888-0000' },
    parceiro: { nome: 'Você', cnpj: '' },
    cliente: { nome: 'Cláudia Martins', cpf: '', telefone: '', endereco: 'Rua Azul, 9' },
    orc: { numero: 31 },
    etapa: { id: 'exemplo-' + agora.slice(0, 19), nome: 'Reboco', cobradaEm: agora, diasParceiro: [dia(-3), dia(-2), dia(-1)] },
    divisao: { diariaParceiro: 200_00, parteParceiro: 600_00 }
  });
  recibo.reciboId = 'exemplo-' + agora;
  return { blob: new Blob([JSON.stringify(recibo, null, 1)], { type: 'text/plain' }), nome };
}
