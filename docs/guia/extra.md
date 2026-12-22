# Serviço a mais (extra)

**Abra esta página para:** mudar o que acontece quando o cliente pede algo a mais com a obra já fechada.

## Arquivos e funções
- `js/extra.js` (puro, testado em `tests/extra.test.js`): `SITUACOES_EXTRA`, `podeTerExtra(orc)`, `extrasDaObra(orc)`, `extrasDaEtapa`, `frasesExtras(etapa, brl)`, `diasSemExtra(etapa)`, `aprovarExtra(orc, extraId, {etapaId, nova, idItem, agora})`, `desfazerExtra(orc, extraId)`.
- `js/telas/extra.js`: `mostrar` (`#/extra/<orcId>/novo`, `/<id>`, `/<id>/mudar`), `parteExtras(orc)` (lista no detalhe da obra).
- `js/calculos.js`: `entradaPorEtapa(orc)`. `js/documentos.js`: `textoExtra({cliente, orc, extra})` (mensagem que pede a aprovação).

**Depende de:** [orcamento](orcamento.md), [cobranca-parceiro](cobranca-parceiro.md), [lucro](lucro.md), [agenda](agenda.md).

## Regras em vigor
- Só em obra aprovada, em andamento ou concluída. Caminho: anotado → enviado → aprovado ou recusado.
- `orc.extras[] {id, descricao, valor, dias, situacao, criadoEm, enviadoEm, respondidoEm}` guarda só o **pedido**. Aprovado, quem vale é o serviço dentro da etapa (`item.extra`, `item.extraId`): mudar ou tirar o serviço na etapa muda o que aparece aqui.
- Aprovado entra junto com uma etapa aberta ou numa etapa nova no fim (`etapa.extra`), sozinho ou com o parceiro. Obra concluída volta para "em andamento".
- **O valor combinado não muda sozinho:** o transporte dos dias a mais não é somado (`diasSemExtra`) e a entrada continua dividida pelos valores de antes (`entradaPorEtapa`; as etapas já cobradas não podem mudar).
- O app mostra o mínimo para os dias a mais (diária + gastos do dia + transporte) e avisa quando o valor fica abaixo.
- Aprovar duas vezes (toque duplo, ou voltar pela seta do celular) não soma de novo.
- "Tirar da obra" só antes de cobrar: o pedido volta para "esperando a resposta".
- Vai escrito como "Serviço extra" na cobrança (mensagem e PDF) e no PDF do orçamento.
- Obra concluída com dias corrigidos à mão em "Quanto rende" (`orc.diasTrabalhados`): os dias do extra somam nela.

## Decisões e mudanças (mais nova primeiro)
- D25 (v0.13.0, 22/12/2026): área criada (etapa D). A categoria de entrada "Serviço extra" virou "Bico", para não confundir.
