# Dinheiro recebido e relatório mensal

**Abra esta página para:** mudar a lista "a receber / recebido", o "Recebi" (tudo ou parte), editar um recebimento, serviço sem orçamento, o relatório mensal de receitas brutas ou a importação do recibo do parceiro.

## Arquivos e funções
- `js/telas/recebimentos.js` (rota `#/recebimentos[/<ano>]`): `importarRecibo(arquivo)`, `marcarRecebido(r)` (tudo ou só uma parte), `desfazer(r, lista)` (junta com o resto a receber da mesma etapa), `cartaoAReceber(r, recarregar)` (aqui e na ficha do cliente), `graficoDoAno`, `mostrar`.
- `js/telas/recebimento.js` (rota `#/recebimento/<id>` ou `#/recebimento/novo`): ver/mudar um recebimento; lançar serviço sem orçamento.
- `js/telas/relatorio.js` (rota `#/relatorio/<AAAA-MM>`): números do mês, PDF, grade dos 12 meses.
- `js/calculos.js`: `relatorioMensal(recebimentos, 'AAAA-MM')` → `{itens, semNota, comNota, total}`, `recebidoPorMes(recebimentos, ano)`, `separarParcela(valor, parte)`.
- `js/documentos.js`: `pdfRelatorioMensal({perfil, rel})` (modelo oficial + página com a lista do mês).
- `js/dados.js`: `listarRecebimentos`, `salvarRecebimento`, `apagarRecebimento`, `novoRecebimento(campos)`, `FORMAS_PAGAMENTO`. `js/telas/orcamentos.js`: `perguntarRecebimento(texto)`.

**Depende de:** [cobranca-parceiro](cobranca-parceiro.md) (cria os recebimentos e o recibo), [inicio](inicio.md) (soma do limite), [clientes](clientes.md) (recibo e folha "Recebido"), [graficos-tema](graficos-tema.md), [dados](dados.md).

## Regras em vigor
- Recebimento: `situacao 'a-receber' | 'recebido'`, `data` = dia em que recebeu. Só `recebido` conta no limite do MEI e no relatório.
- Recebeu só uma parte: a parte vira recebimento novo (`parcial: true`) e o original fica com o resto, a receber. "Desfazer" devolve o valor para o resto da mesma etapa (se existir).
- Marcou como recebido: abre a folha "Recebido" com o recibo e o "Separe antes de gastar" (`depoisDeReceber`). O recibo também sai de dentro do recebimento.
- Serviço sem orçamento: o nome sugere os clientes cadastrados e, se for um deles, guarda `clienteId` (aparece na ficha).
- Valor só muda nos lançados à mão (sem `orcamentoId` e origem própria). Etapa/recibo: valor fixo.
- Apagar: só lançados à mão e os que vieram de recibo. Os de etapa saem destravando a etapa (apaga todos os da etapa; bloqueia se algum já foi recebido).
- Relatório: linha VII = recebido sem nota, VIII = com nota (`notaEmitida`), comércio e indústria zerados. A tela abre no mês passado; o mês atual mostra aviso "ainda não acabou".
- Recebido sem nota: botão "Emitir a nota" leva ao guia ([nota-fiscal](nota-fiscal.md)); `notaDispensada` mostra o selo "Sem nota (PF)". O relatório tem "Já guardei este relatório" (marca `relatorio-AAAA-MM`).
- Recibo do parceiro: recebimento `a-receber` com `origem 'recibo-parceiro'`, `reciboId`. Mesmo `reciboId` não entra duas vezes.

## Em aberto / não testado
- Nada por enquanto.

## Decisões e mudanças (mais nova primeiro)
- D25 (v0.13.0, 22/12/2026): gráfico mês a mês (tocar mostra o valor e leva à lista), média e melhor mês; recibo de pagamento; ligação com o cliente cadastrado.
- D23 (v0.11.0, 22/12/2026): em A receber, botões "Recebi" e "Cobrar com Pix" (`cobrarComPix` → `abrirPix`, na chave do perfil).
- D22 (v0.10.0, 22/12/2026): recebidos em linhas (tocar abre); "Desfazer" e "Ver como emitir a nota" foram para dentro do recebimento. `marcarRecebido` e `desfazer` exportados. Alternador Recebidos/Finanças no alto.
- D15 (v0.4.0, 19/12/2026): botões para o guia da nota, selo "Sem nota (PF)", marcar relatório como guardado.
- D13 (v0.3.0, 18/12/2026): fase 3 — pagamento em partes, editar recebimento, serviço sem orçamento, recebidos por mês, relatório mensal em PDF no modelo oficial.
- D12 (v0.2.0, 18/12/2026): tela mínima de recebimentos antecipada da fase 3 para fechar o ciclo da cobrança por etapa.
