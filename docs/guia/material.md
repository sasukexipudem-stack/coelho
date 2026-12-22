# Calculadora de material

**Abra esta página para:** mudar consumo por m², tamanhos de bloco e de piso, arredondamento, ou a lista de material do orçamento.

## Arquivos e funções
- `js/material.js` (puro, testado em `tests/material.test.js`): `MASSAS`, `BLOCOS`, `PECAS`, `COLANTES`, `SERVICOS_MATERIAL`, `novoServicoMaterial(tipo, area)`, `consumo(servico)`, `listaDeCompras(servicos)` → `[{chave, nome, quantidade}]`, `tipoDoServico(descricao)`, `servicosDoOrcamento(orc)`, `repetidosNaLista`, `juntarNaLista(materiais, compras, trocarRepetidos)`.
- `js/telas/material.js`: `#/material/<orcId>` (puxa as áreas do orçamento, "Pôr na lista do orçamento") e `#/material` (avulsa, pelo "+"; fica em `sessionStorage.materialAvulso`). Usa `calculadoraArea` de `etapa.js`.
- Lista do orçamento: passo `material` em `js/telas/orcamento.js` (CSS `.itens-mat`, `.item-mat`). Texto do WhatsApp: `textoMateriais` em `js/documentos.js`.

**Depende de:** [orcamento](orcamento.md) (itens, áreas e lista de material), [dados](dados.md).

## Regras em vigor
- Serviços: parede, chapisco, reboco, contrapiso, piso, azulejo, calçada/piso de concreto. **Viga, pilar e laje ficam de fora** (é do engenheiro).
- As perdas **já estão** nos números: não somar outra vez. Piso e azulejo +10% (15% na diagonal), concreto +10%.
- Traços: assentar e rebocar 1:2:8, contrapiso 1:4, chapisco 1:3.
- Arredonda para o que a loja vende: cimento em saco de 50 kg, cal e argamassa colante de 20 kg, areia e brita de 0,5 em 0,5 m³, blocos de 10 em 10.
- `orc.materiais[].calc: true` = veio da conta. Refazer a conta troca só esses. Item escrito à mão (ou calculado e depois mudado à mão, que perde o `calc`) fica; se for o mesmo material, o app pergunta "Trocar" ou "Deixar os dois". Item repetido sem quantidade sai.
- `orc.calculoMaterial` guarda as escolhas (tamanho do bloco, grossura…) para refazer a conta.
- PDF e mensagem dizem "As quantidades são aproximadas" quando algum item veio da conta.

## Em aberto / não testado
- Os coeficientes são os do SINAPI (composições citadas no alto de `js/material.js`), mas foram lidos num site que republica a tabela (orcamentor.com), não na planilha oficial da Caixa. Os blocos marcados `// medida` saem da conta pela medida da peça.
- Fator 1,8 do rejunte vem de fonte secundária que diz bater com a tabela da Portobello.
- Não foi comparado com o gasto de uma obra de verdade.

## Decisões e mudanças (mais nova primeiro)
- D24 (v0.12.0, 22/12/2026): área criada (etapa C). Lista de material do orçamento virou lista compacta (nome inteiro à vista).
