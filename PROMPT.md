# App de Orçamentos + Controle Fiscal MEI — Pedreiro autônomo

Antes de escrever código, leia tudo, me apresente o plano (estrutura de arquivos, modelo de dados, telas) e me faça as perguntas que tiver. Só comece depois que eu aprovar.

## 1. Contexto

- Usuário final: meu pai, pedreiro autônomo, **muito leigo em tecnologia**. Celular **Android**.
- Ele vai reabrir o **MEI** (CNAE 4399-1/03, ocupação "Pedreiro independente").
- Ele trabalha junto com meu tio, que também vai abrir um **MEI próprio**. Os dois usam o app, **cada um no seu celular, com dados separados**.
- Clientes: praticamente todos **pessoa física**.
- Ele cobra de 3 formas: **por m²**, **por diária** e por **empreitada** (valor fechado).
- O app serve para três coisas: (1) fazer orçamentos, (2) controlar o faturamento para não estourar o teto do MEI, (3) guiar as obrigações fiscais (DAS, nota fiscal, declaração anual) com instruções passo a passo.

## 2. Restrições técnicas

- **Sem backend e sem Supabase.** Todos os dados ficam no aparelho.
- **PWA instalável no Android pelo Chrome**, funcionando **100% offline** depois de instalado.
- Estrutura mínima, sem etapa de build se possível: `index.html`, `manifest.webmanifest`, `sw.js`, ícones e `config-fiscal.js`. Bibliotecas (se usar) ficam **dentro do projeto**, sem CDN em tempo de execução.
- Hospedagem: **GitHub Pages** (precisa de HTTPS para instalar o PWA e registrar o service worker). Inclua um README com o passo a passo para publicar e para instalar no celular ("Adicionar à tela inicial").
- Armazenamento: **IndexedDB** (wrapper simples próprio ou Dexie embutido). Chamar `navigator.storage.persist()` na primeira execução.
- Moeda em BRL e datas em pt-BR. Guardar valores em **centavos (inteiro)** para evitar erro de arredondamento.

## 3. Regras fiscais em arquivo de configuração

Todas as regras ficam em `config-fiscal.js`, separadas por ano, para que eu possa atualizar em 2028 sem mexer no código. **Marque com comentário `// CONFERIR` todo valor que eu precisar validar com contador/Sebrae.**

```js
const FISCAL = {
  2027: {
    tetoAnualMEI: 110000_00,          // LC 238/2026 (2028: 140.000)
    toleranciaExcesso: 0.20,          // até 20% acima: paga diferença e vira ME no ano seguinte; acima disso: desenquadramento retroativo
    salarioMinimo: 1741_00,           // CONFERIR
    das: {
      inss: 0.05,                     // 5% do salário mínimo
      iss: 5_00,                      // serviço
      cbsIbs: 1_00,                   // CONFERIR (≈ R$ 0,994 CBS + R$ 0,006 IBS)
      vencimentoDia: 20
    },
    notaObrigatoriaPF: true,          // CONFERIR — a partir de 01/01/2027
    dasnPrazo: "31/05",               // declaração anual (DASN-SIMEI) do ano anterior
    links: {                          // CONFERIR
      portalEmpreendedor: "https://www.gov.br/empresas-e-negocios/pt-br/empreendedor",
      emissorNFSe: "https://www.nfse.gov.br/EmissorNacional",
      pgmei: "https://www8.receita.fazenda.gov.br/SimplesNacional/Aplicacoes/ATSPO/pgmei.app/"
    }
  }
};
```

- **Teto proporcional:** se o MEI for aberto no meio do ano, o teto é `tetoAnual / 12 × meses de atividade` (contando o mês de abertura inteiro).
- O DAS é **fixo por mês**, não é porcentagem sobre o serviço. O "repasse do imposto" no orçamento é feito pelo **rateio dos custos fixos mensais** (seção 5.3).

## 4. Modelo de dados (sugestão, pode ajustar)

- **Perfil**: nome, CPF (opcional), CNPJ, data de abertura do MEI, telefone, cidade, foto/logo (opcional), chave Pix.
- **Configurações de preço**: tabela de serviços por m² (nome, unidade, preço), valor da diária, dias trabalhados por mês (média), custos fixos mensais (DAS automático + transporte + ferramentas/desgaste + outros).
- **Cliente**: nome, telefone, endereço da obra, CPF (opcional, só se for emitir nota).
- **Orçamento**: cliente, data, validade (padrão 15 dias), status (`rascunho → enviado → aprovado → em andamento → concluído | recusado`), itens, parte do parceiro, lista de material, condições de pagamento, observações.
- **Item do orçamento**: tipo (`m2 | diaria | empreitada`), descrição, quantidade, preço unitário, total.
- **Parte do parceiro** (opcional): nome e CNPJ do parceiro, descrição do serviço dele, valor. **Esse valor aparece no orçamento para o cliente, mas NÃO entra no faturamento de quem criou.**
- **Material**: lista à parte, marcada como "**o cliente compra direto na loja**". Entra no PDF como lista de compras, **sem valores somados ao total** e fora do faturamento.
- **Recebimento**: orçamento, data, valor, forma (Pix/dinheiro/cartão/transferência), nota emitida (sim/não) e número da nota.
- **Checklist**: tarefas mensais e anuais com status.

## 5. Funcionalidades

### 5.1 Primeiro uso (assistente)
Tela por tela, uma pergunta por vez: nome → tem MEI? (se não, mostrar o passo a passo para abrir/reabrir pelo Portal do Empreendedor e consultar débitos do CNPJ antigo) → CNPJ e data de abertura → valor da diária → serviços por m² mais comuns (com sugestões já cadastradas: assentamento de piso, reboco, contrapiso, alvenaria de bloco, chapisco, azulejo — **preço em branco para ele preencher**) → custos mensais.

### 5.2 Novo orçamento (assistente passo a passo)
1. Cliente (escolher existente ou cadastrar).
2. Como vai cobrar? Três botões grandes: **Por metro quadrado / Por dia / Preço fechado**. Um orçamento pode misturar itens dos três tipos.
3. Por m²: escolher o serviço e digitar a área. Oferecer uma **calculadora de área** (largura × comprimento, somando vários cômodos e descontando portas e janelas).
4. Por diária: número de dias × diária.
5. Empreitada: valor fechado. Mostrar a conferência **"isso equivale a X diárias"** (valor / diária) com aviso se ficar abaixo do valor da diária.
6. Tem parceiro (tio) nesse serviço? Se sim, preencher a parte dele.
7. Material: o cliente compra direto (lista de itens e quantidades).
8. Pagamento: à vista, entrada + parcelas, ou por etapa da obra.
9. Resumo e então **Gerar PDF** / **Enviar pelo WhatsApp** (Web Share API com arquivo).

### 5.3 Rateio dos custos (o "repasse")
- Custo fixo mensal = DAS do ano + custos que ele cadastrou.
- Custo por dia = custo fixo mensal / dias trabalhados por mês.
- Mostrar em Configurações: **"Para cobrir seus custos fixos, cada dia de trabalho precisa render pelo menos R$ X a mais."** Sugerir somar isso à diária, sem forçar.
- No orçamento: alerta discreto se o valor por dia estimado ficar abaixo de (diária + custo por dia).

### 5.4 PDF do orçamento
Cabeçalho com nome, CNPJ, telefone e logo; dados do cliente; itens; parte do parceiro identificada com nome e CNPJ dele; total da mão de obra; lista de material (sem valor); condições; validade; campo de assinatura. Visual limpo, cabendo em A4. Nome do arquivo: `Orcamento_<cliente>_<data>.pdf`.

### 5.5 Recebimentos e teto do MEI
- Ao marcar um orçamento como aprovado ou concluído, registrar os recebimentos (pode ser parcelado).
- Tela inicial com uma **barra do teto anual**: valor recebido no ano / teto (proporcional se aberto no ano). Verde até 70%, amarelo de 70% a 90%, vermelho acima de 90%, com texto simples explicando o que fazer.
- Projeção: "No ritmo atual, você chega a R$ X no fim do ano."
- **Relatório Mensal de Receitas Brutas** (o MEI é obrigado a manter): gerar o PDF do mês automaticamente.

### 5.6 Nota fiscal (guia, não emissão)
O app **não emite nota** (sem API nem certificado). Para cada recebimento com nota pendente:
- Botão **"Emitir nota deste recebimento"** abre um passo a passo ilustrado do Emissor Nacional de NFS-e, com os dados já prontos e um **botão "copiar" ao lado de cada campo** (CPF/nome do tomador, descrição do serviço, valor, código do serviço).
- Depois, ele marca "nota emitida" e digita o número.
- Badge na tela inicial: "X notas para emitir".

### 5.7 Checklists e lembretes
- Mensal: **pagar o DAS até o dia 20** (link para o PGMEI), emitir as notas pendentes, gerar o relatório mensal.
- Anual: **DASN-SIMEI até 31/05**, com os valores do ano anterior já somados pelo app.
- Usar `Notification` só se ele permitir. Se não, mostrar avisos na tela inicial.

### 5.8 Parceiro (dois celulares)
- **Exportar orçamento** como arquivo `.json` pelo WhatsApp, e **importar** no outro celular.
- Ao importar, os papéis se invertem: a "parte do parceiro" vira a parte do dono daquele celular, que é a que conta no faturamento dele.

### 5.9 Backup
- **Exportar backup completo** (JSON) pela Web Share API, para mandar ao WhatsApp ou ao Google Drive.
- **Importar backup**, com confirmação clara antes de sobrescrever.
- Lembrete na tela inicial se passar de 7 dias sem backup.
- Tela explicando em linguagem simples: "Seus dados ficam só neste celular. Se perder o celular sem backup, perde tudo."

## 6. UX para pessoa leiga (requisito obrigatório)

- Fonte base de 18px ou mais, botões com pelo menos 56px de altura, alto contraste, ícone + texto em todos os botões.
- **Uma decisão por tela** nos fluxos principais. Botões "Voltar" e "Próximo" sempre no mesmo lugar.
- **Botão "?" em toda tela** com explicação curta em português simples. Ex.: DAS = "boleto mensal do MEI"; NFS-e = "nota fiscal de serviço".
- **Botão "Ouvir"** que lê as instruções em voz alta (`speechSynthesis`, pt-BR).
- Sem jargão sem explicação. Mensagens de erro dizem o que fazer, não o que deu errado tecnicamente.
- Confirmação antes de excluir qualquer coisa. Sem gestos escondidos (nada de "deslize para excluir").
- Teclado numérico nos campos de valor e área. Máscara de dinheiro digitada da direita para a esquerda (estilo calculadora).
- Tela inicial com 4 botões grandes: **Novo orçamento**, **Meus orçamentos**, **Dinheiro recebido**, **Obrigações do mês**. A barra do teto e os avisos ficam no topo.

## 7. Fases de entrega

1. Estrutura do PWA (manifest, service worker offline, IndexedDB), perfil, configurações e `config-fiscal.js`.
2. Orçamento completo (3 tipos de cobrança, calculadora de área, material, parceiro) e PDF/compartilhar.
3. Recebimentos, barra do teto, projeção e relatório mensal.
4. Guia de nota fiscal, checklists e lembretes.
5. Exportar/importar orçamento entre parceiros e backup completo.
6. Polimento de UX, textos de ajuda, leitura em voz alta e README de publicação/instalação.

Ao fim de cada fase, pare, me diga como testar no celular e espere meu ok.

## 8. Testes

- Funções de cálculo puras (área, totais, rateio, teto proporcional, projeção) com testes simples rodáveis no navegador ou com Node.
- Testar offline: instalar, ativar o modo avião e usar todos os fluxos.
- Testar export/import de backup e de orçamento entre dois "perfis".
