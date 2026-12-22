# Cobrança de etapa e parceiro

**Abra esta página para:** mudar o Pix (chave, código com valor, QR Code), o cadastro do parceiro, o calendário de dias, a divisão do pagamento, a mensagem/PDF de cobrança ou o recibo para o parceiro.

## Arquivos e funções
- `js/telas/parceiro.js` (rota `#/parceiro`): `formParceiro(p, aoMudar)` (reusado dentro da etapa), `mostrar`.
- `js/telas/dias.js` (rota `#/dias/<orcId>/<etapaId>[/<AAAA-MM>]`): botão "trabalhou hoje" + calendário do mês.
- `js/telas/cobrar.js` (rota `#/cobrar/<orcId>/<etapaId>`): etapa aberta → mostra divisão e confirma; etapa cobrada → WhatsApp, PDF, código Pix de cada um, recibo, destravar.
- `js/calculos.js`: `ratearEntrada(entrada, valores)`, `dividirEtapa({valorEtapa, descontoEntrada, dias, diariaParceiro})` → `{aCobrar, parteParceiro, parteResponsavel, bloqueio}`.
- `js/pix.js` (puro, testado em `tests/pix.test.js`): `lerChavePix(texto, {cpf, telefone})` → `{tipo, chave, mostrar}` (`tipo` `duvida` = 11 números que servem para celular e CPF; `null` = não reconheceu), `codigoPix({chave, valor, nome, cidade, id})`, `pixDe(pessoa, valor, id)` → `{tipo, mostrar, codigo}`, `crc16`, `validaCPF`, `NOME_TIPO_CHAVE`.
- `js/qr.js` (puro): `gerarQR(texto)` → matriz (nível M, versões 1 a 20, sem a margem branca), `faixasQR(matriz)` → `[{x, y, w}]` para desenhar.
- `js/telas/pix.js`: `campoPix` (campo da chave que mostra o que entendeu), `cartaoPix` (QR + mandar + copiar; `null` se a chave não serve), `abrirPix` (o mesmo, em janela), `desenhoQR`.
- `js/documentos.js`: `pagamentos({perfil, parceiro, divisao, recebido})` (só quem ainda tem a receber), `idPix(orc, etapa)`, `textoCobranca`, `pdfCobranca`, `reciboEtapa` (arquivo `.txt` com JSON, `tipo: 'coelho-recibo-etapa'`), `lerRecibo`.

**Depende de:** [orcamento](orcamento.md), [recebimentos](recebimentos.md), [dados](dados.md).

## Regras em vigor
- Parte do parceiro = dias marcados × diária dele (+ ajudante, se a etapa diz que ele paga: `diasAjudante × diariaAjudante`, campo `ajudanteParceiro`). Parte do responsável = (valor da etapa − parte da entrada) − parte do parceiro.
- Etapa com `equipe: 'eu'` não tem parceiro na cobrança, mesmo com `parceiroId` antigo.
- Entrada é descontada de cada etapa na proporção do valor (`entradaPorEtapa`, que usa `ratearEntrada`; a última leva o resto). Serviço a mais não entra nessa divisão ([extra](extra.md)).
- Bloqueia (`bloqueio`): `prejuizo` se diárias do parceiro ≥ valor da etapa; `entrada` se não cabem no que falta o cliente pagar.
- Confirmar: grava `etapa.divisao` (foto dos valores), `situacao 'cobrada'`, `cobradaEm`, e cria recebimento `a-receber` **só da parte do responsável** (com o cliente como tomador). Orçamento vira `andamento` ou `concluido`.
- O cliente paga dois Pix: um para cada. Cada um emite a sua nota.
- Cobra só o que falta: `recebido` = soma dos recebimentos `recebido` da etapa, descontada da parte do responsável. Sem nada a pagar, somem os botões de mandar ao cliente. O app não sabe se o parceiro já recebeu.
- Código Pix: estático, com valor; nome até 25 e cidade até 15 letras, sem acento; sem cidade usa `BRASIL`; parceiro usa a cidade do perfil. Identificação `ORC905E1` (orçamento e etapa) ou `ORC905ENTRADA`.
- O código vai **sozinho** em outra mensagem (copiar no WhatsApp copia a mensagem inteira). No PDF vai o QR, não o código escrito: a quebra de linha estragaria.
- Chave não reconhecida ou em dúvida: não gera código nem QR, só avisa e leva para conferir. Na dúvida, `campoPix` regrava a chave com máscara de celular ou CPF, e é a máscara que desempata.
- Recibo para o parceiro: `.txt` (o Chrome não compartilha `.json`). `reciboId = etapaId@cobradaEm` evita lançar duas vezes.
- Destravar: só se nenhum recebimento da etapa (pode ter partes) foi marcado como recebido; apaga todos os da etapa; avisa se o recibo já foi mandado.
- Calendário: não deixa marcar dia futuro; avisa se o dia já está em outra etapa da mesma obra; travado depois de cobrada.

## Em aberto / não testado
- Pagar de verdade com o QR/código num app de banco (conferido só com leitor de QR no computador e com o exemplo do Banco Central).
- Envio real pelo WhatsApp (Web Share com arquivo) só no celular.

## Decisões e mudanças (mais nova primeiro)
- D25 (v0.13.0, 22/12/2026): a cobrança (tela, mensagem e PDF) separa o valor combinado do serviço extra.
- D23 (v0.11.0, 22/12/2026): Pix com valor pronto e QR Code na cobrança, na entrada e em "A receber"; conferência da chave; PDF da cobrança novo, com um QR por pessoa; pagamento em partes desconta o que já foi pago.
- D18 (v0.7.0, 20/12/2026): `dividirEtapa` aceita `ajudanteParceiro`; o recibo leva `ajudante`. Texto de cobrança: "Se precisar de nota fiscal, é só pedir".
- D13 (v0.3.0, 18/12/2026): destravar procura todos os recebimentos da etapa (pagamento em partes).
- D11 (v0.2.0, 18/12/2026): exportar o orçamento inteiro entre parceiros (antigo 5.8) saiu; no lugar, recibo por etapa. Store `parceiros` (banco v2).
