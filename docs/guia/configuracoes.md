# Configurações: Meus dados, preços e gastos

**Abra esta página para:** mudar o menu "Meus dados e preços", o perfil (nome, CNPJ, CPF, Pix, logo), a tabela de serviços, a diária, os gastos do mês, o rateio ou a tela "Onde ficam os seus dados".

## Arquivos e funções
- `js/telas/configuracoes.js`: `mostrar([sub])` (menu), `mostrarPerfil`, `mostrarDados`, `reduzirImagem`.
- `js/telas/precos.js`: `salvadorAutomatico`, `blocoServicos`, `blocoCustos`, `cartaoRateio`, `mostrarPrecos`, `mostrarCustos`.

**Depende de:** [dados](dados.md), [fiscal](fiscal.md) (DAS e rateio), [ui](ui.md), [primeiro-uso](primeiro-uso.md) (`passosAbrirMEI`).

## Regras em vigor
- Rotas: `#/config`, `#/config/perfil`, `#/config/dados`, `#/precos`, `#/custos`.
- Tudo salva sozinho 600 ms depois da última mudança e mostra "✔ Salvo" (sem botão Salvar).
- Logo: foto reduzida para no máximo 400px, JPEG 85%, fundo branco; tirar pede confirmação.
- Tirar serviço pede confirmação. Serviço tem unidade m², m ou un.
- Rateio: "Para cobrir seus custos fixos, cada dia de trabalho precisa render pelo menos R$ X a mais." + botão opcional para somar à diária (com confirmação e aviso para não somar duas vezes).
- "Onde ficam os seus dados": explica que fica só no celular e mostra se a proteção (`storage.persist`) está ligada, com botão para tentar de novo.

## Em aberto / não testado
- Upload de logo não testado no celular.

## Decisões e mudanças (mais nova primeiro)
- D7 (v0.1.0, 18/12/2026): salvar automático em vez de botão Salvar (leigo não perde o que digitou).
