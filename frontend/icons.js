// Ícones desenhados à mão em SVG. Os dos aplicativos lembram a cor e o formato de cada um,
// mas não são os logotipos oficiais (esses pertencem à Meta e ao Google).
const ICONES = {
  whatsapp: `<svg viewBox="0 0 96 96" role="img" aria-label="WhatsApp"><rect width="96" height="96" rx="24" fill="#2fb35a"/><path d="M48 24c-13 0-23 10-23 23 0 4 1 8 3 11l-3 12 12-3c3 2 7 3 11 3 13 0 23-10 23-23S61 24 48 24z" fill="#fff"/><circle cx="40" cy="47" r="3" fill="#2fb35a"/><circle cx="48" cy="47" r="3" fill="#2fb35a"/><circle cx="56" cy="47" r="3" fill="#2fb35a"/></svg>`,
  facebook: `<svg viewBox="0 0 96 96" role="img" aria-label="Facebook"><rect width="96" height="96" rx="24" fill="#3b6dc4"/><path d="M52 80V53h9l1.5-11H52v-6c0-3 1-5 5-5h6V21c-1 0-5-.5-9-.5-9 0-14 5.5-14 15V42h-9v11h9v27z" fill="#fff"/></svg>`,
  playstore: `<svg viewBox="0 0 96 96" role="img" aria-label="Play Store"><rect width="96" height="96" rx="24" fill="#fff" stroke="#e1e1e1" stroke-width="2"/><polygon points="30,20 30,76 50,48" fill="#33c1e8"/><polygon points="30,20 68,38 50,48" fill="#3ddc84"/><polygon points="30,76 68,58 50,48" fill="#ef4f4b"/><polygon points="68,38 78,48 68,58 50,48" fill="#ffcd3c"/></svg>`,
  logo: `<svg viewBox="0 0 96 96" aria-hidden="true"><rect width="96" height="96" rx="24" fill="#1b3f9c"/><path d="M26 24h44a8 8 0 0 1 8 8v26a8 8 0 0 1-8 8H48L34 78V66h-8a8 8 0 0 1-8-8V32a8 8 0 0 1 8-8z" fill="#fff"/><path d="M34 46l9 9 18-19" fill="none" stroke="#1b3f9c" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  // O traço de caneta que circula o ponto onde se deve tocar: começa, dá a volta e passa um pouco do começo, como se faz à mão.
  // O de baixo é branco e mais grosso, só para o círculo aparecer em cima de qualquer print.
  anel: `<svg viewBox="0 0 100 70" aria-hidden="true"><path class="anel-fundo" pathLength="1" d="M22 20C36 6 72 4 88 22C99 36 90 58 64 64C40 69 10 62 7 40C5 22 26 10 56 9"/><path class="anel-traco" pathLength="1" d="M22 20C36 6 72 4 88 22C99 36 90 58 64 64C40 69 10 62 7 40C5 22 26 10 56 9"/></svg>`,
  certo: `<svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="44" fill="currentColor"/><path d="M28 50l14 14 26-30" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  voltar: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  seta: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  ouvir: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  microfone: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  alerta: `<svg viewBox="0 0 96 96" aria-hidden="true"><rect width="96" height="96" rx="24" fill="#c4202a"/><path d="M48 16L22 26v22c0 17 11 27 26 32 15-5 26-15 26-32V26z" fill="#fff"/><path d="M48 33v22" stroke="#c4202a" stroke-width="8" stroke-linecap="round"/><circle cx="48" cy="67" r="4.5" fill="#c4202a"/></svg>`,
  camera: `<svg viewBox="0 0 96 96" aria-hidden="true"><rect width="96" height="96" rx="24" fill="#1b3f9c"/><path d="M30 32l5-8h26l5 8h8a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H22a6 6 0 0 1-6-6V38a6 6 0 0 1 6-6z" fill="#fff"/><circle cx="48" cy="52" r="12" fill="#1b3f9c"/><circle cx="48" cy="52" r="6" fill="#fff"/></svg>`,
  parar: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>`,
};

function icone(nome, classe = 'icone-app') {
  const el = document.createElement('span');
  el.className = classe;
  el.innerHTML = ICONES[nome] || ''; // só texto fixo deste arquivo, nunca conteúdo digitado por alguém
  return el;
}
