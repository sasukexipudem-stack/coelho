// assistente.js — primeiro uso, uma pergunta por tela.
// Rota: #/assistente/<passo>. A ordem fica em ORDEM; passosValidos() pula o que não se aplica.
import { h, botao, botaoLink, montarTela, campoTexto, campoDinheiro, campoContador, ir, recado } from '../ui.js';
import { lerPerfil, salvarPerfil, lerConfig, salvarConfig, salvarMeta, regras } from '../dados.js';
import { tetoDoAno } from '../calculos.js';
import { brl, mascaraCNPJ, validaCNPJ, mascaraTelefone, hojeISO, dataBR } from '../formato.js';
import { blocoServicos, blocoCustos, cartaoRateio, botoesTransporte, camposTransporte } from './precos.js';

const ORDEM = ['nome', 'mei', 'abrir-mei', 'cnpj', 'abertura', 'telefone', 'cidade',
  'diaria', 'dias', 'servicos', 'transporte', 'veiculo', 'custos', 'pronto'];

/** Passo a passo para abrir/reabrir o MEI (usado aqui e em "Meus dados"). */
export function passosAbrirMEI() {
  const r = regras();
  return [
    h('p', { class: 'instrucao' }, 'É de graça, pelo site do governo. Não pague para ninguém abrir.'),
    h('ol', { class: 'passos' },
      h('li', {}, 'Tenha a sua conta gov.br (nível prata ou ouro). É a mesma senha do INSS e do app gov.br.'),
      h('li', {}, 'Se você já teve MEI antes: entre no PGMEI com o CNPJ antigo e veja se tem boleto (DAS) atrasado. Dívida antiga não some, ela passa para o seu CPF. Dá para parcelar.'),
      h('li', {}, 'No Portal do Empreendedor, toque em "Quero ser MEI" e depois em "Formalize-se".'),
      h('li', {}, 'Na ocupação, escolha "Pedreiro independente" (código 4399-1/03).'),
      h('li', {}, 'No fim, guarde o Certificado do MEI (CCMEI). Nele estão o CNPJ e a data de abertura.')),
    botaoLink('🌐', 'Abrir o Portal do Empreendedor', r.links.portalEmpreendedor),
    botaoLink('🧾', 'Ver boletos do CNPJ antigo (PGMEI)', r.links.pgmei)
  ];
}

function passosValidos(perfil, config) {
  return ORDEM.filter((p) => {
    if (p === 'abrir-mei') return perfil.temMEI === false;
    if (p === 'cnpj' || p === 'abertura') return perfil.temMEI === true;
    if (p === 'veiculo') return ['carro', 'moto', 'onibus'].includes(config.transporte.modo);
    return true;
  });
}

function vizinho(passo, perfil, config, delta) {
  const lista = passosValidos(perfil, config);
  const i = lista.indexOf(passo);
  return lista[i + delta];
}

export async function mostrar([passo = 'nome']) {
  if (!ORDEM.includes(passo)) passo = 'nome';
  const perfil = await lerPerfil();
  const config = await lerConfig();
  await salvarMeta('assistente', { passo });

  const lista = passosValidos(perfil, config);
  const numero = Math.max(1, lista.indexOf(passo) + 1);
  const anterior = vizinho(passo, perfil, config, -1);

  /** Salva e vai para o próximo passo. validar() devolve mensagem de erro ou nada. */
  const seguir = async (validar) => {
    const erro = validar ? validar() : null;
    if (erro) { mostrarErro(erro); return; }
    await salvarPerfil(perfil);
    await salvarConfig(config);
    ir('assistente/' + vizinho(passo, perfil, config, +1));
  };

  const erroEl = h('p', { class: 'erro', role: 'alert' });
  const mostrarErro = (msg) => {
    erroEl.textContent = msg;
    if (erroEl.isConnected) erroEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
    else recado(msg, 3500);
  };

  const voltar = anterior ? { acao: () => ir('assistente/' + anterior) } : null;
  const etapa = h('p', { class: 'pequeno' }, `Passo ${numero} de ${lista.length}`);

  const telas = {
    nome() {
      const campo = campoTexto({ rotulo: 'Seu nome', valor: perfil.nome, aoMudar: (v) => { perfil.nome = v; } });
      return {
        titulo: 'Bem-vindo!',
        corpo: [
          h('h2', {}, 'Vamos arrumar o app para você'),
          h('p', { class: 'instrucao' }, 'Vou fazer algumas perguntas, uma de cada vez. Primeiro: qual é o seu nome?'),
          campo, erroEl,
          h('p', { class: 'pequeno', style: 'margin-top:40px' }, 'Só quer ver como o app funciona antes?'),
          botao('🧪', 'Ver um exemplo primeiro', async () => {
            const { carregarExemplo } = await import('../exemplo.js');
            await carregarExemplo();
            ir('inicio');
          })
        ],
        proximo: { acao: () => seguir(() => perfil.nome.trim().length < 2 ? 'Escreva o seu nome para continuar.' : null) },
        foco: campo.input
      };
    },

    mei() {
      const escolher = async (tem) => {
        perfil.temMEI = tem;
        await salvarPerfil(perfil);
        ir('assistente/' + vizinho('mei', perfil, config, +1));
      };
      return {
        titulo: 'Seu MEI',
        corpo: [
          h('h2', {}, 'Você já tem MEI (CNPJ) aberto?'),
          h('p', { class: 'instrucao' }, 'MEI é o CNPJ de quem trabalha por conta própria.'),
          h('div', { class: 'escolhas' },
            botao('✅', 'Sim, já tenho MEI', () => escolher(true), perfil.temMEI === true ? 'btn-principal' : ''),
            botao('❌', 'Ainda não tenho', () => escolher(false), perfil.temMEI === false ? 'btn-principal' : ''))
        ],
        proximo: perfil.temMEI === null ? null : { acao: () => seguir() }
      };
    },

    'abrir-mei'() {
      return {
        titulo: 'Abrir o MEI',
        corpo: [
          h('h2', {}, 'Como abrir ou reabrir o MEI'),
          ...passosAbrirMEI(),
          h('h3', {}, 'Já abriu?'),
          botao('✅', 'Já abri, colocar o CNPJ', async () => {
            perfil.temMEI = true;
            await salvarPerfil(perfil);
            ir('assistente/cnpj');
          })
        ],
        proximo: { texto: 'Fazer depois', acao: () => seguir() }
      };
    },

    cnpj() {
      const campo = campoTexto({
        rotulo: 'CNPJ do seu MEI', valor: mascaraCNPJ(perfil.cnpj), teclado: 'numeric',
        placeholder: '00.000.000/0000-00',
        aoMudar: (v, input) => { input.value = mascaraCNPJ(v); perfil.cnpj = input.value; input.classList.remove('invalido'); erroEl.textContent = ''; }
      });
      let avisouErro = false;
      const temLetras = botao('🔤', 'Meu CNPJ tem letras', () => {
        campo.input.setAttribute('inputmode', 'text');
        campo.input.setAttribute('autocapitalize', 'characters');
        campo.input.blur(); setTimeout(() => campo.input.focus(), 50);
        temLetras.remove();
      });
      return {
        titulo: 'CNPJ',
        corpo: [
          h('h2', {}, 'Qual é o CNPJ do seu MEI?'),
          h('p', { class: 'instrucao' }, 'Está no Certificado do MEI (CCMEI). São 14 números.'),
          campo, erroEl, temLetras
        ],
        proximo: {
          acao: () => seguir(() => {
            if (!perfil.cnpj) return 'Digite o CNPJ do seu MEI. Se ainda não abriu, toque em Voltar.';
            if (validaCNPJ(perfil.cnpj) || avisouErro) return null;
            avisouErro = true;
            campo.input.classList.add('invalido');
            return 'Esse CNPJ parece ter um número errado. Confira no Certificado do MEI. Se estiver certo, toque em Próximo de novo.';
          })
        },
        foco: campo.input
      };
    },

    abertura() {
      const previa = h('div');
      const atualizarPrevia = () => {
        if (!perfil.dataAbertura) { previa.replaceChildren(); return; }
        const anoAbertura = Number(perfil.dataAbertura.slice(0, 4));
        const ano = Math.max(new Date().getFullYear(), anoAbertura);
        const r = regras(ano);
        const teto = tetoDoAno(r, ano, perfil.dataAbertura);
        previa.replaceChildren(...[h('div', { class: 'aviso bom' },
          h('p', {}, `Aberto em ${dataBR(perfil.dataAbertura)}. Seu limite de recebimento em ${ano}: `, h('strong', {}, brl(teto)), '.'),
          teto < r.tetoAnualMEI ? h('p', { class: 'pequeno' }, `O limite é menor porque o MEI abriu durante o ano (o limite do ano inteiro é ${brl(r.tetoAnualMEI)}).`) : null)].filter(Boolean));
      };
      const campo = campoTexto({
        rotulo: 'Data de abertura', tipo: 'date', valor: perfil.dataAbertura,
        aoMudar: (v) => { perfil.dataAbertura = v; atualizarPrevia(); }
      });
      campo.input.max = `${new Date().getFullYear() + 1}-12-31`;
      atualizarPrevia();
      return {
        titulo: 'Data de abertura',
        corpo: [
          h('h2', {}, 'Em que dia o MEI foi aberto?'),
          h('p', { class: 'instrucao' }, 'Está no Certificado do MEI (CCMEI). Toque no campo para escolher a data.'),
          campo, erroEl, previa
        ],
        proximo: { acao: () => seguir(() => perfil.dataAbertura ? null : 'Escolha a data de abertura para continuar.') }
      };
    },

    telefone() {
      const campo = campoTexto({
        rotulo: 'Telefone (WhatsApp)', valor: perfil.telefone, tipo: 'tel', teclado: 'tel', placeholder: '(00) 00000-0000',
        aoMudar: (v, input) => { input.value = mascaraTelefone(v); perfil.telefone = input.value; }
      });
      return {
        titulo: 'Telefone',
        corpo: [
          h('h2', {}, 'Qual é o seu telefone?'),
          h('p', { class: 'instrucao' }, 'Ele aparece no orçamento para o cliente falar com você.'),
          campo, erroEl
        ],
        proximo: { acao: () => seguir(() => perfil.telefone.replace(/\D/g, '').length < 10 ? 'Coloque o telefone com o DDD, por exemplo (11) 91234-5678.' : null) },
        foco: campo.input
      };
    },

    cidade() {
      const campo = campoTexto({ rotulo: 'Cidade', valor: perfil.cidade, aoMudar: (v) => { perfil.cidade = v; } });
      return {
        titulo: 'Cidade',
        corpo: [
          h('h2', {}, 'Em que cidade você trabalha?'),
          h('p', { class: 'instrucao' }, 'Aparece no orçamento.'),
          campo, erroEl
        ],
        proximo: { acao: () => seguir() },
        foco: campo.input
      };
    },

    diaria() {
      const campo = campoDinheiro({ rotulo: 'Valor da diária', valor: config.diaria, aoMudar: (v) => { config.diaria = v; } });
      return {
        titulo: 'Diária',
        corpo: [
          h('h2', {}, 'Quanto você cobra por um dia de trabalho?'),
          h('p', { class: 'instrucao' }, 'Digite os números como numa calculadora: para 250 reais, digite 2 5 0 0 0.'),
          campo, erroEl
        ],
        proximo: { acao: () => seguir(() => config.diaria ? null : 'Coloque o valor da sua diária para continuar.') },
        foco: campo.input
      };
    },

    dias() {
      return {
        titulo: 'Dias de trabalho',
        corpo: [
          h('h2', {}, 'Quantos dias você trabalha por mês?'),
          h('p', { class: 'instrucao' }, 'Mais ou menos, num mês normal. Use os botões menos e mais.'),
          campoContador({ rotulo: 'Dias por mês', valor: config.diasPorMes, min: 1, max: 31, aoMudar: (v) => { config.diasPorMes = v; } })
        ],
        proximo: { acao: () => seguir() }
      };
    },

    servicos() {
      return {
        titulo: 'Preço por metro quadrado',
        corpo: [
          h('h2', {}, 'Quanto você cobra por metro quadrado?'),
          h('p', { class: 'instrucao' }, 'Coloque o preço dos serviços que você faz. O que não faz, pode tirar ou deixar em branco.'),
          blocoServicos(config, () => {})
        ],
        proximo: { acao: () => seguir() }
      };
    },

    transporte() {
      return {
        titulo: 'Transporte',
        corpo: [
          h('h2', {}, 'Como você vai para a obra?'),
          h('p', { class: 'instrucao' }, 'Em cada orçamento o app vai perguntar a distância da obra e calcular o gasto de ida e volta.'),
          botoesTransporte(config, async () => {
            await salvarConfig(config);
            ir('assistente/' + vizinho('transporte', perfil, config, +1));
          })
        ],
        proximo: config.transporte.modo ? { acao: () => seguir() } : null
      };
    },

    veiculo() {
      const modo = config.transporte.modo;
      return {
        titulo: modo === 'onibus' ? 'Passagem' : 'Gasolina',
        corpo: [
          h('h2', {}, modo === 'onibus' ? 'Quanto você gasta de ônibus por dia?' : 'Quanto custa a gasolina?'),
          h('p', { class: 'instrucao' }, modo === 'onibus'
            ? 'Some a ida e a volta de um dia de trabalho.'
            : 'Coloque o preço do litro no posto. O outro número, se não souber, deixe como está.'),
          camposTransporte(config, () => {})
        ],
        proximo: { acao: () => seguir() }
      };
    },

    custos() {
      return {
        titulo: 'Gastos do mês',
        corpo: [
          h('h2', {}, 'Seus gastos fixos por mês'),
          h('p', { class: 'instrucao' }, 'O app já calculou o boleto do MEI e as ferramentas. Se tiver outro gasto todo mês, coloque embaixo. Se não, só toque em Próximo.'),
          blocoCustos(config, () => {}, { noAssistente: true })
        ],
        proximo: { acao: () => seguir() }
      };
    },

    pronto() {
      const rateio = cartaoRateio(config, () => salvarConfig(config));
      return {
        titulo: 'Tudo pronto',
        corpo: [
          h('h2', {}, `Pronto, ${perfil.nome.split(' ')[0] || ''}!`),
          h('p', { class: 'instrucao' }, 'O app já sabe os seus preços. Veja quanto os gastos do mês pesam em cada dia de trabalho:'),
          rateio.el,
          h('p', { class: 'pequeno' }, 'Tudo isso pode ser mudado depois, no botão "Meus dados e preços".')
        ],
        proximo: {
          ico: '🏠', texto: 'Começar a usar',
          acao: async () => {
            await salvarPerfil(perfil);
            await salvarConfig(config);
            await salvarMeta('assistente', { concluido: true, concluidoEm: hojeISO() });
            ir('inicio');
          }
        }
      };
    }
  };

  const t = telas[passo]();
  montarTela({
    titulo: t.titulo,
    ajuda: 'assistente-' + passo,
    corpo: [etapa, ...t.corpo],
    voltar,
    proximo: t.proximo
  });
  if (t.foco) setTimeout(() => t.foco.focus(), 100);
}
