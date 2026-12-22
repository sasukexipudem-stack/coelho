# Dados de exemplo

**Abra esta página para:** mudar o que o "exemplo" coloca no app, ou como ele sai.

## Arquivos e funções
- `js/exemplo.js`: `temExemplo()`, `carregarExemplo()`, `apagarExemplo()`, `reciboDeExemplo()` (arquivo .txt para testar a importação).
- Botões: `blocoExemplo()` em `js/telas/configuracoes.js` (tela Onde ficam os meus dados; menu "Ver o app com um exemplo"), faixa laranja `avisoExemplo()` em `js/telas/inicio.js`, botão "Ver um exemplo primeiro" no passo `nome` do assistente.

**Depende de:** [dados](dados.md), [orcamento](orcamento.md), [cobranca-parceiro](cobranca-parceiro.md), [recebimentos](recebimentos.md).

## Regras em vigor
- Tudo o que o exemplo cria tem `exemplo: true` (recibo de exemplo: `reciboId` começa com `exemplo-`). Apagar tira só isso.
- Antes de carregar, copia perfil, config e `meta.assistente` em `meta.exemplo`; apagar devolve essas cópias (mudanças feitas nesse meio tempo em perfil/preços se perdem — o aviso diz isso).
- Conteúdo: 6 clientes, parceiro "Carlos (exemplo)", orçamentos 901–906 (rascunho, enviado, recusado, aprovado que ainda vai começar, em andamento com etapa cobrada a receber, concluído com notas), um recibo de parceiro a receber e serviços sem orçamento no ano até a barra ficar em ~74% (amarela). Datas relativas ao dia em que carrega.
- As metas de `METAS_DO_EXEMPLO` (`js/backup.js`) são copiadas antes de carregar e voltam ao tirar. **Meta nova que o exemplo preenche entra nessa lista.**
- MEI do exemplo: aberto em 02/05/2024 (para a barra aparecer).

## Decisões e mudanças (mais nova primeiro)
- D25 (v0.13.0, 22/12/2026): fotos desenhadas (`js/exemplo-fotos.js`) nas obras 905 e 906, um serviço a mais esperando resposta na 905, reserva, saldo e 5 meses de histórico da dívida.
- D24 (v0.12.0, 22/12/2026): obras 904 e 905 com dia de começar (as datas batem de propósito), um compromisso, 3 gastos ligados a obras; meta `agenda` volta ao tirar. A 904 não tem mais dia do parceiro marcado (ainda não começou).
- D18 (v0.7.0, 20/12/2026): rascunho com etapa "Carlos + ajudante"; m² com dias; cliente Sérgio pede nota; só alguns recebimentos pedem nota.
- D17 (v0.6.0, 20/12/2026): exemplo de finanças (5 contas fixas, 3 dívidas, 3 meses de lançamentos, salário R$ 3.000); o que se cria com o exemplo ligado sai junto; meta `financas` volta ao tirar.
- D15 (v0.4.0, 19/12/2026): exemplo também marca as obrigações feitas desde janeiro (deixa o relatório de 2 meses atrás atrasado e o mês atual pendente), põe `meta.obrigacoes.desde` em janeiro (copia e devolve a anterior) e deixa notas antigas como "sem nota (PF)". Tirar apaga as marcas `exemplo: true`.
- D14 (v0.3.0, 18/12/2026): criado para o usuário ver todas as funções no celular sem digitar.
