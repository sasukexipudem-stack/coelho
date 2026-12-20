// inicio.js — tela inicial: barra do teto do MEI, avisos e os 4 botões grandes.
import { h, botao, montarTela, ir, confirmar } from '../ui.js';
import { temExemplo, apagarExemplo } from '../exemplo.js';
import { carregarObrigacoes } from '../lembretes.js';
import { obrigacoesUrgentes } from '../obrigacoes.js';
import { textoPrazo } from './obrigacoes.js';
import { precisaLembrarBackup, diasSemBackup } from '../backup.js';
import { lerPerfil, lerConfig, lerMeta, regras } from '../dados.js';
import { todos } from '../db.js';
import { tetoDoAno, tetoComTolerancia, faixaTeto, projecaoAnual } from '../calculos.js';
import { brl, hojeISO } from '../formato.js';

const TEXTO_FAIXA = {
  verde: 'Tudo certo. Você está longe do limite.',
  amarelo: 'Atenção: você já passou de 70% do limite do ano. Se achar que vai passar, fale com um contador.',
  vermelho: 'Cuidado: você está perto do limite do MEI. Fale com um contador antes de receber mais.',
  passou: 'Você passou do limite do MEI. Até 20% acima, você paga a diferença e vira microempresa (ME) no ano que vem. Procure um contador.',
  grave: 'Você passou mais de 20% do limite. O MEI pode ser cancelado desde o começo do ano. Procure um contador agora.'
};

/** Soma o que foi recebido no ano (só o que conta no faturamento de quem usa este celular). */
async function recebidoNoAno(ano) {
  const lista = await todos('recebimentos');
  return lista.filter(r => r.situacao === 'recebido' && (r.data || '').startsWith(String(ano))).reduce((s, r) => s + (r.valor || 0), 0);
}

function cartaoTeto(perfil, recebido, hoje) {
  const ano = Number(hoje.slice(0, 4));
  const r = regras(ano);

  if (!perfil.temMEI) {
    return h('div', { class: 'aviso' },
      h('p', { 'data-falar': '' }, 'Você ainda não colocou o seu MEI no app.'),
      botao('🏢', 'Colocar ou abrir o MEI', () => ir('config/perfil')));
  }
  const teto = tetoDoAno(r, ano, perfil.dataAbertura);
  if (!teto) {
    return h('div', { class: 'cartao' },
      h('h3', {}, `Limite do MEI em ${ano}`),
      h('p', { 'data-falar': '' }, `Seu MEI começa a contar em ${perfil.dataAbertura.slice(0, 4)}. A barra do limite aparece a partir daí.`));
  }
  const { pct, faixa } = faixaTeto(recebido, teto, r.toleranciaExcesso);
  const proj = projecaoAnual(recebido, hoje, perfil.dataAbertura);
  return h('div', { class: 'cartao' },
    h('h3', {}, `Limite do MEI em ${ano}`),
    h('p', { 'data-falar': '' }, 'Recebido: ', h('strong', {}, brl(recebido)), ' de ', h('strong', {}, brl(teto)), ` (${Math.round(pct * 100)}%)`),
    h('div', { class: 'barra', role: 'img', 'aria-label': `${Math.round(pct * 100)} por cento do limite` },
      h('div', { class: faixa, style: `width:${Math.min(100, pct * 100)}%` })),
    h('p', { class: faixa === 'verde' ? '' : 'erro', 'data-falar': '' }, TEXTO_FAIXA[faixa]),
    recebido > 0 && !proj.poucosDados
      ? h('p', { 'data-falar': '' }, `No ritmo atual, você chega a ${brl(proj.valor)} no fim do ano.`)
      : null,
    faixa === 'passou' || faixa === 'grave'
      ? h('p', { class: 'pequeno' }, `Limite com a margem de 20%: ${brl(tetoComTolerancia(r, teto))}.`)
      : null);
}

function avisos(perfil, config, r) {
  const lista = [];
  if (r.aproximado) {
    lista.push(h('div', { class: 'aviso ruim' },
      h('p', { 'data-falar': '' }, `As regras do MEI de ${new Date().getFullYear()} ainda não estão no app. Os valores podem estar errados. Peça para atualizar o app.`)));
  }
  if (!config.diaria) {
    lista.push(h('div', { class: 'aviso' },
      h('p', { 'data-falar': '' }, 'Falta colocar o valor da sua diária.'),
      botao('💵', 'Colocar meus preços', () => ir('precos'))));
  } else {
    const semPreco = config.servicos.filter(s => !s.preco).length;
    if (semPreco) {
      lista.push(h('div', { class: 'aviso' },
        h('p', { 'data-falar': '' }, semPreco === 1 ? '1 serviço está sem preço.' : `${semPreco} serviços estão sem preço.`),
        botao('💵', 'Ver meus preços', () => ir('precos'))));
    }
  }
  return lista;
}

/** Avisos de dinheiro: cobranças a receber. */
async function avisosDinheiro() {
  const aReceber = (await todos('recebimentos')).filter(x => x.situacao === 'a-receber');
  if (!aReceber.length) return [];
  const soma = aReceber.reduce((s, x) => s + x.valor, 0);
  return [h('div', { class: 'aviso' },
    h('p', { 'data-falar': '' }, `Falta receber ${brl(soma)} (${aReceber.length} ${aReceber.length === 1 ? 'cobrança' : 'cobranças'}).`),
    botao('💰', 'Ver o que falta receber', () => ir('recebimentos')))];
}

/** Um cartão só com as obrigações atrasadas/chegando e as notas para emitir. Devolve também a contagem para o botão. */
async function avisosObrigacoes() {
  const { lista, notas, hoje } = await carregarObrigacoes();
  const urgentes = obrigacoesUrgentes(lista);
  if (!urgentes.length && !notas.length) return { avisos: [], contagem: 0 };
  const atrasado = urgentes.some(o => o.situacao === 'atrasado');
  const linhas = urgentes.slice(0, 3).map(o => h('li', {}, `${o.situacao === 'atrasado' ? '⚠️' : '⏰'} ${o.titulo}: ${textoPrazo(o, hoje)}`));
  if (urgentes.length > 3) linhas.push(h('li', {}, `e mais ${urgentes.length - 3}`));
  if (notas.length) linhas.push(h('li', {}, `🧾 ${notas.length} ${notas.length === 1 ? 'nota fiscal para emitir' : 'notas fiscais para emitir'}`));
  return {
    contagem: urgentes.length + notas.length,
    avisos: [h('div', { class: 'aviso' + (atrasado ? ' ruim' : '') },
      h('p', { 'data-falar': '' }, h('strong', {}, atrasado ? 'Tem obrigação atrasada' : 'Obrigações do MEI')),
      h('ul', { class: 'lista-avisos', 'data-falar': '' }, ...linhas),
      botao('📅', 'Ver o que fazer', () => ir('obrigacoes')))]
  };
}

/** Lembrete de backup: só quando já tem algo de verdade para perder e faz mais de 7 dias. */
async function avisoBackup() {
  const meta = await lerMeta('backup');
  const hoje = hojeISO();
  const deVerdade = (lista) => lista.some(x => !x.exemplo && !String(x.reciboId || '').startsWith('exemplo-'));
  const temDados = deVerdade(await todos('orcamentos')) || deVerdade(await todos('recebimentos')) || deVerdade(await todos('clientes'));
  if (!precisaLembrarBackup({ ultimo: meta.ultimo, hoje, temDados })) return null;
  const dias = diasSemBackup(meta.ultimo, hoje);
  return h('div', { class: 'aviso' },
    h('p', { 'data-falar': '' }, dias === null
      ? '💾 Você ainda não fez backup. Se perder o celular, perde tudo.'
      : `💾 Faz ${dias} dias que você não faz backup.`),
    botao('💾', 'Fazer backup agora', () => ir('backup')));
}

/** Faixa laranja quando os dados de exemplo estão carregados (para ninguém achar que é de verdade). */
async function avisoExemplo() {
  if (!await temExemplo()) return null;
  return h('div', { class: 'aviso aviso-exemplo' },
    h('p', { 'data-falar': '' }, '🧪 Você está vendo dados de exemplo. Os nomes e valores não são de verdade.'),
    botao('🧹', 'Tirar o exemplo', async () => {
      if (!await confirmar('Tirar todos os dados de exemplo? Os orçamentos e recebimentos que você fez de verdade continuam. Seus dados e preços voltam a ser como eram antes do exemplo.', { sim: 'Sim, tirar', icoSim: '🧹' })) return;
      await apagarExemplo();
      // recarrega: se o assistente ainda não tinha sido feito, o app volta para ele
      location.replace('#/inicio');
      location.reload();
    }));
}

export async function mostrar() {
  const hoje = hojeISO();
  const [perfil, config] = await Promise.all([lerPerfil(), lerConfig()]);
  const recebido = await recebidoNoAno(hoje.slice(0, 4));
  const r = regras();

  const obrig = await avisosObrigacoes();
  const botaoObrig = botao('📅', 'Obrigações do mês', () => ir('obrigacoes'));
  if (obrig.contagem) botaoObrig.append(h('span', { class: 'contador-aviso', 'aria-label': `${obrig.contagem} pendentes` }, String(obrig.contagem)));

  montarTela({
    titulo: `Olá, ${perfil.nome.split(' ')[0] || ''}!`,
    ajuda: 'inicio',
    corpo: [
      await avisoExemplo(),
      cartaoTeto(perfil, recebido, hoje),
      ...avisos(perfil, config, r),
      await avisoBackup(),
      ...obrig.avisos,
      ...(await avisosDinheiro()),
      h('div', { class: 'grade' },
        botao('📝', 'Novo orçamento', () => ir('novo-orcamento')),
        botao('📂', 'Meus orçamentos', () => ir('orcs')),
        botao('💰', 'Dinheiro recebido', () => ir('recebimentos')),
        botaoObrig),
      botao('⚙️', 'Meus dados e preços', () => ir('config'))
    ]
  });
}
