# Guia do projeto Coelho — ÍNDICE (para novas sessões)

Estado em 22/12/2026: **v0.13.0** publicada no GitHub Pages (6 fases feitas + ajustes). Tem: PWA offline com menu de baixo e telas em painel, orçamento em 4 passos com etapa numa tela só (dias por serviço, quem trabalha: só eu / eu e o parceiro / parceiro + ajudante; o parceiro recebe direto do cliente), parceiro, recebimentos, relatório, obrigações, nota fiscal **só quando o cliente pede**, backup, finanças (PJ e PF, contas fixas, dívidas, salário) e impostos (IR com convênio da esposa e dependentes, guias; **sem MEI** simula INSS, carnê-leão e ISS de autônomo e compara com o MEI; **passou do limite** → tela virar ME com impostos da microempresa, passo a passo e documentos). Sem voz. Visual refeito na v0.10.0 (ícones próprios, botão "+"). Pix com valor e QR Code e PDFs novos na v0.11.0. Calculadora de material, agenda e lucro por obra na v0.12.0. Gráficos, modo escuro, recibo de pagamento, ficha do cliente, fotos, serviço extra, quanto posso gastar hoje e reserva na v0.13.0. **As 4 etapas combinadas com o usuário (A a D) estão feitas; não há nada combinado por fazer.** **Recusados por ele:** lembrar cliente de pagar, orçamento sem resposta, repetir orçamento, senha no app.

App de orçamentos, controle do MEI e finanças pessoais para um pedreiro autônomo **leigo em finanças e com dívidas** (Android, Chrome). Sem backend: tudo fica no IndexedDB do celular. Pedido original completo: [PROMPT.md](PROMPT.md) (leia só a seção da fase que vai fazer).

## Como ler (IMPORTANTE)
1. **Não leia o projeto inteiro.** Leia este índice.
2. Na tabela "Áreas" abaixo, abra **só a página da área** que vai mudar.
3. Nela, leia as regras e as funções citadas (ache com `grep -n "function nome" js/**/*.js`). Abra outra página só se estiver em **Depende de** e for relevante.

## Depois de qualquer mudança
- Na página da área: corrija "Regras em vigor" e ponha a decisão nova **no topo** de "Decisões e mudanças" (uma linha: `- Dxx (vX.Y.Z, data): o que mudou, funções`).
- Arquivo novo: acrescente em `ARQUIVOS` no `sw.js`. **Toda publicação: suba `VERSAO` no `sw.js`** (senão o celular fica com a versão velha).
- Área nova: crie `docs/guia/<área>.md` no mesmo formato e acrescente na tabela abaixo.
- Atualize a linha "Estado em" deste índice.

## 1. Regras (sempre)
- Usuário fala português (Brasil). Responda sem jargão.
- Fases do [PROMPT.md](PROMPT.md) §7: **ao fim de cada fase, pare, diga como testar no celular e espere o ok.**
- UX (fase 6): letra normal, telas em painel com a informação junta, menu de baixo, seta ← no topo, ícone + texto nos botões, "?" em toda tela, confirmar antes de excluir. **As contas e explicações** é que devem ser simples. Sem voz. Detalhes em [ui](docs/guia/ui.md).
- Dinheiro sempre em **centavos (inteiro)**. Datas `AAAA-MM-DD`.
- Cor sempre por variável do CSS, com valor no claro e no escuro ([graficos-tema](docs/guia/graficos-tema.md)).
- Sem CDN e sem build: tudo dentro do projeto, ES modules nativos.
- Valor fiscal novo ou duvidoso: põe em `config-fiscal.js` com `// CONFERIR`.

## 2. Áreas (abra só a que vai mudar)
| Quero mexer em… | Página | Arquivos principais |
|---|---|---|
| instalar, offline, service worker, rotas, aviso de nova versão, ícones | [pwa](docs/guia/pwa.md) | `index.html`, `sw.js`, `manifest.webmanifest`, `js/app.js` |
| banco (IndexedDB), stores, modelo de dados, valores padrão | [dados](docs/guia/dados.md) | `js/db.js`, `js/dados.js` |
| regras do MEI, DAS, teto, projeção, rateio dos custos | [fiscal](docs/guia/fiscal.md) | `config-fiscal.js`, `js/calculos.js` |
| botões, campos, menu de baixo, peças de painel, janela, "?", CSS, máscaras | [ui](docs/guia/ui.md) | `js/ui.js`, `js/icones.js`, `js/telas/mais.js`, `js/ajuda.js`, `js/formato.js`, `css/app.css` |
| assistente de primeiro uso (nome → MEI → … → gastos) | [primeiro-uso](docs/guia/primeiro-uso.md) | `js/telas/assistente.js` |
| tela inicial, barra do limite, avisos | [inicio](docs/guia/inicio.md) | `js/telas/inicio.js` |
| Meus dados, preços, gastos do mês, ferramentas/EPI, transporte até a obra, onde ficam os dados | [configuracoes](docs/guia/configuracoes.md) | `js/telas/configuracoes.js`, `js/telas/precos.js` |
| novo orçamento, etapas, calculadora de área, lista/detalhe de orçamentos, PDF do orçamento | [orcamento](docs/guia/orcamento.md) | `js/telas/orcamento.js`, `etapa.js`, `orcamentos.js`, `js/documentos.js`, `js/pdf.js`, `js/compartilhar.js` |
| calculadora de material, consumo por m², lista de compras | [material](docs/guia/material.md) | `js/material.js`, `js/telas/material.js` |
| agenda: qual obra em cada dia, feriados, chuva, datas que batem, vaga, compromissos | [agenda](docs/guia/agenda.md) | `js/agenda.js`, `js/telas/agenda.js` |
| quanto cada obra rende por dia, gasto ligado à obra | [lucro](docs/guia/lucro.md) | `js/lucro.js`, `js/telas/lucro.js` |
| lista e ficha do cliente (quanto pagou, quanto deve, ligar, mapa), **recibo de pagamento** em PDF | [clientes](docs/guia/clientes.md) | `js/clientes.js`, `js/telas/clientes.js`, `recibo.js`, `js/extenso.js` |
| serviço a mais que o cliente pediu com a obra andando | [extra](docs/guia/extra.md) | `js/extra.js`, `js/telas/extra.js` |
| fotos da obra, "antes e depois", cópia das fotos | [fotos](docs/guia/fotos.md) | `js/fotos.js`, `js/imagem.js`, `js/zip.js`, `js/telas/fotos.js`, `copia-fotos.js` |
| parceiro, dias do parceiro, cobrar etapa, divisão, **Pix e QR Code**, recibo para o parceiro | [cobranca-parceiro](docs/guia/cobranca-parceiro.md) | `js/telas/parceiro.js`, `dias.js`, `cobrar.js`, `pix.js`, `js/pix.js`, `js/qr.js` |
| dinheiro recebido, "Recebi" (tudo/parte), editar recebimento, serviço sem orçamento, relatório mensal, importar recibo do parceiro | [recebimentos](docs/guia/recebimentos.md) | `js/telas/recebimentos.js`, `recebimento.js`, `relatorio.js` |
| obrigações do mês, DAS, DASN, lembrete no celular | [obrigacoes](docs/guia/obrigacoes.md) | `js/obrigacoes.js`, `js/lembretes.js`, `js/telas/obrigacoes.js`, `guias.js` |
| notas para emitir, passo a passo da NFS-e, botão Copiar | [nota-fiscal](docs/guia/nota-fiscal.md) | `js/telas/nota.js` |
| backup: fazer, trazer de volta, lembrete de 7 dias | [backup](docs/guia/backup.md) | `js/backup.js`, `js/telas/backup.js` |
| finanças: gasto/entrada, PJ → PF, plano do mês, contas fixas, dívidas | [financas](docs/guia/financas.md) | `js/financas.js`, `js/telas/financas.js`, `contas.js`, `dividas.js` |
| quanto posso gastar hoje, reserva dos meses fracos, DAS separado | [gastar-reserva](docs/guia/gastar-reserva.md) | `js/gastar.js`, `js/reserva.js`, `js/telas/gastar.js`, `reserva.js` |
| gráficos, modo escuro, cores | [graficos-tema](docs/guia/graficos-tema.md) | `js/graficos.js`, `js/tema.js`, `css/app.css` |
| aba Impostos, imposto de renda, impostos sem MEI (autônomo), guias (aprender) | [impostos-ir](docs/guia/impostos-ir.md) | `js/telas/impostos.js`, `aprender.js` |
| passou do limite do MEI, virar ME (microempresa), impostos da ME, passo a passo e documentos | [virar-me](docs/guia/virar-me.md) | `js/telas/virar-me.js` |
| dados de exemplo (colocar/tirar) | [exemplo](docs/guia/exemplo.md) | `js/exemplo.js` |
| testes, servidor local, publicar no GitHub Pages | [testes-publicar](docs/guia/testes-publicar.md) | `tests/`, `tools/`, `package.json` |


## 3. Arquivos-base
| Caminho | O que é |
|---|---|
| `index.html` | casca: topo (←, título, ajuda, engrenagem), `#app`, `#rodape` (botão fixo), `#abas` (menu de baixo), `<dialog id="janela">`, `#recado` |
| `js/app.js` | início do app e tabela `ROTAS` (`#/nome/parametro`) |
| `config-fiscal.js` | regras por ano (`FISCAL[ano]`) |
| `PROMPT.md` | pedido original com todas as fases |
| `README.md` | como publicar e instalar no celular (para humanos) |
| `.claude/launch.json` | servidor local `coelho` (porta 8090) para o painel do navegador |

## 4. Como fazer uma mudança
1. Abra a página da área e só os arquivos dela.
2. Mude o código. Função de conta nova vai num arquivo puro (`js/calculos.js` ou o da área) com teste em `tests/`.
3. `npm test` (tem que passar tudo).
4. Teste no navegador (`preview_start` com `coelho`, tamanho mobile). No localhost o service worker busca primeiro na rede, então não precisa limpar cache.
5. Suba `VERSAO` no `sw.js`, atualize a página da área e este índice, faça commit e `git push` (o GitHub Pages publica sozinho em ~1 min). Ver [testes-publicar](docs/guia/testes-publicar.md).
