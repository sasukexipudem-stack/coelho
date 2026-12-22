# PWA: instalar, offline, rotas e atualização

**Abra esta página para:** mexer no service worker, no manifest, nos ícones, nas rotas ou no aviso "Nova versão".

## Arquivos e funções
- `sw.js`: `VERSAO`, `ARQUIVOS` (lista do que fica guardado no celular), eventos `install` / `activate` / `message('atualizar')` / `fetch`.
- `manifest.webmanifest`: nome "Orçamentos", `start_url`/`scope` = `./`, ícones 192/512 + maskable.
- `js/app.js`: `ROTAS`, `navegar()`, `prepararAtualizacao()`, `iniciar()`.
- `js/tema.js`: claro ou escuro, carregado no `<head>` antes do CSS e fora dos módulos (ver [graficos-tema](graficos-tema.md)).
- `index.html`: casca (topo, `#app`, `#rodape`, `#janela`, `#recado`, `#aviso-atualizar`).
- `tools/gerar-icones.mjs`: desenha os PNG (casinha de tijolo) sem biblioteca → `npm run icones`.

**Depende de:** [dados](dados.md) (meta `assistente` e `persistencia`), [ui](ui.md).

## Regras em vigor
- Caminhos sempre **relativos** (o app roda em `https://<usuario>.github.io/coelho/`).
- Service worker: no GitHub Pages é **cache primeiro** (funciona em modo avião); no `localhost` é **rede primeiro** (para ver mudança na hora), com a cópia como reserva.
- `install` baixa tudo de novo da internet (`new Request(a, { cache: 'reload' })`): sem isso, o Chrome podia misturar arquivo velho do cache dele com arquivo novo.
- `install` não chama `skipWaiting`: o app mostra a faixa azul "Nova versão… toque para atualizar"; o toque manda `'atualizar'`, o SW novo assume e o `controllerchange` recarrega a página uma vez. O app procura versão nova toda vez que volta para a tela (`visibilitychange` → `reg.update()`).
- **Toda publicação sobe `VERSAO`.** Arquivo novo entra em `ARQUIVOS` (se faltar um, o `addAll` falha e o offline inteiro quebra; se sobrar um que não existe, também).
- Rotas: `#/nome/param`. Sem assistente concluído (meta `assistente.concluido`) qualquer rota vai para `#/assistente/<passo salvo>`. Tela que dá erro mostra mensagem simples (sem detalhe técnico).
- `navigator.storage.persist()` é pedido na primeira execução; resultado em meta `persistencia`.

## Em aberto / não testado
- Instalação real no Android ("Adicionar à tela inicial") e modo avião no celular: falta o teste do usuário.
- Testado no computador (painel do navegador, 375×812): 20 arquivos no cache, app abre com o servidor desligado.

## Decisões e mudanças (mais nova primeiro)
- D25 (v0.13.0, 22/12/2026): rotas clientes, cliente, fotos, extra, gastar, reserva; `cache: 'reload'` na instalação; a cor da barra do celular acompanha o tema (`pintarBarra`).
- D17 (v0.6.0, 20/12/2026): menu de baixo; rotas financas, movimentos, movimento, retirada, contas, conta, dividas, divida, impostos, ir, aprender.
- D16 (v0.5.0, 19/12/2026): rota `backup`.
- D15 (v0.4.0, 19/12/2026): rotas obrigacoes, notas, nota, das, dasn; SW com `periodicsync` (tag `lembretes`) e `notificationclick` (ver [obrigacoes](obrigacoes.md)).
- D1 (v0.1.0, 18/12/2026): estrutura inicial. ES modules sem build, SW com cache versionado, aviso de nova versão, ícones gerados por script.
