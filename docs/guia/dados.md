# Dados: IndexedDB e modelo

**Abra esta página para:** criar/mudar store, campos do perfil ou da configuração, valores padrão.

## Arquivos e funções
- `js/db.js`: `STORES`, `VERSAO` (do banco), `ler`, `todos`, `porIndice`, `gravar`, `apagar`, `limpar`, `lerTudo`, `substituirTudo`, `pedirPersistencia`, `novoId`.
- `js/dados.js`: `lerPerfil`/`salvarPerfil`, `lerConfig`/`salvarConfig`, `lerMeta`/`salvarMeta`, `regras(ano)`, `SERVICOS_SUGERIDOS`, `UNIDADES`, `EQUIPAMENTOS_SUGERIDOS` (grupo, nome, preço aproximado, meses), `GRUPOS_EQUIPAMENTO`, `MODOS_TRANSPORTE` (carro 10 km/l, moto 35 km/l, ônibus, nenhum).

**Depende de:** [fiscal](fiscal.md) (`regras()` usa `regrasDoAno`).

## Regras em vigor
- Banco `coelho`, versão 4 (v2 criou `parceiros`; v3, finanças; v4, `fotos`, com índice `orcamentoId`). `fotos` fica **fora de `STORES`**: não entra no backup normal (ver [fotos](fotos.md)). Todos os stores usam `keyPath: 'id'`. Store novo: acrescente em `STORES` e **suba `VERSAO`** do banco.
- Telas usam `dados.js`, não o `db.js` direto (exceção: `inicio.js` lê `todos('recebimentos')`).
- Registro único (perfil e config) tem `id: 'principal'`. Ler sempre mistura com o padrão (`{...padrão, ...salvo}`), então campo novo não quebra dado antigo.
- Dinheiro em centavos; datas `AAAA-MM-DD`; ids com `crypto.randomUUID()`.

### Modelo atual
| Store | Campos |
|---|---|
| `perfil` | `nome, cpf, temMEI (null/true/false), cnpj (com máscara), dataAbertura, telefone (com máscara), cidade, logo (dataURL JPEG ≤ 400px), pix` |
| `config` | `diaria, diasPorMes (22), servicos[{id, nome, unidade 'm²'/'m'/'un', preco}], custos{equipamentos[{id, grupo 'ferramentas'/'maquinas'/'epi'/'outros', nome, preco, meses, usa}], outros}, transporte{modo null/'carro'/'moto'/'onibus'/'nenhum', precoCombustivel (6,30), kmPorLitro, passagemDia}` |
| `meta` | `assistente{concluido, passo, concluidoEm}`, `persistencia{ok, pedidoEm}` |
| `parceiros` | `id, nome, cnpj, pix, diaria, criadoEm` |
| `clientes` | `id, nome, telefone, endereco, cpf, pedeNota` |
| `fotos` | `id, orcamentoId, quando, data, criadoEm, largura, altura, tam, blob, mini` (ver [fotos](fotos.md)) |
| `orcamentos` | `id, numero, criadoEm, alteradoEm, enviadoEm, clienteId, situacao (rascunho/enviado/aprovado/andamento/concluido/recusado), validadeDias, km, deslocamentoModo (embutido/linha/nao), entrada{valor, recebimentoId}, etapas[], materiais[{nome, quantidade, calc?}], observacoes, inicio ('AAAA-MM-DD', ver [agenda](agenda.md)), calculoMaterial[] (ver [material](material.md)), diasTrabalhados (ver [lucro](lucro.md)), extras[] (ver [extra](extra.md))` |
| etapa (dentro do orçamento) | `id, nome, itens[{id, tipo 'm2'/'diaria'/'empreitada', descricao, quantidade, unidade, precoUnit, servicoId, calc{medidas, descontos}}], diasEstimados, deslocamento, parceiroId, diasParceiroEstimados, diasParceiro['AAAA-MM-DD'], situacao 'aberta'/'cobrada', divisao (foto de dividirEtapa + parceiroNome), cobradaEm, recebimentoId, reciboEnviado, extra (etapa criada por um serviço a mais)`; item com `extra` e `extraId` = serviço a mais |
| `recebimentos` | `id, criadoEm, orcamentoId, etapaId ('entrada' para entrada), descricao, valor, situacao 'a-receber'/'recebido', data, forma, notaEmitida, numeroNota, tomador{nome, cpf}, clienteId? (serviço sem orçamento), origem 'proprio'/'recibo-parceiro', reciboId, detalhe` |
| `meta` extra | `contador{orcamento}` (número do orçamento), `exemplo{carregado, em, perfil, config, assistente}` (cópias para tirar o exemplo) |
| `movimentos` | `id, tipo 'saida'/'entrada'/'retirada'/'reserva', conta 'pj'/'pf', categoria, valor, data, descricao, contaId?, dividaId?, orcamentoId? (gasto de uma obra), contaMes? (conta paga antes do mês dela), dasPago? (lançado pelo DAS pago); na reserva: para 'das'/'reserva', sentido 'guardar'/'tirar', ref` |
| `meta` agenda | `{sabado, folgas[{dia, motivo}], extras[dia], compromissos[{id, dia, hora, texto, diaTodo}]}` (`lerAgenda`, `salvarAgenda`) |
| `meta` etapa D | `saldo{valor, dia, quando, ate}`, `reserva{pct, das, lembrar, meta, inicial}` (ver [gastar-reserva](gastar-reserva.md)), `historicoDividas{'AAAA-MM': total}` (ver [graficos-tema](graficos-tema.md)), `copiaFotos{ultimo, ate}` |
| marcas | `exemplo: true` em registros do exemplo; `parcial: true` em parte de pagamento |
| `checklist` | `{id: 'das-AAAA-MM' \| 'relatorio-AAAA-MM' \| 'dasn-AAAA', feito, feitoEm, exemplo?}` — só existe o que foi feito (`marcarFeito`, `listarFeitos`) |
| `meta` fase 4 | `obrigacoes{desde}` (mês em que começou), `lembretes{ativo, periodico, agenda[], ultimoAviso, atualizadoEm}` |
| recebimento fase 4 | `notaDispensada` (cliente PF em 2026, não vai emitir) |

## Em aberto / não testado
- Sem migração de dados de orçamento ainda (modelo novo na v0.2.0).

## Decisões e mudanças (mais nova primeiro)
- D25 (v0.13.0, 22/12/2026): banco v4 com o store `fotos`; metas `saldo`, `reserva`, `historicoDividas` e `copiaFotos`; movimento `reserva`; `orc.extras`. `salvarRecebimento` e `salvarFoto` marcam o que é de obra ou cliente do exemplo; `apagarOrcamento` apaga as fotos.
- D24 (v0.12.0, 22/12/2026): `orc.inicio`, `calculoMaterial`, `diasTrabalhados`; `movimento.orcamentoId`; meta `agenda`; categorias de gasto `ajudante` e `material`. Sem subir a versão do banco (só campos novos).
- D17 (v0.6.0, 20/12/2026): banco v3 com stores `movimentos`, `contas`, `dividas`; `CATEGORIAS`, `TIPOS_DIVIDA`, meta `financas`. Ver [financas](financas.md).
- D16 (v0.5.0, 19/12/2026): `lerTudo` e `substituirTudo` (troca o banco numa transação, para o backup); meta `backup{ultimo, como, restauradoEm}`.
- D15 (v0.4.0, 19/12/2026): modelo do store `checklist`, meta `obrigacoes` e `lembretes`, campo `notaDispensada`; `marcarFeito`, `listarFeitos`, `obrigacoesDesde`.
- D11 (v0.2.0, 18/12/2026): banco v2 com store `parceiros`; funções de clientes, orçamentos, etapas e recebimentos em `dados.js`.
- D9 (v0.1.1, 18/12/2026): `custos.transporte` e `custos.ferramentas` (R$/mês) saíram; `lerConfig` descarta os campos antigos e põe a lista padrão de equipamentos e `transporte` com valores padrão.
- D2 (v0.1.0, 18/12/2026): wrapper próprio (sem Dexie), 7 stores criados de uma vez para não subir versão do banco a cada fase.
