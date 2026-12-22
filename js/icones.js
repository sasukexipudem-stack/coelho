// icones.js — ícones próprios do app, todos no mesmo traço (grade 24×24, linha 1.8, cor do texto).
// As telas continuam escrevendo o emoji ('🏠', '💰'…): aqui ele vira o desenho.
// Ícone novo: ponha o desenho em DESENHOS e o emoji em EMOJIS. Emoji sem desenho aparece como emoji mesmo.

const DESENHOS = {
  casa: '<path d="M4 11.2 12 4.5l8 6.7"/><path d="M6 9.8V19.5h12V9.8"/><path d="M10 19.5v-5h4v5"/>',
  prancheta: '<rect x="5" y="5" width="14" height="15.5" rx="2"/><path d="M9 5V3.5h6V5"/><path d="M9 10.5h6M9 14h6M9 17h3.5"/>',
  orcamento: '<path d="M18.5 12.5v6a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2H12"/><path d="M9 16.5h6"/><path d="m11 12.5.6-2.8L18 3.3a1.4 1.4 0 0 1 2 2l-6.300 6.500z"/>',
  tijolos: '<rect x="3.500" y="5" width="17" height="14" rx="1.500"/><path d="M3.500 9.700h17M3.500 14.300h17M9.500 5v4.700M15 9.700v4.600M8.500 9.700v4.600M12 14.300V19"/>',
  moedas: '<ellipse cx="9.500" cy="7" rx="6" ry="2.800"/><path d="M3.500 7v4.500c0 1.500 2.700 2.800 6 2.800"/><path d="M15.500 7v2"/><ellipse cx="14.500" cy="12.500" rx="6" ry="2.800"/><path d="M8.500 12.500V17c0 1.500 2.700 2.800 6 2.800s6-1.300 6-2.800v-4.500"/>',
  cedula: '<rect x="3" y="6.500" width="18" height="11" rx="1.800"/><circle cx="12" cy="12" r="2.600"/><path d="M6.300 12h.01M17.700 12h.01"/>',
  grafico: '<path d="M4 20h16"/><path d="M7 16.500V12M12 16.500V5M17 16.500V9"/>',
  nota: '<path d="M6 3.500h12v17l-2.400-1.600-1.800 1.600-1.800-1.600-1.800 1.600-1.800-1.600L6 20.500z"/><path d="M9 8.500h6M9 12h6"/>',
  certo: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
  'certo-circulo': '<circle cx="12" cy="12" r="8.500"/><path d="m8.200 12.300 2.600 2.600 5-5.200"/>',
  quadrado: '<rect x="4.500" y="4.500" width="15" height="15" rx="3"/>',
  lixeira: '<path d="M4.500 7h15M9.500 7V4.500h5V7"/><path d="M6.500 7l.8 12.500h9.400L17.500 7"/><path d="M10.300 11v5M13.700 11v5"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  menos: '<path d="M5 12h14"/>',
  alerta: '<path d="M12 4.200 21 19.500H3z"/><path d="M12 10v4.200M12 16.900h.01"/>',
  pessoas: '<circle cx="9" cy="8.500" r="3.200"/><path d="M3 19.500c0-3.300 2.700-5.500 6-5.500s6 2.200 6 5.500"/><path d="M15.300 5.600a3.200 3.200 0 0 1 0 5.800M17.500 14.500c2.100.7 3.500 2.500 3.500 5"/>',
  pessoa: '<circle cx="12" cy="8" r="3.700"/><path d="M4.800 20c0-3.800 3.200-6.200 7.200-6.200s7.200 2.400 7.200 6.200"/>',
  familia: '<circle cx="7.500" cy="7.500" r="2.700"/><circle cx="16.500" cy="7.500" r="2.700"/><circle cx="12" cy="14" r="2"/><path d="M3 18.500c0-3 1.700-5 4.500-5M21 18.500c0-3-1.700-5-4.500-5M8.700 20c0-1.700 1.400-2.800 3.300-2.800s3.300 1.100 3.300 2.800"/>',
  capacete: '<path d="M4.500 16a7.500 7.500 0 0 1 15 0"/><path d="M10 8.800V6.500h4v2.300"/><path d="M3 16.200h18v2.300H3z"/>',
  calendario: '<rect x="4" y="5.500" width="16" height="14.500" rx="2"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/><path d="M8.500 14h.01M12 14h.01M15.500 14h.01"/>',
  lapis: '<path d="m4.500 19.500 1-4.300L16.300 4.400a1.900 1.900 0 0 1 2.700 0l.6.600a1.900 1.900 0 0 1 0 2.700L8.800 18.500z"/><path d="m14.500 6.300 3.200 3.200"/>',
  documento: '<path d="M6 3.500h8l4.500 4.500v12.500H6z"/><path d="M14 3.500V8h4.500M9 12.500h6M9 16h6"/>',
  frasco: '<path d="M9 3.500h6M10 3.500v6L4.800 18a1.700 1.700 0 0 0 1.500 2.500h11.400a1.700 1.700 0 0 0 1.500-2.500L14 9.500v-6"/><path d="M7.500 15h9"/>',
  predio: '<path d="M5 20.500v-16h9v16M14 9.500h5v11M3 20.500h18"/><path d="M8 8.500h3M8 12h3M8 15.500h3"/>',
  calculadora: '<rect x="5" y="3.500" width="14" height="17" rx="2"/><path d="M8.500 7.500h7"/><path d="M8.700 12h.01M12 12h.01M15.300 12h.01M8.700 16.200h.01M12 16.200h.01M15.300 16.200h.01"/>',
  livro: '<path d="M12 6.500C10 5 7 4.500 3.500 4.800v13.400c3.500-.3 6.500.2 8.500 1.800 2-1.600 5-2.100 8.500-1.800V4.800C17 4.500 14 5 12 6.500z"/><path d="M12 6.500V20"/>',
  salvar: '<path d="M5 4h11l3.500 3.500V20H5z"/><path d="M8.500 4v4.500H15V4M8.500 20v-6h7.500v6"/>',
  carro: '<path d="M3.500 16.500v-4l2-1 2-4.500h8.500l2.500 4.500 2 1v4z"/><path d="M5.500 11.500h13"/><circle cx="7.500" cy="16.800" r="1.700"/><circle cx="16.500" cy="16.800" r="1.700"/>',
  moto: '<circle cx="5.800" cy="16" r="3"/><circle cx="18.200" cy="16" r="3"/><path d="M5.800 16l3.700-5h5.500l3.200 5M9.500 11l2.500 5h-6M15 11l-1.500-4H16M7 9h3"/>',
  onibus: '<rect x="4.500" y="4" width="15" height="13.500" rx="2"/><path d="M4.500 11.500h15M12 4v7.500M7.500 17.500v2.300M16.500 17.500v2.300M7.800 14.500h.01M16.200 14.500h.01"/>',
  enviar: '<path d="M20.500 3.500 3.500 10.300l6.700 3.500 3.500 6.700z"/><path d="m20.500 3.500-10.300 10.300"/>',
  baixar: '<path d="M12 4v10.500M7.500 10.500l4.500 4.500 4.500-4.500"/><path d="M4.500 16v4h15v-4"/>',
  voltar: '<path d="M8.500 5 4 9.500 8.500 14"/><path d="M4 9.500h10a5.500 5.500 0 0 1 0 11h-3"/>',
  passar: '<path d="M4 8h14M14 4l4 4-4 4"/><path d="M20 16H6M10 12.800 6 16l4 4"/>',
  xis: '<path d="M6 6l12 12M18 6 6 18"/>',
  cartao: '<rect x="3" y="5.500" width="18" height="13" rx="2"/><path d="M3 10h18M6.500 15h3.500"/>',
  caixa: '<path d="m12 3.500 8 4v9l-8 4-8-4v-9z"/><path d="m4 7.500 8 4 8-4M12 11.500v9"/>',
  martelo: '<path d="m13.500 9.500-9 9a1.600 1.600 0 0 0 2.200 2.200l9-9"/><path d="M10.500 6.500 13 4c2.500-.8 5 0 6.500 1.500L18 7l2.500 2.500L17 13z"/>',
  ferramentas: '<path d="M14.500 7.500a4 4 0 0 1 5.300-3.700l-2.600 2.600 1 1.900 1.900.5 1.800-2.300a4 4 0 0 1-5.700 4.200L8 19a2.100 2.100 0 0 1-3-3l8.500-7.200"/><path d="m4 4 5.500 5.500M15 15l4.500 4.500"/>',
  globo: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c2.500 2.300 3.700 5.200 3.700 8.500s-1.200 6.200-3.700 8.500c-2.500-2.300-3.700-5.200-3.700-8.500S9.500 5.800 12 3.500z"/>',
  esquadro: '<path d="M4 4v16h16z"/><path d="M8 13v3h3M4 8h2M4 11.500h2"/>',
  engrenagem: '<circle cx="12" cy="12" r="3"/><path d="M12 3.500v2.800M12 17.700v2.800M3.500 12h2.800M17.700 12h2.800M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2"/><circle cx="12" cy="12" r="5.700"/>',
  porcento: '<circle cx="12" cy="12" r="8.500"/><path d="m15 9-6 6M9.200 9.200h.01M14.800 14.800h.01"/>',
  relogio: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.300V12l3.200 2"/>',
  vassoura: '<path d="M19.500 4.500 13 11"/><path d="M10.500 9 15 13.500l-1.500 5.500L4 20.500 5.500 11z"/><path d="M8 19.500l2.500-4M5 15.500l2.500-1.500"/>',
  foguete: '<path d="M9 15c-.5-4.500 2.500-10 10.500-10.500C19 12.500 13.500 15.500 9 15z"/><path d="M9.700 11H6l-2 3.500 5 .5M13 14.300V18l-3.500 2-.5-5M6 17.500 4 20"/><path d="M14.800 9.200h.01"/>',
  celular: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  estrela: '<path d="m12 4 2.500 5.200 5.700.8-4.100 4 1 5.700-5.100-2.700-5.100 2.700 1-5.700-4.100-4 5.700-.8z"/>',
  cadeado: '<rect x="5" y="10.500" width="14" height="10" rx="2"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500M12 14.500v2"/>',
  'cadeado-aberto': '<rect x="5" y="10.500" width="14" height="10" rx="2"/><path d="M8 10.500V8a4 4 0 0 1 7.700-1.500M12 14.500v2"/>',
  esquerda: '<path d="m14.500 5.500-6.500 6.500 6.500 6.500"/>',
  direita: '<path d="m9.500 5.500 6.500 6.500-6.500 6.500"/>',
  'seta-esquerda': '<path d="M20 12H4.500M11 5.500 4.500 12l6.500 6.500"/>',
  'seta-direita': '<path d="M4 12h15.500M13 5.500l6.500 6.500-6.500 6.500"/>',
  balanca: '<path d="M12 4v16M7.500 20h9M5 7h14"/><path d="m5.500 7-2.700 6.500a2.800 2.800 0 0 0 5.400 0zM18.500 7l-2.700 6.500a2.800 2.800 0 0 0 5.400 0z"/>',
  sino: '<path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15z"/><path d="M10 20.500h4"/>',
  'sino-fora': '<path d="M6 16.500V11a6 6 0 0 1 9.500-4.900M18 11v5.500l1.500 1.500h-13"/><path d="M10 20.500h4M4 4l16 16"/>',
  proibido: '<circle cx="12" cy="12" r="8.500"/><path d="m6 6 12 12"/>',
  duvida: '<circle cx="12" cy="12" r="8.500"/><path d="M9.700 9.500a2.400 2.400 0 1 1 3.500 2.100c-.8.400-1.200.9-1.200 1.900M12 16.400h.01"/>',
  joinha: '<path d="M4 11h3.500v8.500H4z"/><path d="m7.500 11 3.500-7c1.600 0 2.500 1 2.500 2.500V9.500h5a1.700 1.700 0 0 1 1.700 2l-1.200 6.500a1.800 1.800 0 0 1-1.800 1.500H7.500"/>',
  banco: '<path d="M3.500 9.500 12 4.500l8.500 5z"/><path d="M6 9.500V17M10 9.500V17M14 9.500V17M18 9.500V17M3.500 20h17M4.500 17h15"/>',
  lampada: '<path d="M9 16.500c0-2-2.800-3.200-2.800-6.800a5.800 5.800 0 0 1 11.600 0c0 3.600-2.800 4.800-2.800 6.800z"/><path d="M9.500 20h5"/>',
  gasolina: '<path d="M5 20V5.500A1.500 1.500 0 0 1 6.500 4h6A1.500 1.500 0 0 1 14 5.500V20M3.500 20h12M7.500 7.500h4V11h-4z"/><path d="M14 12.500h1.500a1.500 1.500 0 0 1 1.500 1.500v2.500a1.700 1.700 0 0 0 3.400 0V9L17.500 6"/>',
  tesoura: '<circle cx="6.500" cy="7" r="2.500"/><circle cx="6.500" cy="17" r="2.500"/><path d="M8.600 8.400 20 17M8.600 15.600 20 7"/>',
  girar: '<path d="M19.500 12a7.500 7.500 0 0 1-13.300 4.700M4.500 12a7.500 7.500 0 0 1 13.300-4.700"/><path d="M18.500 3.500v4h-4M5.500 20.500v-4h4"/>',
  dividir: '<path d="M5 12h14M12 6.500h.01M12 17.500h.01"/>',
  tomada: '<path d="M8.500 3.500V8M15.500 3.500V8M6 8h12v3a6 6 0 0 1-12 0zM12 17v3.500"/>',
  colete: '<path d="M8 3.500 5 6v14.500h14V6l-3-2.500-4 5z"/><path d="M12 8.500v12M5 14h14"/>',
  carrinho: '<path d="M3 4.500h2.500l2.300 10.500h10l2-7.500H6.200"/><circle cx="9" cy="19" r="1.400"/><circle cx="16.500" cy="19" r="1.400"/>',
  remedio: '<path d="M6 18a4.200 4.200 0 0 1 0-6l6-6a4.200 4.200 0 0 1 6 6l-6 6a4.200 4.200 0 0 1-6 0zM9 9l6 6"/>',
  mochila: '<path d="M6 20.500V10.500a6 6 0 0 1 12 0v10z"/><path d="M9.500 5V3.500h5V5M9 14.500h6v6H9zM9.500 10.500h5"/>',
  etiqueta: '<path d="M4 4h7.500l8.500 8.500-7.500 7.500L4 11.500z"/><path d="M8 8h.01"/>',
  sacola: '<path d="M5.500 8h13l1 12.500h-15z"/><path d="M9 10.500V7a3 3 0 0 1 6 0v3.500"/>',
  letras: '<path d="m3.500 18 4.500-12 4.500 12M5 14h6"/><circle cx="17" cy="15" r="3"/><path d="M20 12v6"/>',
  conversa: '<path d="M4 5h16v11.500h-8.500L7 20.500v-4H4z"/><path d="M8 9.200h8M8 12.500h5"/>',
  imagem: '<rect x="3.500" y="5" width="17" height="14" rx="2"/><path d="m4 17 5-5 3.500 3.500 3-3 4.500 4.500M15.500 9h.01"/>',
  fogo: '<path d="M12 3.500c.5 3.500 5.500 5.500 5.500 10.500a5.500 5.500 0 0 1-11 0c0-2.500 1.500-3.500 2-5.500 1.500.5 2 1.500 2.200 2.500 1.300-1.700 1.800-4.500 1.300-7.500z"/>',
  chuva: '<path d="M7 14.500a3.800 3.800 0 0 1 .400-7.600 5 5 0 0 1 9.600 1.200 3.300 3.300 0 0 1-.400 6.400z"/><path d="m8.500 17.300-1 2.700M12.500 17.300l-1 2.700M16.500 17.300l-1 2.700"/>',
  neve: '<circle cx="12" cy="15.500" r="5"/><circle cx="12" cy="7.500" r="3"/><path d="M12 14h.01M12 17h.01M11 7h.01M13 7h.01"/>',
  alvo: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.500"/><path d="M12 12h.01"/>',
  pasta: '<path d="M3.500 6h6l2 2.500h9V19h-17z"/>',
  cone: '<path d="M10.300 4h3.400L18 18.500H6z"/><path d="M4 18.500h16M9 9.500h6M7.500 14h9"/>',
  saude: '<path d="M12 20c-5-3.300-8.500-6.500-8.500-10.300A4.500 4.500 0 0 1 12 7.500a4.500 4.500 0 0 1 8.500 2.200C20.500 13.500 17 16.700 12 20z"/><path d="M12 10.500v5M9.500 13h5"/>',
  lupa: '<circle cx="10.500" cy="10.500" r="6"/><path d="m15 15 5 5"/>',
  estrada: '<path d="M8 4 4 20M16 4l4 16M12 4.500v3M12 11v3M12 17v3"/>',
  lugar: '<path d="M12 21c-4.500-4.500-6.500-8-6.500-11a6.500 6.500 0 0 1 13 0c0 3-2 6.500-6.500 11z"/><circle cx="12" cy="10" r="2.300"/>',
  mapa: '<path d="m3.500 6.500 5.500-2 6 2 5.500-2v13l-5.500 2-6-2-5.500 2z"/><path d="M9 4.500v13M15 6.500v13"/>',
  telefone: '<path d="M8.700 3.800 10.500 8l-2 1.800a11 11 0 0 0 5.700 5.700l1.800-2 4.200 1.800v3a2.200 2.200 0 0 1-2.400 2.200A15.800 15.800 0 0 1 3.500 6.200 2.200 2.200 0 0 1 5.700 3.800z"/>',
  camera: '<path d="M4 8h3.300l1.700-2.500h6L16.700 8H20a1 1 0 0 1 1 1v9.500a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.300" r="3.500"/>',
  lua: '<path d="M19.800 14.300A8.300 8.300 0 0 1 9.700 4.200a8.300 8.300 0 1 0 10.100 10.100z"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 3.300v2M12 18.700v2M3.300 12h2M18.700 12h2M5.900 5.900l1.400 1.400M16.700 16.700l1.400 1.400M18.100 5.900l-1.400 1.400M7.300 16.700l-1.400 1.400"/>',
  cofrinho: '<path d="M5 12.800c0-3.400 3.300-5.600 7.200-5.600 1.100 0 2.100.2 3 .5l2.600-1.700v3.100c.9.800 1.500 1.700 1.800 2.700h1.600v3.500h-1.900c-.5.900-1.200 1.600-2 2.200V20h-2.800v-1.300a11 11 0 0 1-4.600 0V20H7.100v-2.500c-1.300-1.200-2.100-2.800-2.100-4.700z"/><path d="M10.300 10.200h3.400M16.300 11.800h.01M5 12.500c-1.100 0-1.800-.7-1.800-1.800"/>',
  caminhos: '<path d="M4 7h4l8 10h4M4 17h4l2.500-3M13.500 10 16 7h4"/><path d="m17.500 4.500 2.500 2.500-2.500 2.500M17.500 14.500 20 17l-2.500 2.500"/>'
};

const EMOJIS = {
  '🏠': 'casa', '📝': 'orcamento', '📋': 'prancheta', '💰': 'moedas', '📊': 'grafico', '🧾': 'nota', '✔': 'certo', '✅': 'certo-circulo',
  '⬜': 'quadrado', '🗑': 'lixeira', '➕': 'mais', '➖': 'menos', '⚠': 'alerta', '🤝': 'pessoas', '👥': 'pessoas', '👤': 'pessoa', '🙋': 'pessoa',
  '👴': 'pessoa', '👨‍👩‍👧': 'familia', '👷': 'capacete', '📅': 'calendario', '🗓': 'calendario', '📆': 'calendario', '💵': 'cedula', '💸': 'cedula',
  '✏': 'lapis', '📄': 'documento', '🧪': 'frasco', '🧱': 'tijolos', '🏢': 'predio', '🧮': 'calculadora', '📚': 'livro', '💾': 'salvar',
  '🚗': 'carro', '🏍': 'moto', '🚌': 'onibus', '📤': 'enviar', '📥': 'baixar', '↩': 'voltar', '↪': 'passar', '❌': 'xis', '✖': 'xis',
  '💳': 'cartao', '📦': 'caixa', '🔨': 'martelo', '🛠': 'ferramentas', '🌐': 'globo', '📐': 'esquadro', '⚙': 'engrenagem', '🦁': 'porcento',
  '⏰': 'relogio', '⏳': 'relogio', '🧹': 'vassoura', '🚀': 'foguete', '📱': 'celular', '🎉': 'estrela', '🔒': 'cadeado', '🔓': 'cadeado-aberto',
  '◀': 'esquerda', '▶': 'direita', '←': 'seta-esquerda', '→': 'seta-direita', '👉': 'seta-direita', '⚖': 'balanca', '🔔': 'sino', '🔕': 'sino-fora',
  '🙅': 'proibido', '🚫': 'proibido', '❓': 'duvida', '🤔': 'duvida', '👍': 'joinha', '🏦': 'banco', '🏛': 'banco', '💡': 'lampada', '⛽': 'gasolina',
  '✂': 'tesoura', '🔄': 'girar', '🔁': 'girar', '♻': 'girar', '➗': 'dividir', '🔌': 'tomada', '🦺': 'colete', '🛒': 'carrinho', '🧺': 'carrinho',
  '💊': 'remedio', '🎒': 'mochila', '🏷': 'etiqueta', '🛍': 'sacola', '🔤': 'letras', '💬': 'conversa', '🖼': 'imagem', '🔥': 'fogo', '⛄': 'neve', '🌧': 'chuva',
  '🎯': 'alvo', '📂': 'pasta', '📁': 'pasta', '🚧': 'cone', '🩺': 'saude', '🔎': 'lupa', '🛣': 'estrada', '📍': 'lugar', '🔀': 'caminhos',
  '🗺': 'mapa', '📞': 'telefone', '📷': 'camera', '🌙': 'lua', '☀': 'sol', '🐷': 'cofrinho'
};
// ← e → no meio de um texto ("Cliente → conta PJ") continuam sendo letra: só viram desenho quando estão sozinhas.
const SO_SOZINHO = new Set(['←', '→']);
const NO_TEXTO = Object.keys(EMOJIS).filter(e => !SO_SOZINHO.has(e)).sort((a, b) => b.length - a.length);
const BUSCA = new RegExp(`(${NO_TEXTO.join('|')})\\uFE0F?`, 'gu');

export const NOMES_ICONES = Object.keys(DESENHOS);

/** Desenho pelo nome ('casa') ou pelo emoji ('🏠'). Sem desenho → null. */
export function icone(qual) {
  const chave = String(qual ?? '').replace(/\uFE0F$/, '').trim();
  const nome = DESENHOS[chave] ? chave : EMOJIS[chave];
  if (!nome) return null;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', `icone ic-${nome}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = DESENHOS[nome];
  return svg;
}

/** Texto com emojis → lista de nós (texto + desenhos). Usado por h() em ui.js. O "R$" nunca fica numa linha e o número na outra. */
export function comIcones(texto) {
  const t = String(texto).replace(/R\$ (?=\d)/g, 'R$\u00a0');
  const sozinho = t === t.trim() ? icone(t) : null;
  if (sozinho) return [sozinho];
  const nos = [];
  let fim = 0;
  for (const m of t.matchAll(BUSCA)) {
    if (m.index > fim) nos.push(document.createTextNode(t.slice(fim, m.index)));
    nos.push(icone(m[1]));
    fim = m.index + m[0].length;
  }
  if (fim < t.length) nos.push(document.createTextNode(t.slice(fim)));
  return nos;
}
