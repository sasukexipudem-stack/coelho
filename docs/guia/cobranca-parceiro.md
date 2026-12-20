# Cobrança de etapa e parceiro

**Abra esta página para:** mudar o cadastro do parceiro, o calendário de dias, a divisão do pagamento, a mensagem/PDF de cobrança ou o recibo para o parceiro.

## Arquivos e funções
- `js/telas/parceiro.js` (rota `#/parceiro`): `formParceiro(p, aoMudar)` (reusado dentro da etapa), `mostrar`.
- `js/telas/dias.js` (rota `#/dias/<orcId>/<etapaId>[/<AAAA-MM>]`): botão "trabalhou hoje" + calendário do mês.
- `js/telas/cobrar.js` (rota `#/cobrar/<orcId>/<etapaId>`): etapa aberta → mostra divisão e confirma; etapa cobrada → WhatsApp, PDF, recibo, destravar.
- `js/calculos.js`: `ratearEntrada(entrada, valores)`, `dividirEtapa({valorEtapa, descontoEntrada, dias, diariaParceiro})` → `{aCobrar, parteParceiro, parteResponsavel, bloqueio}`.
- `js/documentos.js`: `textoCobranca`, `pdfCobranca`, `reciboEtapa` (arquivo `.txt` com JSON, `tipo: 'coelho-recibo-etapa'`), `lerRecibo`.

**Depende de:** [orcamento](orcamento.md), [recebimentos](recebimentos.md), [dados](dados.md).

## Regras em vigor
- Parte do parceiro = dias marcados × diária dele (+ ajudante, se a etapa diz que ele paga: `diasAjudante × diariaAjudante`, campo `ajudanteParceiro`). Parte do responsável = (valor da etapa − parte da entrada) − parte do parceiro.
- Etapa com `equipe: 'eu'` não tem parceiro na cobrança, mesmo com `parceiroId` antigo.
- Entrada é descontada de cada etapa na proporção do valor (`ratearEntrada`; a última leva o resto).
- Bloqueia (`bloqueio`): `prejuizo` se diárias do parceiro ≥ valor da etapa; `entrada` se não cabem no que falta o cliente pagar.
- Confirmar: grava `etapa.divisao` (foto dos valores), `situacao 'cobrada'`, `cobradaEm`, e cria recebimento `a-receber` **só da parte do responsável** (com o cliente como tomador). Orçamento vira `andamento` ou `concluido`.
- O cliente paga dois Pix: um para cada. Cada um emite a sua nota.
- Recibo para o parceiro: `.txt` (o Chrome não compartilha `.json`). `reciboId = etapaId@cobradaEm` evita lançar duas vezes.
- Destravar: só se nenhum recebimento da etapa (pode ter partes) foi marcado como recebido; apaga todos os da etapa; avisa se o recibo já foi mandado.
- Calendário: não deixa marcar dia futuro; avisa se o dia já está em outra etapa da mesma obra; travado depois de cobrada.

## Em aberto / não testado
- Envio real pelo WhatsApp (Web Share com arquivo) só no celular.

## Decisões e mudanças (mais nova primeiro)
- D18 (v0.7.0, 20/12/2026): `dividirEtapa` aceita `ajudanteParceiro`; o recibo leva `ajudante`. Texto de cobrança: "Se precisar de nota fiscal, é só pedir".
- D13 (v0.3.0, 18/12/2026): destravar procura todos os recebimentos da etapa (pagamento em partes).
- D11 (v0.2.0, 18/12/2026): exportar o orçamento inteiro entre parceiros (antigo 5.8) saiu; no lugar, recibo por etapa. Store `parceiros` (banco v2).
