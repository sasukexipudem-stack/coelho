# Fiscal: regras do MEI e contas

**Abra esta página para:** mudar valor do ano (teto, salário mínimo, DAS), ano novo, teto proporcional, faixas da barra, projeção, rateio dos custos.

## Arquivos e funções
- `config-fiscal.js`: `FISCAL[ano]` → `tetoAnualMEI, toleranciaExcesso, salarioMinimo, das{inss, iss, cbsIbs, vencimentoDia}, notaObrigatoriaPF, dasnPrazo, nfse{codigoServico, descricaoCodigo}, links{portalEmpreendedor, emissorNFSe, pgmei}`.
- `js/calculos.js` (puro, testado em `tests/calculos.test.js`): `regrasDoAno`, `dasMensal`, `equipamentoMensal`, `custoFixoMensal`, `custoPorDia`, `custoDeslocamento`, `tetoDoAno`, `tetoComTolerancia`, `faixaTeto`, `projecaoAnual`.

**Depende de:** nada.

## Regras em vigor
- Anos cadastrados: **2026** (teto 81.000, SM 1.621 CONFERIR, sem CBS/IBS) e **2027** (teto 110.000 pela LC 238/2026, SM 1.741 CONFERIR, CBS/IBS R$ 1,00). Ano que falta: usa o último anterior e a tela inicial avisa (`aproximado: true`).
- DAS = `round(SM × 5%) + ISS R$ 5 + CBS/IBS`. 2026: R$ 86,05. 2027: R$ 93,05.
- Teto proporcional: aberto no ano → `teto × meses / 12`, contando o mês de abertura inteiro; aberto antes → cheio; aberto depois → 0 (tela mostra "começa a contar em …").
- Faixas: verde < 70%, amarelo 70–90%, vermelho ≥ 90%, `passou` > 100%, `grave` > 100% + tolerância (20%).
- Projeção: recebido ÷ dias decorridos (desde 1/1 ou abertura) × dias do período até 31/12; `poucosDados` com menos de 30 dias (a tela não mostra).
- Rateio: custo fixo = DAS do ano atual + `equipamentoMensal(custos.equipamentos)` + `custos.outros`; por dia = `ceil(fixo / diasPorMes)`. **Transporte não entra no custo fixo.**
- `equipamentoMensal`: soma `preco / meses` dos itens com `usa`, arredonda só no fim.
- `custoDeslocamento(transporte, km, dias)`: carro/moto = `round(km × 2 × dias × precoCombustivel / kmPorLitro)`; ônibus = `passagemDia × dias`; nenhum = 0. Usado no orçamento (fase 2) e no exemplo "30 km, 5 dias" da tela de transporte.
- Código de serviço NFS-e `07.02.01` está marcado CONFERIR.

## Em aberto / não testado
- Todos os `// CONFERIR` do `config-fiscal.js` com contador/Sebrae.

## Decisões e mudanças (mais nova primeiro)
- D20 (v0.9.0, 21/12/2026): `situacaoExcesso` e bloco `me` (Simples, Anexo IV) no config. Ver [virar-me](virar-me.md).
- D17 (v0.6.0, 20/12/2026): bloco `ir` por ano (Lei 15.270/2025), CONFERIR. Ver [impostos-ir](impostos-ir.md).
- D15 (v0.4.0, 19/12/2026): link `dasn` (DASN-SIMEI) em `links`, CONFERIR. Prazos e passos em [obrigacoes](obrigacoes.md).
- D10 (v0.2.0, 18/12/2026): contas de orçamento e divisão em `calculos.js` (ver [orcamento](orcamento.md) e [cobranca-parceiro](cobranca-parceiro.md)). Só a parte do responsável entra no faturamento dele.
- D9 (v0.1.1, 18/12/2026): transporte saiu do custo fixo mensal (depende da distância de cada obra) → `custoDeslocamento` por orçamento; ferramentas/EPI viraram lista com preço e duração → `equipamentoMensal`. Motivo: o pedreiro não sabe dizer esses valores por mês.
- D3 (v0.1.0, 18/12/2026): bloco 2026 acrescentado (o MEI pode reabrir ainda em 2026); `nfse.codigoServico` no config.
