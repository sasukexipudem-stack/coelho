# Orçamentos — app do pedreiro MEI

App para celular Android para o pedreiro MEI:

- **Orçamentos** de obra por etapas (m², diária ou preço fechado), com parceiro, PDF e WhatsApp. Agenda das obras, calculadora de material, serviço a mais e quanto cada obra rende por dia.
- **Clientes**: quanto cada um já pagou e quanto deve, com ligar, WhatsApp e mapa. Fotos de antes e depois da obra.
- **Recebidos** mês a mês, cobrança com Pix e QR Code, recibo de pagamento e limite do MEI no ano.
- **Finanças**: conta da empresa (PJ) e conta pessoal (PF), salário fixo da empresa para você, contas da casa, dívidas com plano para sair delas, quanto dá para gastar hoje e reserva para os meses fracos.
- **Impostos**: DAS, nota fiscal, declaração anual, estimativa do imposto de renda e guias explicando tudo (inclusive como pagar menos imposto do jeito certo).

O menu de baixo leva às 5 partes. O **?** no alto explica cada tela.

- Tela clara ou escura (segue o celular, ou escolha em ⚙ → Cor da tela).
- Funciona **sem internet** depois de instalado.
- **Sem servidor:** os dados ficam só no celular de quem usa. Cada pessoa (pai e tio) tem os seus dados no próprio celular.
- Link do app: **https://sasukexipudem-stack.github.io/coelho/**

> Para quem for mexer no código: comece pelo [GUIA_PROJETO.md](GUIA_PROJETO.md).

---

## Instalar no celular (Android)

1. Abra o **Chrome** no celular.
2. Entre no link: `https://sasukexipudem-stack.github.io/coelho/`
3. Toque nos **três pontinhos** (⋮) no canto de cima, à direita.
4. Toque em **"Instalar app"** (em alguns celulares aparece **"Adicionar à tela inicial"**). Confirme em **Instalar**.
5. Pronto: aparece o ícone **Orçamentos** (casinha laranja) na tela do celular. Abra sempre por ele, não pelo Chrome.

### Conferir se funciona sem internet
1. Abra o app pelo ícone uma vez com internet (ele guarda tudo no celular).
2. Ligue o **modo avião**.
3. Feche o app (tire da lista de apps abertos) e abra de novo pelo ícone.
4. Tem que abrir normal, com os dados que você colocou.

### Atualizações
Quando sair uma versão nova, ao abrir o app com internet aparece uma **faixa azul no alto: "Nova versão do app. Toque aqui para atualizar."** Toque nela. Os dados não se perdem.

### Cuidados
- **Não** use "Limpar dados" do Chrome nem desinstale o app: isso apaga tudo.
- Os dados ficam só neste celular. Faça **backup** (⚙ → Backup) pelo menos 1 vez por semana e mande para o seu WhatsApp ou Google Drive. O app lembra.
- As **fotos das obras** não vão no backup, porque pesam. Elas têm uma cópia só delas, na mesma tela.
- As contas de imposto são **estimativas**. Valores marcados `CONFERIR` em `config-fiscal.js` devem ser checados com um contador ou com o Sebrae (0800 570 0800, atende o MEI de graça).

---

## Publicar (para quem cuida do código)

O app é só arquivos estáticos (HTML, CSS, JS). Não tem build.

### Primeira vez
1. Crie o repositório `coelho` no GitHub (público) e envie os arquivos:
   ```
   git init
   git add .
   git commit -m "Primeira versão"
   git branch -M main
   git remote add origin https://github.com/<usuario>/coelho.git
   git push -u origin main
   ```
2. No GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**.
3. Em 1–2 minutos o app fica em `https://<usuario>.github.io/coelho/`. O GitHub Pages já usa HTTPS, que é obrigatório para instalar o app e funcionar offline.

### Versão nova
1. `npm test` (precisa ter o Node instalado).
2. Em `sw.js`, suba `VERSAO` (ex.: `v0.1.0` → `v0.2.0`). **Sem isso o celular continua com a versão antiga.**
3. Arquivo novo? Acrescente em `ARQUIVOS` no `sw.js`.
4. `git commit` e `git push`. O Pages publica sozinho.

### Testar no computador
```
npm run servidor
```
Abra http://localhost:8090 no Chrome. No localhost o app sempre pega os arquivos mais novos.

### Regras fiscais
Ficam em `config-fiscal.js`, separadas por ano. Para um ano novo, copie o bloco do ano anterior e mude os valores. Tudo o que está marcado `// CONFERIR` precisa ser validado com o contador ou o Sebrae.

---

## Pastas

| Caminho | O que é |
|---|---|
| `index.html`, `manifest.webmanifest`, `sw.js` | casca do app, instalação e offline |
| `config-fiscal.js` | regras do MEI por ano |
| `css/`, `js/`, `js/telas/` | visual, lógica e telas |
| `icons/` | ícones (gerados por `npm run icones`) |
| `tests/` | testes das contas (`npm test`) |
| `tools/` | servidor local e gerador de ícones |
| `docs/guia/` | guia do código por área (índice em `GUIA_PROJETO.md`) |
| `PROMPT.md` | pedido original com todas as fases |
