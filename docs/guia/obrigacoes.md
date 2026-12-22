# Obrigações do MEI (DAS, relatório, DASN) e lembretes

**Abra esta página para:** mudar a tela "Obrigações do mês", os prazos, o passo a passo do DAS ou da declaração anual (DASN-SIMEI), as marcas "já fiz" ou o lembrete no celular.

## Arquivos e funções
- `js/obrigacoes.js` (puro, com teste em `tests/obrigacoes.test.js`): `diasAte`, `somarMeses`, `somarDias`, `situacaoPrazo(prazo, hoje, feito, {urgenteDias})`, `listarObrigacoes({hoje, abertura, desde, feitos, regrasDe, recebidosNoAno})`, `obrigacoesUrgentes`, `notasPendentes`, `agendaLembretes`, `descricaoNota`, `valorParaSite`.
- `js/lembretes.js`: `carregarObrigacoes()` (lê o banco, monta a lista e grava a agenda dos próximos ~3 meses em meta `lembretes`), `estadoLembretes()`, `ligarLembretes()`, `desligarLembretes()`.
- `js/telas/obrigacoes.js` (rota `#/obrigacoes`): seções Atrasados / Agora / Próximos, cartão das notas, cartão do lembrete. `textoPrazo(o, hoje)` também é usado na tela inicial.
- `js/telas/guias.js`: `mostrarDAS` (rota `#/das/<AAAA-MM competência>`), `mostrarDASN` (rota `#/dasn/<ano>`).
- `js/dados.js`: `listarFeitos()`, `marcarFeito(id, feito)`, `obrigacoesDesde()`.
- `sw.js`: `verLembretes()` em `periodicsync` (tag `lembretes`) e `notificationclick` (abre `#/obrigacoes`).

**Depende de:** [fiscal](fiscal.md) (valor do DAS, prazos, links), [recebimentos](recebimentos.md) (soma da DASN), [nota-fiscal](nota-fiscal.md), [dados](dados.md).

## Regras em vigor
- Ids das marcas (store `checklist`): `das-AAAA-MM`, `relatorio-AAAA-MM` (competência), `dasn-AAAA` (ano declarado).
- Mensal: DAS e relatório da competência vencem no dia `das.vencimentoDia` (20) do mês seguinte. Lista desde `meta.obrigacoes.desde` (mês em que começou a usar o app; no máximo 24 meses para trás) e nunca antes do mês de abertura do MEI. O mês corrente entra como "Próximo".
- Anual: DASN do ano anterior (prazo `dasnPrazo`, 31/05), urgente 15 dias antes; a do ano atual aparece em "Próximos" com o total até agora. Se o app começou depois de janeiro, a tela da DASN avisa que falta somar o que veio antes.
- Situação: feito / atrasado / urgente (≤ 5 dias) / aberto / futuro. Relatório se marca na lista ("Já guardei") ou na tela do relatório; DAS e DASN no fim do passo a passo. Tudo dá para desfazer.
- Sem MEI ou sem data de abertura: a tela só mostra o aviso para ir a Meus dados.
- Lembrete: só com permissão de notificação. Com app instalado e `periodic-background-sync`, o SW avisa 1 vez por dia o que tem `avisarDe ≤ hoje` (3 dias antes; DASN 15 dias). Sem isso, os avisos ficam na tela inicial.
- DAS marcado como pago lança o gasto da empresa e usa o que estava separado para ele (`lancarDASPago` em `js/dados.js`, ver [gastar-reserva](gastar-reserva.md)); desmarcar desfaz. O guia do DAS mostra quanto já está separado.
- Com exemplo ligado, `marcarFeito` grava `exemplo: true` (sai junto com o exemplo).

## Em aberto / não testado
- Notificação de verdade e periodic sync só testam no celular com o app instalado.
- Links do PGMEI e da DASN marcados `CONFERIR` em `config-fiscal.js`.

## Decisões e mudanças (mais nova primeiro)
- D25 (v0.13.0, 22/12/2026): DAS pago entra sozinho em Finanças; "Já separado" no guia do DAS.
- D15 (v0.4.0, 19/12/2026): criado na fase 4 — tela de obrigações, guias do DAS e da DASN, marcas no checklist, lembrete por notificação com agenda de 3 meses.
