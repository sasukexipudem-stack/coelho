# Clientes (ficha) e recibo de pagamento

**Abra esta página para:** mudar a lista de clientes, a ficha de um (quanto pagou, quanto deve, ligar/WhatsApp/mapa) ou o recibo "Recebi de…" em PDF.

## Arquivos e funções
- `js/clientes.js` (puro, testado em `tests/clientes.test.js`): `chaveNome(s)` (nome sem acento nem maiúscula, para comparar), `contaDoCliente(cliente, orcs, recebimentos)` → `{obras, emObra, pagamentos, aReceber, entradas, pagou, deve, ultimo}`, `linkTelefone`, `linkMapa(endereco, cidade)`.
- `js/telas/clientes.js`: `mostrarLista` (`#/clientes`, terceira aba de Orçamentos) e `mostrar` (`#/cliente/<id>` ou `/novo`). Usados por outras telas: `camposCliente(c, aoMudar, {cpfSempre})` (passo do cliente no orçamento) e `botoesContato(c, perfil, {ficha})` (detalhe da obra).
- `js/telas/recibo.js`: `mandarRecibo(r)` (monta e compartilha), `depoisDeReceber(r, resta)` (folha "Recebido", com o recibo e o "Separe antes de gastar").
- `js/documentos.js`: `pdfRecibo({perfil, cliente, r, orc, falta, restante})`, `motivoPagamento`. `js/extenso.js` (puro, `tests/extenso.test.js`): `numeroPorExtenso`, `reaisPorExtenso(centavos)`.
- `js/telas/orcamento.js`: `novoPara(clienteId)`. `js/telas/recebimentos.js`: `cartaoAReceber(r, recarregar)`.

**Depende de:** [orcamento](orcamento.md), [recebimentos](recebimentos.md), [gastar-reserva](gastar-reserva.md) (`blocoSeparar`), [dados](dados.md).

## Regras em vigor
- "Já pagou" e "Falta pagar" são só o que é de quem usa o app: a parte do parceiro o cliente paga direto a ele.
- "Falta pagar" = recebimentos a receber + entrada combinada e ainda não recebida (só obra aprovada ou em andamento).
- Recebimento de obra é do cliente do orçamento. Serviço sem orçamento: vale o `clienteId` ou, sem ele, o nome igual (`chaveNome`). Recibo de parceiro nunca entra (é cliente de outra pessoa).
- Cliente com orçamento não pode ser apagado. Sem orçamento, pode, e o que ele pagou continua em Recebidos.
- Mapa: junta a cidade do perfil quando o endereço não diz nenhuma. Ligar e WhatsApp só aparecem com número completo.
- Recibo: só de dinheiro já recebido. Diz valor por extenso, forma, dia e motivo; se pagou só parte da etapa, diz quanto falta. Traz "não é nota fiscal" ou o número da nota emitida. Sem nome de quem pagou, o app pergunta e guarda.
- Não confundir com o recibo da etapa para o app do parceiro (`reciboEtapa`, ver [cobranca-parceiro](cobranca-parceiro.md)).

## Em aberto / não testado
- Os botões de ligar e mapa abrindo os apps de verdade (só no celular).

## Decisões e mudanças (mais nova primeiro)
- D25 (v0.13.0, 22/12/2026): área criada (etapa D). A data de pagamento do recibo é a do recebimento; a data embaixo, onde assina, é a do dia em que o PDF foi feito.
