# Testes, servidor local e publicação

**Abra esta página para:** rodar testes, testar no computador, publicar versão nova no GitHub Pages.

## Arquivos e funções
- `tests/*.test.js` (`node:test`, um por arquivo de conta) → `npm test`.
- `tools/servidor.mjs` → `npm run servidor` (http://localhost:8090). Também em `.claude/launch.json` (nome `coelho`).
- `tools/gerar-icones.mjs` → `npm run icones`.

**Depende de:** [pwa](pwa.md) (VERSAO do `sw.js`).

## Regras em vigor
- Repositório: `github.com/sasukexipudem-stack/coelho` (público, exigência do Pages grátis). Pages publica a branch `main`, pasta raiz. Link do app: `https://sasukexipudem-stack.github.io/coelho/`.
- `.nojekyll` na raiz (o Pages entrega os arquivos como estão).
- Publicar: `npm test` → subir `VERSAO` no `sw.js` → commit → `git push`. Em ~1 min o Pages atualiza; no celular aparece a faixa azul "Nova versão" ao reabrir o app.
- Funções de conta novas: sempre com teste.
- Testar sem internet no computador: abra o app uma vez, pare o servidor (`preview_stop`) e recarregue. As telas têm que abrir pelo service worker. Se uma tela nova não abrir, faltou o arquivo em `ARQUIVOS`.

- Conferir o site publicado: o painel de navegador do app Claude **não** registra service worker de site de fora (erro "unknown error occurred when fetching the script", até para arquivo que não existe). Use o Chrome de verdade com perfil temporário (`--headless=new --user-data-dir=<pasta temporária>`): abra o site, feche e abra de novo com `--host-resolver-rules="MAP * ~NOTFOUND"` (sem internet nenhuma).

- Testar a **troca de versão com dados** (celular que já tinha a versão antiga): `git archive <commit antigo>` e `git archive HEAD` em duas pastas, um servidor simples que troca de uma para a outra e o Chrome de verdade com `--host-resolver-rules="MAP coelho.test 127.0.0.1"` e `--unsafely-treat-insecure-origin-as-secure=http://coelho.test:<porta>`. No localhost não serve: lá o service worker busca primeiro na rede. Confira a faixa azul, a quantidade de registros antes e depois e os arquivos guardados.

## Em aberto / não testado
- Teste offline real no celular (modo avião) — roteiro no README.

## Decisões e mudanças (mais nova primeiro)
- D25 (v0.13.0, 22/12/2026): todas as telas varridas no navegador (claro e escuro, 375 e 340 px): contraste, largura, tela vazia e erros. No Chrome de verdade: instalar do zero e trocar da v0.12.0 para a v0.13.0 com dados (nada se perdeu), depois tudo sem internet.
- D24 (v0.12.0, 22/12/2026): site publicado testado no Chrome 159 do computador, com e sem internet.
- D8 (v0.1.0, 18/12/2026): primeira publicação.
