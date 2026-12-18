# Dinheiro recebido

**Abra esta página para:** mudar a lista "a receber / recebido", o "Recebi", ou a importação do recibo do parceiro.

## Arquivos e funções
- `js/telas/recebimentos.js` (rota `#/recebimentos`): `importarRecibo(arquivo)`, `mostrar`.
- `js/dados.js`: `listarRecebimentos`, `salvarRecebimento`, `apagarRecebimento`, `novoRecebimento(campos)`, `FORMAS_PAGAMENTO`.
- `js/telas/orcamentos.js`: `perguntarRecebimento(texto)` (janela com forma + data).

**Depende de:** [cobranca-parceiro](cobranca-parceiro.md) (cria os recebimentos e o recibo), [inicio](inicio.md) (soma do limite), [dados](dados.md).

## Regras em vigor
- Recebimento: `situacao 'a-receber' | 'recebido'`, `data` = dia em que recebeu. Só `recebido` conta no limite do MEI (tela inicial).
- Entrada vira recebimento `recebido` na hora em que toca "Recebi a entrada".
- Recibo do parceiro: cria recebimento `a-receber` com `origem 'recibo-parceiro'`, `reciboId`, e o cliente da obra como tomador. Mesmo `reciboId` não entra duas vezes.
- "Desfazer" volta para a receber. "Apagar" só existe para os que vieram de recibo.
- Selo "Falta a nota" em cada recebido (`notaEmitida`), base para a fase 4.

## Em aberto / não testado
- Relatório mensal e editar valor/descrição (fase 3).

## Decisões e mudanças (mais nova primeiro)
- D12 (v0.2.0, 18/12/2026): tela mínima de recebimentos antecipada da fase 3 para fechar o ciclo da cobrança por etapa.
