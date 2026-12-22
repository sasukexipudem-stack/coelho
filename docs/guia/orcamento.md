# Orçamento e etapas

**Abra esta página para:** mudar o assistente "Novo orçamento", as etapas, a calculadora de área, a lista/detalhe de orçamentos ou o PDF do orçamento.

## Arquivos e funções
- `js/telas/orcamento.js` (rotas `#/novo-orcamento`, `#/orc/<id>/<passo>[/r]`): `ORDEM` (cliente → obra → etapas → resumo), `EXTRAS` (entrada, material, finalizar: abrem pelo resumo e voltam para ele), `ANTIGOS` (distancia/deslocamento → obra), `passosValidos(config)`, `mostrar`, `novo`, `escolherNomeEtapa`. Usadas por outras telas: `carregarOrc(id)`, `atualizarDeslocamentos(orc, config)`, `podeEditar(orc)`, `conferencia(etapa, orc, config, parceiro)` (→ `contaDoOrcamento` de `calculos.js`), `textoEquipe`, `enviarPDF(orc, {salvarNoCelular})`.
- `js/telas/etapa.js` (rota `#/etapa/<orcId>/<etapaId>/editar` ou `/item/<itemId>`): `editar` = tela única (nome, serviços, dias, quem trabalha, quanto cada um recebe, botão "❓ Como é a conta" → `explicarConta`); `item` (m² / diária / preço fechado, com `dias` e "Tirar"); `calculadoraArea(item, aoUsar)`. Passos antigos abrem `editar`.
- `js/telas/orcamentos.js` (rotas `#/orcs`, `#/orc-ver/<id>`): `mostrarLista`, `mostrarDetalhe` (junta `botoesContato`, `parteExtras`, `cartaoFotos`), `perguntarRecebimento(texto)` (forma + data, usada também em recebimentos).
- `js/documentos.js`: `pdfOrcamento({perfil, cliente, orc, parceiros})`, `textoPagamentoDividido`, `textoItem(item)`, `nomeArquivo(...)`. `js/pdf.js`: gerador de PDF próprio (`DocPDF`: `cor` aceita cinza 0–1 ou `#rrggbb`, `retangulo` com `raio`/`contorno`, `qr`, `emTodas` para rodapé). Em `documentos.js`, peças dos PDFs do cliente: `cabecalho`, `clienteEValor`, `titulo`, `caixa`, `rodape`. `js/compartilhar.js`: `compartilharArquivo`, `baixarArquivo`, `abrirWhatsApp`, `lerArquivoTexto`.
- Contas (puras, em `js/calculos.js`): `areaTotal`, `totalItem`, `totalItens`, `valorEtapa`, `totalOrcamento`, `equivalenteDiarias`, `somaDiasServicos`, `diasDaEquipe`, `contaEtapa`, `contaDoOrcamento`, `custoDeslocamento` (`conferirEtapa` ficou só nos testes antigos).

**Depende de:** [dados](dados.md) (modelo do orçamento), [cobranca-parceiro](cobranca-parceiro.md) (o que acontece depois de aprovado), [configuracoes](configuracoes.md) (preços, diária, transporte), [clientes](clientes.md) (campos do cliente), [extra](extra.md), [fotos](fotos.md).

## Regras em vigor
- Orçamento = etapas. Cada etapa tem itens (`m2` / `diaria` / `empreitada`, cada um com `dias`; na diária os dias são a quantidade), `diasEstimados` (soma dos dias dos serviços, a não ser que `diasManual`) e a equipe.
- Equipe (`etapa.equipe`): `eu` (só o responsável), `juntos` (responsável + parceiro), `parceiro` (parceiro + 1 ajudante, o responsável não fica). Sem `diasAjustados`, cada um trabalha os dias da etapa; com ajuste, `diasEu`, `diasParceiroEstimados`, `diasAjudante`. Ajudante: `diariaAjudante` (padrão `config.diariaAjudante`) e `ajudantePagoPor` (`eu` sai da sua parte; `parceiro` soma na parte dele). Etapa antiga com parceiro e sem `equipe` = `juntos`.
- `contaEtapa`: parte do parceiro = dias × diária dele (+ ajudante se ele paga), o cliente paga a ele direto; sua parte = valor − parte dele; fica para você = sua parte − ajudante (se seu) − transporte; mínimo = seus dias × (diária + custo do dia) + parceiro + ajudante + transporte.
- Valor da etapa = soma dos itens + `deslocamento` (menos quando `deslocamentoModo = 'nao'`).
- Deslocamento: `custoDeslocamento(transporte, orc.km, dias da etapa sem os de serviço a mais)` gravado em cada etapa aberta (`atualizarDeslocamentos`). De ônibus não pergunta a distância; sem transporte (`nenhum`) pula distância e modo.
- Modos: `embutido` (soma sem mostrar), `linha` (PDF mostra "Deslocamento"), `nao`.
- PDF mostra etapas, serviços com quantidade e valor da etapa. Se alguma etapa tem parceiro, mostra o **acordo**: pagamento em Pix separados, uma parte direto para o parceiro (`textoPagamentoDividido`), **sem valores** nem a conta interna.
- Abaixo do mínimo (ou sobra negativa) = aviso vermelho (não bloqueia). O resumo do orçamento mostra "Quem recebe do cliente (previsto)" quando há parceiro.
- Rascunho vazio é reaproveitado em "Novo orçamento". Situação vira `enviado` ao compartilhar o PDF.
- Dá para mudar enquanto nenhuma etapa foi cobrada (`podeEditar`). Voltar e Próximo salvam.
- Detalhe da obra aprovada mostra quando começa e termina ([agenda](agenda.md)) e quanto rende por dia ([lucro](lucro.md)). O enviado mostra "Se ele aprovar, dá para começar em …". A lista de material vem da [calculadora](material.md) ou escrita à mão.
- Dia de uma cobrança ou envio: sempre `diaDe(instante)` (o instante é guardado em UTC; cortar o texto dava o dia seguinte depois das 21h).

- Orçamento com entrada a receber: aviso no detalhe tem "Cobrar a entrada com Pix" (ver [cobranca-parceiro](cobranca-parceiro.md)).
- O relatório mensal **não** usa essas peças nem cores: segue o modelo oficial.

## Em aberto / não testado
- Compartilhar o PDF de verdade no WhatsApp só testado no celular (no PC cai para baixar).

## Decisões e mudanças (mais nova primeiro)
- D25 (v0.13.0, 22/12/2026): detalhe da obra com ligar/WhatsApp/mapa/ficha, serviço a mais e fotos; campos do cliente vieram de `clientes.js`; `novoPara(clienteId)` abre um orçamento já com o cliente. Apagar o orçamento apaga as fotos (a pergunta diz quantas).
- D24 (v0.12.0, 22/12/2026): cartão da agenda e linha "Quanto deve render" no detalhe; abas Orçamentos | Agenda; passo de material com calculadora e lista compacta; `diaDe` corrige o dia de cobranças feitas à noite.
- D23 (v0.11.0, 22/12/2026): PDF do orçamento redesenhado (faixa e cor da marca, total em destaque no alto, etapas numeradas, material como lista de marcar, rodapé com contato e página). Validade e assinaturas nunca se separam.
- D22 (v0.10.0, 22/12/2026): lista e detalhe mostram o andamento em `tijolos` (1 por etapa, cheio = cobrada). "Aprovação" virou frase no fim da lista.
- D18 (v0.7.0, 20/12/2026): fluxo em 4 passos (cliente → obra → etapas → resumo; entrada/material/validade opcionais pelo resumo). Etapa numa tela só, com dias por serviço e equipe (só eu / eu e parceiro / parceiro + ajudante), conta ao vivo e botão "Como é a conta". PDF avisa que a parte do parceiro é paga direto a ele. Pedido do usuário: o tio recebe direto do cliente.
- D17 (v0.6.0, 20/12/2026): `trilha` de passos clicável no alto; resumo virou central com "✏️ Mudar" em cada parte (`orc/<id>/<passo>/r` volta ao resumo); etapa aberta do resumo volta ao resumo (`sessionStorage.etapaVolta`). Lista com números e filtro Em aberto/Terminados.
- D10 (v0.2.0, 18/12/2026): orçamento por etapas (substitui "parte do parceiro" do PROMPT). Pagamento sempre por etapa + entrada opcional. Material vai como lista de compras sem preço.
