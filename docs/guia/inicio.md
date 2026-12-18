# Tela inicial

**Abra esta página para:** mudar a barra do limite do MEI, a projeção, os avisos do topo ou os 4 botões grandes.

## Arquivos e funções
`js/telas/inicio.js`: `TEXTO_FAIXA`, `recebidoNoAno(ano)`, `cartaoTeto(perfil, recebido, hoje)`, `avisos(perfil, config, r)`, `mostrar()`.

**Depende de:** [fiscal](fiscal.md) (teto, faixa, projeção), [dados](dados.md).

## Regras em vigor
- Topo: cartão do limite. Sem MEI → aviso com botão para Meus dados. MEI que abre num ano futuro → "começa a contar em …". Senão: recebido / teto (%), barra colorida, texto do que fazer por faixa, projeção (só com 30+ dias e recebido > 0), limite com margem de 20% quando passou.
- Avisos: regras do ano faltando no config (vermelho), diária vazia, serviços sem preço.
- 4 botões: Novo orçamento, Meus orçamentos, Dinheiro recebido, Obrigações do mês (hoje vão para `em-breve/<nome>`). Abaixo: Meus dados e preços.

## Em aberto / não testado
- Fases seguintes: aviso de backup (> 7 dias), badge "X notas para emitir", avisos do DAS/DASN.

## Decisões e mudanças (mais nova primeiro)
- D6 (v0.1.0, 18/12/2026): barra do limite já ligada ao store `recebimentos` (vazio até a fase 3).
