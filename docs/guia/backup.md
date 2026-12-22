# Backup (cópia de segurança)

**Abra esta página para:** mudar o arquivo de backup, a tela de fazer/trazer o backup ou o lembrete de 7 dias na tela inicial.

## Arquivos e funções
- `js/backup.js` (puro, teste em `tests/backup.test.js`): `TIPO_BACKUP`, `VERSAO_BACKUP`, `META_DO_CELULAR`, `METAS_DO_EXEMPLO`, `semExemplo(stores)`, `montarBackup(stores, {agora, dia})`, `nomeBackup`, `lerBackup(texto, STORES)` → `{ok, backup}` ou `{ok:false, motivo}`, `resumoBackup`, `diasSemBackup`, `precisaLembrarBackup`.
- `js/telas/backup.js` (rota `#/backup`): `arquivoBackup()`, `fazerBackup`, `restaurar(arquivo)`, `mostrar`.
- `js/db.js`: `lerTudo()`, `substituirTudo(stores, guardar)` (uma transação só: se falhar, nada muda).
- Lembrete: `avisoBackup()` em `js/telas/inicio.js`. Botões em Meus dados e preços e em Onde ficam os meus dados.

**Depende de:** [dados](dados.md) (todos os stores), [exemplo](exemplo.md) (o exemplo não vai no backup), [fotos](fotos.md) (cópia separada, no mesmo lugar), [pwa](pwa.md).

## Regras em vigor
- Arquivo `Backup_Coelho_AAAA-MM-DD.txt` com JSON `{tipo: 'coelho-backup', versao: 1, criadoEm, dia, stores}`. É `.txt` porque o Chrome não compartilha `.json`.
- Vai tudo menos o que é do próprio celular: meta `persistencia`, `lembretes`, `backup`, `copiaFotos`, `exemplo`. As **fotos também não vão**: têm uma cópia só delas ([fotos](fotos.md)). A cor da tela fica fora (é do celular). Com exemplo ligado, sai sem os registros `exemplo: true` e com o perfil/preços/metas de antes do exemplo.
- Fazer: Web Share (WhatsApp/Drive) ou "Só salvar no celular" (Downloads). Cancelou o compartilhamento → não conta. Grava meta `backup{ultimo, como}`.
- Trazer de volta: mostra data, nome, quantos orçamentos/clientes/recebimentos e quanto tem no celular agora; aviso vermelho "APAGA o que está neste celular". Troca tudo numa transação, mantém `persistencia` e `lembretes` deste celular, grava `backup.ultimo` = dia do arquivo e recarrega o app.
- Arquivo errado: mensagem do que fazer (não é backup / é recibo do parceiro / versão mais nova do app / estragado).
- Lembrete na tela inicial: só se já tem orçamento, cliente ou recebimento de verdade, e nunca fez backup ou faz mais de 7 dias.

## Em aberto / não testado
- Compartilhar pelo WhatsApp e escolher o arquivo do Drive só no celular.

## Decisões e mudanças (mais nova primeiro)
- D25 (v0.13.0, 22/12/2026): cartão "Fotos das obras" na tela; `METAS_DO_EXEMPLO` virou uma lista só, usada aqui e no exemplo.
- D24 (v0.12.0, 22/12/2026): com exemplo ligado, a meta `agenda` também sai como era antes (igual à `financas`).
- D16 (v0.5.0, 19/12/2026): criado na fase 5. Exportar o orçamento entre parceiros (PROMPT §5.8) continua substituído pelo recibo por etapa (D11).
