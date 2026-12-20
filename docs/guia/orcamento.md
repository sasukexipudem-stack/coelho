# Orçamento e etapas

**Abra esta página para:** mudar o assistente "Novo orçamento", as etapas, a calculadora de área, a lista/detalhe de orçamentos ou o PDF do orçamento.

## Arquivos e funções
- `js/telas/orcamento.js` (rotas `#/novo-orcamento`, `#/orc/<id>/<passo>`): `ORDEM` (cliente → distancia → deslocamento → etapas → entrada → material → finalizar → resumo), `passosValidos(config)`, `mostrar`, `novo`, `escolherNomeEtapa`. Usadas por outras telas: `carregarOrc(id)`, `atualizarDeslocamentos(orc, config)`, `podeEditar(orc)`, `conferencia(etapa, orc, config, parceiro)`, `enviarPDF(orc, {salvarNoCelular})`.
- `js/telas/etapa.js` (rota `#/etapa/<orcId>/<etapaId>/<passo>[/<itemId>]`): passos `nome`, `itens`, `item` (m² / diária / preço fechado), `dias`, `parceiro`, `resumo`; `calculadoraArea(item, aoUsar)`.
- `js/telas/orcamentos.js` (rotas `#/orcs`, `#/orc-ver/<id>`): `mostrarLista`, `mostrarDetalhe`, `perguntarRecebimento(texto)` (forma + data, usada também em recebimentos).
- `js/documentos.js`: `pdfOrcamento({perfil, cliente, orc})`, `textoItem(item)`, `nomeArquivo(...)`. `js/pdf.js`: gerador de PDF próprio (`DocPDF`). `js/compartilhar.js`: `compartilharArquivo`, `baixarArquivo`, `abrirWhatsApp`, `lerArquivoTexto`.
- Contas (puras, em `js/calculos.js`): `areaTotal`, `totalItem`, `totalItens`, `valorEtapa`, `totalOrcamento`, `equivalenteDiarias`, `conferirEtapa`, `custoDeslocamento`.

**Depende de:** [dados](dados.md) (modelo do orçamento), [cobranca-parceiro](cobranca-parceiro.md) (o que acontece depois de aprovado), [configuracoes](configuracoes.md) (preços, diária, transporte).

## Regras em vigor
- Orçamento = etapas. Cada etapa tem itens (`m2` / `diaria` / `empreitada`), `diasEstimados` e, se houver, `parceiroId` + `diasParceiroEstimados`. Valor da etapa = soma dos itens + `deslocamento` (menos quando `deslocamentoModo = 'nao'`).
- Deslocamento: `custoDeslocamento(transporte, orc.km, etapa.diasEstimados)` gravado em cada etapa aberta (`atualizarDeslocamentos`). De ônibus não pergunta a distância; sem transporte (`nenhum`) pula distância e modo.
- Modos: `embutido` (soma sem mostrar), `linha` (PDF mostra "Deslocamento"), `nao`.
- PDF mostra só etapas, serviços com quantidade e valor da etapa. **Nunca** mostra parceiro, divisão nem a conta interna.
- Resumo da etapa ("conta só sua"): `conferirEtapa` → mínimo = dias × (diária + custo do dia) + diárias do parceiro + deslocamento. Abaixo do mínimo = aviso vermelho (não bloqueia).
- Rascunho vazio é reaproveitado em "Novo orçamento". Situação vira `enviado` ao compartilhar o PDF.
- Dá para mudar enquanto nenhuma etapa foi cobrada (`podeEditar`). Voltar e Próximo salvam.

## Em aberto / não testado
- Compartilhar o PDF de verdade no WhatsApp só testado no celular (no PC cai para baixar).

## Decisões e mudanças (mais nova primeiro)
- D17 (v0.6.0, 20/12/2026): `trilha` de passos clicável no alto; resumo virou central com "✏️ Mudar" em cada parte (`orc/<id>/<passo>/r` volta ao resumo); etapa aberta do resumo volta ao resumo (`sessionStorage.etapaVolta`). Lista com números e filtro Em aberto/Terminados.
- D10 (v0.2.0, 18/12/2026): orçamento por etapas (substitui "parte do parceiro" do PROMPT). Pagamento sempre por etapa + entrada opcional. Material vai como lista de compras sem preço.
