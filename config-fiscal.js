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
    notaObrigatoriaPF: false,         // CONFERIR — em 2026 o MEI ainda não era obrigado a dar nota para pessoa física
    dasnPrazo: "31/05",               // declaração anual (DASN-SIMEI) do ano anterior
    nfse: {                           // CONFERIR — código de tributação nacional usado no Emissor Nacional
      codigoServico: "07.02.01",
      descricaoCodigo: "Execução de obras de construção civil, por empreitada ou subempreitada"
    },
    ir: {                             // imposto de renda da pessoa física (rendimentos do ano)
      presuncaoServicos: 0.32,        // parte do faturamento de serviço que é lucro isento (LC 123, art. 14)
      isencaoAnual: 60000_00,         // CONFERIR — Lei 15.270/2025: até R$ 5 mil/mês (R$ 60 mil/ano) não paga IR
      reducaoAte: 88200_00,           // CONFERIR — entre R$ 60 mil e R$ 88,2 mil/ano o imposto é reduzido
      limiteDeclaracao: 35584_00      // CONFERIR — rendimentos tributáveis que obrigam a declarar (valor do ano-base 2025)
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
    notaObrigatoriaPF: true,          // CONFERIR — a partir de 01/01/2027
    dasnPrazo: "31/05",               // declaração anual (DASN-SIMEI) do ano anterior
    nfse: {                           // CONFERIR — código de tributação nacional usado no Emissor Nacional
      codigoServico: "07.02.01",
      descricaoCodigo: "Execução de obras de construção civil, por empreitada ou subempreitada"
    },
    ir: {                             // imposto de renda da pessoa física (rendimentos do ano)
      presuncaoServicos: 0.32,        // parte do faturamento de serviço que é lucro isento (LC 123, art. 14)
      isencaoAnual: 60000_00,         // CONFERIR — Lei 15.270/2025: até R$ 5 mil/mês (R$ 60 mil/ano) não paga IR
      reducaoAte: 88200_00,           // CONFERIR — entre R$ 60 mil e R$ 88,2 mil/ano o imposto é reduzido
      limiteDeclaracao: 35584_00      // CONFERIR — rendimentos tributáveis que obrigam a declarar (valor do ano-base 2025)
    },
    links: {                          // CONFERIR
      portalEmpreendedor: "https://www.gov.br/empresas-e-negocios/pt-br/empreendedor",
      emissorNFSe: "https://www.nfse.gov.br/EmissorNacional",
      pgmei: "https://www8.receita.fazenda.gov.br/SimplesNacional/Aplicacoes/ATSPO/pgmei.app/",
      dasn: "https://www8.receita.fazenda.gov.br/SimplesNacional/Aplicacoes/ATSPO/dasnsimei.app/Identificacao"
    }
  }
};
