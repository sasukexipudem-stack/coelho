# Dinheiro recebido e relatório mensal

**Abra esta página para:** mudar a lista "a receber / recebido", o "Recebi" (tudo ou parte), editar um recebimento, serviço sem orçamento, o relatório mensal de receitas brutas ou a importação do recibo do parceiro.

## Arquivos e funções
- `js/telas/recebimentos.js` (rota `#/recebimentos[/<ano>]`): `importarRecibo(arquivo)`, `marcarRecebido(r)` (tudo ou só uma parte), `desfazer(r, lista)` (junta com o resto a receber da mesma etapa), `mostrar`.
- `js/telas/recebimento.js` (rota `#/recebimento/<id>` ou `#/recebimento/novo`): ver/mudar um recebimento; lançar serviço sem orçamento.
- `js/telas/relatorio.js` (rota `#/relatorio/<AAAA-MM>`): números do mês, PDF, grade dos 12 meses.
- `js/calculos.js`: `relatorioMensal(recebimentos, 'AAAA-MM')` → `{itens, semNota, comNota, total}`, `recebidoPorMes(recebimentos, ano)`, `separarParcela(valor, parte)`.
- `js/documentos.js`: `pdfRelatorioMensal({perfil, rel})` (modelo oficial + página com a lista do mês).
- `js/dados.js`: `listarRecebimentos`, `salvarRecebimento`, `apagarRecebimento`, `novoRecebimento(campos)`, `FORMAS_PAGAMENTO`. `js/telas/orcamentos.js`: `perguntarRecebimento(texto)`.

**Depende de:** [cobranca-parceiro](cobranca-parceiro.md) (cria os recebimentos e o recibo), [inicio](inicio.md) (soma do limite), [dados](dados.md).

## Regras em vigor
- Recebimento: `situacao 'a-receber' | 'recebido'`, `data` = dia em que recebeu. Só `recebido` conta no limite do MEI e no relatório.
- Recebeu só uma parte: a parte vira recebimento novo (`parcial: true`) e o original fica com o resto, a receber. "Desfazer" devolve o valor para o resto da mesma etapa (se existir).
- Valor só muda nos lançados à mão (sem `orcamentoId` e origem própria). Etapa/recibo: valor fixo.
- Apagar: só lançados à mão e os que vieram de recibo. Os de etapa saem destravando a etapa (apaga todos os da etapa; bloqueia se algum já foi recebido).
- Relatório: linha VII = recebido sem nota, VIII = com nota (`notaEmitida`), comércio e indústria zerados. A tela abre no mês passado; o mês atual mostra aviso "ainda não acabou".
- Recibo do parceiro: recebimento `a-receber` com `origem 'recibo-parceiro'`, `reciboId`. Mesmo `reciboId` não entra duas vezes.

## Em aberto / não testado
- Passo a passo para emitir a nota e o aviso "X notas para emitir" (fase 4).

## Decisões e mudanças (mais nova primeiro)
- D13 (v0.3.0, 18/12/2026): fase 3 — pagamento em partes, editar recebimento, serviço sem orçamento, recebidos por mês, relatório mensal em PDF no modelo oficial.
- D12 (v0.2.0, 18/12/2026): tela mínima de recebimentos antecipada da fase 3 para fechar o ciclo da cobrança por etapa.
