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
    autonomo: {                       // trabalhar SEM MEI, como autônomo no CPF (contribuinte individual)
      inssSimplificado: 0.11,         // plano simplificado: 11% do salário mínimo (só quem atende pessoa física; aposenta por idade com 1 salário mínimo)
      inssNormal: 0.20,               // plano normal: 20% do que ganhou no mês, entre o salário mínimo e o teto
      tetoINSS: 8475_55,              // CONFERIR — teto do INSS (fontes citam R$ 8.475,55 e R$ 8.537,55)
      inssVencimentoDia: 15,          // guia do INSS (GPS) vence dia 15 do mês seguinte
      codigoINSS: { simplificado: "1163", normal: "1007" }, // CONFERIR — códigos da GPS (mensal)
      carneLeao: {                    // CONFERIR — imposto de renda mensal de quem recebe de pessoa física (DARF 0190, até o último dia útil do mês seguinte)
        tabela: [[2428_80, 0, 0], [2826_65, 0.075, 182_16], [3751_05, 0.15, 394_16], [4664_68, 0.225, 675_49], [Infinity, 0.275, 908_73]],
        dependente: 189_59,           // por dependente, por mês
        descontoSimplificado: 607_20, // CONFERIR — desconto simplificado mensal (no lugar das deduções, se for maior): com ele, até R$ 5 mil no mês zera
        reducao: { desde: 2026, ate: 5000_00, maxima: 312_89, fim: 7350_00, constante: 978_62, fator: 0.133145 } // Lei 15.270/2025 (mensal)
      },
      issPadrao: 0.03                 // CONFERIR — ISS da prefeitura: cada cidade tem a sua regra (2% a 5% do serviço, valor fixo ou isento)
    },
    me: {                             // CONFERIR — virar microempresa (ME) no Simples Nacional, depois de passar do limite do MEI
      // Obra (construção civil) fica no Anexo IV: [receita dos últimos 12 meses até, alíquota, parcela a deduzir]. O INSS da empresa (CPP) fica FORA do DAS.
      anexoIV: [[180000_00, 0.045, 0], [360000_00, 0.09, 8100_00], [720000_00, 0.102, 12420_00], [1800000_00, 0.14, 39780_00], [3600000_00, 0.22, 183780_00], [4800000_00, 0.33, 828000_00]],
      cpp: 0.20,                      // INSS da empresa sobre o pró-labore (Anexo IV paga à parte)
      inssSocio: 0.11,                // INSS descontado do dono sobre o pró-labore
      limiteME: 360000_00,            // acima disso vira EPP
      contadorPadrao: 400_00,         // CONFERIR — mensalidade média de contador para ME pequena (muda muito por cidade)
      dasVencimentoDia: 20,
      opcaoAte: "31/12",               // CONFERIR — sair do MEI por opção: pedido até 31/12 vale a partir de 1º de janeiro seguinte (LC 227/2026 + Res. CGSN 190/2026: em janeiro não vale mais para o mesmo ano)
      transicao: {                    // CONFERIR — Res. CGSN 198/2026 (art. 144-G), fonte única: quem passou de R$ 81 mil em 2026 com o limite de 2027 maior
        ate20ContinuaMEI: true,         // passou até 20%: continua MEI em 2027 (paga o DAS do excesso de 2026)
        voltaSeAte: 110000_00,          // passou mais de 20% mas recebeu até isto: pode pedir para voltar ao MEI
        pedidoDe: "01/01/2027", pedidoAte: "29/01/2027"
      },
      linkSimples: "https://www8.receita.fazenda.gov.br/SimplesNacional/" // CONFERIR — portal do Simples (desenquadramento do SIMEI)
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
    autonomo: {                       // trabalhar SEM MEI, como autônomo no CPF (contribuinte individual)
      inssSimplificado: 0.11,         // plano simplificado: 11% do salário mínimo (só quem atende pessoa física; aposenta por idade com 1 salário mínimo)
      inssNormal: 0.20,               // plano normal: 20% do que ganhou no mês, entre o salário mínimo e o teto
      tetoINSS: 8475_55,              // CONFERIR — teto do INSS (fontes citam R$ 8.475,55 e R$ 8.537,55)
      inssVencimentoDia: 15,          // guia do INSS (GPS) vence dia 15 do mês seguinte
      codigoINSS: { simplificado: "1163", normal: "1007" }, // CONFERIR — códigos da GPS (mensal)
      carneLeao: {                    // CONFERIR — imposto de renda mensal de quem recebe de pessoa física (DARF 0190, até o último dia útil do mês seguinte)
        tabela: [[2428_80, 0, 0], [2826_65, 0.075, 182_16], [3751_05, 0.15, 394_16], [4664_68, 0.225, 675_49], [Infinity, 0.275, 908_73]],
        dependente: 189_59,           // por dependente, por mês
        descontoSimplificado: 607_20, // CONFERIR — desconto simplificado mensal (no lugar das deduções, se for maior): com ele, até R$ 5 mil no mês zera
        reducao: { desde: 2026, ate: 5000_00, maxima: 312_89, fim: 7350_00, constante: 978_62, fator: 0.133145 } // Lei 15.270/2025 (mensal)
      },
      issPadrao: 0.03                 // CONFERIR — ISS da prefeitura: cada cidade tem a sua regra (2% a 5% do serviço, valor fixo ou isento)
    },
    me: {                             // CONFERIR — virar microempresa (ME) no Simples Nacional, depois de passar do limite do MEI
      // Obra (construção civil) fica no Anexo IV: [receita dos últimos 12 meses até, alíquota, parcela a deduzir]. O INSS da empresa (CPP) fica FORA do DAS.
      anexoIV: [[180000_00, 0.045, 0], [360000_00, 0.09, 8100_00], [720000_00, 0.102, 12420_00], [1800000_00, 0.14, 39780_00], [3600000_00, 0.22, 183780_00], [4800000_00, 0.33, 828000_00]],
      cpp: 0.20,                      // INSS da empresa sobre o pró-labore (Anexo IV paga à parte)
      inssSocio: 0.11,                // INSS descontado do dono sobre o pró-labore
      limiteME: 360000_00,            // acima disso vira EPP
      contadorPadrao: 400_00,         // CONFERIR — mensalidade média de contador para ME pequena (muda muito por cidade)
      dasVencimentoDia: 20,
      opcaoAte: "31/12",               // CONFERIR — sair do MEI por opção: pedido até 31/12 vale a partir de 1º de janeiro seguinte (LC 227/2026 + Res. CGSN 190/2026: em janeiro não vale mais para o mesmo ano)
      linkSimples: "https://www8.receita.fazenda.gov.br/SimplesNacional/" // CONFERIR — portal do Simples (desenquadramento do SIMEI)
    },
    links: {                          // CONFERIR
      portalEmpreendedor: "https://www.gov.br/empresas-e-negocios/pt-br/empreendedor",
      emissorNFSe: "https://www.nfse.gov.br/EmissorNacional",
      pgmei: "https://www8.receita.fazenda.gov.br/SimplesNacional/Aplicacoes/ATSPO/pgmei.app/",
      dasn: "https://www8.receita.fazenda.gov.br/SimplesNacional/Aplicacoes/ATSPO/dasnsimei.app/Identificacao"
    }
  }
};
