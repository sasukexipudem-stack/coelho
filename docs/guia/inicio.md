# Tela inicial

**Abra esta página para:** mudar a barra do limite do MEI, a projeção, os avisos ou a ordem do que aparece no Início.

## Arquivos e funções
`js/telas/inicio.js`: `recebidoNoAno(lista, ano)`, `cartaoTeto(perfil, recebido, hoje)`, `avisoExemplo()`, `pendencias(...)` (itens de "Precisa de atenção": obrigações, notas, contas da casa, preços, backup), `mostrar()`.

De outras telas: `linhasDoDia` e `avisosDaAgenda` (`agenda.js`), `cartaoGastar` (`gastar.js`), `linhaReserva` (`reserva.js`), `receber` (`mais.js`).

**Depende de:** [fiscal](fiscal.md) (teto, faixa, projeção), [dados](dados.md), [agenda](agenda.md), [gastar-reserva](gastar-reserva.md).

## Regras em vigor
- Ordem: painel do mês (`.mes`: recebido, falta receber e "Você tem hoje" ou, sem saldo informado, quanto sobrou), lançar, **Posso gastar hoje**, exemplo, Hoje, Precisa de atenção, obras, limite/dívidas/reserva, Aprenda.
- Cartão do limite: sem MEI → aviso com botão para Meus dados. MEI que abre num ano futuro → "começa a contar em …". Senão: recebido / teto (%), barra colorida, texto do que fazer por faixa, projeção (só com 30+ dias e recebido > 0), limite com margem de 20% quando passou.
- Limite soma só recebimentos com `situacao 'recebido'` e `data` no ano.
- Backup: aviso "Você ainda não fez backup" / "Faz X dias…" quando tem dados de verdade e passou de 7 dias (ver [backup](backup.md)).
- Obrigações: um cartão só com até 3 atrasadas/chegando (vermelho se tem atrasada) e "X notas fiscais para emitir".
- Avisos: regras do ano faltando no config (vermelho), diária vazia, serviços sem preço, "Falta receber R$ X" (cobranças a receber).
- Lançar: Novo orçamento, Recebi, Gastei.

## Em aberto / não testado
- Nada por enquanto.

## Decisões e mudanças (mais nova primeiro)
- D25 (v0.13.0, 22/12/2026): cartão "Posso gastar hoje", linha da reserva e "Você tem hoje" no painel. Sem nome no perfil, o título é só "Olá!".
- D24 (v0.12.0, 22/12/2026): "Hoje" (obra e compromissos do dia; some quando não tem nada) e até 4 avisos da agenda em "Precisa de atenção", que abrem direto a folha para resolver.
- D22 (v0.10.0, 22/12/2026): ordem nova — painel do mês (`.mes`: recebido, falta receber, sobrou), lançar (`.lancar`), atenção, obras com `tijolos`, limite do MEI, dívidas e guia. Faixa amarela do limite em amarelo (vermelho só de 90% para cima ou quando passou). Saiu a lista "Falta receber" (está no painel e no "Recebi").
- D17 (v0.6.0, 20/12/2026): virou painel: números do mês (recebido, a receber, conta pessoal, dívidas), limite compacto, atalhos, "Precisa de atenção" (obrigações, notas, contas da casa vencendo, backup), obras e o que falta receber.
- D16 (v0.5.0, 19/12/2026): lembrete de backup.
- D15 (v0.4.0, 19/12/2026): cartão das obrigações e notas; botão Obrigações ligado com contador. Tirar o exemplo recarrega o app.
- D14 (v0.3.0, 18/12/2026): faixa laranja `avisoExemplo()` com "Tirar o exemplo" quando os dados de exemplo estão ligados.
- D12 (v0.2.0, 18/12/2026): botões ligados às telas novas; limite conta só o que foi recebido; aviso do que falta receber.
- D6 (v0.1.0, 18/12/2026): barra do limite já ligada ao store `recebimentos` (vazio até a fase 3).
