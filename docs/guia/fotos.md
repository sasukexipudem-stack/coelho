# Fotos da obra e a cópia delas

**Abra esta página para:** mudar as fotos de antes, durante e depois, a imagem "antes e depois" ou a cópia separada das fotos.

## Arquivos e funções
- `js/fotos.js` (puro, testado em `tests/fotos.test.js`): `FASES`, `faseSugerida(orc, hoje)`, `ordenarFotos`, `nomeFoto`, `tamanhoTexto`, `dataExif(bytes)` (dia em que a câmera tirou); cópia: `separarPartes(fotos)`, `indiceFotos`, `lerIndiceFotos`, `LIMITE_PARTE` (40 MB).
- `js/imagem.js` (canvas, só roda na tela): `fotoReduzida(arquivo)` (1280 px + miniatura de 320 px), `miniatura(blob)`, `antesEDepois(antes, depois, {nome, telefone})`, `logoReduzida`.
- `js/zip.js` (puro, `tests/zip.test.js`): `montarZip`, `lerZip`, `tirarDoZip`, `crc32`. Zip sem compressão, que abre em qualquer computador.
- `js/telas/fotos.js`: `mostrar` (`#/fotos/<orcId>`), `cartaoFotos(orc)` (detalhe da obra). Botão "+" → "Foto da obra" (`js/telas/mais.js`).
- `js/telas/copia-fotos.js`: `cartaoCopiaFotos(recarregar)`, na tela Backup.
- `js/dados.js`: `listarFotos(orcId?)`, `salvarFoto`, `trazerFoto`, `apagarFoto`. Exemplo: `js/exemplo-fotos.js` (desenha as fotos).

**Depende de:** [orcamento](orcamento.md), [backup](backup.md), [dados](dados.md) (store `fotos`).

## Regras em vigor
- Foto: `{id, orcamentoId, quando 'antes'|'durante'|'depois', data, criadoEm, largura, altura, tam, blob, mini}`. `data` = dia em que foi tirada (Exif; sem Exif, a data do arquivo), nunca no futuro.
- O store `fotos` fica **fora de `STORES`**: as fotos pesam e não vão no backup normal.
- Cópia: um ou mais arquivos `Fotos_Coelho_<dia>[_parteXdeY]` de até 40 MB (o Chrome só compartilha 50 MB de cada vez). Vai com nome `.txt` pelo WhatsApp (o Chrome não manda `.zip`) e `.zip` quando salva no celular. Dentro: `fotos.json` + as fotos em pastas por obra.
- Trazer de volta não apaga nada, pula as repetidas (mesmo `id`) e avisa se a obra não está no celular.
- Meta `copiaFotos {ultimo, ate}`: o cartão diz quantas fotos entraram depois da última cópia. Cancelar o compartilhamento não conta como feita.
- Apagar o orçamento apaga as fotos dele (a pergunta diz quantas). Foto de obra que não está mais no app aparece no Backup, com botão para apagar.
- "Antes e depois": fotos em pé ficam lado a lado, deitadas uma embaixo da outra, com nome e telefone. A tela lembra de pedir licença ao dono da casa antes de postar.

## Em aberto / não testado
- Câmera de verdade e compartilhar com o WhatsApp (só no celular).
- Celular sem espaço: o código avisa ("O celular está sem espaço"), mas isso não foi provocado de verdade.

## Decisões e mudanças (mais nova primeiro)
- D25 (v0.13.0, 22/12/2026): área criada (etapa D). A logo passou a usar `logoReduzida`.
