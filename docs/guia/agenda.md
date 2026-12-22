# Agenda das obras

**Abra esta página para:** mudar em que dia cada obra acontece, feriados, dias parados, datas que batem, vaga para outro serviço ou compromissos.

## Arquivos e funções
- `js/agenda.js` (puro, testado em `tests/agenda.test.js`): `pascoa`, `feriado`, `situacaoDoDia(dia, regras)`, `diasDeTrabalho`, `diasEntre`, `duracaoEtapa`, `duracaoObra`, `agendaObra(orc, {hoje, regras})`, `montarAgenda(orcs, {hoje, regras, compromissos})` → `{obras, semData, porDia, ocupado, conflitos}`, `proximaVaga({ocupado, regras, desde, n})`.
- `js/telas/agenda.js` (rota `#/agenda[/<AAAA-MM>]`): `mostrar`; usados por outras telas: `carregarAgenda({hoje, sem})` (já com `nome(orc)`, `vaga(n)`, `diasMeus(orcId)`), `linhasDoDia`, `avisosDaAgenda` (tela inicial), `cartaoAgenda` e `textoSeAprovar` (detalhe do orçamento), `marcarInicio`, `marcarFolga`, `diaCurto`.
- `js/dados.js`: `lerAgenda`, `salvarAgenda`. `js/ui.js`: `abasObras` (Orçamentos | Agenda | Clientes).

**Depende de:** [orcamento](orcamento.md) (etapas, dias e equipe), [cobranca-parceiro](cobranca-parceiro.md) (`cobradaEm` termina a etapa), [dados](dados.md).

## Regras em vigor
- A pessoa só marca **o dia em que a obra começa** (`orc.inicio`). As etapas vêm uma depois da outra.
- Não trabalha: domingo, feriado nacional (lista em `FIXOS` + Sexta-feira Santa; carnaval, Corpus Christi e feriado da cidade **não** entram), sábado (se `sabado` for falso) e `folgas`. `extras` = descanso em que decidiu trabalhar. Ordem: folga → extra → feriado → domingo → sábado.
- Etapa cobrada termina no dia da cobrança. A primeira etapa aberta que passou do previsto vai até hoje e empurra as outras (`passou` = dias a mais).
- Duração da etapa = o maior entre os dias dela e os de quem trabalha, no mínimo 1. Quem fica menos dias ocupa os primeiros.
- Conflito é por pessoa: você em duas obras, ou o mesmo parceiro em duas. Obra tocada só pelo parceiro não ocupa você. Compromisso só ocupa o dia se for "dia todo". Só avisa de hoje em diante.
- Vaga: primeira sequência de n dias de trabalho livres. Obra aprovada sem data **não entra na conta**, e a tela avisa isso (`semContar`).
- "Não trabalhei" (chuva, faltou material, saúde, outro) cria uma folga: todas as datas andam. Desfaz em "Trabalhei hoje, sim" ou tocando no dia.
- Obra com etapa cobrada ou dia do parceiro marcado pergunta "quando começou" (`jaComecou`).
- Cores das obras (`CORES`, variáveis `--obra-1` a `--obra-4` em `css/app.css`): 4 em cada tema, passam no teste de daltonismo, com letra (A, B, C…). Verde, amarelo e vermelho são só de situação.
- Meta `agenda`: `{sabado, folgas[{dia, motivo}], extras[dia], compromissos[{id, dia, hora, texto, diaTodo}]}`. Vai no backup; o exemplo guarda e devolve.

## Em aberto / não testado
- Compromisso não gera aviso no celular (só aparece na tela inicial no dia).

## Decisões e mudanças (mais nova primeiro)
- D25 (v0.13.0, 22/12/2026): cores das obras para o modo escuro; os dias de um serviço a mais aprovado entram na etapa.
- D24 (v0.12.0, 22/12/2026): área criada (etapa C). Conferida com 6 mil casos sorteados contra uma segunda conta.
