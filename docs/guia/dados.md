# Dados: IndexedDB e modelo

**Abra esta página para:** criar/mudar store, campos do perfil ou da configuração, valores padrão.

## Arquivos e funções
- `js/db.js`: `STORES`, `VERSAO` (do banco), `ler`, `todos`, `gravar`, `apagar`, `limpar`, `pedirPersistencia`, `novoId`.
- `js/dados.js`: `lerPerfil`/`salvarPerfil`, `lerConfig`/`salvarConfig`, `lerMeta`/`salvarMeta`, `regras(ano)`, `SERVICOS_SUGERIDOS`, `UNIDADES`, `EQUIPAMENTOS_SUGERIDOS` (grupo, nome, preço aproximado, meses), `GRUPOS_EQUIPAMENTO`, `MODOS_TRANSPORTE` (carro 10 km/l, moto 35 km/l, ônibus, nenhum).

**Depende de:** [fiscal](fiscal.md) (`regras()` usa `regrasDoAno`).

## Regras em vigor
- Banco `coelho`, versão 1. Todos os stores usam `keyPath: 'id'`. Store novo: acrescente em `STORES` e **suba `VERSAO`** do banco.
- Telas usam `dados.js`, não o `db.js` direto (exceção: `inicio.js` lê `todos('recebimentos')`).
- Registro único (perfil e config) tem `id: 'principal'`. Ler sempre mistura com o padrão (`{...padrão, ...salvo}`), então campo novo não quebra dado antigo.
- Dinheiro em centavos; datas `AAAA-MM-DD`; ids com `crypto.randomUUID()`.

### Modelo atual
| Store | Campos |
|---|---|
| `perfil` | `nome, cpf, temMEI (null/true/false), cnpj (com máscara), dataAbertura, telefone (com máscara), cidade, logo (dataURL JPEG ≤ 400px), pix` |
| `config` | `diaria, diasPorMes (22), servicos[{id, nome, unidade 'm²'/'m'/'un', preco}], custos{equipamentos[{id, grupo 'ferramentas'/'maquinas'/'epi'/'outros', nome, preco, meses, usa}], outros}, transporte{modo null/'carro'/'moto'/'onibus'/'nenhum', precoCombustivel (6,30), kmPorLitro, passagemDia}` |
| `meta` | `assistente{concluido, passo, concluidoEm}`, `persistencia{ok, pedidoEm}` |
| `recebimentos` | (fase 3) hoje a tela inicial já soma `valor` dos que têm `data` no ano |
| `clientes`, `orcamentos`, `checklist` | criados vazios; modelo vem nas fases 2–4 (ver PROMPT.md §4) |

## Em aberto / não testado
- Recebimento: quando o orçamento tiver parte do parceiro, só a parte do dono do celular entra no faturamento (fase 3/5).

## Decisões e mudanças (mais nova primeiro)
- D9 (v0.1.1, 18/12/2026): `custos.transporte` e `custos.ferramentas` (R$/mês) saíram; `lerConfig` descarta os campos antigos e põe a lista padrão de equipamentos e `transporte` com valores padrão.
- D2 (v0.1.0, 18/12/2026): wrapper próprio (sem Dexie), 7 stores criados de uma vez para não subir versão do banco a cada fase.
