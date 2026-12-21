# Passou do limite do MEI: virar ME

**Abra esta página para:** mexer na tela "Passou do limite: virar ME" (situação do ano, simulação dos impostos como microempresa, comparação MEI × ME × autônomo, passo a passo e documentos).

## Arquivos e funções
- `js/telas/virar-me.js`: `mostrar` (#/virar-me, título "Virar ME (microempresa)"), dois modos no segmento do topo: **antes** (`planoAntes`: quanto ainda pode receber, margem dos 20%, ritmo, campo do ano seguinte → `desenharDecisao`: pedir saída por opção até 31/12) e **passei** (`planoPassei`: situação de verdade, ou exemplos com limite +10% e +30% se ainda não passou); `passos(modo, ano, sit, r)`, `cartaoCaso`, `textoTransicao` (Res. CGSN 198/2026), `documentos()`.
- `js/calculos.js`: `situacaoExcesso(recebidoMes, teto, tolerancia)` → `{ total, teto, comMargem, excesso, falta, caso: dentro|ate20|acima20, mesPassou }`.
- `js/financas.js`: `aliquotaEfetiva(rbt12, tabela)`, `custoME({ faturamento, proLabore, contador, r })` (DAS Anexo IV + CPP 20% + INSS 11% do pró-labore + IR do pró-labore + contador), `custoExcesso({ situacao, dasMEIPagos, r })`.
- `config-fiscal.js`: bloco `me` em cada ano (`anexoIV`, `cpp`, `inssSocio`, `limiteME`, `contadorPadrao`, `dasVencimentoDia`, `opcaoAte`, `linkSimples`; em 2026 `transicao`: `ate20ContinuaMEI`, `voltaSeAte`, `pedidoDe/pedidoAte`), CONFERIR.
- Meta `virarME`: `feitos` (passos marcados), `proLabore`, `contador`. O faturamento esperado não é guardado (começa sempre pela projeção do ano).
- Entradas: botão no cartão do limite da tela inicial (fora do verde), aviso na aba Impostos acima de 70% do limite, item em "Entenda" (com e sem MEI).

**Depende de:** [fiscal](fiscal.md), [impostos-ir](impostos-ir.md) (`lerAutonomo`, `lerDeducoesIR`, `estimativaAutonomo` para comparar).

## Regras em vigor
- Modo inicial: **antes** se ainda não passou, **passei** se passou. Sem MEI no app: usa o limite cheio "como se tivesse".
- Sair por opção (LC 227/2026 + Res. CGSN 190/2026, fonte única): pedido até 31/12 vale em 1º/jan seguinte; pedido em janeiro só vale no ano seguinte. A tela mostra "faltam N dias" nos últimos 60 dias.
- Transição 2026 (Res. CGSN 198/2026, fonte única): passou até 20% em 2026 → continua MEI em 2027; passou mais de 20% com até R$ 110 mil → pode pedir o SIMEI de 01 a 29/01/2027; impostos do excesso continuam devidos.
- Prazo de avisar quem passou: até o último dia útil do mês seguinte ao que passou (nos dois casos — o mais seguro, as fontes divergem).
- O limite conta só Recebidos (`situacao: 'recebido'`), não lançamentos de Finanças.
- Até 20% acima do limite: continua MEI até 31/12, DAS a mais = excesso × 1ª alíquota do Anexo IV (4,5%), vira ME em 1º/jan (salvo a transição 2026).
- Mais de 20%: perde o MEI desde 1º/jan (ou da abertura); estimativa = DAS de ME do ano todo − DAS do MEI já pagos (sem juros/multa); comunicar até o último dia útil do mês seguinte ao que passou dos 20%.
- Simulação usa as regras do **ano seguinte**. Obra = Anexo IV: o INSS da empresa (CPP 20%) é pago fora do DAS; pró-labore padrão = 1 salário mínimo; contador padrão R$ 400/mês.
- Comparação: MEI (DAS × 12, "não cabe" acima do limite do ano seguinte), ME (`custoME`), autônomo (`estimativaAutonomo` com o recebido ÷ 12 e os ajustes da tela Sem MEI). Se já passou e o valor cabe no limite do ano seguinte, a tela manda perguntar ao contador se dá para continuar/voltar ao MEI.

## Em aberto / não testado
- Alíquota do DAS do excesso para obra (Anexo IV 1ª faixa) e prazos: conferir com contador/Sebrae.

## Decisões e mudanças (mais nova primeiro)
- D21 (v0.9.1, 21/12/2026): modos "mudar antes (sem multa)" e "já passei"; exemplos dos dois casos quando ainda não passou; funciona sem MEI; saída por opção até 31/12; transição 2026 → 2027. Motivo: o usuário quer migrar antes de passar e não conseguia ver a tela completa.
- D20 (v0.9.0, 21/12/2026): área criada.
