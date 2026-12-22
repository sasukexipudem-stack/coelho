# Quanto posso gastar hoje e dinheiro guardado

**Abra esta página para:** mudar o número "Posso gastar hoje", a reserva dos meses fracos ou o DAS separado a cada recebimento.

## Arquivos e funções
- `js/gastar.js` (puro, testado em `tests/gastar.test.js`): `podeGastar(...)` → `{ate, dias, itens, tem, preso, livre, gastou, porDia, valor, falta}`, `ateQuando`, `saldoAgora`, `efeitoNaConta(m)`, `gastoDoDia`, `oQueVence`, `venceEm(mes, dia)`, `mesDoPagamento(m)`.
- `js/reserva.js` (puro, `tests/reserva.test.js`): `RESERVA_PADRAO`, `guardado({movimentos, inicial})` → `{reserva, das, totalDAS}`, `dasEmAberto`, `repartirDAS`, `quantoSeparar`, `diasDeReserva`.
- `js/telas/gastar.js`: `mostrar` (`#/gastar`), `carregarGastar(...)`, `cartaoGastar(g)` (início e Finanças).
- `js/telas/reserva.js`: `mostrar` (`#/reserva`), `linhaReserva` (início e Finanças), `blocoSeparar(r)` (folha "Recebido").
- `js/dados.js`: `lerReserva`, `salvarReserva`; `marcarFeito('das-…')` chama `lancarDASPago`.

**Depende de:** [financas](financas.md) (contas, dívidas, salário), [obrigacoes](obrigacoes.md) (DAS em aberto), [clientes](clientes.md) (folha "Recebido"), [dados](dados.md).

## Regras em vigor
### Posso gastar hoje
- A pessoa diz quanto tem (conta pessoal + bolso) e o app anda sozinho com o que ela lança. Meta `saldo {valor, dia, quando, ate}`; `ate` vazio = véspera do próximo salário (sem dia de salário, fim do mês).
- Conta: tem hoje − o que vence até lá (contas da casa, parcelas, DAS que falta separar) = livre. Livre ÷ dias que faltam, em reais cheios = parte de cada dia. O número é a parte de hoje menos o que já gastou hoje.
- Conta paga só sai da lista com lançamento. Conta do mês que vem paga antes guarda `contaMes`. Contas da PJ não entram; o DAS entra uma vez só, mesmo se também for conta fixa.
- Com 7 dias sem conferir, pergunta se ainda tem aquele valor. Salário do mês que não foi lançado: aviso com botão.

### Dinheiro guardado
- O app **só anota**: quem move o dinheiro é a pessoa, no banco. Movimento `{tipo: 'reserva', para: 'das'|'reserva', sentido: 'guardar'|'tirar', conta, ref (mês do DAS), valor, data}`. Não conta como gasto, mas sai do saldo da conta.
- Meta `reserva {pct, das, lembrar, meta, inicial}`. Sugestão a cada "Recebi": primeiro o DAS em aberto (até 30% do que entrou), depois `pct` do valor, até a meta. Recebimento com mais de 7 dias não pergunta.
- DAS marcado como pago lança o gasto na PJ e tira do guardado o que estava separado (`dasPago`). Desmarcar desfaz os dois. Se o DAS do mês já foi lançado à mão, não lança de novo.
- Meta sugerida: 1 ou 3 meses do que a casa gasta. Com dívida de 3% ao mês ou mais, o conselho é juntar R$ 500 e depois adiantar a dívida (igual ao de Aprender).
- O salário sugerido (`sugestaoRetirada`) usa a porcentagem escolhida aqui; sem ela, 15%.

## Em aberto / não testado
- O número depende de a pessoa lançar os gastos. Não há ligação com banco.

## Decisões e mudanças (mais nova primeiro)
- D25 (v0.13.0, 22/12/2026): área criada (etapa D). `situacaoConta` e `pagarConta` foram de `financas.js` para `js/telas/contas.js`; "Paguei hoje" ou "Paguei no dia X" quando a conta já venceu.
