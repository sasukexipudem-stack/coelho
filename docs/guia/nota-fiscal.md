# Guia da nota fiscal (NFS-e)

**Abra esta página para:** mudar a lista de notas para emitir ou o passo a passo do Emissor Nacional. O app **não emite** nota: ele mostra o caminho e deixa os dados prontos para copiar.

## Arquivos e funções
- `js/telas/nota.js`: `mostrarLista` (rota `#/notas`), `mostrar` (rota `#/nota/<recebimentoId>`).
- `js/obrigacoes.js`: `notasPendentes(recebimentos, regrasDe)`, `descricaoNota(r, {endereco})`, `valorParaSite(centavos)` ("2645,07").
- `js/ui.js`: `copiarTexto`, `campoCopiar(rotulo, valor, {mostrar})` (CSS `.copiar`, `.btn-copiar.copiado`).
- Botões para cá: cartão recebido em `recebimentos.js` ("Emitir a nota"), `recebimento.js` ("Ver como emitir a nota"), tela inicial e obrigações.

**Depende de:** [recebimentos](recebimentos.md), [fiscal](fiscal.md) (`nfse.codigoServico`, `notaObrigatoriaPF`, `links.emissorNFSe`).

## Regras em vigor
- Pendente = `situacao 'recebido'`, sem `notaEmitida`, e não `notaDispensada` em ano em que a nota para pessoa física não é obrigatória (2026). Em 2027+ toda nota é obrigatória.
- Passos: abrir o Emissor (gov.br) → data de competência (dia do recebimento) → CPF e nome do cliente (do recebimento ou do cliente do orçamento) → município (`perfil.cidade`), código de tributação, descrição → valor → marcar "Já emiti" com o número.
- Descrição: "Serviços de pedreiro (mão de obra): <descrição>. Local: <endereço do cliente>." (tira o "(sem orçamento)").
- "Não vou emitir (cliente pessoa física)" só aparece em ano sem obrigação para PF; o recebimento conta como "sem nota" no relatório.

## Em aberto / não testado
- Os nomes dos botões do site do governo podem mudar; conferir no celular.

## Decisões e mudanças (mais nova primeiro)
- D15 (v0.4.0, 19/12/2026): criado na fase 4.
