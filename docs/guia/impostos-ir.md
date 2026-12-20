# Impostos, imposto de renda e guias (aprender)

**Abra esta página para:** mexer na aba Impostos, na estimativa do imposto de renda ou nos textos explicativos (caminho do dinheiro, receber, pagar, organizar, impostos, IR, pagar menos imposto).

## Arquivos e funções
- `js/telas/impostos.js`: `mostrar` (#/impostos: DAS do mês, limite, notas, IR, "Para fazer", quanto paga de imposto), `mostrarIR` (#/ir[/ano]).
- `js/telas/aprender.js`: `TEMAS`, `ORDEM_TEMAS`, `mostrar` (#/aprender[/tema]).
- `js/financas.js`: `estimativaIR({faturamento, despesas, outrosRendimentos, ir})`.
- `config-fiscal.js`: bloco `ir` em cada ano (`presuncaoServicos`, `isencaoAnual`, `reducaoAte`, `limiteDeclaracao`), todos `// CONFERIR`.

**Depende de:** [fiscal](fiscal.md), [obrigacoes](obrigacoes.md), [financas](financas.md).

## Regras em vigor
- IR do MEI: lucro = recebido − gastos PJ; isento = 32% do recebido (serviço); tributável = lucro − isento (mín. 0) + outros rendimentos.
- Lei 15.270/2025 (a partir de 2026): até R$ 60 mil/ano não paga; até R$ 88,2 mil tem redução. Declaração obrigatória se tributável > `limiteDeclaracao`.
- Tudo é estimativa: a tela sempre manda conferir com contador/Sebrae em caso de outros rendimentos.

## Em aberto / não testado
- `limiteDeclaracao` de 2027 (ano-base 2026) ainda não saiu: repetido do ano anterior, CONFERIR.

## Decisões e mudanças (mais nova primeiro)
- D17 (v0.6.0, 20/12/2026): área criada (fase 6).
