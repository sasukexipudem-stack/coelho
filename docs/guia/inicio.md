# Tela inicial

**Abra esta página para:** mudar a barra do limite do MEI, a projeção, os avisos do topo ou os 4 botões grandes.

## Arquivos e funções
`js/telas/inicio.js`: `TEXTO_FAIXA`, `recebidoNoAno(ano)`, `cartaoTeto(perfil, recebido, hoje)`, `avisos(perfil, config, r)`, `avisosDinheiro()`, `mostrar()`.

**Depende de:** [fiscal](fiscal.md) (teto, faixa, projeção), [dados](dados.md).

## Regras em vigor
- Topo: cartão do limite. Sem MEI → aviso com botão para Meus dados. MEI que abre num ano futuro → "começa a contar em …". Senão: recebido / teto (%), barra colorida, texto do que fazer por faixa, projeção (só com 30+ dias e recebido > 0), limite com margem de 20% quando passou.
- Limite soma só recebimentos com `situacao 'recebido'` e `data` no ano.
- Avisos: regras do ano faltando no config (vermelho), diária vazia, serviços sem preço, "Falta receber R$ X" (cobranças a receber).
- 4 botões: Novo orçamento (`#/novo-orcamento`), Meus orçamentos (`#/orcs`), Dinheiro recebido (`#/recebimentos`), Obrigações do mês (ainda `em-breve`). Abaixo: Meus dados e preços.

## Em aberto / não testado
- Fases seguintes: aviso de backup (> 7 dias), badge "X notas para emitir", avisos do DAS/DASN.

## Decisões e mudanças (mais nova primeiro)
- D14 (v0.3.0, 18/12/2026): faixa laranja `avisoExemplo()` com "Tirar o exemplo" quando os dados de exemplo estão ligados.
- D12 (v0.2.0, 18/12/2026): botões ligados às telas novas; limite conta só o que foi recebido; aviso do que falta receber.
- D6 (v0.1.0, 18/12/2026): barra do limite já ligada ao store `recebimentos` (vazio até a fase 3).
