# Guia da nota fiscal (NFS-e)

**Abra esta página para:** mudar a lista de notas para emitir ou o passo a passo do Emissor Nacional. O app **não emite** nota: ele mostra o caminho e deixa os dados prontos para copiar.

## Arquivos e funções
- `js/telas/nota.js`: `mostrarLista` (rota `#/notas`), `mostrar` (rota `#/nota/<recebimentoId>`).
- `js/obrigacoes.js`: `notasPendentes(recebimentos, regrasDe)`, `descricaoNota(r, {endereco})`, `valorParaSite(centavos)` ("2645,07").
- `js/ui.js`: `copiarTexto`, `campoCopiar(rotulo, valor, {mostrar})` (CSS `.copiar`, `.btn-copiar.copiado`).
- Botões para cá: cartão recebido em `recebimentos.js` ("Emitir a nota"), `recebimento.js` ("Ver como emitir a nota"), tela inicial e obrigações.

**Depende de:** [recebimentos](recebimentos.md), [fiscal](fiscal.md) (`nfse.codigoServico`, `notaObrigatoriaPF`, `links.emissorNFSe`).

## Regras em vigor
- **Nota só quando o cliente pede** (pedido do usuário; cliente pessoa física). `precisaNota(r, regrasDe)`: com `notaObrigatoriaPF` do ano → sempre; senão só se `r.pedeNota` e não `notaDispensada`. Pendente = recebido + `precisaNota`.
- `cliente.pedeNota` (caixinha no passo Cliente do orçamento, com o CPF) vai para o recebimento na cobrança. No recebimento: "Não pediu nota / Pediu nota". Na tela da nota: "O cliente não quer mais a nota" tira da lista.
- Passos: abrir o Emissor (gov.br) → data de competência (dia do recebimento) → CPF e nome do cliente (do recebimento ou do cliente do orçamento) → município (`perfil.cidade`), código de tributação, descrição → valor → marcar "Já emiti" com o número.
- Descrição: "Serviços de pedreiro (mão de obra): <descrição>. Local: <endereço do cliente>." (tira o "(sem orçamento)").
- Sem nota = linha "sem nota" no relatório mensal.

## Em aberto / não testado
- 2027: a Resolução CGSN 190/2026 pode obrigar nota para pessoa física (ou a DASN valer como documento). O config de 2027 está `false` a pedido do usuário; se confirmado, mude `notaObrigatoriaPF` para `true` e todos os recebimentos de 2027 voltam a pedir nota.
- Os nomes dos botões do site do governo podem mudar; conferir no celular.

## Decisões e mudanças (mais nova primeiro)
- D18 (v0.7.0, 20/12/2026): nota só quando o cliente pede (`pedeNota`, `precisaNota`); 2027 também `false` (CONFERIR).
- D15 (v0.4.0, 19/12/2026): criado na fase 4.
