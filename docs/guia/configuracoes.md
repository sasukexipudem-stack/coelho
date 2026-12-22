# Configurações: Meus dados, preços e gastos

**Abra esta página para:** mudar o menu "Meus dados e preços", o perfil (nome, CNPJ, CPF, Pix, logo), a tabela de serviços, a diária, os gastos do mês, a lista de ferramentas/EPI, o transporte até a obra, o rateio ou a tela "Onde ficam os seus dados".

## Arquivos e funções
- `js/telas/configuracoes.js`: `mostrar([sub])` (menu), `mostrarPerfil`, `mostrarDados`. A logo é reduzida por `logoReduzida` (`js/imagem.js`).
- `js/telas/precos.js`: `salvadorAutomatico`, `blocoServicos`, `blocoCustos`, `cartaoRateio`, `blocoEquipamentos`, `botoesTransporte`, `camposTransporte`, `mostrarPrecos`, `mostrarCustos`, `mostrarFerramentas`, `mostrarTransporte`.

**Depende de:** [dados](dados.md), [fiscal](fiscal.md) (DAS e rateio), [ui](ui.md), [primeiro-uso](primeiro-uso.md) (`passosAbrirMEI`).

## Regras em vigor
- Rotas: `#/config`, `#/config/perfil`, `#/config/dados`, `#/precos`, `#/custos`, `#/ferramentas`, `#/transporte`.
- Gastos do mês = DAS (automático) + Ferramentas e EPI (da lista, automático) + Outros (opcional). Não pede transporte nem ferramentas em R$/mês: o pedreiro não sabe esses valores.
- Ferramentas e EPI: lista agrupada (Ferramentas, Máquinas e discos, EPI, Outros itens) com total fixo no topo. Tocar no item marca/desmarca; "Mudar preço" abre preço e duração em meses (1 = gasto de todo mês). Item próprio vai em "Outros itens" (só esses têm nome editável e botão Tirar). "Voltar para a lista original" pede confirmação.
- Transporte: 4 botões (carro, moto, ônibus, carona/a pé). Carro/moto: preço da gasolina + km por litro (trocar de modo põe o padrão 10/35). Ônibus: passagem por dia. Mostra exemplo "30 km, 5 dias".
- Tudo salva sozinho 600 ms depois da última mudança e mostra "✔ Salvo" (sem botão Salvar).
- Logo: foto reduzida para no máximo 400px, JPEG 85%, fundo branco; tirar pede confirmação.
- Tirar serviço pede confirmação. Serviço tem unidade m², m ou un.
- Rateio: "Para cobrir seus custos fixos, cada dia de trabalho precisa render pelo menos R$ X a mais." + botão opcional para somar à diária (com confirmação e aviso para não somar duas vezes).
- "Cor da tela" (Automática, Clara, Escura) fica no fim do menu e vale só para este celular (ver [graficos-tema](graficos-tema.md)).
- Menu tem "Backup (cópia de segurança)" (`#/backup`, ver [backup](backup.md)).
- "Onde ficam os seus dados": explica que fica só no celular e mostra se a proteção (`storage.persist`) está ligada, com botão para tentar de novo.

## Em aberto / não testado
- Upload de logo não testado no celular.

## Decisões e mudanças (mais nova primeiro)
- D25 (v0.13.0, 22/12/2026): cartão "Cor da tela".
- D23 (v0.11.0, 22/12/2026): Chave Pix usa `campoPix` (mostra o tipo reconhecido; pergunta celular ou CPF na dúvida). Ver [cobranca-parceiro](cobranca-parceiro.md).
- D16 (v0.5.0, 19/12/2026): botão Backup no menu e em Onde ficam os meus dados.
- D14 (v0.3.0, 18/12/2026): botão "Ver o app com um exemplo" no menu e bloco do exemplo em Onde ficam os meus dados (ver [exemplo](exemplo.md)).
- D11 (v0.2.0, 18/12/2026): botão "Meu parceiro" no menu (tela em [cobranca-parceiro](cobranca-parceiro.md)); dica do Pix diz que vai na cobrança.
- D9 (v0.1.1, 18/12/2026): telas "Ferramentas e EPI" e "Transporte até a obra"; Gastos do mês ficou só com DAS + ferramentas/EPI + outros.
- D7 (v0.1.0, 18/12/2026): salvar automático em vez de botão Salvar (leigo não perde o que digitou).
