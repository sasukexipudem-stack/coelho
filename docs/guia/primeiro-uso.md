# Primeiro uso (assistente)

**Abra esta página para:** mudar perguntas, ordem ou textos do assistente que aparece na primeira vez.

## Arquivos e funções
`js/telas/assistente.js`: `ORDEM`, `passosValidos(perfil)`, `vizinho`, `mostrar([passo])` (objeto `telas` com um método por passo), `passosAbrirMEI()` (também usado em Meus dados).

**Depende de:** [configuracoes](configuracoes.md) (`blocoServicos`, `blocoCustos`, `cartaoRateio` vêm de `precos.js`), [dados](dados.md), [ui](ui.md).

## Regras em vigor
- Rota `#/assistente/<passo>`. Ordem: `nome → mei → abrir-mei (só se não tem MEI) → cnpj → abertura (só se tem MEI) → telefone → cidade → diaria → dias → servicos → transporte → veiculo (só carro/moto/ônibus) → custos → pronto`.
- `transporte`: escolher o modo já avança. `veiculo`: gasolina + km/l ou passagem por dia, com exemplo. `custos`: só mostra DAS e ferramentas/EPI calculados + "outros" opcional (sem botão para a lista, para não sair do assistente).
- O passo atual fica em meta `assistente.passo`: se fechar o app, volta onde parou. "Começar a usar" grava `concluido: true`.
- Cada Próximo salva perfil e config antes de seguir. Erros: nome vazio, CNPJ vazio, CNPJ com DV errado (avisa uma vez; 2º toque aceita), data vazia, telefone com menos de 10 dígitos, diária zero.
- "Ainda não tenho MEI" → passo a passo com links (Portal do Empreendedor, PGMEI para débitos do CNPJ antigo) → "Já abri" (vai ao CNPJ) ou "Fazer depois".
- Abertura mostra na hora o limite do ano (proporcional) com explicação.
- Serviços sugeridos vêm com preço em branco.
- "pronto" mostra o rateio e oferece somar o custo por dia à diária (com confirmação).

## Em aberto / não testado
- Nada.

## Decisões e mudanças (mais nova primeiro)
- D14 (v0.3.0, 18/12/2026): botão "Ver um exemplo primeiro" no passo `nome` (carrega o exemplo e pula o assistente; tirar o exemplo volta para o assistente).
- D9 (v0.1.1, 18/12/2026): passos `transporte` e `veiculo`; `passosValidos`/`vizinho` recebem `config`.
- D5 (v0.1.0, 18/12/2026): telefone e cidade viraram passos próprios (uma pergunta por tela); CPF, Pix e logo ficam só em Meus dados.
