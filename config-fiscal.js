// config-fiscal.js — regras fiscais do MEI, separadas por ano.
//
// Para um ano novo: copie o bloco do ano anterior, troque o número do ano,
// mude os valores e marque com // CONFERIR o que precisa validar com o contador/Sebrae.
// Se o app for aberto num ano que não está aqui, ele usa o último ano cadastrado
// e mostra um aviso na tela inicial.
//
// Valores em dinheiro estão em CENTAVOS: 110000_00 = R$ 110.000,00 e 5_00 = R$ 5,00.

export const FISCAL = {
  2026: {
    tetoAnualMEI: 81000_00,           // LC 123/2006, art. 18-A
    toleranciaExcesso: 0.20,          // até 20% acima: paga diferença e vira ME no ano seguinte; acima disso: desenquadramento retroativo
    salarioMinimo: 1621_00,           // CONFERIR — salário mínimo de 2026
    das: {
      inss: 0.05,                     // 5% do salário mínimo
      iss: 5_00,                      // serviço
      cbsIbs: 0,                      // CONFERIR — CBS/IBS no DAS só a partir de 2027
      vencimentoDia: 20
    },
    notaObrigatoriaPF: false,         // MEI não precisa dar nota para pessoa física, só se o cliente pedir (para empresa/CNPJ, sempre)
    dasnPrazo: "31/05",               // declaração anual (DASN-SIMEI) do ano anterior
    nfse: {                           // CONFERIR — código de tributação nacional usado no Emissor Nacional
      codigoServico: "07.02.01",
      descricaoCodigo: "Execução de obras de construção civil, por empreitada ou subempreitada"
    },
    ir: {                             // imposto de renda da pessoa física (rendimentos do ano)
      presuncaoServicos: 0.32,        // parte do faturamento de serviço que é lucro isento (LC 123, art. 14)
      isencaoAnual: 60000_00,         // CONFERIR — Lei 15.270/2025: até R$ 5 mil/mês (R$ 60 mil/ano) não paga IR
      reducaoAte: 88200_00,           // CONFERIR — entre R$ 60 mil e R$ 88,2 mil/ano o imposto é reduzido
      limiteDeclaracao: 35584_00,     // CONFERIR — rendimentos tributáveis que obrigam a declarar (valor do ano-base 2025)
      // CONFERIR — tabela anual = tabela mensal de maio/2025 × 12: [até, alíquota, parcela a deduzir] em centavos
      tabelaAnual: [[29145_60, 0, 0], [33919_80, 0.075, 2185_92], [45012_60, 0.15, 4729_92], [55976_16, 0.225, 8105_88], [Infinity, 0.275, 10904_76]],
      deducaoDependente: 2275_08,     // CONFERIR — por dependente, por ano (modelo completo)
      descontoSimplificadoMax: 16754_34, // CONFERIR — modelo simplificado: 20% dos rendimentos, até este valor
      // CONFERIR — Lei 15.270/2025, art. 3º: redução anual. Até isencaoAnual: até `maxima` (zera o imposto);
      // até reducaoAte: constante − fator × rendimentos tributáveis. Sempre limitada ao imposto calculado.
      reducao: { desde: 2026, maxima: 2694_15, constante: 8429_73, fator: 0.095575 }
    },
    links: {                          // CONFERIR
      portalEmpreendedor: "https://www.gov.br/empresas-e-negocios/pt-br/empreendedor",
      emissorNFSe: "https://www.nfse.gov.br/EmissorNacional",
      pgmei: "https://www8.receita.fazenda.gov.br/SimplesNacional/Aplicacoes/ATSPO/pgmei.app/",
      dasn: "https://www8.receita.fazenda.gov.br/SimplesNacional/Aplicacoes/ATSPO/dasnsimei.app/Identificacao"
    }
  },

  2027: {
    tetoAnualMEI: 110000_00,          // LC 238/2026 (2028: 140.000)
    toleranciaExcesso: 0.20,          // até 20% acima: paga diferença e vira ME no ano seguinte; acima disso: desenquadramento retroativo
    salarioMinimo: 1741_00,           // CONFERIR
    das: {
      inss: 0.05,                     // 5% do salário mínimo
      iss: 5_00,                      // serviço
      cbsIbs: 1_00,                   // CONFERIR (≈ R$ 0,994 CBS + R$ 0,006 IBS)
      vencimentoDia: 20
    },
    notaObrigatoriaPF: false,         // CONFERIR — Resolução CGSN 190/2026 pode obrigar nota para pessoa física a partir de 2027 (ou a DASN valer como documento). Pedido do usuário: só quando o cliente pedir. Se for confirmado, mude para true.
    dasnPrazo: "31/05",               // declaração anual (DASN-SIMEI) do ano anterior
    nfse: {                           // CONFERIR — código de tributação nacional usado no Emissor Nacional
      codigoServico: "07.02.01",
      descricaoCodigo: "Execução de obras de construção civil, por empreitada ou subempreitada"
    },
    ir: {                             // imposto de renda da pessoa física (rendimentos do ano)
      presuncaoServicos: 0.32,        // parte do faturamento de serviço que é lucro isento (LC 123, art. 14)
      isencaoAnual: 60000_00,         // CONFERIR — Lei 15.270/2025: até R$ 5 mil/mês (R$ 60 mil/ano) não paga IR
      reducaoAte: 88200_00,           // CONFERIR — entre R$ 60 mil e R$ 88,2 mil/ano o imposto é reduzido
      limiteDeclaracao: 35584_00,     // CONFERIR — rendimentos tributáveis que obrigam a declarar (valor do ano-base 2025)
      // CONFERIR — tabela anual = tabela mensal de maio/2025 × 12: [até, alíquota, parcela a deduzir] em centavos
      tabelaAnual: [[29145_60, 0, 0], [33919_80, 0.075, 2185_92], [45012_60, 0.15, 4729_92], [55976_16, 0.225, 8105_88], [Infinity, 0.275, 10904_76]],
      deducaoDependente: 2275_08,     // CONFERIR — por dependente, por ano (modelo completo)
      descontoSimplificadoMax: 16754_34, // CONFERIR — modelo simplificado: 20% dos rendimentos, até este valor
      // CONFERIR — Lei 15.270/2025, art. 3º: redução anual. Até isencaoAnual: até `maxima` (zera o imposto);
      // até reducaoAte: constante − fator × rendimentos tributáveis. Sempre limitada ao imposto calculado.
      reducao: { desde: 2026, maxima: 2694_15, constante: 8429_73, fator: 0.095575 }
    },
    links: {                          // CONFERIR
      portalEmpreendedor: "https://www.gov.br/empresas-e-negocios/pt-br/empreendedor",
      emissorNFSe: "https://www.nfse.gov.br/EmissorNacional",
      pgmei: "https://www8.receita.fazenda.gov.br/SimplesNacional/Aplicacoes/ATSPO/pgmei.app/",
      dasn: "https://www8.receita.fazenda.gov.br/SimplesNacional/Aplicacoes/ATSPO/dasnsimei.app/Identificacao"
    }
  }
};
