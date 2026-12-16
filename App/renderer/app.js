'use strict';
/* ==========================================================================
   Gestionale Contabile & Fiscale SNC — logica dell'interfaccia

   Tutto quello che riguarda la società (ragione sociale, soci, quote, costo
   del commercialista, aliquote) sta nelle IMPOSTAZIONI salvate su questo
   computer: il codice contiene solo valori generici di partenza.

   I dati si salvano in un file nella cartella dell'app (versione desktop) o,
   aprendo la pagina in un browser, nella memoria locale del browser.
   ========================================================================== */

const $ = (id) => document.getElementById(id);
const DESKTOP = !!window.gestionale;

// ---------------------------------------------------------------------------
// Regole fiscali degli acquisti
// ---------------------------------------------------------------------------
const CATEGORIE_SPESA = {
  merce_100_100:    { label: 'Merce / mobili da rivendere, affitto, utenze, cancelleria', ivaDetPct: 1.0, costoDedPct: 1.0,  badge: 'IVA 100% | Costo 100%' },
  furgone_100_100:  { label: 'Furgone commerciale N1 / trasporto mobili & carburante',    ivaDetPct: 1.0, costoDedPct: 1.0,  badge: 'IVA 100% | Costo 100%' },
  // capsule e acqua comprate come merce: IVA indetraibile (art. 19-bis1, lett. f); ristoranti e bar vanno in «trasferta»
  caffe_0_75:       { label: 'Capsule caffè / acqua per l\'ufficio (alimenti e bevande comprati)', ivaDetPct: 0.0, costoDedPct: 0.75, badge: 'IVA 0% (va a costo) | Costo 75%' },
  omaggi_0_100:     { label: 'Omaggi / ospitalità clienti / rappresentanza',              ivaDetPct: 0.0, costoDedPct: 1.0,  badge: 'IVA 0% | Costo 100% (entro 1,5% ricavi)' },
  tel_mob_50_80:    { label: 'Telefonia mobile aziendale',                                ivaDetPct: 0.5, costoDedPct: 0.8,  badge: 'IVA 50% | Costo 80%' },
  tel_fisso_100_80: { label: 'Telefonia fissa & internet negozio',                        ivaDetPct: 1.0, costoDedPct: 0.8,  badge: 'IVA 100% | Costo 80%' },
  auto_40_20:       { label: 'Auto promiscua soci & carburante / manutenzione',           ivaDetPct: 0.4, costoDedPct: 0.2,  badge: 'IVA 40% | Costo 20%' },
  esente_0_100:     { label: 'Spese bancarie / commissioni / altre esenti art. 10',       ivaDetPct: 0.0, costoDedPct: 1.0,  badge: 'Esente IVA | Costo 100%' },
  // pasti al ristorante o al bar (somministrazione) e alberghi: IVA detraibile se inerenti, costo al 75%
  trasferta_0_75:   { label: 'Vitto e alloggio: ristoranti, bar, pizzerie, hotel',       ivaDetPct: 1.0, costoDedPct: 0.75, badge: 'IVA 100% con fattura | Costo 75%' },
  iva_estera_0_100: { label: 'Fornitore estero che ha addebitato l\'IVA italiana come a un privato (OSS)', ivaDetPct: 0.0, costoDedPct: 1.0, badge: 'IVA 0% (va a costo) | Costo 100%' },
  interessi_passivi: { label: 'Interessi passivi bancari (fido, scoperto di conto)',   ivaDetPct: 0.0, costoDedPct: 1.0,  badge: 'Esente IVA | Costo 100% (non deducibile IRAP)' },
  sanzioni_0_0:     { label: 'Sanzioni e interessi per pagamenti in ritardo (multe, ravvedimento, bollo arretrato)', ivaDetPct: 0.0, costoDedPct: 0.0, badge: 'Senza IVA | Non deducibile' },
  // polizze (tab Polizze/Assicurazioni): premi esenti IVA art. 10
  polizza_100:         { label: 'Polizza dell\'attività (RC, incendio/furto negozio, merce, furgone N1)', ivaDetPct: 0.0, costoDedPct: 1.0, badge: 'Esente IVA | Costo 100%', breve: 'Attività' },
  polizza_auto_20:     { label: 'Polizza auto usata anche privatamente dai soci (RCA, furto/incendio)', ivaDetPct: 0.0, costoDedPct: 0.2, badge: 'Esente IVA | Costo 20%', breve: 'Auto promiscua' },
  polizza_personale_0: { label: 'Polizza personale dei soci (vita, infortuni, malattia)',            ivaDetPct: 0.0, costoDedPct: 0.0, badge: 'Esente IVA | Non è un costo della società', breve: 'Personale soci' },
  // solo nel tab Carta Business: movimenti che non sono costi da contare qui
  carta_fatturata:  { label: 'Già fatturata: la fattura è registrata in un altro tab',  ivaDetPct: 0.0, costoDedPct: 0.0, badge: 'Non conta qui (la conta la fattura)' },
  carta_personale:  { label: 'Spesa personale dei soci, non dell\'attività',             ivaDetPct: 0.0, costoDedPct: 0.0, badge: 'Non è un costo della società' },
  carta_movimento:  { label: 'Ricarica, accredito o rimborso della carta',              ivaDetPct: 0.0, costoDedPct: 0.0, badge: 'Non è una spesa' },
};

// ---------------------------------------------------------------------------
// Impostazioni di partenza: generiche, da personalizzare al primo avvio
// ---------------------------------------------------------------------------
const IMPOSTAZIONI_BASE = () => ({
  configurate: false,
  ragione: 'La mia S.N.C.',
  piva: '',
  attivita: 'Vendita al dettaglio • 2 soci + collaboratore familiare',
  regime: 'semplificata',      // contabilità semplificata (quadro RG) o ordinaria (quadro RF)
  s1Nome: 'Socio 1',
  s1Quota: 50,
  s2Nome: 'Socio 2',
  collabNome: 'Collaboratore familiare',
  commLordo: 0,
  commImp: 0,
  commSw: 100,
  irpef1: 23, irpef2: 35, irpef3: 43,
  irpef2Dal2026: 33,           // secondo scaglione dal 2026 (legge 199/2025); prima 35%
  accontiPct: 100,             // acconti dell'anno dopo che si pensa di versare (%): la legge chiede il 100%
  // addizionale regionale: aliquote sugli scaglioni IRPEF (fino a 15.000, 28.000, 50.000 e oltre);
  // addizionale comunale: aliquota unica su tutto il reddito, salvo la soglia di esenzione del comune
  addReg1: 1.23, addReg2: 1.23, addReg3: 1.23, addReg4: 1.23,
  addCom: 0.8, addComEsenz: 0,
  irap: 3.9, irapDed: 8000,
  // INPS artigiani/commercianti (valori 2025, da aggiornare con la circolare INPS di ogni anno)
  inpsMin: 18555, inpsFisso: 4515, inpsAliq: 24.48,
  inpsFascia: 55448, inpsAliq2: 25.48,          // oltre la prima fascia di reddito l'aliquota sale di un punto
  inpsMassVecchi: 92413, inpsMassNuovi: 120607, // massimale: con contributi prima del 1996 / dal 1996
});

const STATO_VUOTO = () => ({
  v: 2,
  isDemo: false,
  anno: new Date().getFullYear(),
  creditoIvaPrec: {},          // anno -> credito IVA dell'anno precedente
  accontoIva: {},              // anno -> acconto IVA versato a dicembre (vuoto = calcolato)
  socio2Inps: true,
  collabInps: false,
  inpsS2DaS1: false,           // il contributo fisso del 2° socio lo paga di tasca sua il 1° socio
  collabDeduci: false,         // INPS del collaboratore dedotto dal reddito del titolare (se non c'è rivalsa)
  inpsAnte96: { s1: false, s2: false },   // socio con contributi versati prima del 1996 (massimale più basso)
  inail: {},                   // anno -> premio INAIL annuo dei soci { s1, s2 }
  fiscale: {},                 // anno -> { s1/s2: { detr, irpef, inps, com }, irap }: altre detrazioni IRPEF e acconti versati nell'anno
  impostazioni: IMPOSTAZIONI_BASE(),
  sorgenti: { cartelle: [], file: {}, auto: true }, // auto: i file nuovi si registrano senza finestra di controllo; cartelle da cui arrivano i documenti ({ dir, tipo, sotto: con le sottocartelle }) e impronta dei file già letti ('tipo|percorso' -> impronta)
  documenti: { dich: [], inventari: [], ricevute: [], nonLetti: [] }, // dichiarazioni, elenchi F24, inventari e ricevute letti dalle cartelle dei documenti (per il confronto)
  strategia: { rinviate: [] }, // tab Strategia Fiscale: id delle fatture emesse per lavori dell'anno dopo (solo per il confronto)
  descrizioni: {},             // descrizioni dei riquadri cambiate a mano: 'tab|testo originale senza cifre' -> nuovo testo, con le cifre come segnaposto
  entrate: [],                 // tipo 'Fattura' → Fatture emesse, 'Corrispettivi' → Corrispettivi
  acquisti: [],                // sezione 'fornitori' → Fatture ricevute, 'estero' → Autofatture/Fatture estere, 'spese' → Abbonamenti/Acquisti/Spese, 'polizze' → Polizze/Assicurazioni
  parcelle: [],                // fatture del commercialista, con la ritenuta d'acconto
  registroRiepiloghi: {},      // anno -> totali del PDF riepilogativo del Registro Corrispettivi
  pagamentiCorrispettivi: {},  // 'AAAA-MM' -> { pos, bonifico, assegni } dal Registro: il resto del mese è in contanti
  cassaIniziale: {},           // anno -> contanti in cassa al 1° gennaio, ancora da portare in banca
  acquistiCassa: {},           // fattura d'acquisto (chiave XML o id) -> true se è stata pagata con i contanti della cassa
  dateIncassi: {},             // 'AAAA-MM' -> giorno dell'incasso in contanti usato per pagare gli acquisti, scritto a mano
  versamentiFatture: {},       // 'AAAA-MM-GG|centesimi' del versamento -> id della fattura pagata in contanti versata lì dentro
  regole: [],                  // controparte -> tab dove vanno sempre le sue fatture
  cartaEstratti: [],           // estratti conto della carta caricati: periodo, saldi, PDF
  cartaCategorie: {},          // esercente -> tipo di spesa scelto a mano, per i prossimi estratti
  scalari: [],                 // estratti conto scalari caricati: fido, tasso, interessi, oneri, saldo
  banca: { documenti: [], movimenti: [] },   // conto corrente: PDF caricati e movimenti (importi in centesimi, campo c)
});

/* Le spese registrate prima della divisione in due tab non sapevano dove
   stare: la merce va ai fornitori, il resto ad abbonamenti e spese. */
const sezioneDi = (a) => {
  if (a.sezioneManuale && a.sezione) return a.sezione;
  const s = a.sezione || (a.categoria === 'merce_100_100' && !/bollett|affitt|utenz|cancell|energia|luce|gas\b/i.test(a.desc || '') ? 'fornitori' : 'spese');
  // gli acquisti dall'estero hanno un tab tutto loro
  return s === 'fornitori' && a.provenienza && a.provenienza !== 'IT' ? 'estero' : s;
};

// Esempio dimostrativo: nomi inventati, date nell'anno scelto
function datiEsempio(anno) {
  const d = (md) => `${anno}-${md}`;
  return {
    entrate: [
      { id: 1, data: d('01-31'), tipo: 'Corrispettivi', desc: 'Corrispettivi negozio gennaio', regime: 'IT_22', totale: 14640 },
      { id: 2, data: d('02-18'), tipo: 'Fattura', desc: 'Fatt. n. 1 - Arredo soggiorno cliente Rossi', regime: 'IT_22', totale: 6100 },
      { id: 3, data: d('02-28'), tipo: 'Corrispettivi', desc: 'Corrispettivi negozio febbraio', regime: 'IT_22', totale: 15860 },
      { id: 4, data: d('03-14'), tipo: 'Fattura', desc: 'Fatt. n. 2 - Esportazione cucina cliente in Svizzera (bolla dog.)', regime: 'CH_ART8', totale: 12500 },
      { id: 5, data: d('03-31'), tipo: 'Corrispettivi', desc: 'Corrispettivi negozio marzo', regime: 'IT_22', totale: 17080 },
      { id: 6, data: d('05-20'), tipo: 'Corrispettivi', desc: 'Corrispettivi negozio 2° trimestre', regime: 'IT_22', totale: 46360 },
      { id: 7, data: d('08-25'), tipo: 'Corrispettivi', desc: 'Corrispettivi negozio 3° trimestre', regime: 'IT_22', totale: 42700 },
      { id: 8, data: d('10-15'), tipo: 'Fattura', desc: 'Fatt. n. 18 - Camera matrimoniale su misura cliente Bianchi', regime: 'IT_22', totale: 8540 },
    ],
    acquisti: [
      { id: 101, data: d('01-15'), desc: 'Fornitura cucine e soggiorni - Mobilificio Alfa Srl', provenienza: 'IT', categoria: 'merce_100_100', imponibile: 28000, iva: 6160 },
      { id: 102, data: d('02-10'), desc: 'Illuminazione design - Fornitore tedesco GmbH', provenienza: 'UE_MERCE', categoria: 'merce_100_100', imponibile: 4500, iva: 0 },
      { id: 103, data: d('02-22'), desc: 'Capsule caffè e acqua per clienti/ufficio', provenienza: 'IT', categoria: 'caffe_0_75', imponibile: 180, iva: 39.6 },
      { id: 104, data: d('03-05'), desc: 'Gasolio furgone consegna mobili (autocarro N1)', provenienza: 'IT', categoria: 'furgone_100_100', imponibile: 650, iva: 143 },
      { id: 105, data: d('04-12'), desc: 'Importazione complementi in legno dalla Svizzera + bolla doganale', provenienza: 'CH_BOLLA', categoria: 'merce_100_100', imponibile: 3200, iva: 704 },
      { id: 106, data: d('05-18'), desc: 'Fornitura camere e armadi - Arredi Beta SpA', provenienza: 'IT', categoria: 'merce_100_100', imponibile: 34000, iva: 7480 },
      { id: 107, data: d('06-10'), desc: 'Bollette energia elettrica e riscaldamento showroom', provenienza: 'IT', categoria: 'merce_100_100', imponibile: 2400, iva: 528 },
      { id: 108, data: d('07-15'), desc: 'Abbonamento telefonia mobile aziendale', provenienza: 'IT', categoria: 'tel_mob_50_80', imponibile: 400, iva: 88 },
      { id: 109, data: d('09-10'), desc: 'Fornitura divani e poltrone autunno - Salotti Gamma', provenienza: 'IT', categoria: 'merce_100_100', imponibile: 22000, iva: 4840 },
      { id: 110, data: d('01-05'), desc: 'Abbonamento annuale software fatturazione elettronica', provenienza: 'IT', categoria: 'merce_100_100', imponibile: 82, iva: 18.04, sezione: 'spese' },
      { id: 111, data: d('03-01'), desc: 'RC terzi, incendio e furto negozio', compagnia: 'Assicurazioni Esempio Spa', numero: 'NEG-1001', dal: d('03-01'), al: `${anno + 1}-02-28`, provenienza: 'IT', categoria: 'polizza_100', imponibile: 1250, iva: 0, sezione: 'polizze' },
      { id: 113, data: d('02-03'), desc: 'Ricarica carta conto', provenienza: 'IT', categoria: 'carta_movimento', imponibile: 300, iva: 0, sezione: 'carta', carta: { importo: 300 } },
      { id: 114, data: d('02-10'), desc: 'FERRAMENTA ESEMPIO - CITTA ITA', provenienza: 'IT', categoria: 'merce_100_100', imponibile: 38.4, iva: 0, sezione: 'carta', carta: { importo: -38.4 } },
      { id: 115, data: d('02-21'), desc: 'HOTEL INVENTATO - FIERA DEL MOBILE', provenienza: 'IT', categoria: 'trasferta_0_75', imponibile: 95, iva: 0, sezione: 'carta', carta: { importo: -95 } },
      { id: 116, data: d('03-05'), desc: 'Addebito canone mensile carta', provenienza: 'IT', categoria: 'esente_0_100', imponibile: 0.5, iva: 0, sezione: 'carta', carta: { importo: -0.5 } },
      { id: 112, data: d('11-20'), desc: 'RCA furgone consegne (autocarro N1)', compagnia: 'Mutua Inventata', numero: 'AUTO-77', dal: d('11-20'), al: `${anno + 1}-11-19`, provenienza: 'IT', categoria: 'polizza_100', imponibile: 980, iva: 0, sezione: 'polizze' },
    ].map((a) => ({ ...a, sezione: sezioneDi(a) })),
    parcelle: [
      { id: 201, data: d('04-20'), desc: 'Studio Verdi - Fatt. n. 31 contabilità 1° trimestre', regime: 'ordinario', onorario: 600, cassaPct: 4, esenti: 0, pagamento: d('04-28'), ritenutaVersata: true },
      { id: 202, data: d('07-18'), desc: 'Studio Verdi - Fatt. n. 58 dichiarazioni e contabilità 2° trim.', regime: 'ordinario', onorario: 1400, cassaPct: 4, esenti: 0, pagamento: d('07-25'), ritenutaVersata: false },
    ],
  };
}

// ---------------------------------------------------------------------------
// Salvataggio
// ---------------------------------------------------------------------------
const STORAGE_KEY = 'gestionale_snc_v2';

function normalizza(s) {
  const base = STATO_VUOTO();
  const st = Object.assign(base, s || {});
  st.impostazioni = Object.assign(IMPOSTAZIONI_BASE(), (s && s.impostazioni) || {});
  if (s?.impostazioni && s.impostazioni.addReg1 == null && s.impostazioni.addiz != null) {
    st.impostazioni.addCom = Math.max(0, Math.round((+s.impostazioni.addiz - 1.23) * 100) / 100);
  }
  // le note di credito emesse (prima stavano tra le fatture) si riconoscono dal nome o dal totale negativo
  st.entrate = (Array.isArray(st.entrate) ? st.entrate : []).map((e) => (e.tipo === 'Fattura' && e.nc == null && (/^nota di credito/i.test(e.desc || '') || +e.totale < 0) ? { ...e, nc: true } : e));
  st.acquisti = (Array.isArray(st.acquisti) ? st.acquisti : []).map((a) => ({ ...a, sezione: sezioneDi(a) }));
  st.parcelle = Array.isArray(st.parcelle) ? st.parcelle : [];
  st.strategia = { rinviate: Array.isArray(st.strategia?.rinviate) ? st.strategia.rinviate : [] };
  { const d = st.documenti && typeof st.documenti === 'object' ? st.documenti : {}, l = (x) => (Array.isArray(x) ? x : []);
    st.documenti = { dich: l(d.dich).filter((x) => x && x.righi), inventari: l(d.inventari), ricevute: l(d.ricevute), nonLetti: l(d.nonLetti) }; }
  if (typeof st.descrizioni !== 'object' || st.descrizioni === null || Array.isArray(st.descrizioni)) st.descrizioni = {};
  st.regole = Array.isArray(st.regole) ? st.regole.filter((r) => r && r.dest && (r.piva || r.nome)) : [];
  if (typeof st.registroRiepiloghi !== 'object' || st.registroRiepiloghi === null || Array.isArray(st.registroRiepiloghi)) st.registroRiepiloghi = {};
  for (const k of ['pagamentiCorrispettivi', 'cassaIniziale', 'versamentiFatture', 'acquistiCassa', 'dateIncassi']) if (typeof st[k] !== 'object' || st[k] === null || Array.isArray(st[k])) st[k] = {};
  st.cartaEstratti = Array.isArray(st.cartaEstratti) ? st.cartaEstratti : [];
  st.scalari = Array.isArray(st.scalari) ? st.scalari : [];
  st.banca = {
    documenti: Array.isArray(st.banca?.documenti) ? st.banca.documenti : [],
    movimenti: Array.isArray(st.banca?.movimenti) ? st.banca.movimenti.filter((m) => m && m.data && Number.isInteger(m.c)).map((m) => ({ ...m, fonti: Array.isArray(m.fonti) ? m.fonti : [] })) : [],
    // uscite che hai spiegato tu (id del movimento → spiegazione): non sono spese da registrare
    spiegati: st.banca?.spiegati && typeof st.banca.spiegati === 'object' && !Array.isArray(st.banca.spiegati) ? st.banca.spiegati : {},
  };
  st.inpsAnte96 = { s1: !!st.inpsAnte96?.s1, s2: !!st.inpsAnte96?.s2 };
  st.inpsS2DaS1 = !!st.inpsS2DaS1;
  if (typeof st.inail !== 'object' || st.inail === null || Array.isArray(st.inail)) st.inail = {};
  if (typeof st.accontoIva !== 'object' || st.accontoIva === null || Array.isArray(st.accontoIva)) st.accontoIva = {};
  if (typeof st.fiscale !== 'object' || st.fiscale === null || Array.isArray(st.fiscale)) st.fiscale = {};
  if (typeof st.cartaCategorie !== 'object' || st.cartaCategorie === null || Array.isArray(st.cartaCategorie)) st.cartaCategorie = {};
  // il credito IVA prima era un numero unico: diventa per anno
  if (typeof st.creditoIvaPrec !== 'object' || st.creditoIvaPrec === null) {
    const v = +st.creditoIvaPrec || 0;
    st.creditoIvaPrec = v ? { [st.anno]: v } : {};
  }
  st.sorgenti = { cartelle: ((s && s.sorgenti && s.sorgenti.cartelle) || []).filter((c) => c && c.dir && c.tipo), file: { ...((s && s.sorgenti && s.sorgenti.file) || {}) }, auto: !(s && s.sorgenti && s.sorgenti.auto === false) };
  st.anno = +st.anno || new Date().getFullYear();
  return st;
}

let ultimoJsonSuDisco = null;   // per accorgersi se il file dei dati è stato cambiato da fuori
function loadState() {
  try {
    const raw = DESKTOP ? window.gestionale.leggiDati() : localStorage.getItem(STORAGE_KEY);
    ultimoJsonSuDisco = raw;
    if (raw) return normalizza(JSON.parse(raw));
  } catch (e) { console.error('Lettura dati non riuscita:', e); }
  return STATO_VUOTO();
}

let saveTimer = null, salvataggioInAttesa = false;
function saveState() {
  clearTimeout(saveTimer);
  salvataggioInAttesa = true;
  saveTimer = setTimeout(salvaSubito, 200);
}
function salvaSubito() {
  clearTimeout(saveTimer);
  salvataggioInAttesa = false;
  const json = JSON.stringify(appState, null, 2);
  try {
    if (DESKTOP) window.gestionale.scriviDati(json);
    else localStorage.setItem(STORAGE_KEY, json);
    ultimoJsonSuDisco = json;
  } catch (e) { showToast('Salvataggio non riuscito: ' + e.message, true); }
}
window.addEventListener('beforeunload', salvaSubito);

let appState = loadState();
const imp = () => appState.impostazioni;

// ---------------------------------------------------------------------------
// Utilità
// ---------------------------------------------------------------------------
/* useGrouping 'always': in italiano Intl ometterebbe il punto delle migliaia
   sotto i 10.000 («5000,00 €»), che in contabilità confonde */
const EURO = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', useGrouping: 'always' });
const fmtEuro = (n) => EURO.format(n || 0);
// arrotonda al centesimo, come negli F24: ogni importo mostrato è quello usato nei conti
/* arrotonda al centesimo, il mezzo centesimo per eccesso (come in contabilità). toPrecision(15)
   toglie i residui dei decimali binari: 4508,105 × 100 in memoria è 450810,49999…, che va letto 450810,5 */
const cent = (n) => { const x = +n || 0; return Math.sign(x) * Math.round(+(Math.abs(x) * 100).toPrecision(15)) / 100 + 0; };
const fmtPct = (n) => new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2 }).format(n || 0) + '%';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtData = (iso) => { const [y, m, d] = String(iso || '').split('-'); return d ? `${d}/${m}/${y}` : iso; };
const oggi = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const quotaS1 = () => Math.min(100, Math.max(0, +imp().s1Quota || 0));
const quotaS2 = () => 100 - quotaS1();
const annoDi = (iso) => +String(iso || '').slice(0, 4);

function getTrimestre(dateStr) {
  const month = parseInt(String(dateStr || '').split('-')[1], 10) || 1;
  return Math.ceil(month / 3);
}

/* Le scadenze fiscali che cadono di sabato o domenica slittano al lunedì */
function scadenza(anno, mese, giorno) {
  const d = new Date(anno, mese - 1, giorno);
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
  return d.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
}

// ---------------------------------------------------------------------------
// Notifiche e conferme
// ---------------------------------------------------------------------------
/* Log: i messaggi di errore dell'app, con data e ora. Restano su questo computer (non nel file dei dati né nei backup). */
const LOG_CHIAVE = 'gestionale-log';
let logVoci = [];
try { const l = JSON.parse(localStorage.getItem(LOG_CHIAVE) || '[]'); if (Array.isArray(l)) logVoci = l; } catch (_) { logVoci = []; }
function salvaLog() { try { localStorage.setItem(LOG_CHIAVE, JSON.stringify(logVoci)); } catch (_) { /* spazio finito: il log resta solo in memoria */ } aggiornaTastoLog(); }
function registraLog(msg, dettaglio) {
  msg = String(msg || '').trim(); dettaglio = String(dettaglio || '').trim();
  if (!msg) return;
  const u = logVoci[logVoci.length - 1];
  if (u && u.m === msg && u.d === dettaglio && Date.now() - new Date(u.t) < 3000) return;   // lo stesso messaggio due volte di fila
  logVoci.push({ t: new Date().toISOString(), m: msg, d: dettaglio, n: true });
  if (logVoci.length > 300) logVoci = logVoci.slice(-300);
  salvaLog();
}
function aggiornaTastoLog() {
  const c = $('log-conta'); if (!c) return;
  const nuovi = logVoci.filter((v) => v.n).length;
  c.textContent = nuovi; c.classList.toggle('hidden', !nuovi);
}
const testoLog = () => logVoci.slice().reverse().map((v) => `${new Date(v.t).toLocaleString('it-IT')}  ${v.m}${v.d ? '\n    ' + v.d : ''}`).join('\n');
function disegnaLog() {
  $('log-elenco').innerHTML = !logVoci.length ? '<p class="text-sm text-slate-500 py-6 text-center">Nessun messaggio di errore.</p>'
    : logVoci.slice().reverse().map((v) => `<div class="py-2.5">
      <p class="text-[11px] text-slate-500">${esc(new Date(v.t).toLocaleString('it-IT'))}${v.n ? ' <span class="ml-1 px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 font-bold">nuovo</span>' : ''}</p>
      <p class="text-sm text-slate-900 break-words">${esc(v.m)}</p>${v.d ? `<p class="text-xs text-slate-500 break-all mt-0.5">${esc(v.d)}</p>` : ''}</div>`).join('');
}
function apriLog() { disegnaLog(); apri($('log-modal')); if (logVoci.some((v) => v.n)) { for (const v of logVoci) v.n = false; salvaLog(); } }
window.addEventListener('error', (e) => registraLog('Errore dell\'app: ' + (e.message || 'sconosciuto'), e.filename ? `${String(e.filename).split('/').pop()} riga ${e.lineno}` : ''));
window.addEventListener('unhandledrejection', (e) => registraLog('Errore dell\'app: ' + ((e.reason && e.reason.message) || e.reason || 'sconosciuto'), e.reason && e.reason.stack ? String(e.reason.stack).split('\n').slice(1, 3).map((x) => x.trim().replace(/\(?file:.*\//, '(')).join(' ') : ''));
document.addEventListener('DOMContentLoaded', aggiornaTastoLog);

let toastTimer = null;
function showToast(msg, isError = false, durata = 3500) {
  if (isError) registraLog(msg);
  const t = $('toast');
  $('toast-icon').textContent = isError ? '!' : '✓';
  $('toast-icon').className = isError ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold';
  $('toast-msg').textContent = msg;
  t.classList.remove('hidden'); t.classList.add('flex');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.classList.add('hidden'); t.classList.remove('flex'); }, durata);
}

const apri = (el) => { el.classList.remove('hidden'); el.classList.add('flex'); };
const chiudi = (el) => { el.classList.add('hidden'); el.classList.remove('flex'); };

let confirmCallback = null;
function openConfirmModal(title, desc, onConfirm, okLabel = 'Conferma') {
  $('confirm-title').textContent = title;
  $('confirm-desc').textContent = desc;
  $('confirm-ok').textContent = okLabel;
  confirmCallback = onConfirm;
  apri($('confirm-modal'));
  $('confirm-cancel').focus();
}
$('confirm-cancel').addEventListener('click', () => { chiudi($('confirm-modal')); confirmCallback = null; });
$('confirm-ok').addEventListener('click', () => {
  chiudi($('confirm-modal'));
  const cb = confirmCallback; confirmCallback = null;
  if (cb) cb();
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (chiudiMenuVoce()) return;
  if (!$('xml-modal').classList.contains('hidden')) { chiudi($('xml-modal')); xmlAperto = null; return; }
  if (!$('sposta-modal').classList.contains('hidden')) { chiudi($('sposta-modal')); spostamento = null; return; }
  if (!$('confirm-modal').classList.contains('hidden')) { chiudi($('confirm-modal')); confirmCallback = null; }
  else if (!$('import-modal').classList.contains('hidden')) { chiudi($('import-modal')); importazione = null; }
  else if (!$('pdfc-modal').classList.contains('hidden')) { chiudi($('pdfc-modal')); caricamentoPdf = null; }
  else if (!$('popdf-modal').classList.contains('hidden')) chiudiPdfPolizze();
  else if (!$('carta-modal').classList.contains('hidden')) chiudiEstrattoCarta();
  else if (!$('scalare-modal').classList.contains('hidden')) chiudiPdfScalare();
  else if (!$('settings-modal').classList.contains('hidden') && imp().configurate) chiudi($('settings-modal'));
});

// ---------------------------------------------------------------------------
// Azioni dell'intestazione
// ---------------------------------------------------------------------------
function askResetToDemo() {
  openConfirmModal(
    `Caricare i dati di esempio per il ${appState.anno}?`,
    `I movimenti del ${appState.anno} verranno sostituiti da quelli dimostrativi. Gli altri anni e le impostazioni restano come sono.`,
    () => {
      const es = datiEsempio(appState.anno);
      appState.entrate = appState.entrate.filter((x) => annoDi(x.data) !== appState.anno).concat(es.entrate.map((x) => ({ ...x, id: x.id + Date.now() })));
      appState.acquisti = appState.acquisti.filter((x) => annoDi(x.data) !== appState.anno).concat(es.acquisti.map((x) => ({ ...x, id: x.id + Date.now() })));
      appState.parcelle = appState.parcelle.filter((x) => annoDi(x.data) !== appState.anno).concat(es.parcelle.map((x) => ({ ...x, id: x.id + Date.now() })));
      appState.isDemo = true;
      saveState(); renderAll();
      showToast('Dati di esempio caricati.');
    }, 'Carica esempio');
}

function askClearAll() {
  openConfirmModal(
    `Svuotare i movimenti del ${appState.anno}?`,
    `Verranno cancellati fatture emesse, corrispettivi, fatture dei fornitori, acquisti dall'estero, spese e parcelle del ${appState.anno}. Impostazioni e altri anni restano. Se vuoi conservarli, esporta prima un backup.`,
    () => {
      appState.entrate = appState.entrate.filter((x) => annoDi(x.data) !== appState.anno);
      appState.acquisti = appState.acquisti.filter((x) => annoDi(x.data) !== appState.anno);
      appState.parcelle = appState.parcelle.filter((x) => annoDi(x.data) !== appState.anno);
      delete appState.registroRiepiloghi[appState.anno];
      for (const k of Object.keys(appState.pagamentiCorrispettivi)) if (k.startsWith(appState.anno + '-')) delete appState.pagamentiCorrispettivi[k];
      appState.isDemo = false;
      saveState(); renderAll();
      showToast(`Anno ${appState.anno} svuotato: pronto per i tuoi dati reali.`);
    }, 'Svuota');
}

async function exportDataJSON() {
  salvaSubito();
  const json = JSON.stringify(appState, null, 2);
  const nome = `gestionale-snc-backup-${oggi()}.json`;
  if (DESKTOP) {
    const r = await window.gestionale.esportaBackup(nome, json);
    if (r && r.ok) showToast('Backup salvato: ' + r.percorso);
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  showToast('Backup scaricato.');
}

/* Pulsante «Ricalcola» della dashboard: rilegge tutto da capo.
   1. il file dei dati sul disco, se è stato cambiato da fuori mentre l'app era aperta;
   2. le fatture elettroniche copiate nella cartella dei dati (totali e rate);
   3. i file delle cartelle dei documenti: quelli nuovi o cambiati, anche con lo
      stesso nome, ripassano dalla loro importazione;
   poi rifà tutti i conti di tutti i tab. */
let ricalcoloInCorso = false;
async function ricalcolaTutto() {
  if (ricalcoloInCorso) return;
  ricalcoloInCorso = true;
  const note = [];
  let esito = null;
  try {
    showToast('Rilettura di dati e file…');
    if (salvataggioInAttesa) salvaSubito();
    if (DESKTOP) {
      const disco = window.gestionale.leggiDati();
      if (disco && disco !== ultimoJsonSuDisco) {
        try { appState = normalizza(JSON.parse(disco)); ultimoJsonSuDisco = disco; note.push('Dati riletti dal disco: erano cambiati.'); }
        catch (_) { note.push('Il file dei dati sul disco non si legge: ho tenuto i dati aperti.'); }
      }
    }
    appState = normalizza(JSON.parse(JSON.stringify(appState)));
    const corrette = (await completaTotaliXml(true)) + (await completaRateXml(true));
    if (corrette) note.push(`${corrette === 1 ? 'Aggiornata 1 fattura' : `Aggiornate ${corrette} fatture`} dai file XML.`);
    if (DESKTOP) { esito = await rileggiSorgenti(); note.push(...esito.note); }
    const coda = esito ? esito.coda : [], daSolo = appState.sorgenti.auto && coda.length > 0;
    if (daSolo) {
      // i file nuovi si registrano da soli, con le scelte che la finestra di controllo proporrebbe
      const tab = document.querySelector('.tab-content:not(.hidden)')?.id.replace('tab-', ''), anno = appState.anno;
      const quante = () => appState.entrate.length + appState.acquisti.length + appState.parcelle.length;
      const prima = quante();
      for (const passo of coda) await passo();
      const n = quante() - prima;
      note.push(n > 0 ? `${n === 1 ? 'Registrata da sola 1 voce nuova' : `Registrate da sole ${n} voci nuove`}: controlla tab e categoria.` : 'Nessuna voce nuova registrata.');
      appState.anno = anno;
      if (tab) switchTab(tab);
    }
    syncControlsFromState(); popolaAnni(); renderAll(); salvaSubito();
    showToast('Conti ricalcolati in tutti i tab. ' + note.join(' '), !!(esito && esito.errore), 12000);
    if (!daSolo) {
      // i file con una finestra di controllo si aprono uno alla volta, dopo i conti
      for (const passo of coda) await passo();
      if (coda.length) salvaSubito();
    }
  } catch (e) { showToast('Ricalcolo non riuscito: ' + e.message, true); }
  ricalcoloInCorso = false;
}

/* ---------------------------------------------------------------------------
   Cartelle dei documenti. Ogni importazione ricorda la cartella del file e
   l'impronta del suo contenuto; «Ricalcola» rilegge le cartelle e ripassa
   dall'importazione solo i file nuovi o con il contenuto cambiato. */
const TIPI_SORGENTE = {
  xml: { nome: 'Fatture elettroniche (XML)', est: ['xml', 'p7m', 'zip'] },
  corrispettivi: { nome: 'Registro Corrispettivi (PDF)', est: ['pdf'] },
  banca: { nome: 'Estratti conto e liste movimenti', est: ['pdf', 'zip'] },
  carta: { nome: 'Estratti della carta', est: ['pdf', 'zip', 'xlsx', 'xlsm', 'xls', 'csv', 'txt'] },
  scalare: { nome: 'Estratti conto scalare', est: ['pdf', 'zip'] },
  polizze: { nome: 'Polizze e quietanze (PDF)', est: ['pdf', 'zip'] },
  dich_soc: { nome: 'Dichiarazioni e F24: Business', est: ['pdf'] },
  dich_s1: { nome: 'Dichiarazioni e F24: Socio di Maggioranza', est: ['pdf'] },
  dich_s2: { nome: 'Dichiarazioni e F24: Socio di Minoranza', est: ['pdf'] },
  inventario: { nome: 'Inventario di magazzino (PDF o Excel)', est: ['pdf', 'xlsx', 'xlsm'] },
  ricevute: { nome: 'Ricevute della quota associativa (PDF)', est: ['pdf'] },
};
const cartellaDi = (p) => p.replace(/[\\/][^\\/]*$/, '');
const dentroCartella = (p, dir) => { const a = p.toLowerCase(), b = dir.toLowerCase().replace(/[\\/]+$/, ''); return a === b || a.startsWith(b + '\\') || a.startsWith(b + '/'); };
function aggiungiCartella(tipo, dir, sotto) {
  const c = appState.sorgenti.cartelle, uguale = (x) => x.dir.toLowerCase().replace(/[\\/]+$/, '') === dir.toLowerCase().replace(/[\\/]+$/, '');
  if (!dir || !TIPI_SORGENTE[tipo] || c.some((x) => x.tipo === tipo && (x.sotto ? dentroCartella(dir, x.dir) : uguale(x) && !sotto))) return false;
  // una cartella con le sottocartelle assorbe quelle che contiene
  appState.sorgenti.cartelle = c.filter((x) => !(x.tipo === tipo && (sotto ? dentroCartella(x.dir, dir) : uguale(x))));
  appState.sorgenti.cartelle.push({ dir, tipo, sotto: !!sotto });
  return true;
}
/* File scelti o trascinati dall'utente: si ricorda la loro cartella (senza le
   sottocartelle), così «Ricalcola» la rilegge. I file che arrivano dalla
   rilettura non hanno percorso e qui non contano. */
function ricordaOrigine(tipo, lista) {
  if (!DESKTOP || !window.gestionale.percorsoFile) return;
  try {
    let nuove = 0;
    for (const f of [...lista]) { const p = window.gestionale.percorsoFile(f); if (p && aggiungiCartella(tipo, cartellaDi(p), false)) nuove++; }
    if (nuove) saveState();
  } catch (_) { /* ricordare l'origine è un di più: non blocca l'importazione */ }
}
const MODALI_IMPORT = ['import-modal', 'pdfc-modal', 'popdf-modal', 'carta-modal', 'scalare-modal'];
const CONFERME_IMPORT = { 'import-modal': () => confermaImport(), 'pdfc-modal': () => confermaPdfCorrispettivi(), 'popdf-modal': () => confermaPdfPolizze(), 'carta-modal': () => confermaEstrattoCarta(), 'scalare-modal': () => confermaPdfScalare() };
const importAperto = () => MODALI_IMPORT.some((id) => $(id) && !$(id).classList.contains('hidden'));
// aspetta che l'utente abbia chiuso la finestra di controllo (e quella che a volte la segue)
async function importChiusi() {
  const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let fermi = 0; fermi < 2;) { await pausa(350); fermi = importAperto() ? 0 : fermi + 1; }
}
/* Una fattura già registrata il cui file è stato cambiato: si aggiornano solo i
   dati che vengono dal file (data, importi, totale, rate) e la copia dell'XML.
   Restano id, tab, categoria e tutto quello che è stato scelto nell'app. */
async function aggiornaVoceDaXml(f, chiave, soloConfronto = false) {
  const s = NOTE_CREDITO.has(f.tipoDoc) ? -1 : 1;
  let cambiata = false;
  const metti = (v, campi) => { for (const [k, val] of Object.entries(campi)) if (JSON.stringify(v[k]) !== JSON.stringify(val)) { if (!soloConfronto) v[k] = val; cambiata = true; } };
  /* una fattura divisa a mano su più righe (merce e altro, per esempio) non si tocca mai:
     si controlla solo che la somma delle righe sia quella del file */
  const righe = [...appState.entrate, ...appState.parcelle, ...appState.acquisti].filter((x) => x.xml === chiave);
  if (righe.length > 1) {
    const somma = (k) => cent(righe.reduce((t, x) => t + (+x[k] || 0), 0));
    const lontano = (x, y) => Math.abs(x - y) > 0.021;   // dividendo una fattura, un centesimo di arrotondamento ci sta
    return righe.every((x) => x.imponibile != null) && (lontano(somma('imponibile'), s * f.imponibile) || (lontano(somma('iva'), s * f.iva) && somma('iva') !== 0)) ? 'divisa' : false;
  }
  const e = appState.entrate.find((x) => x.xml === chiave), p = appState.parcelle.find((x) => x.xml === chiave), a = appState.acquisti.find((x) => x.xml === chiave);
  if (e) metti(e, { data: f.data, totale: s * f.totale, imponibile: s * f.imponibile, iva: s * f.iva });
  if (p) {
    const cassa = f.cassa ? f.cassa.importo : 0;
    const esenti = f.riepiloghi.filter((x) => (x.natura || '').startsWith('N1')).reduce((t, x) => t + x.imponibile, 0);
    const imponibileIva = f.riepiloghi.filter((x) => !(x.natura || '').startsWith('N1')).reduce((t, x) => t + x.imponibile, 0);
    metti(p, { data: f.data, onorario: s * Math.max(0, imponibileIva - cassa), cassaPct: f.cassa ? f.cassa.aliquota : 0, esenti: s * esenti, rate: rateDaXml(f.tipoDoc, f.scadenze) });
  }
  if (a) metti(a, { data: f.data, imponibile: s * f.imponibile, iva: a.provenienza !== 'IT' || a.sezione === 'polizze' ? 0 : s * f.iva,
    totaleDoc: totalePagato(f.tipoDoc, s * f.totale), rate: rateDaXml(f.tipoDoc, f.scadenze) });
  const v = e || p || a;
  if (v && f.grezzo && !soloConfronto) { const copia = await conservaXml({ f, chiave }); if (copia) Object.assign(v, copia); }
  return cambiata;
}
/* movimenti della carta tutti già registrati (stesso conto che fa la finestra di controllo) */
function cartaTuttiDoppi(estratti) {
  const visti = new Map();
  for (const x of cartaVoci()) { const k = chiaveCarta(x); visti.set(k, (visti.get(k) || 0) + 1); }
  for (const e of estratti) {
    const qui = new Map();
    for (const m of e.movimenti) { const k = chiaveMovCarta(m), occ = (qui.get(k) || 0) + 1; qui.set(k, occ); if (occ > (visti.get(k) || 0)) return false; }
    for (const [k, n] of qui) visti.set(k, Math.max(visti.get(k) || 0, n));
  }
  return true;
}
const meseGiaUguale = (m) => { const prima = appState.entrate.filter((v) => v.registro === chiaveMese(m.anno, m.mese)); return prima.length > 0 && Math.abs(lordoDi(prima) - lordoMese(m)) < 0.01; };
const firmaDati = () => JSON.stringify({ ...appState, sorgenti: null });
async function rileggiSorgenti() {
  const S = appState.sorgenti, note = [], coda = [], nonLetti = [];
  if (!S.cartelle.length) return { note: ['Nessuna cartella dei documenti da rileggere: si aggiungono a ogni importazione, o dalle Impostazioni.'], coda };
  const scan = await window.gestionale.scansionaCartelle(S.cartelle.map((c) => ({ dir: c.dir, est: TIPI_SORGENTE[c.tipo].est, sotto: !!c.sotto })));
  const cambiati = [];
  for (const f of scan.file) {
    const tipo = S.cartelle[f.i].tipo, k = tipo + '|' + f.percorso;
    if (S.file[k] !== f.impronta) cambiati.push({ ...f, tipo, k, prima: S.file[k] });
  }
  /* Un file ha la sua impronta in elenco solo quando il suo contenuto è dentro l'app:
     finché non lo è (finestra di controllo chiusa senza registrare) viene riproposto. */
  const segna = (lista) => { for (const x of lista) S.file[x.k] = x.impronta; };
  // mai visti ma uguali a una copia già nella cartella dei dati: sono già stati importati
  if (cambiati.some((x) => !x.prima)) {
    const copie = new Set(await window.gestionale.impronteAllegati());
    for (const x of cambiati) if (!x.prima && !GENERI_DOCUMENTI[x.tipo] && copie.has(x.impronta)) { segna([x]); x.gia = true; }
  }
  const daFare = cambiati.filter((x) => !x.gia);
  const mancanti = scan.mancanti.map((i) => S.cartelle[i].dir);
  { // dichiarazioni, inventari e ricevute il cui file non è più nella cartella si tolgono (non se manca la cartella intera)
    const presenti = new Set(scan.file.map((f) => S.cartelle[f.i].tipo + '|' + f.percorso)), D = appState.documenti;
    const resta = (x) => { const i = String(x.k).indexOf('|'), tipo = String(x.k).slice(0, i), p = String(x.k).slice(i + 1); return !GENERI_DOCUMENTI[tipo] || presenti.has(x.k) || mancanti.some((m) => dentroCartella(p, m)); };
    for (const l of ['dich', 'inventari', 'ricevute', 'nonLetti']) { const n = D[l].length; D[l] = D[l].filter(resta); if (D[l].length !== n) for (const k of Object.keys(S.file)) if (GENERI_DOCUMENTI[k.slice(0, k.indexOf('|'))] && !presenti.has(k) && !mancanti.some((m) => dentroCartella(k.slice(k.indexOf('|') + 1), m))) delete S.file[k]; }
  }
  const nCart = S.cartelle.length - mancanti.length;
  note.push(`Controllati ${scan.file.length} file in ${nCart} ${nCart === 1 ? 'cartella' : 'cartelle'}: ${daFare.length ? (daFare.length === 1 ? '1 nuovo o cambiato' : `${daFare.length} nuovi o cambiati`) : 'nessuno nuovo o cambiato'}.`);
  if (mancanti.length) note.push(`${mancanti.length === 1 ? 'Cartella non trovata' : 'Cartelle non trovate'}: ${mancanti.join(', ')} (i dati già registrati restano).`);
  if (!daFare.length) return { note, coda, errore: !!mancanti.length };
  await window.gestionale.copiaPrimaDiRicalcola();
  const perTipo = {};
  for (const x of daFare) {
    const r = await window.gestionale.leggiSorgente(x.percorso);
    if (!r || !r.ok) { nonLetti.push(x.nome); registraLog('File non letto: ' + x.nome, `${x.percorso} · il file non si apre${r && r.errore ? ': ' + r.errore : ''}`); continue; }
    x.file = new File([new Uint8Array(r.bytes)], x.nome);
    (perTipo[x.tipo] = perTipo[x.tipo] || []).push(x);
  }
  const voci = (tipo) => perTipo[tipo] || [];
  const file = (lista) => lista.map((x) => x.file);
  // legge i file col lettore del loro tipo; quelli che il lettore scarta si nominano nel riepilogo
  const letti = async (lettore, lista) => {
    if (!lista.length) return null;
    try { const r = await lettore.leggiFile(file(lista)); for (const e of r.errori || []) { nonLetti.push(e.file); registraLog('File non letto: ' + e.file, `${(lista.find((q) => q.nome === e.file) || {}).percorso || ''} · ${e.errore || 'formato non riconosciuto'}`); } return r; }
    catch (err) { for (const x of lista) { nonLetti.push(x.nome); registraLog('File non letto: ' + x.nome, `${x.percorso} · ${err && err.message || err}`); } return null; }
  };
  // finestra di controllo: i file si segnano come letti solo se l'utente registra qualcosa
  const conFinestra = (lista, apriFinestra) => coda.push(async () => {
    const prima = firmaDati();
    await apriFinestra(file(lista));
    if (S.auto) {
      // conferma da sola; se la finestra resta aperta (manca un dato) decide l'utente
      for (let giri = 0; giri < 4 && importAperto(); giri++) for (const [id, conferma] of Object.entries(CONFERME_IMPORT)) if (!$(id).classList.contains('hidden')) await conferma();
    }
    await importChiusi();
    if (firmaDati() !== prima) { segna(lista); saveState(); }
  });

  // conto in banca: i movimenti nuovi si aggiungono, quelli già presenti si contano una volta sola
  const rb = await letti(window.BancaPDF, voci('banca'));
  if (rb) {
    if (rb.documenti.length) {
      const n = await registraDocumentiBanca(rb.documenti, [], true);
      note.push(`Conto in banca: ${n === 1 ? '1 movimento nuovo' : `${n} movimenti nuovi`}.`);
    }
    segna(voci('banca'));
  }
  /* Fatture elettroniche. Già registrata e file cambiato dopo l'ultima lettura: si aggiorna.
     Già registrata ma file mai visto: si confronta soltanto. Non registrata: si propone. */
  let aggiornate = 0, nuove = 0, lette = true;
  const diverse = [];
  for (const modificati of [true, false]) {
    const gruppo = voci('xml').filter((x) => !!x.prima === modificati);
    const rx = await letti(window.FatturaPA, gruppo);
    if (!rx) { lette = lette && !gruppo.length; continue; }
    const presenti = giaPresenti();
    for (const f of rx.fatture) {
      const chiave = chiaveFattura(f);
      if (!presenti.has(chiave)) nuove++;
      else { const esito = await aggiornaVoceDaXml(f, chiave, !modificati); if (esito === 'divisa' || (esito && !modificati)) diverse.push(f.numero); else if (esito) aggiornate++; }
    }
  }
  if (aggiornate) note.push(`${aggiornate === 1 ? 'Aggiornata 1 fattura' : `Aggiornate ${aggiornate} fatture`} con il file cambiato.`);
  if (diverse.length) note.push(`${diverse.length === 1 ? 'Una fattura già registrata è diversa' : `${diverse.length} fatture già registrate sono diverse`} dal file (n. ${diverse.slice(0, 5).join(', ')}${diverse.length > 5 ? '…' : ''}): non le ho cambiate, controllale.`);
  if (nuove) { note.push(`${nuove === 1 ? '1 fattura nuova' : `${nuove} fatture nuove`}.`); conFinestra(voci('xml'), (l) => apriImport(l, '')); }
  else if (lette) segna(voci('xml'));
  // gli altri documenti hanno una finestra di controllo: si apre solo se c'è qualcosa di nuovo
  const rc = await letti(window.CorrispettiviPDF, voci('corrispettivi'));
  if (rc) { if (rc.documenti.some((d) => mesiDelDocumento(d).some((m) => !meseGiaUguale(m)))) conFinestra(voci('corrispettivi'), apriPdfCorrispettivi); else segna(voci('corrispettivi')); }
  const rp = await letti(window.PolizzePDF, voci('polizze'));
  if (rp) { if (rp.documenti.some((d) => !giaRegistrata(d)) || (rp.altri || []).length) conFinestra(voci('polizze'), apriPdfPolizze); else segna(voci('polizze')); }
  const rk = await letti(window.CartaEstratto, voci('carta'));
  if (rk) { if (!cartaTuttiDoppi(rk.estratti)) conFinestra(voci('carta'), apriEstrattoCarta); else segna(voci('carta')); }
  const rs = await letti(window.ScalarePDF, voci('scalare'));
  if (rs) {
    const gia = new Set(vociScalare().map((x) => x.scalare && x.scalare.k).filter(Boolean));
    if (rs.documenti.some((d) => ['oneri', 'interessi'].some((t) => (t === 'oneri' ? d.oneri : d.interessiDaAddebitare) > 0 && !gia.has(chiaveScalare(d, t))))) conFinestra(voci('scalare'), apriPdfScalare);
    else segna(voci('scalare'));
  }
  /* Dichiarazioni, elenchi F24, inventari e ricevute: si leggono senza finestra e restano a parte,
     per il confronto. Un file che il lettore non capisce si segna lo stesso (è nominato nel tab). */
  let nDoc = 0;
  for (const [tipo, [genere, sogg]] of Object.entries(GENERI_DOCUMENTI)) for (const x of voci(tipo)) {
    let r = null;
    try { r = await window.DocumentiFiscali.leggiFile([x.file], genere); } catch (e) { r = { documenti: [], errori: [{ errore: e.message || String(e) }] }; }
    const d = r.documenti[0];
    if (d) { registraDocumentoFiscale(d, x.k, sogg, x.percorso.split(/[\\/]/).slice(-2).join(' / ')); nDoc++; }   // con la cartella: gli elenchi F24 hanno tutti lo stesso nome
    else { const D = appState.documenti; for (const l of ['dich', 'inventari', 'ricevute', 'nonLetti']) D[l] = D[l].filter((q) => q.k !== x.k); const perche = (r.errori[0] && r.errori[0].errore) || 'non letto', dove = x.percorso.split(/[\\/]/).slice(-3).join(' / '); D.nonLetti.push({ k: x.k, sogg, nome: dove, errore: perche }); nonLetti.push(dove); registraLog('File non letto: ' + x.nome, `${x.percorso} · ${perche}`); }
    segna([x]);
  }
  if (nDoc || Object.keys(GENERI_DOCUMENTI).some((t) => voci(t).length)) {
    const e = applicaDocumentiFiscali(S.auto);
    note.push(`Dichiarazioni, inventari e ricevute: ${nDoc === 1 ? '1 documento letto' : `${nDoc} documenti letti`}.` + (e.riempiti ? ` ${e.riempiti === 1 ? 'Inserito 1 valore che mancava' : `Inseriti ${e.riempiti} valori che mancavano`}.` : '') +
      (e.diversi ? ` ${e.diversi === 1 ? '1 valore è diverso da quello dell\'app: non l\'ho cambiato, lo trovi' : `${e.diversi} valori sono diversi da quelli dell'app: non li ho cambiati, li trovi`} nel tab Dichiarazioni Fiscali.` : ''));
  }
  const unici = [...new Set(nonLetti)];
  if (unici.length) note.push(`${unici.length === 1 ? 'File non letto' : `${unici.length} file non letti`}: ${unici.slice(0, 6).join(', ')}${unici.length > 6 ? '…' : ''}.`);
  if (coda.length && !S.auto) note.push('Ora si aprono le finestre di controllo dei file nuovi: se le chiudi senza registrare, i file tornano al prossimo «Ricalcola».');
  return { note, coda, errore: !!mancanti.length || !!unici.length };
}
/* ---------------------------------------------------------------------------
   Dichiarazioni fiscali, inventario e ricevute letti dalle cartelle dei documenti.
   Quello che i documenti dicono resta a parte (appState.documenti): i conti usano
   solo i valori di appState.fiscale, che dalle dichiarazioni si cambiano solo a mano. */
const GENERI_DOCUMENTI = { dich_soc: ['dichiarazioni', 'soc'], dich_s1: ['dichiarazioni', 's1'], dich_s2: ['dichiarazioni', 's2'], inventario: ['inventario'], ricevute: ['ricevute'] };
const NOMI_MODELLO = { irap: 'Modello IRAP', iva: 'Modello IVA', sp: 'Redditi società di persone', pf: 'Redditi persone fisiche', f24: 'Elenco dei versamenti F24' };
const SOGGETTI_DICH = { soc: 'Business', s1: 'Socio di Maggioranza', s2: 'Socio di Minoranza' };
let dichSotto = 'soc';
const vuotoV = (v) => v === '' || v == null;
// un anno è nei conti dell'app solo se ha delle vendite registrate (come per il saldo INPS dell'anno prima)
const annoGestito = (a) => appState.entrate.some((x) => annoDi(x.data) === a);
// importo di un rigo: undefined se manca il documento, null se il rigo è vuoto
function rigoDich(sogg, modello, anno, cod, i = 0) {
  const d = appState.documenti.dich.find((x) => x.sogg === sogg && x.modello === modello && x.anno === anno);
  if (!d) return undefined;
  const r = d.righi[cod];
  return r && r.v.length > (i < 0 ? 0 : i) ? r.v.at(i) : null;
}
/* Voci delle dichiarazioni. campo: il dato di appState.fiscale[anno] che la voce riempie;
   calc: il valore calcolato dall'app con cui si confronta; senza nessuno dei due è solo riferimento. */
const VOCI_DICH = {
  soc: [
    { nome: 'Reddito d\'impresa della società', mod: 'sp', rigo: 'RN1', campo: 'soc.reddito' },
    { nome: 'Ritenute d\'acconto subite', mod: 'sp', rigo: 'RN1', i: 1, campo: 'soc.ritenute' },
    { nome: 'Ricavi delle vendite', mod: 'irap', rigo: 'IP1', campo: 'chiusura.ricavi' },
    { nome: 'IRAP dell\'anno', mod: 'irap', rigo: 'IR21', campo: 'soc.irapDich' },
    { nome: 'Acconti IRAP versati', mod: 'irap', rigo: 'IR25', campo: 'irap' },
    { nome: 'IRAP a debito', mod: 'irap', rigo: 'IR26' },
    { nome: 'IRAP a credito', mod: 'irap', rigo: 'IR27' },
    { nome: 'Volume d\'affari IVA', mod: 'iva', rigo: 'VE50' },
    { nome: 'IVA a debito', mod: 'iva', rigo: 'VL1' },
    { nome: 'IVA detraibile', mod: 'iva', rigo: 'VL2' },
    { nome: 'IVA dovuta nell\'anno', mod: 'iva', rigo: 'VL3' },
    { nome: 'IVA da versare con la dichiarazione', mod: 'iva', rigo: 'VX1' },
  ],
  socio: [
    { nome: 'Reddito di partecipazione nella società', mod: 'pf', rigo: 'RH14', calc: 'q', calcNome: 'quota del reddito della società' },
    { nome: 'Ritenute d\'acconto (quota)', mod: 'pf', rigo: 'RH19', calc: 'rit', calcNome: 'quota delle ritenute' },
    { nome: 'Reddito complessivo', mod: 'pf', rigo: 'RN1' },
    { nome: 'Oneri deducibili', mod: 'pf', rigo: 'RN3' },
    { nome: 'Reddito imponibile', mod: 'pf', rigo: 'RN4', calc: 'imponibile', calcNome: 'imponibile usato dall\'app', campo: 'imponibileDich', zero: true },
    { nome: 'IRPEF lorda', mod: 'pf', rigo: 'RN5' },
    { nome: 'Totale detrazioni', mod: 'pf', rigo: 'RN22' },
    { nome: 'IRPEF netta', mod: 'pf', rigo: 'RN26', calc: 'irpef', calcNome: 'IRPEF dell\'app', campo: 'saldoIrpef', saldo: true },
    { nome: 'Ritenute totali', mod: 'pf', rigo: 'RN33' },
    { nome: 'Credito dell\'anno prima ancora da usare', mod: 'pf', rigo: 'RN36', meno: 'RN37', campo: 'credPrec' },
    { nome: 'Acconti IRPEF versati', mod: 'pf', rigo: 'RN38', campo: 'irpef' },
    { nome: 'Acconto addizionale comunale versato', mod: 'pf', rigo: 'RV11', campo: 'com' },
    { nome: 'IRPEF a debito', mod: 'pf', rigo: 'RN45' },
    { nome: 'IRPEF a credito', mod: 'pf', rigo: 'RN46' },
  ],
};
// valore dichiarato di una voce (undefined: documento mancante; null: rigo vuoto)
function valoreVoceDich(v, sogg, anno) {
  const a = rigoDich(sogg, v.mod, anno, v.rigo, v.i || 0);
  if (a === undefined) return undefined;
  if (v.saldo) {      // per l'app il saldo IRPEF è la differenza (RN34) tolti gli acconti (RN38)
    const d = rigoDich(sogg, 'pf', anno, 'RN34'), acc = rigoDich(sogg, 'pf', anno, 'RN38');
    return { mostrato: a, perCampo: d == null && a == null ? null : cent((d || 0) - (acc || 0)) };
  }
  if (v.meno) { const b = rigoDich(sogg, v.mod, anno, v.meno); return { mostrato: a == null && b == null ? null : cent((a || 0) - (b || 0)) }; }
  return { mostrato: a };
}
const percorsoFiscale = (sogg, campo) => (sogg === 'soc' ? campo : sogg + '.' + campo).split('.');
function leggiFiscale(anno, percorso) { let o = appState.fiscale[anno]; for (const p of percorso) o = o == null ? undefined : o[p]; return o; }
function scriviFiscale(anno, percorso, valore) {
  let o = (appState.fiscale[anno] = appState.fiscale[anno] || {});
  for (const p of percorso.slice(0, -1)) o = (o[p] = o[p] && typeof o[p] === 'object' ? o[p] : {});
  o[percorso.at(-1)] = valore;
}
const uguali = (a, b) => Math.abs((+a || 0) - (+b || 0)) < 1;     // le dichiarazioni sono in euro interi
function registraDocumentoFiscale(d, k, sogg, nome) {
  const D = appState.documenti;
  for (const l of ['dich', 'inventari', 'ricevute', 'nonLetti']) D[l] = D[l].filter((x) => x.k !== k);
  if (d.tipo === 'dichiarazione') D.dich.push({ k, sogg, modello: d.modello, anno: d.anno, nome, righi: d.righi });
  else if (d.tipo === 'f24') D.dich.push({ k, sogg, modello: 'f24', anno: d.anno, nome, titolo: d.titolo, righe: d.righe, totale: d.totale, quadra: d.quadra, righi: {} });
  else if (d.tipo === 'inventario') D.inventari.push({ k, anno: d.anno, totale: d.totale, articoli: d.articoli, quadra: d.quadra, nome });
  else if (d.tipo === 'ricevuta') D.ricevute.push({ k, anno: d.anno, data: d.data, numero: d.numero, descr: d.descr, importo: d.importo, nome });
}
/* Da solo si riempie soltanto il magazzino di fine anno, se manca. I valori delle dichiarazioni
   non si scrivono mai da soli (rifatti così, 2024 e 2025 cambiano di qualche centesimo): si
   contano quelli diversi e nel tab c'è il pulsante «Usa la dichiarazione». */
function applicaDocumentiFiscali(riempi) {
  const D = appState.documenti;
  let riempiti = 0, diversi = 0;
  const prova = (anno, percorso, dich, libero, ancheZero) => {
    if (dich == null || !annoGestito(anno)) return;
    const ora = leggiFiscale(anno, percorso);
    if (vuotoV(ora)) { if (riempi && libero && (dich !== 0 || ancheZero)) { scriviFiscale(anno, percorso, dich); riempiti++; } }
    else if (!uguali(ora, dich)) diversi++;
  };
  // l'inventario riempie il magazzino solo se la somma delle righe torna e non ce n'è un altro dello stesso anno con un totale diverso
  for (const inv of D.inventari) prova(inv.anno, ['chiusura', 'rimFin'], inv.totale, inv.quadra && !D.inventari.some((x) => x.anno === inv.anno && x.totale !== inv.totale));
  const anni = [...new Set(D.dich.filter((x) => x.modello !== 'f24').map((x) => x.anno))];
  for (const anno of anni) for (const sogg of ['soc', 's1', 's2']) for (const v of VOCI_DICH[sogg === 'soc' ? 'soc' : 'socio']) {
    if (!v.campo || v.saldo) continue;      // l'IRPEF netta si confronta nel tab con quella calcolata
    const val = valoreVoceDich(v, sogg, anno);
    if (val) prova(anno, percorsoFiscale(sogg, v.campo), v.zero ? val.mostrato || 0 : val.mostrato, false);
  }
  return { riempiti, diversi };
}
function disegnaDichiarazioni() {
  const box = $('dich-contenuto');
  if (!box) return;
  const anno = appState.anno, D = appState.documenti, sogg = dichSotto, calc = (risultatiAnno[anno] || {}).dich || {};
  document.querySelectorAll('[data-dich-sub]').forEach((b) => { b.className = 'px-4 py-2 rounded-xl text-sm font-semibold transition ' + (b.dataset.dichSub === sogg ? 'bg-amber-400 text-slate-900' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'); });
  const scheda = (titolo, sotto, corpo) => `<div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"><div class="p-5 border-b border-slate-200"><h3 class="text-base font-bold text-slate-900">${titolo}</h3>${sotto ? `<p class="text-xs text-slate-500">${sotto}</p>` : ''}</div>${corpo}</div>`;
  const euro = (n) => n == null ? '<span class="text-slate-400">vuoto</span>' : fmtEuro(n);
  const TH = 'py-3 px-4', TD = 'py-2.5 px-4';
  const tipoCartella = { soc: 'dich_soc', s1: 'dich_s1', s2: 'dich_s2' }[sogg];
  const haCartella = appState.sorgenti.cartelle.some((c) => c.tipo === tipoCartella);
  const docs = D.dich.filter((x) => x.sogg === sogg && (x.modello === 'f24' ? x.righe.some((r) => r.rif === anno) : x.anno === anno));
  const pezzi = [], gestito = annoGestito(anno);
  // ---- confronto tra dichiarazione e app
  const voci = VOCI_DICH[sogg === 'soc' ? 'soc' : 'socio'];
  const righe = [];
  const bottone = (campo, valore) => annoGestito(anno) ? ` <button type="button" data-action="dich-usa" data-campo="${campo}" data-val="${valore}" class="ml-2 px-2 py-1 rounded-lg bg-amber-100 text-amber-900 font-semibold hover:bg-amber-200">Usa la dichiarazione</button>` : '';
  const esito = (dich, app, campo, perCampo) => {
    if (app === undefined) return '<span class="text-slate-400">solo riferimento</span>';
    if (vuotoV(app) && !dich) return '<span class="text-slate-400">–</span>';
    if (!vuotoV(app) && uguali(app, dich)) return '<span class="font-semibold text-emerald-700">✓ combacia</span>';
    return `<span class="font-semibold text-rose-600">${vuotoV(app) ? 'manca nell\'app' : 'diverso'}</span>` + (campo && perCampo != null ? bottone(campo, perCampo) : '');
  };
  for (const v of voci) {
    const val = valoreVoceDich(v, sogg, anno);
    if (!val) continue;
    const campo = v.campo ? percorsoFiscale(sogg, v.campo) : null;
    let app, nota = '';
    if (!gestito) app = undefined;
    else if (v.calc) { app = (sogg === 'soc' ? calc : calc[sogg] || {})[v.calc]; nota = v.calcNome; }
    else if (campo) { app = leggiFiscale(anno, campo); if (app === undefined) app = ''; nota = 'inserito'; }
    righe.push(`<tr class="text-slate-700"><td class="${TD}">${esc(v.nome)}</td><td class="${TD} text-slate-400 whitespace-nowrap">${v.rigo}${v.meno ? ' − ' + v.meno : ''}${v.i ? ', col. ' + (v.i + 1) : ''}</td>
      <td class="${TD} text-right whitespace-nowrap font-semibold text-slate-900">${euro(val.mostrato)}</td>
      <td class="${TD} text-right whitespace-nowrap">${app === undefined ? '' : vuotoV(app) ? '<span class="text-slate-400">non inserito</span>' : fmtEuro(+app)}${app !== undefined && nota ? `<div class="text-[11px] text-slate-400">${esc(nota)}</div>` : ''}</td>
      <td class="${TD} text-right whitespace-nowrap">${esito(val.mostrato, app, campo ? campo.join('.') : '', v.saldo ? val.perCampo : val.mostrato)}</td></tr>`);
  }
  if (sogg === 'soc') {
    const redd = rigoDich('soc', 'sp', anno, 'RN1');
    if (gestito && redd !== undefined && calc.redditoConti != null) righe.splice(1, 0, `<tr class="text-slate-700"><td class="${TD}">Reddito calcolato dall'app dai documenti registrati</td><td class="${TD}"></td><td class="${TD} text-right whitespace-nowrap font-semibold text-slate-900">${euro(redd)}</td>
      <td class="${TD} text-right whitespace-nowrap">${fmtEuro(calc.redditoConti)}<div class="text-[11px] text-slate-400">calcolato</div></td><td class="${TD} text-right whitespace-nowrap">${esito(redd, calc.redditoConti, '', null)}</td></tr>`);
    for (const inv of D.inventari.filter((x) => x.anno === anno)) {
      const app = gestito ? leggiFiscale(anno, ['chiusura', 'rimFin']) : undefined;
      righe.push(`<tr class="text-slate-700"><td class="${TD}">Magazzino a fine anno (${inv.articoli} articoli${inv.quadra ? ', somma delle righe ✓' : ', la somma delle righe non torna'})</td><td class="${TD} text-slate-400">inventario</td>
        <td class="${TD} text-right whitespace-nowrap font-semibold text-slate-900">${fmtEuro(inv.totale)}</td><td class="${TD} text-right whitespace-nowrap">${!gestito ? '' : (vuotoV(app) ? '<span class="text-slate-400">non inserito</span>' : fmtEuro(+app)) + '<div class="text-[11px] text-slate-400">inserito</div>'}</td>
        <td class="${TD} text-right whitespace-nowrap">${esito(inv.totale, !gestito ? undefined : app === undefined ? '' : app, 'chiusura.rimFin', inv.totale)}</td></tr>`);
    }
    for (const ric of D.ricevute.filter((x) => x.anno === anno)) {
      const spesa = appState.acquisti.find((x) => annoDi(x.data) === anno && Math.abs((+x.imponibile || 0) + (+x.iva || 0) - ric.importo) < 0.005 && /associativ|confcommercio|unione/i.test(x.desc || ''));
      righe.push(`<tr class="text-slate-700"><td class="${TD}">${esc(ric.descr || 'Quota associativa')} (ricevuta n. ${esc(ric.numero)} del ${fmtData(ric.data)})</td><td class="${TD} text-slate-400">ricevuta</td>
        <td class="${TD} text-right whitespace-nowrap font-semibold text-slate-900">${fmtEuro(ric.importo)}</td><td class="${TD} text-right whitespace-nowrap">${spesa ? fmtEuro((+spesa.imponibile || 0) + (+spesa.iva || 0)) + `<div class="text-[11px] text-slate-400">spesa del ${fmtData(spesa.data)}</div>` : '<span class="text-slate-400">non registrata</span>'}</td>
        <td class="${TD} text-right whitespace-nowrap">${spesa ? '<span class="font-semibold text-emerald-700">✓ combacia</span>' : '<span class="font-semibold text-rose-600">manca tra le spese</span>'}</td></tr>`);
    }
  }
  if (righe.length) pezzi.push(scheda(`Dichiarato e nell'app: anno d'imposta ${anno}`, `A sinistra quello che c'è scritto nei documenti, a destra quello che usa l'app. Le dichiarazioni sono in euro interi: una differenza sotto 1 € conta come uguale.${!gestito ? ` Il ${anno} non è tra gli anni con vendite registrate nell'app: i documenti sono solo un riferimento.` : ''}${gestito ? ' I valori delle dichiarazioni non li scrivo da solo nei conti: dove sono diversi c\'è il pulsante «Usa la dichiarazione».' : ''}`,
    `<div class="overflow-x-auto"><table class="w-full text-left border-collapse"><thead><tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500"><th class="${TH}">Voce</th><th class="${TH}">Rigo</th><th class="${TH} text-right">Nel documento</th><th class="${TH} text-right">Nell'app</th><th class="${TH} text-right">Esito</th></tr></thead>
      <tbody class="divide-y divide-slate-100 text-xs sm:text-sm">${righe.join('')}</tbody></table></div>`));
  // ---- versamenti F24 riferiti all'anno
  const f24 = [];
  for (const d of docs.filter((x) => x.modello === 'f24')) for (const r of d.righe) if (r.rif === anno) f24.push(r);
  f24.sort((a, b) => a.data.localeCompare(b.data));
  if (f24.length) {
    const tot = f24.reduce((s, r) => s + Math.round(r.debito * 100), 0) / 100;
    pezzi.push(scheda(`Versamenti F24 riferiti al ${anno}`, `Dagli elenchi del cassetto fiscale: ${f24.length} ${f24.length === 1 ? 'riga' : 'righe'} con anno di riferimento ${anno}, in qualsiasi anno siano state pagate. Sono un riferimento: non entrano nei conti.`,
      `<div class="overflow-x-auto max-h-[30rem] overflow-y-auto"><table class="w-full text-left border-collapse"><thead><tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500"><th class="${TH}">Pagato il</th><th class="${TH}">Sezione</th><th class="${TH}">Codice</th><th class="${TH}">Tributo</th><th class="${TH}">Rata</th><th class="${TH} text-right">Importo</th></tr></thead>
        <tbody id="tbody-dich-f24" class="divide-y divide-slate-100 text-xs sm:text-sm">${f24.map((r) => `<tr class="text-slate-700"><td class="${TD} whitespace-nowrap">${fmtData(r.data)}</td><td class="${TD}">${esc(r.sezione)}</td><td class="${TD} whitespace-nowrap">${esc(r.codice)}</td><td class="${TD}">${esc(r.sezione === 'INPS' ? 'Contributi INPS, posizione ' + r.descr : r.descr)}</td><td class="${TD} whitespace-nowrap">${esc(r.rate)}</td><td class="${TD} text-right whitespace-nowrap font-semibold text-slate-900">${fmtEuro(r.debito)}</td></tr>`).join('')}
        <tr class="bg-slate-50 font-bold text-slate-900"><td class="${TD}" colspan="5">Totale versato per il ${anno}</td><td class="${TD} text-right whitespace-nowrap">${fmtEuro(tot)}</td></tr></tbody></table></div>`));
  }
  // ---- documenti letti e righi compilati
  const dichAnno = docs.filter((x) => x.modello !== 'f24');
  const altri = sogg === 'soc' ? [...D.inventari.filter((x) => x.anno === anno).map((x) => ['Inventario di magazzino', x.nome, '']), ...D.ricevute.filter((x) => x.anno === anno).map((x) => ['Ricevuta della quota associativa', x.nome, ''])] : [];
  const elenco = [...dichAnno.map((x) => [NOMI_MODELLO[x.modello], x.nome, `${Object.keys(x.righi).length} righi compilati`]),
    ...docs.filter((x) => x.modello === 'f24').map((x) => [NOMI_MODELLO.f24, x.nome, `${x.righe.length} righe, totale ${fmtEuro(x.totale)}${x.quadra ? ' ✓' : ': la somma delle righe non torna'}`]), ...altri];
  const scartati = D.nonLetti.filter((x) => (x.sogg || 'soc') === sogg);
  if (elenco.length || scartati.length) pezzi.push(scheda('Documenti letti', 'I file delle cartelle dei documenti che riguardano questo anno.',
    `<ul class="divide-y divide-slate-100 text-xs sm:text-sm">${elenco.map(([t, n, e]) => `<li class="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-2.5"><span class="font-semibold text-slate-900">${esc(t)}</span><span class="flex-1 min-w-0 truncate text-slate-500" title="${esc(n)}">${esc(n)}</span><span class="text-slate-500">${esc(e)}</span></li>`).join('')}
      ${scartati.map((x) => `<li class="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-2.5"><span class="font-semibold text-rose-600">Non letto</span><span class="flex-1 min-w-0 truncate text-slate-500" title="${esc(x.nome)}">${esc(x.nome)}</span><span class="text-slate-500">${esc(x.errore)}</span></li>`).join('')}</ul>`));
  for (const d of dichAnno) {
    const cod = Object.keys(d.righi);
    pezzi.push(`<details class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"><summary class="p-5 cursor-pointer text-sm font-bold text-slate-900">${esc(NOMI_MODELLO[d.modello])} ${d.anno}: tutti i ${cod.length} righi compilati</summary>
      <div class="overflow-x-auto border-t border-slate-200"><table class="w-full text-left border-collapse"><tbody id="tbody-dich-righi-${esc(d.modello)}" class="divide-y divide-slate-100 text-xs sm:text-sm">${cod.map((c) => `<tr class="text-slate-700"><td class="${TD} font-semibold text-slate-900 whitespace-nowrap">${esc(c)}</td><td class="${TD}">${esc(d.righi[c].d)}</td><td class="${TD} text-right whitespace-nowrap">${d.righi[c].v.map((n) => fmtEuro(n)).join(' &nbsp;·&nbsp; ')}</td></tr>`).join('')}</tbody></table></div></details>`);
  }
  if (!pezzi.length) pezzi.push(`<div class="bg-white p-5 rounded-2xl border border-dashed border-slate-300 text-sm text-slate-600">${haCartella
    ? `Nessun documento del ${anno} per ${esc(SOGGETTI_DICH[sogg])}. Metti i PDF nella cartella e fai clic su «Ricalcola».`
    : `Per ${esc(SOGGETTI_DICH[sogg])} non c'è ancora una cartella. Vai in Impostazioni → Cartelle dei documenti, scegli il tipo «${esc(TIPI_SORGENTE[tipoCartella].nome)}», aggiungi la cartella e fai clic su «Ricalcola».`}</div>`);
  box.innerHTML = pezzi.join('');
}
document.addEventListener('click', (e) => {
  const s = e.target.closest('[data-dich-sub]');
  if (s) { dichSotto = s.dataset.dichSub; disegnaDichiarazioni(); applicaDescrizioni(); return; }
  const b = e.target.closest('[data-action="dich-usa"]');
  if (!b) return;
  const valore = +b.dataset.val, percorso = b.dataset.campo.split('.');
  if (!Number.isFinite(valore)) return;
  openConfirmModal('Usare il valore della dichiarazione?', `Nei dati del ${appState.anno} scrivo ${fmtEuro(valore)} al posto di ${vuotoV(leggiFiscale(appState.anno, percorso)) ? 'un campo vuoto' : fmtEuro(+leggiFiscale(appState.anno, percorso))}. I conti dell'anno si aggiornano.`,
    () => { scriviFiscale(appState.anno, percorso, valore); saveState(); syncControlsFromState(); renderAll(); showToast('Valore aggiornato.'); }, 'Usa la dichiarazione');
});

function disegnaCartelle() {
  const box = $('cartelle-lista');
  if (!box) return;
  $('cartelle-sezione').classList.toggle('hidden', !DESKTOP);
  const c = appState.sorgenti.cartelle;
  $('cartelle-auto').checked = appState.sorgenti.auto;
  box.innerHTML = c.length ? `<ul class="divide-y divide-slate-100 border border-slate-200 rounded-xl">${c.map((x, i) => `<li class="flex items-center gap-3 px-3 py-2 text-xs">
      <span class="shrink-0 px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">${esc(TIPI_SORGENTE[x.tipo] ? TIPI_SORGENTE[x.tipo].nome : x.tipo)}</span>
      <span class="flex-1 min-w-0 truncate text-slate-700" title="${esc(x.dir)}">${esc(x.dir)}</span>
      <span class="shrink-0 text-slate-400">${x.sotto ? 'con le sottocartelle' : 'solo questa cartella'}</span>
      <button type="button" data-action="cartella-togli" data-i="${i}" class="shrink-0 px-2 py-1 rounded-lg text-rose-600 hover:bg-rose-50 font-semibold">Togli</button></li>`).join('')}</ul>`
    : '<p class="text-xs text-slate-400">Nessuna cartella: si aggiungono da sole quando importi un file.</p>';
  if (!$('cartella-tipo').options.length) $('cartella-tipo').innerHTML = Object.entries(TIPI_SORGENTE).map(([k, v]) => `<option value="${k}">${esc(v.nome)}</option>`).join('');
}
document.addEventListener('change', (e) => { if (e.target.id === 'cartelle-auto') { appState.sorgenti.auto = e.target.checked; saveState(); } });
async function scegliCartellaDocumenti() {
  const dir = await window.gestionale.scegliCartella();
  if (!dir) return;
  showToast(aggiungiCartella($('cartella-tipo').value, dir, true) ? 'Cartella aggiunta: verrà riletta a ogni «Ricalcola».' : 'Questa cartella c\'è già.');
  saveState(); disegnaCartelle();
}

function applicaBackup(testo) {
  let dati;
  try { dati = JSON.parse(testo); } catch (_) { showToast('Il file non è un backup valido.', true); return; }
  if (!dati || !Array.isArray(dati.entrate) || !Array.isArray(dati.acquisti)) { showToast('Il file non contiene entrate e acquisti.', true); return; }
  openConfirmModal('Ripristinare questo backup?',
    `Contiene ${dati.entrate.length} entrate, ${dati.acquisti.length} acquisti e ${(dati.parcelle || []).length} parcelle. Tutti i dati attuali verranno sostituiti.`,
    () => {
      appState = normalizza(dati);
      if (!dati.impostazioni) appState.impostazioni = { ...imp(), configurate: true };
      saveState(); syncControlsFromState(); renderAll();
      showToast('Backup ripristinato.');
    }, 'Ripristina');
}

async function importDataJSON() {
  if (DESKTOP) {
    const r = await window.gestionale.importaBackup();
    if (r && r.ok) applicaBackup(r.contenuto);
    else if (r && r.errore) showToast(r.errore, true);
    return;
  }
  $('restore-input').click();
}
$('restore-input').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = '';
  if (f) applicaBackup(await f.text());
});

// ---------------------------------------------------------------------------
// Impostazioni
// ---------------------------------------------------------------------------
const CAMPI_IMP = [
  ['set-ragione', 'ragione', 't'], ['set-piva', 'piva', 't'], ['set-attivita', 'attivita', 't'], ['set-regime', 'regime', 't'],
  ['set-s1-nome', 's1Nome', 't'], ['set-s1-quota', 's1Quota', 'n'],
  ['set-s2-nome', 's2Nome', 't'], ['set-collab-nome', 'collabNome', 't'],
  ['set-comm-lordo', 'commLordo', 'n'], ['set-comm-imp', 'commImp', 'n'], ['set-comm-sw', 'commSw', 'n'],
  ['set-irpef1', 'irpef1', 'n'], ['set-irpef2', 'irpef2', 'n'], ['set-irpef2-2026', 'irpef2Dal2026', 'n'], ['set-acconti-pct', 'accontiPct', 'n'], ['set-irpef3', 'irpef3', 'n'],
  ['set-add-reg1', 'addReg1', 'n'], ['set-add-reg2', 'addReg2', 'n'], ['set-add-reg3', 'addReg3', 'n'], ['set-add-reg4', 'addReg4', 'n'],
  ['set-add-com', 'addCom', 'n'], ['set-add-com-esenz', 'addComEsenz', 'n'],
  ['set-irap', 'irap', 'n'], ['set-irap-ded', 'irapDed', 'n'],
  ['set-inps-min', 'inpsMin', 'n'], ['set-inps-fisso', 'inpsFisso', 'n'], ['set-inps-aliq', 'inpsAliq', 'n'],
  ['set-inps-fascia', 'inpsFascia', 'n'], ['set-inps-aliq2', 'inpsAliq2', 'n'],
  ['set-inps-mass-vecchi', 'inpsMassVecchi', 'n'], ['set-inps-mass-nuovi', 'inpsMassNuovi', 'n'],
];

function aggiornaQuotaS2Form() {
  const q = Math.min(100, Math.max(0, +$('set-s1-quota').value || 0));
  $('set-s2-quota').textContent = fmtPct(100 - q);
}
$('set-s1-quota').addEventListener('input', aggiornaQuotaS2Form);

function openSettings() {
  for (const [id, k] of CAMPI_IMP) $(id).value = imp()[k] ?? '';
  aggiornaQuotaS2Form();
  disegnaRegole(); disegnaCartelle();
  // al primo avvio non si può chiudere senza salvare: servono i dati veri
  document.querySelectorAll('[data-action="close-settings"]').forEach((b) => b.classList.toggle('hidden', !imp().configurate));
  apri($('settings-modal'));
  $('set-ragione').focus();
}

$('form-settings').addEventListener('submit', (e) => {
  e.preventDefault();
  const nuovo = { ...imp(), configurate: true };
  for (const [id, k, tipo] of CAMPI_IMP) {
    const v = $(id).value;
    nuovo[k] = tipo === 'n' ? (parseFloat(v) || 0) : v.trim();
  }
  nuovo.s1Quota = Math.min(100, Math.max(0, nuovo.s1Quota));
  appState.impostazioni = nuovo;
  saveState(); chiudi($('settings-modal')); renderAll();
  showToast('Impostazioni salvate su questo computer.');
});

// ---------------------------------------------------------------------------
// Navigazione
// ---------------------------------------------------------------------------
const TAB_BASE = 'tab-btn whitespace-nowrap lg:whitespace-normal lg:w-full text-left px-3.5 py-2.5 lg:py-2 text-xs sm:text-sm lg:text-[13px] lg:leading-snug rounded-t-xl lg:rounded-none lg:rounded-l-lg border-b-2 lg:border-b-0 transition ';
// la sezione aperta: gialla; in verticale è una freccia che punta ai riquadri
const TAB_ON = TAB_BASE + 'tab-freccia font-semibold border-amber-400 text-amber-400 bg-slate-800/60 lg:bg-amber-400 lg:text-slate-950';
const TAB_OFF = TAB_BASE + 'font-medium border-transparent text-slate-400 hover:text-slate-200 lg:hover:bg-slate-800/60';
/* la colonna delle sezioni sta sotto l'intestazione quando questa resta fissa in alto */
function misuraIntestazione() {
  const h = document.querySelector('header');
  document.documentElement.style.setProperty('--hdr-h', (getComputedStyle(h).position === 'sticky' ? h.offsetHeight : 0) + 'px');
}
misuraIntestazione();
new ResizeObserver(misuraIntestazione).observe(document.querySelector('header'));
window.addEventListener('resize', misuraIntestazione);

function switchTab(name) {
  document.querySelectorAll('.tab-content').forEach((el) => el.classList.add('hidden'));
  $('tab-' + name).classList.remove('hidden');
  document.querySelectorAll('nav .tab-btn').forEach((b) => {
    b.className = b.dataset.tab === name ? TAB_ON : TAB_OFF;
    // su uno schermo stretto la barra scorre: la sezione aperta deve restare visibile
    if (b.dataset.tab === name) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
  try { sessionStorage.setItem('tab', name); } catch (_) {}
  window.scrollTo({ top: 0 });
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-tab]');
  if (t) { switchTab(t.dataset.tab); return; }
  const a = e.target.closest('[data-action]');
  if (!a) return;
  if (a.dataset.action === 'desc-salva') { salvaDescrizione($('desc-testo').value); return; }
  if (a.dataset.action === 'desc-annulla') { chiudi($('desc-modal')); return; }
  if (a.dataset.action === 'desc-ripristina') { salvaDescrizione(null); return; }
  const id = +a.dataset.id;
  switch (a.dataset.action) {
    case 'demo': askResetToDemo(); break;
    case 'clear': askClearAll(); break;
    case 'export': exportDataJSON(); break;
    case 'log': apriLog(); break;
    case 'log-chiudi': chiudi($('log-modal')); break;
    case 'log-svuota': logVoci = []; salvaLog(); disegnaLog(); break;
    case 'log-copia': navigator.clipboard.writeText(testoLog()).then(() => showToast('Log copiato: puoi incollarlo dove vuoi.'), () => showToast('Copia non riuscita.', true)); break;
    case 'import': importDataJSON(); break;
    case 'open-settings': openSettings(); break;
    case 'close-settings': chiudi($('settings-modal')); break;
    case 'del-entrata': deleteEntrata(id); break;
    case 'del-acquisto': deleteAcquisto(id); break;
    case 'del-parcella': deleteParcella(id); break;
    case 'export-csv': exportCsvAnno(); break;
    case 'import-xml': scegliFileXml(a.dataset.contesto); break;
    case 'close-import': chiudi($('import-modal')); importazione = null; break;
    case 'conferma-import': confermaImport(); break;
    case 'vedi-xml': chiudiMenuVoce(); vediFatturaXml(a.dataset.voce); break;
    case 'xml-grezzo': mostraXmlGrezzo(); break;
    case 'close-xml': chiudi($('xml-modal')); xmlAperto = null; break;
    case 'apri-allegato-xml': apriAllegatoFattura(+a.dataset.i); break;
    case 'import-pdf-corr': $('pdf-input').click(); break;
    case 'import-pdf-polizze': $('po-pdf-input').click(); break;
    case 'import-carta': $('carta-input').click(); break;
    case 'close-carta': chiudiEstrattoCarta(); break;
    case 'conferma-carta': confermaEstrattoCarta(); break;
    case 'import-scalare': $('scalare-input').click(); break;
    case 'import-banca': $('banca-input').click(); break;
    case 'banca-registra': {
      const n = registraSpeseBanca(a.dataset.k ? [a.dataset.k] : null);
      showToast(n ? (n === 1 ? 'Spesa registrata.' : `Registrate ${n} spese.`) + ' Le trovi nei tab Abbonamenti/Acquisti/Spese ed Estratto Conto Scalare.' : 'Niente da registrare.');
      break;
    }
    case 'ricalcola': ricalcolaTutto(); break;
    case 'cartella-aggiungi': scegliCartellaDocumenti(); break;
    case 'cartella-togli': appState.sorgenti.cartelle.splice(+a.dataset.i, 1); saveState(); disegnaCartelle(); break;
    case 'banca-spiega': {
      const id = a.dataset.id, campo = document.querySelector(`[data-spiega-testo="${id}"]`);
      appState.banca.spiegati = { ...(appState.banca.spiegati || {}), [id]: (campo && campo.value.trim()) || 'Controllata: non è una spesa da registrare.' };
      saveState(); renderAll(); showToast('Uscita segnata come spiegata.'); break;
    }
    case 'banca-riapri': {
      const sp = { ...(appState.banca.spiegati || {}) }; delete sp[a.dataset.id];
      appState.banca.spiegati = sp; saveState(); renderAll(); showToast('Uscita rimessa tra quelle da controllare.'); break;
    }
    case 'banca-togli-doc': togliDocumentoBanca(a.dataset.k); showToast('File tolto: i movimenti che c\'erano solo lì sono stati tolti.'); break;
    case 'close-scalare': chiudiPdfScalare(); break;
    case 'conferma-scalare': confermaPdfScalare(); break;
    case 'close-popdf': chiudiPdfPolizze(); break;
    case 'conferma-popdf': confermaPdfPolizze(); break;
    case 'close-pdfc': chiudi($('pdfc-modal')); caricamentoPdf = null; break;
    case 'conferma-pdfc': confermaPdfCorrispettivi(); break;
    case 'apri-allegato': apriAllegato(a.dataset.rel); break;
    case 'menu-sposta': chiudiMenuVoce(); chiediSpostamento(a.dataset.voce, a.dataset.dest); break;
    case 'menu-elimina': chiudiMenuVoce(); eliminaVoce(a.dataset.voce); break;
    case 'close-sposta': chiudi($('sposta-modal')); spostamento = null; break;
    case 'conferma-sposta': confermaSpostamento(); break;
    case 'del-regola': eliminaRegola(+a.dataset.indice); break;
    case 'cerca-anno': cambiaAnnoRicerca(+a.dataset.anno); break;
  }
});

// ---------------------------------------------------------------------------
// Calcoli
// ---------------------------------------------------------------------------
function calcEntrataBreakdown(item) {
  const tot = parseFloat(item.totale) || 0;
  /* le fatture importate dall'XML portano imponibile e IVA veri: valgono anche
     con più aliquote (10%, 4%…) dove lo scorporo al 22% sbaglierebbe */
  if (item.imponibile != null && item.iva != null) return { imponibile: +item.imponibile, iva: +item.iva, totale: tot };
  if (item.regime === 'IT_22') {
    const imponibile = cent(tot / 1.22);
    return { imponibile, iva: cent(tot - imponibile), totale: tot };
  }
  return { imponibile: tot, iva: 0, totale: tot };   // art. 8 / art. 41: non imponibile
}

function calcAcquistoBreakdown(item) {
  const im = parseFloat(item.imponibile) || 0;
  const ivaDoc = parseFloat(item.iva) || 0;
  const rule = CATEGORIE_SPESA[item.categoria] || CATEGORIE_SPESA.merce_100_100;
  let ivaDebitoRC = 0, ivaDetraibile = 0, ivaIndetraibile = 0, notaEstero = '';

  if (item.provenienza === 'UE_MERCE' || item.provenienza === 'CH_SERVIZI') {
    const ivaRC = cent(im * 0.22);                  // reverse charge: IVA calcolata sull'imponibile
    ivaDebitoRC = ivaRC;
    ivaDetraibile = cent(ivaRC * rule.ivaDetPct);
    ivaIndetraibile = cent(ivaRC - ivaDetraibile);
    notaEstero = item.provenienza === 'UE_MERCE' ? 'Reverse charge UE (TD18 entro il 15 del mese successivo)' : 'Reverse charge servizi esteri (TD17)';
  } else {
    ivaDetraibile = cent(ivaDoc * rule.ivaDetPct);
    ivaIndetraibile = cent(ivaDoc - ivaDetraibile);
    if (item.provenienza === 'CH_BOLLA') notaEstero = 'Importazione dalla Svizzera (bolla doganale)';
  }
  // l'IVA indetraibile diventa parte del costo
  const costoDeducibile = cent((im + ivaIndetraibile) * rule.costoDedPct);
  return { imponibile: im, ivaDocumento: ivaDoc, ivaDebitoRC, ivaDetraibile, ivaIndetraibile, costoDeducibile, rule, notaEstero };
}

/* L'autofattura TD17/TD18 va mandata allo SDI entro il 15 del mese dopo
   il ricevimento della fattura estera: qui si conta dalla data del documento. */
/* Data da cui vale la detrazione IVA: quella di ricezione (SDI) se è dopo la data
   della fattura, altrimenti la data della fattura. */
function dataIva(item) {
  return item.ricezione && item.ricezione > item.data ? item.ricezione : item.data;
}
function notaRicezione(item) {
  if (annoDi(dataIva(item)) === annoDi(item.data)) return '';
  const quando = item.ricezioneSoloAnno ? `nel ${annoDi(item.ricezione)} (non è nell'elenco ${annoDi(item.data)} dell'Agenzia)` : `il ${fmtData(item.ricezione)}`;
  return `<div class="mt-1 text-[11px] text-amber-700">Ricevuta ${quando}: l'IVA si detrae nel ${annoDi(item.ricezione)}, il costo resta nel ${annoDi(item.data)}.</div>`;
}

function termineAutofattura(item) {
  if (item.provenienza !== 'UE_MERCE' && item.provenienza !== 'CH_SERVIZI') return '';
  const [a, m] = String(item.data).split('-').map(Number);
  if (!a || !m) return '';
  const t = new Date(a, m, 15);                       // m è 1-based: new Date(a, m) è già il mese dopo
  const iso = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-15`;
  return ` <span class="inline-block mt-1 px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold" title="Se hai ricevuto la fattura estera più tardi, conta la data di ricevimento">Autofattura allo SDI entro il ${fmtData(iso)}</span>`;
}

/* IRPEF lorda a scaglioni sull'imponibile (reddito meno contributi INPS) */
function irpefLorda(imponibile) {
  if (imponibile <= 0) return 0;
  const a1 = imp().irpef1 / 100, a2 = (appState.anno >= 2026 ? imp().irpef2Dal2026 : imp().irpef2) / 100, a3 = imp().irpef3 / 100;
  let irpef;
  // fino al 2023 gli scaglioni erano quattro (23% fino a 15.000, 25% fino a 28.000, poi 35% e 43%)
  if (appState.anno <= 2023) return cent(Math.min(imponibile, 15000) * 0.23 + Math.max(0, Math.min(imponibile, 28000) - 15000) * 0.25
    + Math.max(0, Math.min(imponibile, 50000) - 28000) * 0.35 + Math.max(0, imponibile - 50000) * 0.43);
  if (imponibile <= 28000) irpef = imponibile * a1;
  else if (imponibile <= 50000) irpef = 28000 * a1 + (imponibile - 28000) * a2;
  else irpef = 28000 * a1 + 22000 * a2 + (imponibile - 50000) * a3;
  return cent(irpef);
}
/* Detrazione per redditi d'impresa (art. 13, comma 5 TUIR): per legge si
   calcola sul reddito COMPLESSIVO, cioè prima di togliere i contributi INPS. */
function detrazioneImpresa(redditoComplessivo) {
  // spetta solo alle imprese in contabilità semplificata (art. 13, comma 5, TUIR richiama l'art. 66):
  // in contabilità ordinaria la quota del socio non dà questa detrazione
  if (imp().regime === 'ordinaria') return 0;
  const r = Math.max(0, redditoComplessivo);
  if (r <= 5500) return 1265;
  if (r <= 28000) return cent(500 + 765 * ((28000 - r) / 22500));
  if (r <= 50000) return cent(500 * ((50000 - r) / 22000));
  return 0;
}
function calcolaIrpefScaglioni(imponibile, redditoComplessivo = imponibile) {
  if (imponibile <= 0) return 0;
  return cent(Math.max(0, irpefLorda(imponibile) - detrazioneImpresa(redditoComplessivo)));
}

/* INPS artigiani e commercianti sulla quota di reddito del socio:
   - contributo fisso sul minimale, dovuto anche in perdita;
   - sul reddito oltre il minimale, aliquota piena fino alla prima fascia e
     un punto in più oltre;
   - niente oltre il massimale, che è più basso per chi ha contributi
     versati prima del 1° gennaio 1996. */
/* Addizionali IRPEF sul reddito imponibile (dopo i contributi INPS):
   regionale a scaglioni come l'IRPEF, comunale con un'aliquota sola su tutto
   il reddito, niente se il reddito non supera la soglia di esenzione. */
function calcolaAddizionali(imponibile) {
  const s = imp();
  const r = Math.max(0, imponibile);
  const scaglioni = [[15000, s.addReg1], [28000, s.addReg2], [50000, s.addReg3], [Infinity, s.addReg4]];
  let regionale = 0, da = 0;
  for (const [a, pct] of scaglioni) {
    if (r > da) regionale += (Math.min(r, a) - da) * ((+pct || 0) / 100);
    da = a;
  }
  const esente = r <= (+s.addComEsenz || 0);
  const comunale = esente ? 0 : r * ((+s.addCom || 0) / 100);
  regionale = cent(regionale);
  return { regionale, comunale: cent(comunale), esente, totale: cent(regionale + cent(comunale)) };
}

/* INPS commercianti anno per anno: contributo fisso annuo (con il contributo
   maternità) e reddito minimale, ricavati dalle rate CF realmente pagate e
   dal quadro RR delle dichiarazioni; fascia = reddito oltre il quale
   l'aliquota sale di un punto. Gli anni che non sono qui (o i valori che
   mancano) usano le Impostazioni. */
const INPS_ANNI = {
  2023: { fisso: 4292.42, min: 17504, fascia: 52190, massV: 86983, massN: 113520 },   // circolare INPS n. 19 del 10/2/2023
  2024: { fisso: 4515.43, min: 18415, fascia: 55008, massV: 91680, massN: 119650 },
  2025: { fisso: 4549.70, min: 18555, fascia: 55448, massV: 92413, massN: 120607 },
  2026: { fisso: 4611.64, min: 18808, fascia: 56224, massV: 93707, massN: 122295 },   // fascia 2026 dalla circolare INPS n. 14 del 9/2/2026 (letta su ecnews.it, non sul testo INPS)
};
/* Le rate del contributo fisso come le chiede l'INPS: le prime tre uguali,
   arrotondate ai 5 centesimi, e nell'ultima quello che manca al totale
   (ricavato dagli F24 pagati: 2025 = 3 × 1.137,45 + 1.137,35; 2026 = 1.152,90 a rata). */
function rateInps(totale) {
  const r = Math.round(Math.round(totale * 100) / 4 / 5) * 5 / 100;
  return [r, r, r, cent(totale - 3 * r)];
}
function inpsAnno(anno = appState.anno) {
  /* un anno dopo l'ultimo in tabella (gli acconti dell'anno dopo) usa gli ultimi valori
     ufficiali, a meno che nelle Impostazioni ci sia già un minimale più alto */
  const s = imp(), ultimo = Math.max(...Object.keys(INPS_ANNI).map(Number));
  const t = INPS_ANNI[anno] || (anno > ultimo && !(+s.inpsMin > INPS_ANNI[ultimo].min) ? INPS_ANNI[ultimo] : null);
  const fascia = +(t && t.fascia) || +s.inpsFascia || Infinity;
  // massimale: con contributi prima del 1996 (massV) o solo dal 1996 (massN)
  const massV = +(t && t.massV) || +s.inpsMassVecchi || Infinity, massN = +(t && t.massN) || +s.inpsMassNuovi || Infinity;
  return t ? { fisso: t.fisso, min: t.min, fascia, massV, massN, ufficiale: true } : { fisso: +s.inpsFisso || 0, min: +s.inpsMin || 0, fascia, massV, massN, ufficiale: false };
}

/* anno: quello dei valori INPS da usare (gli acconti dell'anno dopo si
   calcolano sul reddito di quest'anno ma con minimale e fascia dell'anno dopo) */
function calcolaInpsCommercianti(redditoQuota, attivo, ante96 = false, anno = appState.anno) {
  const s = imp();
  const { fisso, min, fascia: f, massV, massN } = inpsAnno(anno);
  const massimale = ante96 ? massV : massN;
  if (!attivo) return { fisso: 0, fascia1: 0, fascia2: 0, eccedenza: 0, totale: 0, massimale, oltreMassimale: false };
  const fascia = Math.max(min, f);
  const base = Math.min(Math.max(0, redditoQuota), massimale);
  const fascia1 = Math.max(0, Math.min(base, fascia) - min) * ((+s.inpsAliq || 0) / 100);
  const fascia2 = Math.max(0, base - fascia) * ((+s.inpsAliq2 || +s.inpsAliq || 0) / 100);
  const eccedenza = cent(cent(fascia1) + cent(fascia2));
  return { fisso, fascia1: cent(fascia1), fascia2: cent(fascia2), eccedenza, totale: cent(fisso + eccedenza), massimale, oltreMassimale: redditoQuota > massimale };
}
const inailAnno = () => appState.inail[appState.anno] || { s1: 0, s2: 0 };

/* Detrazioni personali e acconti già versati, anno per anno. Le altre
   detrazioni IRPEF (familiari, spese, ecc.) cambiano poco: se nell'anno
   mancano si usano quelle dell'ultimo anno in cui ci sono. */
const fiscaleAnno = (anno = appState.anno) => appState.fiscale[anno] || {};
const accontiVersati = (k) => fiscaleAnno()[k] || {};
function detrazioniSocio(k) {
  for (let a = appState.anno; a >= appState.anno - 10; a--) {
    const v = appState.fiscale[a]?.[k]?.detr;
    if (v != null && v !== '') return { importo: +v || 0, anno: a };
  }
  return { importo: 0, anno: null };
}

// ---------------------------------------------------------------------------
// Anteprime e inserimento: un modulo per tab
// ---------------------------------------------------------------------------
/* Fatture emesse e corrispettivi finiscono nello stesso elenco delle entrate
   (cambia il «tipo»); fornitori e spese in quello degli acquisti (cambia la
   «sezione»). Così LIPE, utile e imposte restano calcolati come prima. */
const MODULI_ENTRATA = {
  fe: { form: 'form-fatture', tipo: 'Fattura', msg: 'Fattura emessa registrata.' },
  nc: { form: 'form-notecredito', tipo: 'Fattura', nc: true, msg: 'Nota di credito registrata: riduce ricavi e IVA a debito.' },
  co: { form: 'form-corrispettivi', tipo: 'Corrispettivi', msg: 'Corrispettivi registrati.' },
};
const MODULI_SPESA = {
  fo: { form: 'form-fornitori', sezione: 'fornitori', msg: 'Fattura del fornitore registrata.' },
  es: { form: 'form-estero', sezione: 'estero', msg: 'Acquisto dall\'estero registrato.' },
  acq: { form: 'form-acquisti', sezione: 'spese', msg: 'Spesa registrata con le regole fiscali applicate.' },
};
const regimeEntrata = (p) => (p === 'co' ? 'IT_22' : $(`${p}-regime`).value);

function updateEntrataPreview(p) {
  const b = calcEntrataBreakdown({ totale: $(`${p}-totale`).value, regime: regimeEntrata(p) });
  $(`${p}-preview`).innerHTML = MODULI_ENTRATA[p].nc
    ? `Anteprima: ricavi imponibili in meno <strong>${fmtEuro(b.imponibile)}</strong> · IVA a debito in meno <strong>${fmtEuro(b.iva)}</strong>`
    : `Anteprima scorporo: imponibile <strong>${fmtEuro(b.imponibile)}</strong> + IVA a debito <strong>${fmtEuro(b.iva)}</strong>`;
}

function updateAcquistoPreview(p) {
  const prov = $(`${p}-provenienza`).value;
  const ivaInput = $(`${p}-iva`);
  if (prov === 'UE_MERCE' || prov === 'CH_SERVIZI') {
    ivaInput.value = '0.00'; ivaInput.disabled = true; ivaInput.classList.add('bg-slate-100');
    $(`lbl-${p}-iva`).textContent = 'IVA in fattura (0 € - reverse charge)';
  } else {
    ivaInput.disabled = false; ivaInput.classList.remove('bg-slate-100');
    $(`lbl-${p}-iva`).textContent = prov === 'CH_BOLLA' ? 'IVA pagata in bolla doganale (€)' : 'IVA in fattura (€)';
  }
  const b = calcAcquistoBreakdown({ imponibile: $(`${p}-imponibile`).value, iva: ivaInput.value, provenienza: prov, categoria: $(`${p}-categoria`).value });
  let html = `Regola applicata: <strong>${b.rule.badge}</strong> → IVA detraibile: <strong class="text-emerald-700">${fmtEuro(b.ivaDetraibile)}</strong> | Costo deducibile: <strong class="text-slate-900">${fmtEuro(b.costoDeducibile)}</strong>`;
  if (b.ivaIndetraibile > 0) html += ` <span class="text-amber-700">(include ${fmtEuro(b.ivaIndetraibile)} di IVA indetraibile portata a costo)</span>`;
  if (b.notaEstero) html += `<br><span class="text-indigo-700 font-semibold">Adempimento estero: ${b.notaEstero}</span>`;
  $(`${p}-preview`).innerHTML = html;
}

const OPZIONI_CATEGORIA = Object.entries(CATEGORIE_SPESA).filter(([k]) => !k.startsWith('polizza_') && !k.startsWith('carta_'))
  .map(([k, r]) => `<option value="${k}">${esc(r.label)} (${esc(r.badge)})</option>`).join('');
for (const p of Object.keys(MODULI_SPESA)) $(`${p}-categoria`).innerHTML = OPZIONI_CATEGORIA;

function dataDefault() {
  // proponendo una data, si resta nell'anno che si sta guardando
  const t = oggi();
  return annoDi(t) === appState.anno ? t : `${appState.anno}-01-01`;
}
const CAMPI_DATA = ['fe-data', 'nc-data', 'co-data', 'fo-data', 'es-data', 'acq-data', 'po-data', 'sc-data', 'ca-data', 'pa-data'];

function confermaRegistrazione(data, msg, focus) {
  if (annoDi(data) === appState.anno) showToast(msg);
  else showToast(`Registrato nel ${annoDi(data)}: cambia anno in alto per vederlo.`);
  $(focus).focus();
}

for (const [p, m] of Object.entries(MODULI_ENTRATA)) {
  $(`${p}-totale`).addEventListener('input', () => updateEntrataPreview(p));
  if (p !== 'co') $(`${p}-regime`).addEventListener('change', () => updateEntrataPreview(p));
  $(m.form).addEventListener('submit', function (e) {
    e.preventDefault();
    const nuovo = {
      id: Date.now(), data: $(`${p}-data`).value, tipo: m.tipo,
      desc: $(`${p}-desc`).value.trim(), regime: regimeEntrata(p),
      // la nota di credito si scrive in positivo e si salva in negativo: storna ricavi e IVA
      totale: (m.nc ? -1 : 1) * Math.abs(parseFloat($(`${p}-totale`).value) || 0),
      ...(m.nc ? { nc: true } : {}),
    };
    appState.entrate.push(nuovo);
    appState.entrate.sort((a, b) => a.data.localeCompare(b.data));
    saveState(); this.reset();
    $(`${p}-data`).value = nuovo.data;       // spesso si registrano più voci dello stesso giorno
    updateEntrataPreview(p); renderAll();
    confermaRegistrazione(nuovo.data, m.msg, `${p}-desc`);
  });
}

for (const [p, m] of Object.entries(MODULI_SPESA)) {
  for (const c of ['imponibile', 'iva', 'provenienza', 'categoria']) {
    $(`${p}-${c}`).addEventListener('input', () => updateAcquistoPreview(p));
    $(`${p}-${c}`).addEventListener('change', () => updateAcquistoPreview(p));
  }
  $(m.form).addEventListener('submit', function (e) {
    e.preventDefault();
    const nuovo = {
      id: Date.now(), data: $(`${p}-data`).value, desc: $(`${p}-desc`).value.trim(),
      provenienza: $(`${p}-provenienza`).value, categoria: $(`${p}-categoria`).value,
      imponibile: parseFloat($(`${p}-imponibile`).value) || 0, iva: parseFloat($(`${p}-iva`).value) || 0,
      sezione: m.sezione,
    };
    const categoria = nuovo.categoria;
    appState.acquisti.push(nuovo);
    appState.acquisti.sort((a, b) => a.data.localeCompare(b.data));
    saveState(); this.reset();
    $(`${p}-data`).value = nuovo.data;
    $(`${p}-categoria`).value = categoria;   // la stessa categoria è la più probabile anche per la prossima
    updateAcquistoPreview(p); renderAll();
    confermaRegistrazione(nuovo.data, m.msg, `${p}-desc`);
  });
}

// ---------------------------------------------------------------------------
// Commercialista: parcelle e ritenuta d'acconto
// ---------------------------------------------------------------------------
/* Fattura di un professionista in regime ordinario:
     onorario + cassa previdenza (4%) = imponibile IVA; IVA 22% su quello;
     spese esenti (art. 15) si aggiungono senza IVA.
   La ritenuta del 20% si calcola sul solo onorario (la cassa ne è esclusa):
   la SNC la trattiene e la versa con F24 codice 1040 entro il 16 del mese
   successivo al PAGAMENTO. Un forfettario non applica né IVA né ritenuta,
   ma mette il bollo da 2 € sopra 77,47 €. */
function calcParcella(p) {
  const onorario = parseFloat(p.onorario) || 0;
  const cassa = cent(onorario * ((parseFloat(p.cassaPct) || 0) / 100));
  const esenti = parseFloat(p.esenti) || 0;
  const forf = p.regime === 'forfettario';
  const imponibileIva = cent(onorario + cassa);
  const iva = forf ? 0 : cent(imponibileIva * 0.22);
  const bollo = forf && imponibileIva + esenti > 77.47 ? 2 : 0;
  const totale = cent(imponibileIva + iva + esenti + bollo);
  const ritenuta = forf ? 0 : cent(onorario * 0.20);
  return { onorario, cassa, esenti, imponibileIva, iva, bollo, totale, ritenuta, netto: cent(totale - ritenuta), costoDeducibile: cent(imponibileIva + esenti + bollo) };
}

/** 16 del mese dopo il pagamento, spostato al lunedì se cade nel weekend */
function scadenzaRitenuta(isoPagamento) {
  if (!isoPagamento) return null;
  const [y, m] = isoPagamento.split('-').map(Number);
  const d = new Date(y, m, 16);                       // m è già «il mese dopo» (0-based)
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
  return d;
}
const fmtGiorno = (d) => d.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });

function leggiParcellaForm() {
  return {
    regime: $('pa-regime').value, onorario: $('pa-onorario').value,
    cassaPct: $('pa-cassa').value, esenti: $('pa-esenti').value, pagamento: $('pa-pagamento').value,
  };
}

function updateParcellaPreview() {
  const p = leggiParcellaForm();
  const b = calcParcella(p);
  const forf = p.regime === 'forfettario';
  let html = `Totale fattura <strong>${fmtEuro(b.totale)}</strong> (onorario ${fmtEuro(b.onorario)} + cassa ${fmtEuro(b.cassa)}${forf ? '' : ` + IVA ${fmtEuro(b.iva)}`}${b.esenti ? ` + esenti ${fmtEuro(b.esenti)}` : ''}${b.bollo ? ' + bollo 2,00 €' : ''})`;
  if (!forf) {
    html += `<br>Paghi al commercialista <strong class="text-slate-900">${fmtEuro(b.netto)}</strong> e versi tu la ritenuta di <strong class="text-rose-600">${fmtEuro(b.ritenuta)}</strong> con F24 codice 1040`;
    const sc = scadenzaRitenuta(p.pagamento);
    html += sc ? ` entro <strong>${fmtGiorno(sc)}</strong>.` : ' entro il 16 del mese dopo il pagamento.';
  } else {
    html += '<br>Regime forfettario: nessuna ritenuta da versare, paghi il totale.';
  }
  $('pa-preview').innerHTML = html;
}
['pa-regime', 'pa-onorario', 'pa-cassa', 'pa-esenti', 'pa-pagamento'].forEach((id) => {
  $(id).addEventListener('input', updateParcellaPreview);
  $(id).addEventListener('change', updateParcellaPreview);
});

$('form-parcella').addEventListener('submit', function (e) {
  e.preventDefault();
  const nuovo = {
    id: Date.now(), data: $('pa-data').value, desc: $('pa-desc').value.trim(), ...leggiParcellaForm(),
    ritenutaVersata: false,
  };
  for (const k of ['onorario', 'cassaPct', 'esenti']) nuovo[k] = parseFloat(nuovo[k]) || 0;
  const regime = nuovo.regime;
  appState.parcelle.push(nuovo);
  appState.parcelle.sort((a, b) => a.data.localeCompare(b.data));
  saveState(); this.reset();
  $('pa-data').value = nuovo.data; $('pa-regime').value = regime;
  updateParcellaPreview(); renderAll();
  confermaRegistrazione(nuovo.data, 'Parcella registrata.', 'pa-desc');
});

// pagamento e versamento della ritenuta si segnano direttamente nella tabella
document.addEventListener('change', (e) => {
  const el = e.target;
  const id = +el.dataset.id;
  const p = appState.parcelle.find((x) => x.id === id);
  if (!p) return;
  if (el.dataset.campo === 'pagamento') p.pagamento = el.value;
  else if (el.dataset.campo === 'versata') p.ritenutaVersata = el.checked;
  else return;
  saveState(); renderAll();
});

// ---------------------------------------------------------------------------
// Cancellazione
// ---------------------------------------------------------------------------
function deleteEntrata(id) {
  const x = appState.entrate.find((v) => v.id === id);
  if (!x) return;
  const cosa = x.tipo === 'Fattura' ? 'questa fattura' : 'questi corrispettivi';
  openConfirmModal(`Eliminare ${cosa}?`, `${fmtData(x.data)} — ${x.desc} (${fmtEuro(x.totale)})`, () => {
    appState.entrate = appState.entrate.filter((v) => v.id !== id);
    saveState(); renderAll(); showToast('Voce eliminata.');
  }, 'Elimina');
}

function deleteAcquisto(id) {
  const x = appState.acquisti.find((v) => v.id === id);
  if (!x) return;
  openConfirmModal(x.sezione === 'fornitori' ? 'Eliminare questa fattura del fornitore?' : x.sezione === 'estero' ? 'Eliminare questo acquisto dall\'estero?' : x.sezione === 'polizze' ? 'Eliminare questa polizza?' : 'Eliminare questa spesa?',
    `${fmtData(x.data)} — ${x.desc} (${fmtEuro(x.imponibile)} + IVA)`, () => {
      appState.acquisti = appState.acquisti.filter((v) => v.id !== id);
      saveState(); renderAll(); showToast('Voce eliminata.');
    }, 'Elimina');
}

function deleteParcella(id) {
  const x = appState.parcelle.find((v) => v.id === id);
  if (!x) return;
  openConfirmModal('Eliminare questa parcella?', `${fmtData(x.data)} — ${x.desc} (${fmtEuro(calcParcella(x).totale)})`, () => {
    appState.parcelle = appState.parcelle.filter((v) => v.id !== id);
    saveState(); renderAll(); showToast('Parcella eliminata.');
  }, 'Elimina');
}

// ---------------------------------------------------------------------------
// Riepilogo dell'anno per il commercialista (CSV che Excel apre da solo)
// ---------------------------------------------------------------------------
const NOMI_SEZIONE = { fornitori: 'Fatture fornitori', estero: 'Autofatture/fatture estere', spese: 'Abbonamenti/acquisti/spese', polizze: 'Polizze/assicurazioni', scalare: 'Estratto conto scalare', carta: 'Carta business' };

async function exportCsvAnno() {
  const anno = appState.anno;
  const num = (n) => (Math.round((n || 0) * 100) / 100).toFixed(2).replace('.', ',');
  const cella = (v) => { const s = String(v ?? ''); return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const REG = { ESENTE: 'Esente / non imponibile', IT_4: 'Italia IVA 4%', IT_10: 'Italia IVA 10%', IT_22: 'Italia IVA 22%', CH_ART8: 'Non imponibile art. 8', UE_ART41: 'Non imponibile art. 41' };
  const PROV = { IT: 'Italia', UE_MERCE: 'UE reverse charge TD18', CH_BOLLA: 'Extra-UE bolla doganale', CH_SERVIZI: 'Servizi esteri reverse charge TD17' };
  const righe = [['Sezione', 'Data', 'Trimestre', 'Descrizione', 'Regime / provenienza', 'Categoria', 'Imponibile', 'IVA documento', 'IVA a debito', 'IVA detraibile', 'Costo deducibile', 'Totale', 'Ritenuta', 'Note']];
  const delAnno = (x) => annoDi(x.data) === anno;

  for (const x of appState.entrate.filter(delAnno)) {
    const b = calcEntrataBreakdown(x);
    righe.push([x.tipo === 'Fattura' ? 'Fatture emesse' : 'Corrispettivi', fmtData(x.data), 'Q' + getTrimestre(x.data), x.desc, REG[x.regime] || x.regime, '', num(b.imponibile), num(b.iva), num(b.iva), '', '', num(b.totale), '', '']);
  }
  for (const x of appState.acquisti.filter(delAnno)) {
    const b = calcAcquistoBreakdown(x);
    righe.push([NOMI_SEZIONE[x.sezione] || 'Abbonamenti/acquisti/spese', fmtData(x.data), 'Q' + getTrimestre(x.data), x.desc, PROV[x.provenienza] || x.provenienza, b.rule.label, num(b.imponibile), num(b.ivaDocumento), num(b.ivaDebitoRC), num(b.ivaDetraibile), num(b.costoDeducibile), num(b.imponibile + b.ivaDocumento), '', x.sezione === 'polizze' ? notaPolizza(x) : x.sezione === 'carta' ? 'Pagata con la carta, senza fattura' : b.notaEstero]);
  }
  for (const x of appState.parcelle.filter(delAnno)) {
    const b = calcParcella(x);
    const sc = scadenzaRitenuta(x.pagamento);
    const nota = b.ritenuta ? (x.ritenutaVersata ? 'Ritenuta versata' : sc ? 'Ritenuta da versare entro ' + sc.toLocaleDateString('it-IT') : 'Parcella non ancora pagata') : 'Forfettario';
    righe.push(['Commercialista', fmtData(x.data), 'Q' + getTrimestre(x.data), x.desc, x.regime === 'forfettario' ? 'Professionista forfettario' : 'Professionista ordinario', 'Consulenza', num(b.imponibileIva), num(b.iva), '', num(b.iva), num(b.costoDeducibile), num(b.totale), num(b.ritenuta), nota]);
  }
  if (righe.length === 1) { showToast(`Nessun movimento nel ${anno} da esportare.`, true); return; }

  // BOM + punto e virgola: Excel in italiano lo apre con le colonne giuste
  const csv = '﻿' + righe.map((r) => r.map(cella).join(';')).join('\r\n');
  const nome = `riepilogo-contabile-${anno}.csv`;
  if (DESKTOP) {
    const r = await window.gestionale.esportaFile(nome, csv, 'csv');
    if (r && r.ok) showToast('Riepilogo salvato: ' + r.percorso);
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  showToast('Riepilogo scaricato.');
}

// ---------------------------------------------------------------------------
// Importazione delle fatture elettroniche (XML, P7M, ZIP)
// ---------------------------------------------------------------------------
/* Ogni fattura letta propone una destinazione; nell'anteprima la si può
   cambiare prima di registrare. Il criterio:
   - con la Partita IVA della società nelle impostazioni: se la società è il
     cedente è una fattura emessa, se è il cessionario è ricevuta, altrimenti
     non la riguarda;
   - senza Partita IVA: decide il tab da cui si è partiti.
   Le ricevute con ritenuta d'acconto sono parcelle di professionisti; le
   autofatture TD17/TD18/TD19 sono acquisti dall'estero in reverse charge;
   bollette, telefonia, carburante e simili vanno tra le spese. */
let importazione = null;

const DESTINAZIONI = {
  fatture: 'Fatture emesse',
  fornitori: 'Fatture fornitori',
  estero: 'Autofatture/fatture estere',
  spese: 'Abbonamenti/acquisti/spese',
  polizze: 'Polizze/assicurazioni',
  commercialista: 'Commercialista',
  salta: 'Non importare',
};
const pulisciPiva = (s) => String(s || '').toUpperCase().replace(/^IT/, '').replace(/[^0-9A-Z]/g, '');
const chiaveFattura = (f) => `${pulisciPiva(f.cedente.piva || f.cedente.cf)}|${String(f.numero).trim().toUpperCase()}|${f.data}`;
const NOTE_CREDITO = new Set(['TD04', 'TD08']);
// nelle autofatture e integrazioni il totale comprende l'IVA integrata, che al fornitore non si paga
const AUTOFATTURE = new Set(['TD16', 'TD17', 'TD18', 'TD19', 'TD20', 'TD21', 'TD22', 'TD23', 'TD27', 'TD28']);
const totalePagato = (tipoDoc, totale) => (AUTOFATTURE.has(tipoDoc) ? null : totale);
const TIPI_DOC = {
  TD01: 'Fattura', TD02: 'Acconto', TD03: 'Acconto/parcella', TD04: 'Nota di credito', TD05: 'Nota di debito',
  TD06: 'Parcella', TD16: 'Integrazione RC interno', TD17: 'Autofattura servizi estero', TD18: 'Autofattura beni UE',
  TD19: 'Autofattura beni art. 17', TD20: 'Autofattura regolarizzazione', TD24: 'Fattura differita', TD25: 'Fattura differita', TD26: 'Cessione beni ammortizzabili',
};

/* Indovina la categoria di una spesa dal fornitore e dalle righe della fattura */
function categoriaDa(f) {
  const t = `${f.cedente.nome} ${f.descrizioni.join(' ')}`.toLowerCase();
  const nature = f.riepiloghi.map((r) => r.natura).filter(Boolean);
  if (/\b(tim|vodafone|wind|windtre|iliad|very mobile|ho\.? mobile|kena|poste ?mobile)\b|telefon|cellular|\bsim\b|mobile/.test(t)) return 'tel_mob_50_80';
  if (/fastweb|fibra|adsl|internet|linea fissa|telefonia fissa|eolo|tiscali/.test(t)) return 'tel_fisso_100_80';
  if (/ristor|trattori|pizzeri|osteri|\bbar\b|hotel|albergo|coperto|pizza/.test(t)) return 'trasferta_0_75';
  if (/caff[eè]|capsul|acqua minerale|nespresso|lavazza/.test(t)) return 'caffe_0_75';
  if (/gasolio|benzina|carburant|diesel|\beni\b|\bq8\b|\bip\b|tamoil|esso|autostrad|telepass/.test(t)) return 'furgone_100_100';
  if (/assicura|polizza|\bbanca\b|bancari|commission|interess/.test(t) || (nature.length && nature.every((n) => n.startsWith('N4')))) return 'esente_0_100';
  return 'merce_100_100';
}
const sembraPolizza = (f) => /assicura|insurance|polizz|\bpremi[oa]? (di )?(assicura|polizz)|\b(generali|allianz|unipol(sai)?|axa|zurich|reale mutua|cattolica|groupama|helvetia|itas|vittoria assicurazioni|sara assicurazioni|genialloyd|quixa|verti|prima assicurazioni|poste assicura|net insurance|tua assicurazioni|hdi)\b/i
  .test(`${f.cedente.nome} ${f.descrizioni.join(' ')}`);
const sembraSpesa = (f) => {
  const t = `${f.cedente.nome} ${f.descrizioni.join(' ')}`.toLowerCase();
  return categoriaDa(f) !== 'merce_100_100'
    || /energia|elettric|\bluce\b|\bgas\b|enel|edison|a2a|hera|iren|sorgenia|acqua|bollett|abbonament|canone|software|licenz|hosting|dominio|pec|aruba|affitt|locazion|noleggi|leasing|pulizi|manutenz|vigilanz|rifiuti|tari/.test(t);
};

/* Senza Partita IVA nelle impostazioni: se un numero compare in tutte le
   fatture del lotto (come cedente o come cessionario), è quasi certamente
   quello della società. */
function pivaPresunta(fatture) {
  if (fatture.length < 2) return '';
  const conta = new Map();
  for (const f of fatture) {
    for (const p of new Set([pulisciPiva(f.cedente.piva), pulisciPiva(f.cessionario.piva)].filter(Boolean))) conta.set(p, (conta.get(p) || 0) + 1);
  }
  const tutte = [...conta].filter(([, n]) => n === fatture.length).map(([p]) => p);
  return tutte.length === 1 ? tutte[0] : '';
}

function proponiDestinazione(f, contesto, presunta = '') {
  const mia = pulisciPiva(imp().piva) || presunta;
  const ced = pulisciPiva(f.cedente.piva), ces = pulisciPiva(f.cessionario.piva || f.cessionario.cf);
  let emessa;
  if (mia) {
    if (ced === mia && !['TD17', 'TD18', 'TD19', 'TD16', 'TD20'].includes(f.tipoDoc)) emessa = true;
    else if (ces === mia || pulisciPiva(f.cessionario.cf) === mia || (ced === mia)) emessa = false;
    else return { dest: 'salta', motivo: 'Non è intestata alla tua Partita IVA' };
  } else {
    emessa = contesto === 'fatture' || contesto === 'notecredito';
  }
  if (emessa) return { dest: 'fatture' };
  if (f.ritenuta > 0 || (f.cassa && f.cassa.importo > 0)) return { dest: 'commercialista' };
  if (['TD17', 'TD18', 'TD19'].includes(f.tipoDoc) || (f.cedente.paese && f.cedente.paese !== 'IT')) return { dest: 'estero' };
  if (contesto === 'polizze' || sembraPolizza(f)) return { dest: 'polizze' };
  if (contesto === 'acquisti' || sembraSpesa(f)) return { dest: 'spese' };
  return { dest: contesto === 'commercialista' || contesto === 'estero' ? contesto : 'fornitori' };
}

function giaPresenti() {
  const k = new Set();
  for (const x of [...appState.entrate, ...appState.acquisti, ...appState.parcelle]) if (x.xml) k.add(x.xml);
  return k;
}

function scegliFileXml(contesto) {
  $('xml-input').dataset.contesto = contesto || '';
  $('xml-input').click();
}
$('xml-input').addEventListener('change', (e) => {
  const lista = [...e.target.files]; e.target.value = '';
  if (lista.length) apriImport(lista, e.target.dataset.contesto);
});

async function apriImport(lista, contesto) {
  ricordaOrigine('xml', lista);
  showToast(`Lettura di ${lista.length} file…`);
  let r;
  try { r = await window.FatturaPA.leggiFile(lista); }
  catch (e) { showToast('Lettura non riuscita: ' + e.message, true); return; }
  const presenti = giaPresenti();
  const visti = new Set();
  const presunta = pulisciPiva(imp().piva) ? '' : pivaPresunta(r.fatture);
  const righe = r.fatture.map((f, i) => {
    const chiave = chiaveFattura(f);
    let p = proponiDestinazione(f, contesto, presunta);
    const cp = controparteFattura(f, p.dest);
    const regola = p.dest !== 'salta' ? regolaPer(cp) : null;
    if (regola) p = { dest: regola.dest, motivo: 'Regola: sempre in ' + DESTINAZIONI[regola.dest], regola };
    if (presenti.has(chiave)) p = { dest: 'salta', motivo: 'Già importata' };
    else if (visti.has(chiave)) p = { dest: 'salta', motivo: 'Doppione nello stesso import' };
    visti.add(chiave);
    let provenienza = f.tipoDoc === 'TD18' ? 'UE_MERCE' : (f.tipoDoc === 'TD17' || f.tipoDoc === 'TD19') ? 'CH_SERVIZI' : 'IT';
    if (p.regola && p.regola.dest === 'estero' && provenienza === 'IT' && p.regola.provenienza) provenienza = p.regola.provenienza;
    if (p.regola && p.regola.dest === 'fornitori') provenienza = 'IT';
    return { i, f, chiave, dest: p.dest, motivo: p.motivo || '', categoria: (p.regola && p.regola.categoria) || categoriaDa(f), provenienza };
  });
  importazione = { righe, errori: r.errori, contesto, presunta };
  if (!righe.length) {
    showToast(r.errori.length ? `Nessuna fattura letta: ${r.errori[0].file} — ${r.errori[0].errore}` : 'Nei file scelti non c\'è nessuna fattura elettronica.', true);
    return;
  }
  disegnaImport();
  apri($('import-modal'));
}

function disegnaImport() {
  const { righe, errori, presunta } = importazione;
  const opzDest = (sel) => Object.entries(DESTINAZIONI).map(([k, v]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${v}</option>`).join('');
  const opzCat = (sel, dest) => Object.entries(CATEGORIE_SPESA).filter(([k]) => (dest === 'polizze') === k.startsWith('polizza_')).map(([k, r]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(r.label)} (${esc(r.badge)})</option>`).join('');
  const segno = (f) => (NOTE_CREDITO.has(f.tipoDoc) ? -1 : 1);

  $('import-righe').innerHTML = righe.map((r) => {
    const f = r.f, s = segno(f);
    const emessa = r.dest === 'fatture';
    const controparte = emessa ? f.cessionario : f.cedente;
    const conCategoria = r.dest === 'fornitori' || r.dest === 'estero' || r.dest === 'spese' || r.dest === 'polizze';
    const note = [];
    if (r.motivo) note.push(`<span class="text-amber-700 font-semibold">${esc(r.motivo)}</span>`);
    if (NOTE_CREDITO.has(f.tipoDoc)) note.push('<span class="text-indigo-700">Nota di credito: importi in negativo</span>');
    if (f.ritenuta > 0) note.push(`Ritenuta ${fmtEuro(f.ritenuta)}`);
    if (f.divisa !== 'EUR') note.push(`<span class="text-rose-600">In ${esc(f.divisa)}: controlla gli importi</span>`);
    if (annoDi(f.data) !== appState.anno) note.push(`Anno ${annoDi(f.data)}`);
    return `<tr class="${r.dest === 'salta' ? 'opacity-50' : ''} align-top">
      <td class="py-2 px-2 whitespace-nowrap">${fmtData(f.data)}</td>
      <td class="py-2 px-2 min-w-[140px]"><div class="font-semibold text-slate-900">n. ${esc(f.numero)}</div><div class="text-[11px] text-slate-500">${esc(TIPI_DOC[f.tipoDoc] || f.tipoDoc)} · <span title="${esc(f.file)}">${esc(f.file.length > 28 ? f.file.slice(0, 26) + '…' : f.file)}</span></div></td>
      <td class="py-2 px-2 min-w-[180px]"><div class="font-medium text-slate-900">${esc(controparte.nome)}</div><div class="text-[11px] text-slate-500">${esc(controparte.piva ? 'P.IVA ' + controparte.piva : controparte.cf ? 'CF ' + controparte.cf : '')}</div>${note.length ? `<div class="text-[11px] mt-1 space-x-2">${note.join(' · ')}</div>` : ''}</td>
      <td class="py-2 px-2 text-right whitespace-nowrap">${fmtEuro(s * f.imponibile)}</td>
      <td class="py-2 px-2 text-right whitespace-nowrap">${fmtEuro(s * f.iva)}</td>
      <td class="py-2 px-2 text-right whitespace-nowrap font-bold">${fmtEuro(s * f.totale)}</td>
      <td class="py-2 px-2"><select data-imp="${r.i}" data-campo="dest" class="px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs">${opzDest(r.dest)}</select></td>
      <td class="py-2 px-2">${conCategoria ? `<select data-imp="${r.i}" data-campo="categoria" class="w-56 px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs">${opzCat(r.dest === 'polizze' ? catPolizza(r.categoria) : r.categoria, r.dest)}</select>` : '<span class="text-slate-400">—</span>'}</td>
    </tr>`;
  }).join('');

  const avvisi = [];
  if (presunta) avvisi.push(`<div class="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">Nelle impostazioni manca la Partita IVA della società: dai file sembra <strong>${esc(presunta)}</strong> e l'ho usata per distinguere emesse e ricevute. Se è giusta, inseriscila nelle <strong>Impostazioni</strong>.</div>`);
  else if (!pulisciPiva(imp().piva)) avvisi.push(`<div class="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">Non hai ancora inserito la <strong>Partita IVA della società</strong> nelle impostazioni: senza, emesse e ricevute si distinguono solo dal tab da cui sei partito. Controlla la colonna «Dove va».</div>`);
  if (righe.some((r) => ['TD17', 'TD18', 'TD19'].includes(r.f.tipoDoc) && r.dest !== 'salta')) avvisi.push('<div class="p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-900">Ci sono <strong>autofatture TD17/TD18/TD19</strong>: registrano già l\'acquisto dall\'estero in reverse charge. Non inserire anche la fattura del fornitore estero, o il costo conterebbe due volte.</div>');
  if (errori.length) avvisi.push(`<div class="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-900"><strong>${errori.length} file non letti:</strong> ${errori.slice(0, 5).map((e) => `${esc(e.file)} (${esc(e.errore)})`).join('; ')}${errori.length > 5 ? '…' : ''}</div>`);
  const daCollegare = righe.filter((r) => r.dest === 'salta' && r.motivo === 'Già importata' && r.f.grezzo && voceSenzaXml(r.chiave)).length;
  if (daCollegare) avvisi.push(`<div class="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900"><strong>${daCollegare} ${daCollegare === 1 ? 'fattura già registrata non ha' : 'fatture già registrate non hanno'}</strong> ancora il file XML (importate prima della versione 2.6): confermando lo collego, così puoi aprirle dalla tabella. Non vengono registrate di nuovo.</div>`);
  $('import-avvisi').innerHTML = avvisi.join('');

  const daFare = righe.filter((r) => r.dest !== 'salta').length;
  $('import-sub').textContent = `${righe.length} fatture lette. Controlla dove finisce ognuna, poi conferma.`;
  $('import-riepilogo').textContent = `${daFare} da registrare, ${righe.length - daFare} saltate.`;
  $('import-ok').textContent = daFare ? `Registra ${daFare} fatture` + (daCollegare ? ` e collega ${daCollegare} XML` : '') : daCollegare ? `Collega ${daCollegare} XML` : 'Niente da registrare';
  $('import-ok').disabled = !(daFare || daCollegare);
  $('import-ok').classList.toggle('opacity-50', !(daFare || daCollegare));
}

document.addEventListener('change', (e) => {
  const el = e.target;
  if (!importazione || el.dataset.imp == null) return;
  const r = importazione.righe[+el.dataset.imp];
  if (!r) return;
  r[el.dataset.campo] = el.value;
  if (el.dataset.campo === 'dest') { r.motivo = el.value === 'salta' ? r.motivo : ''; disegnaImport(); }
});

async function confermaImport() {
  const lotto = importazione;
  if (!lotto || lotto.inCorso) return;
  lotto.inCorso = true;
  $('import-ok').disabled = true;
  $('import-ok').textContent = 'Salvataggio…';
  const conta = { fatture: 0, notecredito: 0, fornitori: 0, estero: 0, spese: 0, polizze: 0, commercialista: 0 };
  let id = Date.now();
  for (const r of lotto.righe) {
    if (r.dest === 'salta') continue;
    const f = r.f;
    const fileXml = (await conservaXml(r)) || {};
    const s = NOTE_CREDITO.has(f.tipoDoc) ? -1 : 1;
    const nc = s < 0 ? 'Nota di credito ' : 'Fatt. ';
    const cp = controparteFattura(f, r.dest);
    if (r.dest === 'fatture') {
      const nature = f.riepiloghi.map((x) => x.natura);
      const regime = nature.some((n) => n === 'N3.1') ? 'CH_ART8' : nature.some((n) => n === 'N3.2') ? 'UE_ART41' : 'IT_22';
      appState.entrate.push({
        id: id++, data: f.data, tipo: 'Fattura', desc: `${nc}n. ${f.numero} - ${f.cessionario.nome}`, regime,
        totale: s * f.totale, imponibile: s * f.imponibile, iva: s * f.iva, xml: r.chiave, cp, ...fileXml,
        ...(s < 0 ? { nc: true } : {}),
      });
    } else if (r.dest === 'commercialista') {
      /* nell'XML l'imponibile dei riepiloghi comprende già la cassa:
         l'onorario è quello che resta togliendola */
      const cassa = f.cassa ? f.cassa.importo : 0;
      const esenti = f.riepiloghi.filter((x) => (x.natura || '').startsWith('N1')).reduce((t, x) => t + x.imponibile, 0);
      const imponibileIva = f.riepiloghi.filter((x) => !(x.natura || '').startsWith('N1')).reduce((t, x) => t + x.imponibile, 0);
      appState.parcelle.push({
        id: id++, data: f.data, desc: `${f.cedente.nome} - ${nc}n. ${f.numero}`,
        regime: f.cedente.regime === 'RF19' ? 'forfettario' : 'ordinario',
        onorario: s * Math.max(0, imponibileIva - cassa), cassaPct: f.cassa ? f.cassa.aliquota : 0, esenti: s * esenti,
        pagamento: '', ritenutaVersata: false, xml: r.chiave, cp, ...fileXml, rate: rateDaXml(f.tipoDoc, f.scadenze),
      });
    } else {
      const rc = r.provenienza !== 'IT';
      appState.acquisti.push({
        id: id++, data: f.data, desc: `${f.cedente.nome} - ${nc}n. ${f.numero}`,
        provenienza: r.provenienza, categoria: r.categoria,
        imponibile: s * f.imponibile, iva: rc ? 0 : s * f.iva,
        sezione: r.dest, xml: r.chiave, cp, ...fileXml, rate: rateDaXml(f.tipoDoc, f.scadenze),
        totaleDoc: totalePagato(f.tipoDoc, s * f.totale),   // il totale scritto nella fattura: è quello che si paga (può avere arrotondamenti)
        ...(r.dest === 'polizze' ? { compagnia: f.cedente.nome, dal: (f.periodo && f.periodo.dal) || '', al: (f.periodo && f.periodo.al) || '', categoria: catPolizza(r.categoria), iva: 0 } : {}),
        ...(r.dest === 'fornitori' && r.provenienza !== 'IT' ? { sezioneManuale: true } : {}),
        // se un giorno la si sposta tra le parcelle, servono cassa e spese esenti
        ...(f.ritenuta > 0 || f.cassa ? { prof: { regime: f.cedente.regime === 'RF19' ? 'forfettario' : 'ordinario', cassaPct: f.cassa ? f.cassa.aliquota : 0, esenti: s * f.riepiloghi.filter((x) => (x.natura || '').startsWith('N1')).reduce((t, x) => t + x.imponibile, 0) } } : {}),
      });
    }
    conta[r.dest === 'fatture' && NOTE_CREDITO.has(f.tipoDoc) ? 'notecredito' : r.dest]++;
  }
  // fatture già registrate prima della 2.6: si collega il file, senza duplicarle
  let collegati = 0;
  for (const r of lotto.righe) {
    if (r.dest !== 'salta' || r.motivo !== 'Già importata') continue;
    const voce = voceSenzaXml(r.chiave);
    if (!voce) continue;
    const fileXml = await conservaXml(r);
    if (fileXml) { Object.assign(voce, fileXml); collegati++; }
  }
  for (const k of ['entrate', 'acquisti', 'parcelle']) appState[k].sort((a, b) => a.data.localeCompare(b.data));
  if (Object.values(conta).some(Boolean)) appState.isDemo = false;
  saveState();
  chiudi($('import-modal'));
  const tot = Object.values(conta).reduce((a, b) => a + b, 0);
  const nomeDest = { ...DESTINAZIONI, notecredito: 'Note di credito emesse' };
  const dove = Object.entries(conta).filter(([, n]) => n).map(([k, n]) => `${n} in ${nomeDest[k]}`).join(', ');
  // si apre il tab dove è finita la maggior parte delle fatture
  const principale = Object.entries(conta).sort((a, b) => b[1] - a[1])[0][0];
  const tabDi = { fatture: 'fatture', notecredito: 'notecredito', fornitori: 'fornitori', estero: 'estero', spese: 'acquisti', polizze: 'polizze', commercialista: 'commercialista' };
  importazione = null;
  popolaAnni(); renderAll();
  if (tot) switchTab(tabDi[principale]);
  const collegatiTesto = collegati ? `${collegati === 1 ? 'Collegato 1 file XML' : `Collegati ${collegati} file XML`} a fatture già registrate.` : '';
  showToast(tot ? `Importate ${tot} fatture: ${dove}.${collegati ? ' ' + collegatiTesto : ''}` : collegatiTesto || 'Nessuna fattura registrata.');
}

/* Trascinare i file sulla finestra. Senza questo, Electron aprirebbe il file
   lasciato cadere al posto dell'app. */
let trascinamenti = 0;
const haFile = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
window.addEventListener('dragenter', (e) => { if (!haFile(e)) return; e.preventDefault(); trascinamenti++; apri($('drop-overlay')); });
window.addEventListener('dragover', (e) => { if (haFile(e)) e.preventDefault(); });
window.addEventListener('dragleave', () => { if (--trascinamenti <= 0) { trascinamenti = 0; chiudi($('drop-overlay')); } });
window.addEventListener('drop', (e) => {
  e.preventDefault();
  trascinamenti = 0; chiudi($('drop-overlay'));
  const tutti = [...(e.dataTransfer?.files || [])];
  const attivo = document.querySelector('.tab-content:not(.hidden)')?.id.replace('tab-', '');
  // nel tab Carta Business ogni file è un estratto conto
  if (attivo === 'carta') { if (tutti.length) apriEstrattoCarta(tutti); return; }
  if (attivo === 'scalare') { if (tutti.length) apriPdfScalare(tutti); return; }
  if (attivo === 'banca') { if (tutti.length) apriPdfBanca(tutti); return; }
  // nel tab Polizze i PDF (anche dentro gli ZIP) sono ricevute e quietanze
  if (attivo === 'polizze') {
    const daLeggere = tutti.filter((f) => /\.(pdf|zip)$/i.test(f.name));
    const xml = tutti.filter((f) => /\.(xml|p7m)$/i.test(f.name));
    if (daLeggere.length) { apriPdfPolizze(daLeggere, xml); return; }
  }
  const pdf = tutti.filter((f) => /\.pdf$/i.test(f.name));
  const lista = tutti.filter((f) => /\.(xml|p7m|zip)$/i.test(f.name));
  if (pdf.length && !lista.length) { apriPdfCorrispettivi(pdf); return; }
  if (!lista.length) { showToast('Trascina fatture elettroniche (.xml, .p7m, .zip) o i PDF del Registro Corrispettivi.', true); return; }
  if (pdf.length) showToast('Prima le fatture: i PDF dei corrispettivi caricali dopo, a parte.');
  apriImport(lista, attivo);
});

// ---------------------------------------------------------------------------
// PDF del Registro Corrispettivi
// ---------------------------------------------------------------------------
/* Ogni mese del Registro diventa un corrispettivo per aliquota (più uno per
   le operazioni esenti, se ci sono), datato all'ultimo giorno del mese e
   marcato con «registro: AAAA-MM»: ricaricare lo stesso mese, dal mensile o
   dal riepilogativo aggiornato, sostituisce quelli di prima invece di
   sommarli. Il riepilogativo registra tutti i mesi che contiene e resta nel
   tab come controllo dei totali dell'anno. */
let caricamentoPdf = null;
const NOMI_MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const nomeMese = (m) => NOMI_MESI[m - 1].charAt(0).toUpperCase() + NOMI_MESI[m - 1].slice(1);
const chiaveMese = (anno, mese) => `${anno}-${String(mese).padStart(2, '0')}`;
const ultimoGiorno = (anno, mese) => `${chiaveMese(anno, mese)}-${String(new Date(anno, mese, 0).getDate()).padStart(2, '0')}`;
const delMese = (x, anno, mese) => x.tipo === 'Corrispettivi' && x.data.startsWith(chiaveMese(anno, mese) + '-');
const lordoDi = (lista) => lista.reduce((t, v) => t + calcEntrataBreakdown(v).totale, 0);

function badgeRegistro(item) {
  const att = item.allegato && DESKTOP
    ? ` <button type="button" data-action="apri-allegato" data-rel="${esc(item.allegato)}" class="ml-1 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold hover:bg-emerald-100" title="Apri il PDF">📎 PDF</button>`
    : '';
  return ` <span class="ml-1 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold align-middle">Registro</span>${att}`;
}

async function apriAllegato(rel) {
  if (!DESKTOP || !rel) return;
  const r = await window.gestionale.apriAllegato(rel);
  if (!r.ok) showToast(r.errore || 'PDF non apribile.', true);
}

$('pdf-input').addEventListener('change', (e) => {
  const lista = [...e.target.files]; e.target.value = '';
  if (lista.length) apriPdfCorrispettivi(lista);
});

/* I mesi che un documento registra: uno per il mensile, tutti quelli con
   incassi per il riepilogativo */
/* quanto del mese è stato pagato con POS, bonifico o assegno (il resto è in contanti) */
const pagatiDa = (v) => (v ? { pos: v.pos || 0, bonifico: v.bonifico || 0, assegni: v.assegni || 0 } : null);
const mesiDelDocumento = (d) => (d.tipo === 'mensile'
  ? [{ anno: d.anno, mese: d.mese, aliquote: d.aliquote, esenti: d.esenti || 0, pagati: pagatiDa(d.valori) }]
  : d.mesi.map((m) => ({ anno: d.anno, mese: m.mese, aliquote: m.aliquote, esenti: m.esenti || 0, pagati: pagatiDa(m.valori) })));
const lordoMese = (m) => m.aliquote.reduce((t, a) => t + a.lordo, 0) + m.esenti;

/* Le voci da registrare per un mese */
function vociDelMese(m, allegato, primoId) {
  let id = primoId;
  const voci = m.aliquote.filter((a) => a.lordo).map((a) => ({
    id: id++, data: ultimoGiorno(m.anno, m.mese), tipo: 'Corrispettivi',
    desc: `Corrispettivi ${NOMI_MESI[m.mese - 1]} ${m.anno} - IVA ${a.aliquota}%`,
    regime: `IT_${a.aliquota}`, totale: a.lordo, imponibile: a.imponibile, iva: a.iva,
    registro: chiaveMese(m.anno, m.mese), allegato,
  }));
  if (m.esenti) {
    voci.push({
      id: id++, data: ultimoGiorno(m.anno, m.mese), tipo: 'Corrispettivi',
      desc: `Corrispettivi ${NOMI_MESI[m.mese - 1]} ${m.anno} - operazioni esenti o non imponibili`,
      regime: 'ESENTE', totale: m.esenti, imponibile: m.esenti, iva: 0,
      registro: chiaveMese(m.anno, m.mese), allegato,
    });
  }
  return voci;
}

async function apriPdfCorrispettivi(lista) {
  ricordaOrigine('corrispettivi', lista);
  showToast(`Lettura di ${lista.length} PDF…`);
  let r;
  try { r = await window.CorrispettiviPDF.leggiFile(lista); }
  catch (e) { showToast('Lettura non riuscita: ' + e.message, true); return; }
  if (!r.documenti.length) {
    showToast(r.errori.length ? `${r.errori[0].file}: ${r.errori[0].errore}` : 'Nessun PDF leggibile.', true);
    return;
  }
  // un solo PDF per mese o per anno: se ce ne sono due, vale l'ultimo scelto.
  // Prima i riepilogativi, poi i mensili: se ci sono tutti e due, il mese lo dà il mensile.
  const unici = new Map();
  for (const d of r.documenti) unici.set(d.tipo === 'mensile' ? chiaveMese(d.anno, d.mese) : 'anno-' + d.anno, d);
  const documenti = [...unici.values()].sort((a, b) => (a.tipo === b.tipo ? 0 : a.tipo === 'riepilogo' ? -1 : 1) || (a.anno - b.anno) || (a.mese - b.mese));
  caricamentoPdf = { documenti: documenti.map((d) => ({ d, togliManuali: false })), errori: r.errori };
  disegnaPdfCorrispettivi();
  apri($('pdfc-modal'));
}

/* Lordo/imponibile/IVA per aliquota dei corrispettivi in app (le operazioni
   esenti a parte: il «Calcolo IVA» del Registro non le comprende) */
function corrispettiviInApp(filtro, entrate = appState.entrate) {
  const per = {}, tot = { lordo: 0, imponibile: 0, iva: 0 };
  let esenti = 0;
  for (const x of entrate.filter((v) => v.tipo === 'Corrispettivi' && filtro(v))) {
    const b = calcEntrataBreakdown(x);
    if (x.regime === 'ESENTE') { esenti += b.totale; continue; }
    const al = b.imponibile ? Math.round((b.iva / b.imponibile) * 100) : 0;
    per[al] = per[al] || { lordo: 0, imponibile: 0, iva: 0 };
    for (const [k, v] of [['lordo', b.totale], ['imponibile', b.imponibile], ['iva', b.iva]]) { per[al][k] += v; tot[k] += v; }
  }
  return { per, tot, esenti };
}

function tabellaAliquote(righe, extra = null) {
  return `<table class="w-full border-collapse mt-2">
    <thead><tr class="text-[10px] uppercase text-slate-500 border-b border-slate-200">
      <th class="py-1.5 text-left">Aliquota</th><th class="py-1.5 text-right">Lordo</th><th class="py-1.5 text-right">Imponibile</th><th class="py-1.5 text-right">IVA</th>${extra ? `<th class="py-1.5 text-right">${extra.titolo}</th>` : ''}
    </tr></thead>
    <tbody class="divide-y divide-slate-100">${righe.map((a) => `<tr class="${a.totale ? 'font-bold text-slate-900' : ''}">
      <td class="py-1.5">${a.totale ? 'Totale' : a.aliquota + '%'}</td><td class="py-1.5 text-right">${fmtEuro(a.lordo)}</td>
      <td class="py-1.5 text-right">${fmtEuro(a.imponibile)}</td><td class="py-1.5 text-right">${fmtEuro(a.iva)}</td>
      ${extra ? `<td class="py-1.5 text-right">${extra.cella(a)}</td>` : ''}</tr>`).join('')}</tbody></table>`;
}

const cellaDifferenza = (inApp) => (a) => {
  const app = a.totale ? inApp.tot.lordo : (inApp.per[a.aliquota]?.lordo || 0);
  const diff = Math.round((a.lordo - app) * 100) / 100;
  return Math.abs(diff) < 0.01
    ? '<span class="text-emerald-700 font-semibold">✓ uguale</span>'
    : `<span class="text-amber-700 font-semibold" title="Nell'app: ${fmtEuro(app)}">${diff > 0 ? 'mancano' : 'in più'} ${fmtEuro(Math.abs(diff))}</span>`;
};

/* Stato di un mese rispetto a quello che c'è già */
function statoMese(m) {
  const prima = appState.entrate.filter((v) => v.registro === chiaveMese(m.anno, m.mese));
  if (!prima.length) return '<span class="text-emerald-700 font-semibold">Nuovo</span>';
  const lp = lordoDi(prima);
  return Math.abs(lp - lordoMese(m)) < 0.01
    ? '<span class="text-slate-500 font-semibold">Già presente, uguale</span>'
    : `<span class="text-indigo-700 font-semibold">Aggiorna (prima ${fmtEuro(lp)})</span>`;
}

function avvisoManuali(x, i, mesi) {
  const manuali = appState.entrate.filter((v) => !v.registro && mesi.some((m) => delMese(v, m.anno, m.mese)));
  if (!manuali.length) return '';
  const quando = mesi.length === 1 ? `In ${NOMI_MESI[mesi[0].mese - 1]}` : 'In questi mesi';
  return `<label class="mt-3 flex items-start gap-2 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
    <input type="checkbox" data-pdfc="${i}" class="mt-0.5 w-4 h-4 accent-amber-600" ${x.togliManuali ? 'checked' : ''} />
    <span>${quando} ${manuali.length === 1 ? 'c’è già <strong>1 corrispettivo inserito' : `ci sono già <strong>${manuali.length} corrispettivi inseriti`} a mano</strong> (${fmtEuro(lordoDi(manuali))}). Se sono gli stessi incassi, spunta qui per toglierli: altrimenti conterebbero due volte.</span>
  </label>`;
}

function disegnaPdfCorrispettivi() {
  const { documenti, errori } = caricamentoPdf;
  const blocchi = documenti.map((x, i) => {
    const d = x.d;
    const mesi = mesiDelDocumento(d);
    const altroAnno = d.anno !== appState.anno ? `<p class="mt-2 text-slate-500">Va nel ${d.anno}: cambia anno in alto per vederlo.</p>` : '';
    const notaPagamenti = d.pagamentiAl ? `POS, bonifici e assegni sono conteggiati al ${d.pagamentiAl}%, come nel Registro.` : '';
    if (d.tipo === 'riepilogo') {
      const cella = (v) => (v ? fmtEuro(v) : '<span class="text-slate-300">—</span>');
      const al = (m, r) => m.aliquote.find((a) => a.aliquota === r)?.lordo || 0;
      const coperti = new Set(documenti.filter((y) => y.d.tipo === 'mensile' && y.d.anno === d.anno).map((y) => y.d.mese));
      return `<div class="rounded-xl border border-slate-200 p-4">
        <div class="flex flex-wrap items-baseline justify-between gap-2"><p class="text-sm font-bold text-slate-900">Riepilogativo ${d.anno}${d.aggiornatoFino ? ` · aggiornato fino a ${NOMI_MESI[d.aggiornatoFino - 1]}` : ''}</p><span class="text-[11px] text-slate-500">${esc(d.file)}</span></div>
        <p class="text-slate-600 mt-1">Registra <strong>${mesi.length} mesi</strong>, ognuno diviso per aliquota. ${notaPagamenti}</p>
        <div class="overflow-x-auto"><table class="w-full border-collapse mt-2">
          <thead><tr class="text-[10px] uppercase text-slate-500 border-b border-slate-200">
            <th class="py-1.5 text-left">Mese</th><th class="py-1.5 text-right">4%</th><th class="py-1.5 text-right">10%</th><th class="py-1.5 text-right">22%</th><th class="py-1.5 text-right">Esenti</th><th class="py-1.5 text-right">Totale</th><th class="py-1.5 pl-3 text-left">Stato</th>
          </tr></thead>
          <tbody class="divide-y divide-slate-100">${mesi.map((m) => `<tr>
            <td class="py-1.5 font-semibold text-slate-800">${nomeMese(m.mese)}</td>
            <td class="py-1.5 text-right">${cella(al(m, 4))}</td><td class="py-1.5 text-right">${cella(al(m, 10))}</td><td class="py-1.5 text-right">${cella(al(m, 22))}</td>
            <td class="py-1.5 text-right">${cella(m.esenti)}</td><td class="py-1.5 text-right font-bold">${fmtEuro(lordoMese(m))}</td>
            <td class="py-1.5 pl-3">${coperti.has(m.mese) ? '<span class="text-slate-500">dal PDF mensile</span>' : statoMese(m)}</td></tr>`).join('')}
            <tr class="font-bold text-slate-900 border-t border-slate-300"><td class="py-1.5">Totale</td><td class="py-1.5 text-right" colspan="4"></td><td class="py-1.5 text-right">${fmtEuro(mesi.reduce((t, m) => t + lordoMese(m), 0))}</td><td></td></tr>
          </tbody></table></div>
        ${d.altri ? `<p class="mt-2 text-slate-500">Gli «altri importi non soggetti a registrazione IVA» (${fmtEuro(d.altri)}) non sono ricavi del negozio e non vengono registrati.</p>` : ''}
        ${altroAnno}${avvisoManuali(x, i, mesi)}
      </div>`;
    }
    const m = mesi[0];
    const righe = [...d.aliquote.filter((a) => a.lordo), { totale: true, ...d.totale }];
    return `<div class="rounded-xl border border-slate-200 p-4">
      <div class="flex flex-wrap items-baseline justify-between gap-2"><p class="text-sm font-bold text-slate-900">${nomeMese(d.mese)} ${d.anno} · ${statoMese(m)}</p><span class="text-[11px] text-slate-500">${esc(d.file)}</span></div>
      ${lordoMese(m) ? tabellaAliquote(righe) : '<p class="mt-2 text-slate-600">Nessun incasso nel mese: non c\'è niente da registrare.</p>'}
      ${m.esenti ? `<p class="mt-2 text-slate-600">Più ${fmtEuro(m.esenti)} di operazioni esenti o non imponibili, registrate senza IVA.</p>` : ''}
      ${notaPagamenti ? `<p class="mt-2 text-slate-500">${notaPagamenti}</p>` : ''}
      ${altroAnno}${avvisoManuali(x, i, mesi)}
    </div>`;
  });
  if (errori.length) blocchi.push(`<div class="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-900"><strong>${errori.length} PDF non letti:</strong> ${errori.map((e) => `${esc(e.file)} (${esc(e.errore)})`).join('; ')}</div>`);
  $('pdfc-corpo').innerHTML = blocchi.join('');
  const chiavi = new Set(documenti.flatMap((x) => mesiDelDocumento(x.d)).map((m) => chiaveMese(m.anno, m.mese)));
  $('pdfc-riepilogo').textContent = `${chiavi.size} ${chiavi.size === 1 ? 'mese' : 'mesi'} da registrare.`;
  $('pdfc-ok').textContent = chiavi.size ? `Registra ${chiavi.size} ${chiavi.size === 1 ? 'mese' : 'mesi'}` : 'Conferma';
}

document.addEventListener('change', (e) => {
  const el = e.target;
  if (!caricamentoPdf || el.dataset.pdfc == null) return;
  const x = caricamentoPdf.documenti[+el.dataset.pdfc];
  if (x) { x.togliManuali = el.checked; disegnaPdfCorrispettivi(); }
});

async function salvaPdf(d) {
  if (!DESKTOP) return '';
  const nome = d.tipo === 'mensile' ? `Corrispettivi ${nomeMese(d.mese)} ${d.anno}` : `Riepilogo Corrispettivi ${d.anno}`;
  try {
    const r = await window.gestionale.salvaAllegato(`corrispettivi/${d.anno}`, nome, d.bytes);
    return r.ok ? r.rel : '';
  } catch (_) { return ''; }
}

async function confermaPdfCorrispettivi() {
  if (!caricamentoPdf) return;
  const lavoro = caricamentoPdf; caricamentoPdf = null;
  chiudi($('pdfc-modal'));
  const registrati = new Set();
  let riep = 0, tolti = 0, allegatiPersi = 0;
  let id = Date.now();
  for (const { d, togliManuali } of lavoro.documenti) {
    const allegato = await salvaPdf(d);
    if (DESKTOP && !allegato) allegatiPersi++;
    const mesi = mesiDelDocumento(d);
    if (d.tipo === 'riepilogo') {
      appState.registroRiepiloghi[d.anno] = { aggiornatoFino: d.aggiornatoFino, aliquote: d.aliquote, totale: d.totale, mesi: mesi.map((m) => m.mese), allegato, caricato: oggi() };
      riep++;
    }
    for (const m of mesi) {
      const chiave = chiaveMese(m.anno, m.mese);
      const manuale = (v) => togliManuali && !v.registro && delMese(v, m.anno, m.mese);
      tolti += appState.entrate.filter(manuale).length;
      appState.entrate = appState.entrate.filter((v) => v.registro !== chiave && !manuale(v));
      if (m.pagati) appState.pagamentiCorrispettivi[chiave] = m.pagati;
      else delete appState.pagamentiCorrispettivi[chiave];
      const voci = vociDelMese(m, allegato, id);
      id += voci.length;
      appState.entrate.push(...voci);
      registrati.add(chiave);
    }
  }
  appState.entrate.sort((a, b) => a.data.localeCompare(b.data));
  appState.isDemo = false;
  saveState();
  popolaAnni(); renderAll(); switchTab('corrispettivi');
  const parti = [
    registrati.size ? `${registrati.size} ${registrati.size === 1 ? 'mese registrato' : 'mesi registrati'}` : '',
    riep ? 'riepilogativo tenuto come controllo' : '',
    tolti ? `${tolti} ${tolti === 1 ? 'voce inserita a mano tolta' : 'voci inserite a mano tolte'}` : '',
  ].filter(Boolean);
  showToast((parti.join(', ') || 'Nessun mese da registrare') + '.' + (allegatiPersi ? ' Alcuni PDF non sono stati allegati.' : ''), allegatiPersi > 0);
}

/* Riquadro di controllo nel tab: il riepilogativo contro quello che c'è nell'app */
function disegnaControlloRegistro(anno) {
  const box = $('co-controllo');
  const r = appState.registroRiepiloghi[anno];
  if (!r) { box.classList.add('hidden'); box.innerHTML = ''; return; }
  const inApp = corrispettiviInApp((v) => annoDi(v.data) === anno);
  const attesi = Array.isArray(r.mesi) ? r.mesi : Array.from({ length: r.aggiornatoFino || 12 }, (_, i) => i + 1);
  const mancanti = attesi.filter((m) => !appState.entrate.some((v) => v.registro === chiaveMese(anno, m))).map((m) => NOMI_MESI[m - 1]);
  const ok = Math.abs(r.totale.lordo - inApp.tot.lordo) < 0.01;
  const att = r.allegato && DESKTOP ? `<button type="button" data-action="apri-allegato" data-rel="${esc(r.allegato)}" class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold">📎 Apri riepilogativo</button>` : '';
  box.innerHTML = `<div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
      <div>
        <h3 class="text-base font-bold text-slate-900">Controllo con il Registro Corrispettivi ${anno}</h3>
        <p class="text-xs text-slate-500">Riepilogativo${r.aggiornatoFino ? ` aggiornato fino a ${NOMI_MESI[r.aggiornatoFino - 1]}` : ''}, caricato il ${fmtData(r.caricato)}.
          ${ok ? '<strong class="text-emerald-700">I totali coincidono.</strong>' : '<strong class="text-amber-700">I totali non coincidono: ricarica il riepilogativo per registrare i mesi.</strong>'}</p>
      </div>${att}
    </div>
    <div class="text-xs overflow-x-auto">${tabellaAliquote([...r.aliquote.filter((a) => a.lordo), { totale: true, ...r.totale }], { titolo: 'Rispetto all\'app', cella: cellaDifferenza(inApp) })}</div>
    ${inApp.esenti ? `<p class="mt-2 text-xs text-slate-500">Operazioni esenti o non imponibili registrate: ${fmtEuro(inApp.esenti)} (fuori dal «Calcolo IVA»).</p>` : ''}
    ${mancanti.length ? `<p class="mt-3 text-xs text-slate-600">Mesi con incassi nel Registro ma non registrati dal PDF: <strong>${mancanti.join(', ')}</strong>${inApp.tot.lordo ? ' (se li hai inseriti a mano, contano lo stesso nel confronto)' : ''}.</p>` : ''}`;
  box.classList.remove('hidden');
}


// ---------------------------------------------------------------------------
// Controlli collegati allo stato

/* IN CASSA / DA PORTARE IN BANCA: i contanti dei corrispettivi (il lordo del mese
   meno POS, bonifici e assegni del Registro) più quelli rimasti dall'anno prima,
   meno i versamenti di contanti sul conto. Un versamento uguale al totale di una
   fattura emessa nei 60 giorni prima è quella fattura pagata in contanti: non
   viene dalla cassa dei corrispettivi. Tutto in centesimi interi. */
const inCent = (x) => Math.round((+x || 0) * 100);

/* Le fatture d'acquisto dell'anno che il fornitore segna «in contanti» (MP01). Quelle già
   trovate sulla carta o in banca non si propongono. Se i soldi venivano dalla cassa lo dice
   chi usa l'app, con la spunta (acquistiCassa). */
function acquistiInContanti(anno) {
  const conCarta = new Set(appState.acquisti.filter((v) => v.carta && v.carta.fattura).map((v) => v.carta.fattura));
  const gruppi = new Map();   // una fattura divisa in più righe è una fattura sola
  for (const a of [...appState.acquisti, ...appState.parcelle]) {
    if (annoDi(a.data) !== anno || !Array.isArray(a.rate)) continue;
    const c = a.rate.filter((r) => r.m === 'MP01').reduce((t, r) => t + inCent(r.i), 0);
    if (c <= 0) continue;
    const k = a.xml || String(a.id), g = gruppi.get(k) || { chiave: k, data: a.data, nome: a.desc || '', c, carta: false };
    if (conCarta.has(a.id)) g.carta = true;
    gruppi.set(k, g);
  }
  const usati = new Set();
  return [...gruppi.values()].sort((a, b) => a.data.localeCompare(b.data) || a.nome.localeCompare(b.nome)).filter((g) => {
    g.scelta = !!appState.acquistiCassa[g.chiave];
    if (g.scelta) return true;
    if (g.carta) return false;
    const fine = new Date(g.data + 'T12:00:00Z'); fine.setUTCDate(fine.getUTCDate() + 60);
    const al = fine.toISOString().slice(0, 10);
    const m = movBanca().find((x) => !usati.has(x.id) && x.c === -g.c && x.data >= g.data && x.data <= al);
    if (m) usati.add(m.id);
    return !m;
  });
}

function cassaCorrispettivi(anno) {
  const mesi = new Map();
  for (const v of appState.entrate) {
    if (v.tipo !== 'Corrispettivi' || annoDi(v.data) !== anno) continue;
    const k = v.registro || v.data.slice(0, 7);
    const m = mesi.get(k) || { chiave: k, mese: +k.slice(5, 7), lordo: 0, registro: !!v.registro };
    m.lordo += inCent(v.totale);
    mesi.set(k, m);
  }
  let contanti = 0, elettronici = 0;
  const senzaDettaglio = [];
  for (const m of [...mesi.values()].sort((a, b) => a.chiave.localeCompare(b.chiave))) {
    const p = m.registro ? appState.pagamentiCorrispettivi[m.chiave] : null;
    const altri = p ? Math.min(m.lordo, inCent(p.pos) + inCent(p.bonifico) + inCent(p.assegni)) : 0;
    if (!p && m.registro) senzaDettaglio.push(m.mese);
    m.contanti = m.lordo - altri; elettronici += altri; contanti += m.contanti;
  }
  // ogni accredito si abbina alla fattura dello stesso importo più vicina (nei 60 giorni prima):
  // prima bonifici e POS, così una fattura già pagata in banca non spiega un versamento di contanti
  const fatture = appState.entrate.filter((v) => v.tipo === 'Fattura' && !v.nc && inCent(v.totale) > 0);
  const usate = new Set();
  const giorniPrima = (data, n) => { const d = new Date(data + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
  const libere = (m, giorni) => fatture.filter((v) => !usate.has(v.id) && v.data <= m.data && v.data >= giorniPrima(m.data, giorni));
  const abbina = (m, giorni = 60) => {
    const f = libere(m, giorni).filter((v) => inCent(v.totale) === m.c).sort((a, b) => b.data.localeCompare(a.data))[0];
    if (f) usate.add(f.id);
    return f;
  };
  const delAnno = movBanca().filter((m) => m.c > 0 && m.data >= `${anno - 1}-07-01` && m.data <= `${anno + 1}-06-30`)
    .sort((a, b) => a.data.localeCompare(b.data));
  const diContanti = (m) => /^VERSAMENTO\b/.test(String(m.descrizione || '').trim().toUpperCase()) && !/ASSEGN/i.test(m.descrizione);
  const nomeFattura = (f) => String(f.desc || '').split(' - ')[0];
  const numero = (f) => +((/\bn\.\s*(\d+)/i.exec(f.desc || '') || [])[1] || 0);
  const cliente = (f) => String(f.desc || '').split(' - ').slice(1).join(' - ').trim().toUpperCase();
  // le fatture scelte a mano dentro un versamento (insieme ai corrispettivi) non si abbinano ad altro
  const scelta = (m) => fatture.find((v) => v.id === appState.versamentiFatture[`${m.data}|${m.c}`]);
  for (const m of delAnno) { const f = diContanti(m) && scelta(m); if (f) usate.add(f.id); }
  /* le fatture già pagate in banca (bonifici, POS, assegni): 1) la causale cita il numero
     della fattura; 2) stesso importo nei 6 mesi prima; 3) due fatture dello stesso cliente
     pagate con un solo bonifico */
  const inBanca = delAnno.filter((m) => !diContanti(m) && ['incassi', 'versamenti'].includes(categoriaBanca(m)));
  const spesi = new Set();   // ogni accredito spiega le sue fatture una volta sola
  // una fattura annullata da una nota di credito (stesso cliente, stesso importo) non è da incassare
  for (const nc of appState.entrate.filter((v) => v.tipo === 'Fattura' && v.nc)) {
    const f = fatture.find((v) => !usate.has(v.id) && cliente(v) === cliente(nc) && inCent(v.totale) === -inCent(nc.totale) && v.data <= nc.data);
    if (f) usate.add(f.id);
  }
  for (const m of inBanca) {
    const re = /\b(?:FATTURA|FATT|FT)\b\.?\s*(?:(?:NR|NUM|N)\s*[.,°]?\s*)?(\d{1,4})\b(?![.,]\d)/gi;
    for (const [, n] of String(m.descrizione || '').matchAll(re)) {
      /* lo stesso numero può esserci in due anni (n. 10/1 del 2025 e n. 10 del 2026):
         prima quella dello stesso importo, poi quella del cliente nominato nella causale,
         poi la più recente */
      const causale = String(m.descrizione || '').toUpperCase();
      const nomina = (v) => cliente(v).split(/\s+/).some((p) => p.length > 3 && causale.includes(p));
      const cand = libere(m, 365).filter((v) => numero(v) === +n && annoDi(v.data) >= annoDi(m.data) - 1)
        .sort((a, b) => b.data.localeCompare(a.data));
      const f = cand.find((v) => inCent(v.totale) === m.c) || cand.find(nomina) || cand[0];
      if (f) { usate.add(f.id); spesi.add(m.id); }
    }
  }
  for (const m of inBanca) if (!spesi.has(m.id) && abbina(m, 183)) spesi.add(m.id);
  for (const m of inBanca) {
    if (spesi.has(m.id)) continue;
    const l = libere(m, 183);
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
      if (!usate.has(l[i].id) && !usate.has(l[j].id) && cliente(l[i]) && cliente(l[i]) === cliente(l[j])
        && inCent(l[i].totale) + inCent(l[j].totale) === m.c && !spesi.has(m.id)) { usate.add(l[i].id); usate.add(l[j].id); spesi.add(m.id); }
    }
  }
  /* Gli assegni si versano subito e con lo stesso importo dell'incasso, ma la banca a volte li
     segna «versamento contanti»: se gli assegni del mese non sono tutti tra i versamenti di
     assegni, quelli di contanti del mese che insieme fanno la differenza esatta sono assegni
     (solo quando il gruppo possibile è uno). */
  const assegni = new Set();
  for (const m of mesi.values()) {
    const manca = inCent((appState.pagamentiCorrispettivi[m.chiave] || {}).assegni)
      - delAnno.filter((v) => !diContanti(v) && /^VERS/i.test(String(v.descrizione || '').trim()) && v.data.startsWith(m.chiave)).reduce((t, v) => t + v.c, 0);
    if (manca <= 0) continue;
    const l = delAnno.filter((v) => diContanti(v) && !scelta(v) && v.data.startsWith(m.chiave));
    if (l.length > 12) continue;
    const gruppi = [];
    for (let b = 1; b < 1 << l.length; b++) { const g = l.filter((_, i) => b >> i & 1); if (g.reduce((t, v) => t + v.c, 0) === manca) gruppi.push(g); }
    if (gruppi.length === 1) for (const v of gruppi[0]) assegni.add(v.id);
  }
  const versamenti = delAnno.filter((m) => annoDi(m.data) === anno && diContanti(m)).map((m) => {
    if (assegni.has(m.id)) return { data: m.data, c: m.c, chiave: `${m.data}|${m.c}`, fattura: 'assegno', assegno: true, parte: null };
    const parte = scelta(m);
    const f = parte ? null : abbina(m);
    return { data: m.data, c: m.c, chiave: `${m.data}|${m.c}`, fattura: f ? nomeFattura(f) : '',
      parte: parte ? { id: parte.id, nome: nomeFattura(parte), c: Math.min(m.c, inCent(parte.totale)) } : null };
  });
  // per la scelta a mano: le fatture non pagate in banca dei 90 giorni prima, più piccole del versamento
  for (const v of versamenti) {
    if (v.fattura) continue;
    const prima = new Date(v.data + 'T12:00:00Z'); prima.setUTCDate(prima.getUTCDate() - 90);
    const da = prima.toISOString().slice(0, 10);
    v.possibili = fatture.filter((f) => (!usate.has(f.id) || (v.parte && v.parte.id === f.id)) && f.data <= v.data && f.data >= da && inCent(f.totale) < v.c)
      .sort((a, b) => b.data.localeCompare(a.data)).map((f) => ({ id: f.id, nome: nomeFattura(f), c: inCent(f.totale) }));
  }
  const versati = versamenti.filter((v) => !v.fattura).reduce((t, v) => t + v.c - (v.parte ? v.parte.c : 0), 0);
  /* Solo l'anno: quali contanti dei corrispettivi, mese per mese, non risultano versati.
     Si va a ritroso: dall'ultimo versamento al primo, ognuno copre gli incassi più recenti fatti
     fino al suo mese (i 400 € versati il 3 novembre sono l'incasso del 2 novembre, non di luglio).
     Quello che avanza da un versamento erano soldi di prima. */
  const daVersare = [...mesi.values()].filter((m) => m.contanti > 0).sort((a, b) => a.mese - b.mese).map((m) => ({ mese: m.mese, c: m.contanti }));
  for (const v of versamenti.slice().reverse()) {
    if (v.fattura) continue;
    let resto = v.c - (v.parte ? v.parte.c : 0);
    const mv = +v.data.slice(5, 7);
    for (const m of daVersare.slice().reverse()) {
      if (m.mese > mv) continue;
      const x = Math.min(resto, m.c); m.c -= x; resto -= x;
    }
  }
  /* Gli acquisti pagati con la cassa: usano gli incassi dell'anno non versati, dal più recente
     fino al mese della fattura; quello che manca viene dai contanti degli anni passati. */
  const acquisti = acquistiInContanti(anno), usi = new Map();
  let pagati = 0, daAnniPassati = 0;
  for (const a of acquisti) {
    if (!a.scelta) continue;
    let resto = a.c; pagati += a.c;
    for (const m of daVersare.slice().reverse()) {
      const x = m.mese > +a.data.slice(5, 7) ? 0 : Math.min(resto, m.c);
      if (!x) continue;
      m.c -= x; resto -= x;
      const u = usi.get(m.mese) || { mese: m.mese, c: 0, fatture: [] };
      u.c += x; u.fatture.push({ nome: a.nome, c: x, tot: a.c }); usi.set(m.mese, u);
    }
    daAnniPassati += resto;
  }
  const mancanti = daVersare.filter((m) => m.c > 0), soloAnno = mancanti.reduce((t, m) => t + m.c, 0);
  const iniziale = inCent(appState.cassaIniziale[anno]);
  const ultimo = movBanca().map((m) => m.data).sort().pop() || '';
  const nonInBanca = fatture.filter((f) => !usate.has(f.id) && annoDi(f.data) === anno).map(nomeFattura);
  return { iniziale, contanti, elettronici, versamenti, versati, inCassa: iniziale + contanti - versati - pagati, acquisti, pagati, usi: [...usi.values()].sort((a, b) => a.mese - b.mese), daAnniPassati, soloAnno, mancanti, senzaDettaglio, ultimo, nonInBanca };
}

function disegnaCassa(anno) {
  const box = $('co-cassa');
  const c = cassaCorrispettivi(anno);
  const ini = appState.cassaIniziale[anno];
  const riga = (t, v, cl = 'text-slate-900') => `<div class="flex justify-between gap-4 py-1.5 border-b border-slate-100"><span class="text-slate-600">${t}</span><strong class="${cl} whitespace-nowrap">${v}</strong></div>`;
  const sceltaFattura = (v) => (v.fattura || !v.possibili.length ? '' : ` <select data-versamento="${esc(v.chiave)}" class="ml-1 px-1.5 py-0.5 rounded border border-slate-300 text-xs">
      <option value="">tutto dai corrispettivi</option>
      ${v.possibili.map((f) => `<option value="${f.id}"${v.parte && v.parte.id === f.id ? ' selected' : ''}>di cui ${esc(f.nome)} pagata in contanti (${eu(f.c)})</option>`).join('')}
    </select>`);
  const lista = c.versamenti.map((v) => `<li class="flex justify-between items-center gap-4"><span>${fmtData(v.data)}${v.assegno ? ' <span class="text-slate-400">· assegno dei corrispettivi, già tolto dai contanti</span>' : v.fattura ? ` <span class="text-slate-400">· ${esc(v.fattura)} pagata in contanti: non viene dai corrispettivi</span>` : ''}${sceltaFattura(v)}</span>
      <span class="${v.fattura ? 'text-slate-400 line-through' : ''} whitespace-nowrap">${v.parte ? `${eu(v.c)} − ${eu(v.parte.c)} = <strong>${eu(v.c - v.parte.c)}</strong>` : eu(v.c)}</span></li>`).join('');
  const aperto = c.versamenti.some((v) => v.parte);
  const acquisti = c.acquisti.map((a) => `<li><label class="flex justify-between items-center gap-4 cursor-pointer"><span><input type="checkbox" data-acquisto-cassa="${esc(a.chiave)}"${a.scelta ? ' checked' : ''} class="mr-2 align-middle" />${fmtData(a.data)} · ${esc(a.nome)}</span>
      <span class="whitespace-nowrap">${eu(a.c)}</span></label></li>`).join('');
  const usi = c.usi.map((u) => {
    const k = chiaveMese(anno, u.mese), ultimoGiorno = new Date(Date.UTC(anno, u.mese, 0)).toISOString().slice(0, 10);
    return `<li>Corrispettivi di ${NOMI_MESI[u.mese - 1]} ${anno}, incasso del <input type="date" data-data-incasso="${k}" min="${k}-01" max="${ultimoGiorno}" value="${esc(appState.dateIncassi[k] || '')}" aria-label="Giorno dell'incasso" class="px-1.5 py-0.5 rounded border border-slate-300 text-xs" />: <strong>${eu(u.c)}</strong> usati per
      ${u.fatture.map((f) => `${esc(f.nome)} (${eu(f.c)}${f.c < f.tot ? ` di ${eu(f.tot)}` : ''})`).join(', ')}.</li>`;
  }).join('') + (c.daAnniPassati ? `<li>Il resto, <strong>${eu(c.daAnniPassati)}</strong>, è coperto dai contanti in cassa degli anni passati.</li>` : '');
  box.innerHTML = `<div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
      <div>
        <h3 class="text-base font-bold text-slate-900">IN CASSA / DA PORTARE IN BANCA</h3>
        <p class="text-xs text-slate-500">Contanti dei corrispettivi non ancora versati sul conto. Movimenti della banca caricati ${c.ultimo ? `fino al ${fmtData(c.ultimo)}` : ': nessuno'}.</p>
      </div>
      <div class="text-2xl font-extrabold ${c.inCassa < 0 ? 'text-rose-600' : 'text-emerald-700'} whitespace-nowrap">${eu(c.inCassa)}</div>
    </div>
    <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3 pt-3 border-t border-slate-200">
      <div>
        <h3 class="text-base font-bold text-slate-900">IN CASSA SOLO ${anno}</h3>
        <p class="text-xs text-slate-500">Contanti dei corrispettivi del ${anno} che non risultano versati in banca${c.pagati ? ' né usati per pagare acquisti' : ''} nel ${anno}, senza considerare quelli in cassa al 1° gennaio${c.mancanti.length ? `: ${c.mancanti.map((m) => `${NOMI_MESI[m.mese - 1]} ${eu(m.c)}`).join(', ')}` : ': risultano tutti versati'}.</p>
      </div>
      <div class="text-2xl font-extrabold text-emerald-700 whitespace-nowrap">${eu(c.soloAnno)}</div>
    </div>
    <div class="text-sm">
      <div class="flex justify-between items-center gap-4 py-1.5 border-b border-slate-100"><label for="co-cassa-iniziale" class="text-slate-600">Contanti in cassa al 1° gennaio ${anno} (rimasti dall'anno prima)</label>
        <input type="number" step="0.01" min="0" id="co-cassa-iniziale" value="${ini === '' || ini == null ? '' : esc(String(ini))}" placeholder="0.00" class="w-32 px-2 py-1 rounded-lg border border-slate-300 text-sm text-right focus:ring-2 focus:ring-amber-500 outline-none" /></div>
      ${riga('+ Corrispettivi incassati in contanti', eu(c.contanti))}
      ${riga('− Versamenti di contanti in banca', eu(-c.versati), 'text-rose-600')}
      ${c.pagati ? riga('− Fatture d\'acquisto pagate con i contanti della cassa', eu(-c.pagati), 'text-rose-600') : ''}
      ${riga('Corrispettivi incassati con POS, bonifico o assegno (non passano dalla cassa)', eu(c.elettronici), 'text-slate-400')}
    </div>
    ${c.versamenti.length ? `<details class="mt-3 text-xs text-slate-600"${aperto ? ' open' : ''}><summary class="cursor-pointer font-semibold">Versamenti di contanti del ${anno} (${c.versamenti.length})</summary><ul class="mt-2 space-y-1">${lista}</ul></details>` : ''}
    ${acquisti ? `<details class="mt-3 text-xs text-slate-600"${c.pagati ? ' open' : ''}><summary class="cursor-pointer font-semibold">Fatture d'acquisto del ${anno} segnate in contanti (${c.acquisti.length})</summary>
      <p class="mt-2">Spunta quelle pagate con i contanti della cassa: l'app le toglie dai soldi da portare in banca. Quelle trovate sulla carta o in banca non ci sono.</p>
      <ul class="mt-2 space-y-1">${acquisti}</ul>${usi ? `<ul class="mt-3 pt-3 border-t border-slate-200 space-y-1">${usi}</ul>` : ''}</details>` : ''}
    ${c.senzaDettaglio.length ? `<p class="mt-3 text-xs text-amber-700">Per ${c.senzaDettaglio.map((m) => NOMI_MESI[m - 1]).join(', ')} l'app non sa quanto è stato pagato con POS, bonifico o assegno e conta tutto in contanti: ricarica il PDF del Registro Corrispettivi.</p>` : ''}
    ${c.inCassa < 0 ? '<p class="mt-3 text-xs text-rose-700">Sotto zero: i contanti usciti (versamenti e acquisti) sono più di quelli incassati. Controlla i contanti in cassa al 1° gennaio.</p>' : ''}`;
}

document.addEventListener('change', (e) => {
  const k = e.target.dataset && e.target.dataset.versamento;
  if (k) {
    if (e.target.value) appState.versamentiFatture[k] = +e.target.value;
    else delete appState.versamentiFatture[k];
    saveState(); disegnaCassa(appState.anno);
  }
  const acq = e.target.dataset && e.target.dataset.acquistoCassa;
  if (acq) {
    if (e.target.checked) appState.acquistiCassa[acq] = true; else delete appState.acquistiCassa[acq];
    saveState(); disegnaCassa(appState.anno);
  }
  const inc = e.target.dataset && e.target.dataset.dataIncasso;
  if (inc) {
    if (e.target.value.startsWith(inc)) appState.dateIncassi[inc] = e.target.value; else delete appState.dateIncassi[inc];
    saveState(); disegnaCassa(appState.anno);
  }
  if (e.target.id !== 'co-cassa-iniziale') return;
  const v = e.target.value.trim();
  if (v === '') delete appState.cassaIniziale[appState.anno];
  else appState.cassaIniziale[appState.anno] = Math.round((+v || 0) * 100) / 100;
  saveState(); disegnaCassa(appState.anno);
});

// ---------------------------------------------------------------------------
function popolaAnni() {
  const anni = new Set([new Date().getFullYear(), new Date().getFullYear() - 1, appState.anno]);
  for (const x of [...appState.entrate, ...appState.acquisti, ...appState.parcelle]) if (annoDi(x.data)) anni.add(annoDi(x.data));
  // anche gli anni di cui si è inserita solo la dichiarazione o gli acconti
  for (const a of Object.keys(appState.fiscale)) if (+a) anni.add(+a);
  $('sel-anno').innerHTML = [...anni].sort((a, b) => b - a).map((a) => `<option value="${a}">${a}</option>`).join('');
  $('sel-anno').value = appState.anno;
}

function syncControlsFromState() {
  popolaAnni();
  $('iva-credito-prec').value = appState.creditoIvaPrec[appState.anno] || 0;
  $('toggle-socio2-inps').checked = !!appState.socio2Inps;
  $('toggle-collab-inps').checked = !!appState.collabInps;
  $('inps-s2-da-s1').checked = !!appState.inpsS2DaS1;
  $('collab-deduci').checked = !!appState.collabDeduci;
  for (const k of ['s1', 's2']) {
    $('ante96-' + k).checked = !!appState.inpsAnte96[k];
    $('inail-' + k).value = inailAnno()[k] || '';
  }
  document.querySelectorAll('[data-fx]').forEach((el) => {
    const [k, campo] = el.dataset.fx.split('.');
    const v = campo ? fiscaleAnno()[k]?.[campo] : fiscaleAnno()[k];
    el.value = v == null || v === '' ? '' : v;
    if (k === 'chiusura' && campo === 'rimIni') {
      const p = fiscaleAnno(appState.anno - 1).chiusura?.rimFin;
      el.placeholder = p === '' || p == null ? 'non inserito' : `${fmtEuro(+p)} (dal ${appState.anno - 1})`;
    }
    if (k === 'soc' && campo === 'ritenute') {
      const rb = ritenuteBanca(appState.anno);
      el.placeholder = rb > 0 ? `${fmtEuro(rb)} (dalla banca)` : '0,00';
    }
    if (campo === 'detr') {
      const d = detrazioniSocio(k);
      el.placeholder = d.anno && d.anno !== appState.anno ? `${fmtEuro(d.importo)} (dal ${d.anno})` : '0,00';
    }
  });
}

$('sel-anno').addEventListener('change', () => {
  appState.anno = +$('sel-anno').value;
  saveState(); syncControlsFromState();
  for (const id of CAMPI_DATA) $(id).value = dataDefault();
  renderAll();
});
$('iva-acconto').addEventListener('change', () => {
  const el = $('iva-acconto');
  appState.accontoIva[appState.anno] = el.value.trim() === '' ? '' : Math.max(0, parseFloat(el.value) || 0);
  saveState(); renderAll();
});
$('iva-credito-prec').addEventListener('change', () => {
  appState.creditoIvaPrec[appState.anno] = parseFloat($('iva-credito-prec').value) || 0;
  saveState(); renderAll();
});
$('toggle-socio2-inps').addEventListener('change', () => { appState.socio2Inps = $('toggle-socio2-inps').checked; saveState(); renderAll(); });
$('toggle-collab-inps').addEventListener('change', () => { appState.collabInps = $('toggle-collab-inps').checked; saveState(); renderAll(); });
$('inps-s2-da-s1').addEventListener('change', () => { appState.inpsS2DaS1 = $('inps-s2-da-s1').checked; saveState(); renderAll(); });
$('collab-deduci').addEventListener('change', () => { appState.collabDeduci = $('collab-deduci').checked; saveState(); renderAll(); });
document.querySelectorAll('[data-fx]').forEach((el) => el.addEventListener('change', () => {
  const [k, campo] = el.dataset.fx.split('.');
  const anno = appState.anno;
  const n = parseFloat(el.value) || 0;
  const v = el.value.trim() === '' ? '' : campo === 'reddito' ? n : Math.max(0, n);
  const f = (appState.fiscale[anno] = { ...fiscaleAnno(anno) });
  if (campo) f[k] = { ...(f[k] || {}), [campo]: v }; else f[k] = v;
  saveState(); syncControlsFromState(); renderAll();
}));
for (const k of ['s1', 's2']) {
  $('ante96-' + k).addEventListener('change', () => { appState.inpsAnte96[k] = $('ante96-' + k).checked; saveState(); renderAll(); });
  $('inail-' + k).addEventListener('change', () => {
    appState.inail[appState.anno] = { ...inailAnno(), [k]: Math.max(0, parseFloat($('inail-' + k).value) || 0) };
    saveState(); renderAll();
  });
}

// ---------------------------------------------------------------------------
// Disegno
// ---------------------------------------------------------------------------
const riga = (lbl, val, cls = 'font-semibold text-slate-900', extra = '') =>
  `<div class="flex justify-between gap-3 ${extra}"><span class="text-slate-600">${lbl}</span><span class="${cls} text-right whitespace-nowrap">${val}</span></div>`;

const barra = (lbl, val, pct, colBar, colTxt) => `
  <div>
    <div class="flex justify-between gap-3 text-xs font-semibold mb-1">
      <span class="text-slate-700">${lbl}</span><span class="${colTxt} whitespace-nowrap">${fmtEuro(val)}</span>
    </div>
    <div class="w-full bg-slate-100 rounded-full h-3.5 overflow-hidden">
      <div class="${colBar} h-3.5 rounded-full transition-all duration-500" style="width:${Math.max(0, Math.min(100, pct))}%"></div>
    </div>
  </div>`;

function renderTesti() {
  const s = imp();
  const anno = appState.anno;
  document.title = `${s.ragione} — Contabilità & Fisco ${anno}`;
  $('hdr-ragione').textContent = `${s.ragione} — Contabilità & Fisco`;
  $('hdr-attivita').textContent = s.attivita || '';
  $('hdr-badge').textContent = `${s.regime === 'ordinaria' ? 'Ordinaria' : 'Semplificata'} ${anno}`;
  $('dash-regime').textContent = s.regime === 'ordinaria' ? 'Contabilità ordinaria' : 'Contabilità semplificata';
  document.querySelectorAll('[data-anno]').forEach((el) => { el.textContent = anno; });
  document.querySelectorAll('[data-s1-nome]').forEach((el) => { el.textContent = s.s1Nome; });
  document.querySelectorAll('[data-s2-nome]').forEach((el) => { el.textContent = s.s2Nome; });
  document.querySelectorAll('[data-collab-nome]').forEach((el) => { el.textContent = s.collabNome || 'Collaboratore familiare'; });
  document.querySelectorAll('[data-s1-quota]').forEach((el) => { el.textContent = fmtPct(quotaS1()); });
  document.querySelectorAll('[data-s2-quota]').forEach((el) => { el.textContent = fmtPct(quotaS2()); });
  $('txt-inps-s1').textContent = `Socio amministratore che lavora in negozio. Contributo fisso sul minimale (${fmtEuro(inpsAnno().fisso)} nel ${anno}) + ${fmtPct(s.inpsAliq)} sul reddito da ${fmtEuro(inpsAnno().min)} a ${fmtEuro(inpsAnno().fascia)}, ${fmtPct(s.inpsAliq2)} oltre, fino al massimale.`;
  for (const k of ['s1', 's2']) $('txt-inail-' + k).textContent = +inailAnno()[k] > 0
    ? `Solo per il ${anno}: ogni anno ha il suo premio.`
    : `Nessun premio INAIL nel ${anno} (lascia vuoto se il socio non è più assicurato).`;
  for (const k of ['s1', 's2']) $('txt-mass-' + k).textContent = `Massimale ${fmtEuro(appState.inpsAnte96[k] ? inpsAnno().massV : inpsAnno().massN)}: oltre non si paga INPS.`;
  $('txt-inps-collab').textContent = `Nessuno stipendio. Se attivo, conta i contributi INPS minimali (${fmtEuro(inpsAnno().fisso)} nel ${anno}), pagati da ${s.s1Nome}.`;
  $('lbl-socio2-inps').textContent = appState.socio2Inps ? 'INPS attivo' : 'Non attivo';
  $('lbl-collab-inps').textContent = appState.collabInps ? 'INPS attivo' : 'Cessato';

  const risparmio = Math.max(0, (+s.commImp || 0) - (+s.commSw || 0));
  const box = $('box-risparmio');
  if (+s.commLordo > 0) {
    box.classList.remove('hidden'); box.classList.add('flex');
    $('txt-risparmio').innerHTML = `Rispetto ai <strong>${fmtEuro(s.commLordo)} lordi</strong> (${fmtEuro(s.commImp)} imponibili) che costa il commercialista in un anno, gestendo la contabilità in autonomia risparmi circa <strong>${fmtEuro(risparmio)} netti/anno</strong> (al netto di ~${fmtEuro(s.commSw)} di software per le fatture elettroniche).`;
  } else { box.classList.add('hidden'); box.classList.remove('flex'); }

  $('txt-guida-strategia').innerHTML = `Usa questa app tutto l'anno per tenere sotto controllo IVA trimestrale, spese deducibili e tasse previste. A fine anno puoi compilare da solo i modelli gratuiti dell'Agenzia delle Entrate oppure portare il riepilogo già ordinato a un CAF o a un commercialista online chiedendo solo l'invio telematico (in media <strong>600 € – 900 €</strong>${+s.commLordo > 0 ? ` invece di ${fmtEuro(s.commLordo)}` : ''}).`;
}

/* Per saldo e acconti serve l'anno prima: gli acconti dovuti (se non inseriti)
   e il credito avanzato. Si calcola prima quello, fino a 3 anni indietro. */
let profonditaCalcolo = 0;
const ivaQ4Anno = {};   // IVA dovuta per il 4° trimestre di ogni anno (base dell'acconto di dicembre)
const versamentiAnno = {};
const risultatiAnno = {};     // anno -> cifre principali dell'ultimo calcolo (per il tab Strategia Fiscale)
let scenarioRinvio = null;     // { anno, importo }: calcolo di prova con ricavi rinviati all'anno dopo
const rinviatiAnno = {};      // anno -> ricavi fatturati che il bilancio di quell'anno rinvia al successivo
const annoConDati = (a) => Object.keys(appState.fiscale[a] || {}).length > 0 ||
  appState.entrate.some((x) => annoDi(x.data) === a) || appState.acquisti.some((x) => annoDi(x.data) === a);

function renderAll() {
  if (!profonditaCalcolo && collegaCartaFatture()) saveState();
  const anno = appState.anno;
  let precedente = null;
  if (profonditaCalcolo < 3 && annoConDati(anno - 1)) {
    profonditaCalcolo++;
    appState.anno = anno - 1;
    try { renderAll(); precedente = versamentiAnno[anno - 1]; } finally { appState.anno = anno; profonditaCalcolo--; }
  }
  /* Strategia fiscale: prima un calcolo di prova con le fatture spuntate tolte dai
     ricavi dell'anno, poi il calcolo vero, che riscrive tutta la pagina */
  let provaRinvio = null;
  if (!profonditaCalcolo && !scenarioRinvio) {
    const importo = fattureRinviateStrategia(anno).imponibile;
    if (importo > 0 && strategiaPossibile(anno)) {
      scenarioRinvio = { anno, importo };
      try { renderAll(); provaRinvio = risultatiAnno[anno]; } finally { scenarioRinvio = null; }
    }
  }
  const s = imp();
  renderTesti();
  $('demo-banner').classList.toggle('hidden', !appState.isDemo);

  const entrate = appState.entrate.filter((x) => annoDi(x.data) === anno);
  const acquisti = appState.acquisti.filter((x) => annoDi(x.data) === anno);
  const parcelle = appState.parcelle.filter((x) => annoDi(x.data) === anno);
  const ivaTrim = { 1: { debito: 0, credito: 0 }, 2: { debito: 0, credito: 0 }, 3: { debito: 0, credito: 0 }, 4: { debito: 0, credito: 0 } };
  const vuota = (col, testo) => `<tr><td colspan="${col}" class="py-8 text-center text-slate-400 text-xs">${testo}</td></tr>`;
  const btnElimina = (azione, id) => `<td class="py-3 px-4 text-center"><button data-action="${azione}" data-id="${id}" class="text-rose-500 hover:text-rose-700 text-xs font-semibold px-2 py-1 rounded-lg hover:bg-rose-50">Elimina</button></td>`;

  // 1. Entrate: fatture emesse e corrispettivi
  let totRicaviLordi = 0, totIvaVendite = 0, totScontiTotale = 0;
  const REGIME = {
    IT_22: '<span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] whitespace-nowrap">IT IVA 22%</span>',
    CH_ART8: '<span class="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[11px] font-semibold whitespace-nowrap">Svizzera art. 8 (0%)</span>',
    UE_ART41: '<span class="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[11px] font-semibold whitespace-nowrap">UE VIES art. 41 (0%)</span>',
  };
  const tot = { fe: { imp: 0, iva: 0, lordo: 0, n: 0 }, nc: { imp: 0, iva: 0, lordo: 0, n: 0 }, co: { imp: 0, iva: 0, lordo: 0, n: 0 } };
  const htmlEnt = { fe: '', nc: '', co: '' };
  for (const item of entrate) {
    const b = calcEntrataBreakdown(item);
    const q = getTrimestre(item.data);
    const p = item.tipo === 'Fattura' ? (item.nc ? 'nc' : 'fe') : 'co';
    /* Il ricavo è quello davvero incassato al netto dell'IVA: se una fattura ha
       uno sconto fatto sul totale (dopo l'IVA), l'IVA resta quella scritta in
       fattura e lo sconto è un minor ricavo. */
    totRicaviLordi += b.totale; totIvaVendite += b.iva; ivaTrim[q].debito += b.iva;
    if (b.imponibile + b.iva - b.totale > 0.005) totScontiTotale += b.imponibile + b.iva - b.totale;
    tot[p].imp += b.imponibile; tot[p].iva += b.iva; tot[p].lordo += b.totale; tot[p].n++;
    htmlEnt[p] += `<tr data-voce="entrata:${item.id}" class="hover:bg-slate-50/80 transition">
      <td class="py-3 px-4 whitespace-nowrap text-slate-600">${fmtData(item.data)}</td>
      <td class="py-3 px-4 font-semibold text-slate-500">Q${q}</td>
      <td class="py-3 px-4 font-medium text-slate-900 min-w-[200px]">${esc(item.desc)}${item.xml ? badgeXml('entrata:' + item.id, item) : ''}${item.registro ? badgeRegistro(item) : ''}</td>
      ${p !== 'co' ? `<td class="py-3 px-4">${REGIME[item.regime] || esc(item.regime)}</td>` : ''}
      <td class="py-3 px-4 text-right font-bold text-slate-900 whitespace-nowrap">${fmtEuro(b.totale)}</td>
      <td class="py-3 px-4 text-right font-semibold text-slate-700 whitespace-nowrap">${fmtEuro(b.imponibile)}</td>
      <td class="py-3 px-4 text-right text-rose-600 whitespace-nowrap">${fmtEuro(b.iva)}</td>
      ${btnElimina('del-entrata', item.id)}
    </tr>`;
  }
  totRicaviLordi = cent(totRicaviLordi); totIvaVendite = cent(totIvaVendite); totScontiTotale = cent(totScontiTotale);
  const totRicaviImp = cent(totRicaviLordi - totIvaVendite);
  $('tbody-fatture').innerHTML = htmlEnt.fe || vuota(8, `Nessuna fattura emessa nel ${anno}. Usa il modulo qui sopra per registrarne una.`);
  $('count-fe').textContent = tot.fe.n;
  $('tot-fe-imp').textContent = fmtEuro(tot.fe.imp);
  $('tot-fe-iva').textContent = fmtEuro(tot.fe.iva);
  $('tbody-notecredito').innerHTML = htmlEnt.nc || vuota(8, `Nessuna nota di credito emessa nel ${anno}.`);
  $('count-nc').textContent = tot.nc.n;
  for (const [id, v] of [['tot-nc-lordo', tot.nc.lordo], ['tot-nc-imp', tot.nc.imp], ['tot-nc-iva', tot.nc.iva]]) $(id).textContent = fmtEuro(cent(v));
  disegnaControlloRegistro(anno);
  disegnaCassa(anno);
  $('tbody-corrispettivi').innerHTML = htmlEnt.co || vuota(7, `Nessun corrispettivo nel ${anno}. Registra gli incassi del registratore telematico.`);
  $('tot-co-lordo').textContent = fmtEuro(tot.co.lordo);
  $('tot-co-imp').textContent = fmtEuro(tot.co.imp);
  $('tot-co-iva').textContent = fmtEuro(tot.co.iva);

  // 2. Acquisti: fatture dei fornitori e abbonamenti/acquisti/spese
  let totCostiDeducibili = 0;
  const PROV = {
    IT: '',
    UE_MERCE: '<span class="inline-block mt-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold">UE • Autofattura TD18</span>',
    CH_BOLLA: '<span class="inline-block mt-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold">Svizzera • Bolla doganale</span>',
    CH_SERVIZI: '<span class="inline-block mt-1 px-2 py-0.5 rounded bg-purple-50 text-purple-700 text-[10px] font-bold">Servizi esteri • Autofattura TD17</span>',
  };
  const totSp = { fo: { det: 0, ded: 0 }, es: { det: 0, ded: 0 }, acq: { det: 0, ded: 0 }, po: { det: 0, ded: 0, premi: 0 }, ca: { det: 0, ded: 0 }, sc: { det: 0, ded: 0 } };
  const vociCarta = [], vociScal = [];
  let interessiPassivi = 0;          // non deducibili ai fini IRAP
  const htmlSp = { fo: '', es: '', acq: '', po: '' };
  /* L'IVA degli acquisti si detrae quando la fattura è RICEVUTA (art. 19 e 25 DPR 633/72):
     una fattura di dicembre arrivata a gennaio va nell'IVA dell'anno dopo, il costo
     resta nell'anno della fattura. Qui si aggiungono quelle dell'anno prima arrivate quest'anno. */
  for (const item of appState.acquisti) {
    if (annoDi(item.data) !== anno - 1 || annoDi(dataIva(item)) !== anno) continue;
    const b = calcAcquistoBreakdown(item), qi = getTrimestre(dataIva(item));
    ivaTrim[qi].debito += b.ivaDebitoRC; ivaTrim[qi].credito += b.ivaDetraibile;
  }
  for (const item of appState.parcelle) {
    if (annoDi(item.data) !== anno - 1 || annoDi(dataIva(item)) !== anno) continue;
    ivaTrim[getTrimestre(dataIva(item))].credito += calcParcella(item).iva;
  }
  for (const item of acquisti) {
    const b = calcAcquistoBreakdown(item);
    const q = getTrimestre(item.data);
    if (item.categoria === 'interessi_passivi') interessiPassivi += calcAcquistoBreakdown(item).costoDeducibile;
    const p = item.sezione === 'fornitori' ? 'fo' : item.sezione === 'estero' ? 'es' : item.sezione === 'polizze' ? 'po' : item.sezione === 'carta' ? 'ca' : item.sezione === 'scalare' ? 'sc' : 'acq';
    totCostiDeducibili += b.costoDeducibile;
    if (annoDi(dataIva(item)) === anno) { const qi = getTrimestre(dataIva(item)); ivaTrim[qi].debito += b.ivaDebitoRC; ivaTrim[qi].credito += b.ivaDetraibile; }
    totSp[p].det += b.ivaDetraibile; totSp[p].ded += b.costoDeducibile;
    if (p === 'po') { totSp.po.premi += b.imponibile + b.ivaDocumento; htmlSp.po += rigaPolizza(item, b); continue; }
    if (p === 'ca') { vociCarta.push({ item, b }); continue; }
    if (p === 'sc') { vociScal.push({ item, b }); continue; }
    htmlSp[p] += `<tr data-voce="acquisto:${item.id}" class="hover:bg-slate-50/80 transition">
      <td class="py-3 px-4 whitespace-nowrap text-slate-600">${fmtData(item.data)}</td>
      <td class="py-3 px-4 font-semibold text-slate-500">Q${q}</td>
      <td class="py-3 px-4 min-w-[220px]"><div class="font-medium text-slate-900">${esc(item.desc)}${item.xml ? badgeXml('acquisto:' + item.id, item) : ''}</div>${PROV[item.provenienza] || ''}${termineAutofattura(item)}${notaRicezione(item)}</td>
      <td class="py-3 px-4 text-xs text-slate-600 min-w-[140px]">${b.rule.badge}</td>
      <td class="py-3 px-4 text-right font-bold text-slate-900 whitespace-nowrap">${fmtEuro(b.imponibile + b.ivaDocumento)}</td>
      <td class="py-3 px-4 text-right font-medium text-slate-800 whitespace-nowrap">${fmtEuro(b.imponibile)}</td>
      <td class="py-3 px-4 text-right text-slate-500 whitespace-nowrap">${fmtEuro(b.ivaDocumento)}</td>
      <td class="py-3 px-4 text-right font-semibold text-emerald-700 whitespace-nowrap">${fmtEuro(b.ivaDetraibile)}</td>
      <td class="py-3 px-4 text-right font-bold text-slate-900 whitespace-nowrap">${fmtEuro(b.costoDeducibile)}</td>
      ${btnElimina('del-acquisto', item.id)}
    </tr>`;
  }
  $('tbody-fornitori').innerHTML = htmlSp.fo || vuota(10, `Nessuna fattura di fornitori nel ${anno}. Registra qui merce e servizi acquistati per la rivendita.`);
  $('tot-fo-iva-det').textContent = fmtEuro(totSp.fo.det);
  $('tot-fo-costo-ded').textContent = fmtEuro(totSp.fo.ded);
  $('tbody-estero').innerHTML = htmlSp.es || vuota(10, `Nessun acquisto dall'estero nel ${anno}. Registra qui merce UE, servizi esteri e importazioni con bolla doganale.`);
  $('tot-es-iva-det').textContent = fmtEuro(totSp.es.det);
  $('tot-es-costo-ded').textContent = fmtEuro(totSp.es.ded);
  $('tbody-acquisti').innerHTML = htmlSp.acq || vuota(10, `Nessuna spesa nel ${anno}. Registra abbonamenti, bollette, carburante e le altre spese del negozio.`);
  $('tot-acq-iva-det').textContent = fmtEuro(totSp.acq.det);
  $('tot-acq-costo-ded').textContent = fmtEuro(totSp.acq.ded);
  $('tbody-polizze').innerHTML = htmlSp.po || vuota(7, `Nessuna polizza pagata nel ${anno}. Registra qui RC, incendio e furto del negozio, la polizza del furgone e le altre assicurazioni.`);
  $('tot-po-premi').textContent = fmtEuro(totSp.po.premi);
  $('tot-po-ded').textContent = fmtEuro(totSp.po.ded);
  disegnaCarta(vociCarta);
  disegnaScalare(vociScal);

  // 3. Commercialista: le parcelle sono costi come gli altri, con in più la ritenuta
  let paSpeso = 0, paNetto = 0, paCosto = 0, ritDaVersare = 0;
  const ritScadute = [], ritProssime = [];
  const adesso = new Date(); adesso.setHours(0, 0, 0, 0);
  let html = '';
  for (const item of parcelle) {
    const b = calcParcella(item);
    const q = getTrimestre(item.data);
    totCostiDeducibili += b.costoDeducibile;
    if (annoDi(dataIva(item)) === anno) ivaTrim[getTrimestre(dataIva(item))].credito += b.iva;
    paSpeso += b.totale; paNetto += b.netto; paCosto += b.costoDeducibile;
    const sc = scadenzaRitenuta(item.pagamento);
    let stato;
    if (!b.ritenuta) stato = '<span class="text-slate-400 text-xs">Nessuna (forfettario)</span>';
    else {
      if (!item.ritenutaVersata) {
        ritDaVersare += b.ritenuta;
        if (sc && sc < adesso) ritScadute.push({ item, b, sc });
        else if (sc) ritProssime.push({ item, b, sc });
      }
      const scaduta = !item.ritenutaVersata && sc && sc < adesso;
      stato = `<div class="flex flex-col gap-1 min-w-[170px]">
        <label class="text-[11px] text-slate-500">Pagata il
          <input type="date" data-id="${item.id}" data-campo="pagamento" value="${esc(item.pagamento || '')}" class="ml-1 px-1.5 py-0.5 rounded-md border border-slate-300 text-xs" /></label>
        <span class="text-[11px] ${scaduta ? 'text-rose-600 font-bold' : 'text-slate-500'}">${sc ? (scaduta ? 'Scaduta il ' : 'Entro ') + sc.toLocaleDateString('it-IT') : 'Scade il 16 del mese dopo il pagamento'}</span>
        <label class="inline-flex items-center gap-1.5 text-xs font-semibold ${item.ritenutaVersata ? 'text-emerald-700' : 'text-slate-700'}">
          <input type="checkbox" data-id="${item.id}" data-campo="versata" ${item.ritenutaVersata ? 'checked' : ''} class="accent-emerald-600" /> Versata</label>
      </div>`;
    }
    html += `<tr data-voce="parcella:${item.id}" class="hover:bg-slate-50/80 transition align-top">
      <td class="py-3 px-4 whitespace-nowrap text-slate-600">${fmtData(item.data)}</td>
      <td class="py-3 px-4 font-medium text-slate-900 min-w-[220px]">${esc(item.desc)}${item.xml ? badgeXml('parcella:' + item.id, item) : ''}${item.regime === 'forfettario' ? '<div class="text-[10px] font-bold text-slate-500 mt-1">FORFETTARIO</div>' : ''}</td>
      <td class="py-3 px-4 text-right font-bold text-slate-900 whitespace-nowrap">${fmtEuro(b.totale)}</td>
      <td class="py-3 px-4 text-right whitespace-nowrap">${fmtEuro(b.imponibileIva)}</td>
      <td class="py-3 px-4 text-right text-emerald-700 whitespace-nowrap">${fmtEuro(b.iva)}</td>
      <td class="py-3 px-4 text-right text-rose-600 whitespace-nowrap">${b.ritenuta ? fmtEuro(b.ritenuta) : '—'}</td>
      <td class="py-3 px-4 text-right font-semibold whitespace-nowrap">${fmtEuro(b.netto)}</td>
      <td class="py-3 px-4">${stato}</td>
      ${btnElimina('del-parcella', item.id)}
    </tr>`;
  }
  $('tbody-parcelle').innerHTML = html || vuota(9, `Nessuna parcella nel ${anno}. Registra le fatture del commercialista per tenere il conto delle ritenute da versare.`);
  $('kpi-pa-speso').textContent = fmtEuro(paSpeso);
  $('kpi-pa-speso-sub').textContent = +s.commLordo > 0 ? `Su ${fmtEuro(s.commLordo)} previsti all'anno (${Math.round(paSpeso / s.commLordo * 100)}%)` : 'Totale delle parcelle';
  $('kpi-pa-netto').textContent = fmtEuro(paNetto);
  $('kpi-pa-rit').textContent = fmtEuro(ritDaVersare);
  $('kpi-pa-costo').textContent = fmtEuro(paCosto);
  const prossima = ritProssime.sort((a, b) => a.sc - b.sc)[0];
  $('kpi-pa-rit-sub').textContent = prossima ? `Prossima: ${fmtGiorno(prossima.sc)} (cod. 1040)` : 'F24 codice 1040';
  const avviso = $('pa-avviso');
  if (ritScadute.length) {
    avviso.classList.remove('hidden');
    avviso.innerHTML = `<strong>Ritenute scadute non segnate come versate:</strong> ` + ritScadute
      .map((r) => `${esc(r.item.desc)} — ${fmtEuro(r.b.ritenuta)} (scadenza ${r.sc.toLocaleDateString('it-IT')})`).join('; ')
      + '. Se le hai già pagate spunta «Versata»; altrimenti versale subito con il ravvedimento operoso, che riduce la sanzione.';
  } else avviso.classList.add('hidden');

  /* 4. Liquidazione IVA trimestrale (trimestrali per opzione): ogni trimestre
     a debito paga l'1% di interessi, anche il 4° che si versa a marzo con la
     dichiarazione annuale. Il 27 dicembre si versa l'acconto (metodo storico:
     88% dell'IVA dovuta per il 4° trimestre dell'anno prima; sotto 103,29 €
     non è dovuto) che poi si scala dal 4° trimestre. */
  let riporto = +appState.creditoIvaPrec[anno] || 0;
  const accIvaInserito = appState.accontoIva[anno];
  const baseAccIva = ivaQ4Anno[anno - 1] || 0;
  const accIvaCalc = cent(baseAccIva * 0.88) >= 103.29 ? cent(baseAccIva * 0.88) : 0;
  const accontoIva = accIvaInserito === '' || accIvaInserito == null ? accIvaCalc : +accIvaInserito || 0;
  const TRIM = [
    { q: 1, nome: '1° trimestre (gen-mar)', scad: scadenza(anno, 5, 16), cod: '6031' },
    { q: 2, nome: '2° trimestre (apr-giu)', scad: scadenza(anno, 8, 20), cod: '6032' },
    { q: 3, nome: '3° trimestre (lug-set)', scad: scadenza(anno, 11, 16), cod: '6033' },
    { q: 4, nome: '4° trimestre (ott-dic)', scad: scadenza(anno + 1, 3, 16) + ' (con la dichiarazione IVA)', cod: '6099' },
  ];
  html = '';
  const ivaVers = [];   // per il riquadro del cruscotto
  for (const t of TRIM) {
    const deb = cent(ivaTrim[t.q].debito);
    const credTot = cent(ivaTrim[t.q].credito + riporto);
    const diff = cent(deb - credTot);
    if (t.q === 4) ivaQ4Anno[anno] = Math.max(0, diff);     // base dell'acconto dell'anno dopo
    const acc = t.q === 4 ? accontoIva : 0;                 // l'acconto di dicembre si scala dal 4° trimestre
    const netto = cent(diff - acc);
    let daVersare = 0, interessi = 0;
    if (netto > 0) { interessi = cent(netto * 0.01); daVersare = cent(netto + interessi); riporto = 0; }
    else riporto = Math.abs(netto);
    const debito = daVersare > 0;
    ivaVers.push({ q: t.q, daVersare, credito: debito ? 0 : riporto });
    html += `<div class="p-5 rounded-2xl border ${debito ? 'border-rose-200 bg-rose-50/30' : 'border-emerald-200 bg-emerald-50/30'} flex flex-col justify-between space-y-4">
      <div>
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-bold uppercase text-slate-500">Cod. F24: ${t.cod}</span>
          <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full ${debito ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'}">${debito ? 'A debito' : riporto > 0 ? 'A credito' : 'Niente da versare'}</span>
        </div>
        <h3 class="text-base font-bold text-slate-900 mt-1">${t.nome}</h3>
        <p class="text-[11px] text-slate-500">Scadenza: ${t.scad}</p>
        <div class="mt-4 space-y-1.5 text-xs">
          ${riga('IVA a debito (+ RC):', fmtEuro(deb))}
          ${riga('IVA a credito (+ riporto):', fmtEuro(credTot), 'font-semibold text-emerald-700')}
          ${acc > 0 ? riga(`Acconto versato a dicembre:`, '- ' + fmtEuro(acc), 'font-semibold text-emerald-700') : ''}
          ${interessi > 0 ? riga('Interessi 1%:', fmtEuro(interessi), 'font-semibold text-slate-700') : ''}
        </div>
      </div>
      <div class="pt-3 border-t border-slate-200/80 flex justify-between items-baseline gap-2">
        <span class="text-xs font-bold text-slate-700">${debito || !riporto ? 'Da versare F24:' : 'Credito riportato:'}</span>
        <span class="text-lg font-extrabold ${debito ? 'text-rose-600' : 'text-emerald-700'} whitespace-nowrap">${fmtEuro(debito ? daVersare : riporto)}</span>
      </div>
    </div>`;
  }
  $('cards-trimestri-iva').innerHTML = html;
  $('iva-acconto').value = accIvaInserito === '' || accIvaInserito == null ? '' : accIvaInserito;
  $('iva-acconto').placeholder = accIvaCalc.toFixed(2);
  $('txt-iva-acconto').textContent = accIvaCalc > 0
    ? `Calcolato: 88% di ${fmtEuro(baseAccIva)} (IVA del 4° trimestre ${anno - 1}). Scrivi un importo solo se hai versato una cifra diversa.`
    : baseAccIva > 0 ? `Non dovuto: l'88% del 4° trimestre ${anno - 1} è sotto 103,29 €.`
    : `Non dovuto: il 4° trimestre ${anno - 1} non era a debito (o non è registrato nell'app).`;
  ivaVers.splice(3, 0, { acconto: true, daVersare: accontoIva, credito: 0 });

  // 5. Utile, imposte dei soci e INPS
  // il risultato può essere una perdita; le imposte si calcolano solo sull'utile
  // il premio INAIL dei soci lo paga la società: è un costo deducibile (anche IRAP)
  const inail = inailAnno();
  const inailTot = (+inail.s1 || 0) + (+inail.s2 || 0);
  totCostiDeducibili += inailTot;
  /* Deduzione forfettaria del 10% dell'IRAP (art. 6 DL 185/2008): spetta se ci
     sono interessi passivi e si calcola sull'IRAP VERSATA nell'anno, cioè il
     saldo dell'anno prima più gli acconti dell'anno (anche se pagati con crediti
     in compensazione). Riduce il reddito d'impresa, non la base IRAP. */
  const irapVersataAnno = (() => {
    const valIrap = fiscaleAnno().irap, prec = precedente && precedente.soc;
    const acconti = valIrap === '' || valIrap == null ? (prec ? prec.acc1 + prec.acc2 : 0) : +valIrap || 0;
    return (prec ? prec.saldo : 0) + acconti;
  })();
  const dedIrap = interessiPassivi > 0 ? cent(Math.min(irapVersataAnno * 0.1, interessiPassivi)) : 0;
  totCostiDeducibili += dedIrap;
  /* Se la dichiarazione dell'anno è già stata presentata, il reddito della
     società (quadro RN, rigo RN1 o RN2) è quello vero: vale al posto di quello
     calcolato dalle registrazioni, che a volte non sono complete. */
  const dich = fiscaleAnno().soc || {};
  const redditoDich = dich.reddito === '' || dich.reddito == null ? null : +dich.reddito;
  // con la dichiarazione vale il 10% dell'IRAP dedotto dal commercialista (rigo RF55, codice 12)
  const dedIrapDichNum = dich.dedIrapDich === '' || dich.dedIrapDich == null ? null : cent(+dich.dedIrapDich || 0);
  const dedIrapDich = redditoDich != null ? dedIrapDichNum || 0 : 0;
  /* Ricavi rinviati dall'anno prima: fatture già emesse (IVA già versata) per merce
     consegnata quest'anno. Il commercialista li ha tolti dai ricavi di bilancio
     dell'anno prima, quindi sono ricavi di quest'anno (art. 109 TUIR). */
  const ricaviRinviati = (precedente && rinviatiAnno[anno - 1]) || 0;
  const rinvioStrategia = scenarioRinvio && scenarioRinvio.anno === anno ? scenarioRinvio.importo : 0;
  const ricaviAnno = cent(totRicaviImp + ricaviRinviati - rinvioStrategia);
  const risultatoConti = cent(ricaviAnno - totCostiDeducibili);
  /* Scritture di chiusura (contabilità ordinaria): magazzino, ricavi di competenza,
     ammortamenti, altri costi e variazioni fiscali del commercialista. Portano
     l'utile delle registrazioni all'utile di bilancio (RF4) e al reddito (RF66). */
  const numV = (v) => v === '' || v == null ? null : +v;
  const chi = fiscaleAnno().chiusura || {};
  const rimIni = numV(chi.rimIni) ?? numV(fiscaleAnno(anno - 1).chiusura?.rimFin);
  const rimFin = numV(chi.rimFin);
  const chiusuraUsata = ['rimFin', 'ricavi', 'proventi', 'ammortamenti', 'altriCosti', 'varAumento', 'varDiminuzione'].some((c) => numV(chi[c]) != null);
  const rettRicavi = numV(chi.ricavi) != null ? cent(numV(chi.ricavi) - ricaviAnno) : 0;
  rinviatiAnno[anno] = Math.max(0, -rettRicavi);   // quelli che questo bilancio passa all'anno dopo
  const varRim = rimFin != null && rimIni != null ? cent(rimFin - rimIni) : 0;
  /* il 10% dell'IRAP non è un costo di bilancio: nel bilancio non c'è, nel reddito
     sta tra le variazioni in diminuzione (RF55 codice 12) scritte dal commercialista */
  const utileRegistrazioni = cent(risultatoConti + dedIrap);
  const utileBilancio = cent(utileRegistrazioni + rettRicavi + varRim + (numV(chi.proventi) || 0) - (numV(chi.ammortamenti) || 0) - (numV(chi.altriCosti) || 0));
  const redditoChiusura = cent(utileBilancio + (numV(chi.varAumento) || 0) - (numV(chi.varDiminuzione) || 0));
  const risultato = redditoDich != null ? redditoDich : chiusuraUsata ? redditoChiusura : risultatoConti;
  $('chiusura-conti').innerHTML = !chiusuraUsata ? '' :
    riga('Utile dalle registrazioni (fatture, banca, cassa):', fmtEuro(utileRegistrazioni), 'text-slate-700') +
    (rettRicavi ? riga(`Ricavi di competenza (${fmtEuro(numV(chi.ricavi))} in bilancio, ${fmtEuro(totRicaviImp)} fatturati${ricaviRinviati > 0 ? ` + ${fmtEuro(ricaviRinviati)} rinviati dal ${anno - 1}` : ''}):`, (rettRicavi > 0 ? '+ ' : '- ') + fmtEuro(Math.abs(rettRicavi)), rettRicavi > 0 ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-600') : '') +
    (rimFin != null && rimIni == null ? riga('Variazione del magazzino:', 'manca il magazzino al 1° gennaio', 'text-amber-700')
      : varRim ? riga(`Variazione del magazzino (da ${fmtEuro(rimIni)} a ${fmtEuro(rimFin)}):`, (varRim > 0 ? '+ ' : '- ') + fmtEuro(Math.abs(varRim)), varRim > 0 ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-600') : '') +
    (numV(chi.proventi) ? riga('Contributi e altri proventi:', '+ ' + fmtEuro(numV(chi.proventi)), 'font-semibold text-emerald-700') : '') +
    (numV(chi.ammortamenti) ? riga('Ammortamenti:', '- ' + fmtEuro(numV(chi.ammortamenti)), 'font-semibold text-rose-600') : '') +
    (numV(chi.altriCosti) ? riga('Altri costi di chiusura:', '- ' + fmtEuro(numV(chi.altriCosti)), 'font-semibold text-rose-600') : '') +
    riga('Utile di bilancio (RF4):', fmtEuro(utileBilancio), 'font-bold text-slate-900', 'pt-1 border-t border-slate-200') +
    (numV(chi.varAumento) ? riga('Variazioni fiscali in aumento:', '+ ' + fmtEuro(numV(chi.varAumento)), 'font-semibold text-slate-700') : '') +
    (numV(chi.varDiminuzione) ? riga('Variazioni fiscali in diminuzione (compreso il 10% dell\x27IRAP):', '- ' + fmtEuro(numV(chi.varDiminuzione)), 'font-semibold text-slate-700') : '') +
    riga('Reddito d\'impresa (RF66):', fmtEuro(redditoChiusura), 'font-bold text-slate-900', 'pt-1 border-t border-slate-200') +
    (redditoDich == null ? ''
      : cent(redditoChiusura - redditoDich) === 0 ? riga('Reddito dichiarato (quadro RN):', fmtEuro(redditoDich) + ' ✓ combacia', 'font-bold text-emerald-700')
      : riga('Reddito dichiarato (quadro RN):', `${fmtEuro(redditoDich)} (differenza ${fmtEuro(cent(redditoChiusura - redditoDich))})`, 'font-bold text-rose-600'));
  /* ritenute subite dalla società, divise tra i soci: quelle della dichiarazione o,
     finché non c'è, quelle trattenute dalla banca sui bonifici (tab Estratto conto bancario) */
  const ritenute = dich.ritenute === '' || dich.ritenute == null ? ritenuteBanca(anno) : +dich.ritenute || 0;
  const dividi = (tot) => { const a = cent(tot * quotaS1() / 100); return [a, quotaS1() + quotaS2() === 100 ? cent(tot - a) : cent(tot * quotaS2() / 100)]; };
  const [ritS1, ritS2] = dividi(ritenute);
  const utileSnc = Math.max(0, risultato);
  const [q1, q2] = dividi(utileSnc);
  const inpsS1 = calcolaInpsCommercianti(q1, true, appState.inpsAnte96.s1);
  const inpsS2 = calcolaInpsCommercianti(q2, appState.socio2Inps, appState.inpsAnte96.s2);
  const inpsCollab = appState.collabInps ? inpsAnno().fisso : 0;   // a carico del socio titolare

  /* Contributi dedotti in dichiarazione (quadro RP, rigo RP21): per legge si
     deducono i contributi PAGATI nell'anno (anche arretrati), non quelli di
     competenza. Se c'è il dato della dichiarazione vale quello. */
  const datoSocio = (k, campo) => { const v = fiscaleAnno()[k]?.[campo]; return v === '' || v == null ? null : +v || 0; };
  const inpsDedotto = (k) => datoSocio(k, 'inpsDed');
  // reddito imponibile della dichiarazione (rigo RN4): se c'è vale quello
  const imponibileSocio = (k, q, stima) => datoSocio(k, 'imponibileDich') != null ? cent(datoSocio(k, 'imponibileDich'))
    : inpsDedotto(k) != null ? cent(Math.max(0, q - inpsDedotto(k))) : stima;
  /* Senza il dato della dichiarazione: i contributi PAGATI nell'anno, cioè la 4ª rata
     fissa dell'anno prima (16 febbraio), le prime 3 rate fisse dell'anno, il saldo INPS
     dell'anno prima (giugno) e gli acconti INPS dell'anno (giugno e novembre).
     Se l'anno prima non c'è, quelli di competenza dell'anno. */
  /* Il socio che paga i contributi fissi degli altri (2° socio, collaboratore) li deduce lui:
     vanno nel suo conto e non in quello di chi non li paga. */
  const fissiS2DaS1 = appState.socio2Inps && appState.inpsS2DaS1;
  const collabDedotto = appState.collabInps && appState.collabDeduci;
  const quanteQuoteFisse = (k) => k === 's1' ? 1 + (fissiS2DaS1 ? 1 : 0) + (collabDedotto ? 1 : 0) : (fissiS2DaS1 ? 0 : 1);
  /* l'anno prima conta solo se ha delle vendite registrate: senza (o con qualche fattura
     di fornitori di fine anno), il saldo INPS calcolato sarebbe falso */
  const annoPrecConDati = appState.entrate.some((e) => annoDi(e.data) === anno - 1);
  const inpsPagatoAnno = (k, attivo, inps) => {
    if (!attivo) return 0;
    const quote = quanteQuoteFisse(k), prec = precedente && precedente[k];
    if (!annoPrecConDati || !prec || prec.inpsSaldo == null) return cent(inps.totale - inps.fisso + quote * inpsAnno(anno).fisso);
    const a = accontiVersati(k);
    const inseriti = ['irpef', 'inps', 'com'].some((c) => a[c] !== '' && a[c] != null);
    const acconti = +(inseriti ? a : prec.dett).inps || 0;
    return cent(quote * (rateInps(inpsAnno(anno - 1).fisso)[3] + 3 * rateInps(inpsAnno(anno).fisso)[0]) + Math.max(0, prec.inpsSaldo) + acconti);
  };
  const inpsPagS1 = inpsPagatoAnno('s1', true, inpsS1), inpsPagS2 = inpsPagatoAnno('s2', appState.socio2Inps, inpsS2);
  const impIrpefS1 = imponibileSocio('s1', q1, cent(Math.max(0, q1 - inpsPagS1)));
  const detrS1 = detrazioniSocio('s1').importo, detrS2 = detrazioniSocio('s2').importo;
  /* Saldo IRPEF dichiarato (dalla dichiarazione o dagli F24 pagati): se c'è,
     l'IRPEF dell'anno è quella vera = saldo + acconti IRPEF + ritenute, e
     sostituisce la stima dell'app. Gli acconti sono quelli usati nei versamenti. */
  const saldoIrpefDich = (k) => { const v = fiscaleAnno()[k]?.saldoIrpef; return v === '' || v == null ? null : +v || 0; };
  const accIrpefSocio = (k) => {
    const a = accontiVersati(k), prec = precedente && precedente[k];
    const inseriti = ['irpef', 'inps', 'com'].some((c) => a[c] !== '' && a[c] != null);
    return +(!inseriti && prec ? prec.dett : a).irpef || 0;
  };
  const irpefVera = (k, stima, rit) => saldoIrpefDich(k) == null ? stima : cent(saldoIrpefDich(k) + accIrpefSocio(k) + rit);
  const irpefStimaS1 = cent(Math.max(0, calcolaIrpefScaglioni(impIrpefS1, q1) - detrS1));
  const irpefS1 = irpefVera('s1', irpefStimaS1, ritS1);
  const addizS1 = calcolaAddizionali(impIrpefS1), addS1 = addizS1.totale;
  const totS1 = cent(irpefS1 + addS1 + inpsS1.totale + inpsCollab);

  const impIrpefS2 = imponibileSocio('s2', q2, cent(Math.max(0, q2 - inpsPagS2)));
  const irpefStimaS2 = cent(Math.max(0, calcolaIrpefScaglioni(impIrpefS2, q2) - detrS2));
  const irpefS2 = irpefVera('s2', irpefStimaS2, ritS2);
  const addizS2 = calcolaAddizionali(impIrpefS2), addS2 = addizS2.totale;
  const totS2 = cent(irpefS2 + addS2 + inpsS2.totale);

  // per l'IRAP gli interessi passivi non si deducono: si riaggiungono
  // e la deduzione del 10% dell'IRAP vale solo per IRPEF, non per l'IRAP stessa
  const baseIrap = Math.max(0, risultato + interessiPassivi + (redditoDich == null ? dedIrap : dedIrapDich));
  const irapStimata = cent(Math.max(0, baseIrap - (+s.irapDed || 0)) * (s.irap / 100));
  // se il Modello IRAP è già presentato vale l'imposta dichiarata (rigo IR21), non la stima
  const irapDich = dich.irapDich === '' || dich.irapDich == null ? null : +dich.irapDich || 0;
  const irapSocieta = irapDich != null ? cent(irapDich) : irapStimata;
  const [irapS1, irapS2] = dividi(irapSocieta);
  const [inailS1, inailS2] = dividi(inailTot);
  // se il contributo fisso del 2° socio lo paga il 1°, passa dal netto dell'uno a quello dell'altro
  const inpsS2PagatoDaS1 = appState.inpsS2DaS1 ? inpsS2.fisso : 0;
  /* Dai ricavi all'utile netto dei soci, un passo alla volta:
       utile lordo società  = ricavi imponibili - costi deducibili (INAIL compreso, IRAP esclusa)
       reddito fiscale      = utile lordo società - deduzione del 10% dell'IRAP
       imposte società      = IRAP
       utile dopo l'IRAP    = utile lordo società - IRAP (diviso tra i soci per quota)
       utile netto soci     = utile dopo l'IRAP - IRPEF, addizionali e INPS dei soci
     IRPEF, addizionali e INPS dei soci restano calcolati sul reddito fiscale
     (prima dell'IRAP: per legge l'IRAP non si deduce, salvo il 10%). La
     deduzione del 10% dell'IRAP abbassa solo il reddito fiscale: non è una
     spesa, quindi qui non toglie soldi. */
  const dedApplicata = redditoDich == null ? dedIrap : dedIrapDich;
  const costiReali = cent(totCostiDeducibili - dedIrap);
  const utileLordoSoc = cent(risultato + dedApplicata);
  const impSocieta = irapSocieta;
  const utileNettoSoc = cent(utileLordoSoc - impSocieta);
  const [dedS1, dedS2] = dividi(dedApplicata);
  const [l1, l2] = risultato >= 0 ? [cent(q1 - irapS1 + dedS1), cent(q2 - irapS2 + dedS2)] : dividi(utileNettoSoc);
  const caricoSoci = cent(totS1 + totS2);
  const utileNettoSoci = cent(utileNettoSoc - caricoSoci);
  const nettoS1 = cent(l1 - totS1 - inpsS2PagatoDaS1), nettoS2 = cent(l2 - totS2 + inpsS2PagatoDaS1);

  const righeAddiz = (x) =>
    riga('Addizionale regionale (a scaglioni):', fmtEuro(x.regionale)) +
    riga(`Addizionale comunale (${fmtPct(s.addCom)}):`, x.esente && x.comunale === 0 && +s.addComEsenz > 0 ? 'esente' : fmtEuro(x.comunale));
  /* Saldo e acconti col metodo storico: a giugno dell'anno dopo il saldo
     (imposta dell'anno meno gli acconti versati) e il 1° acconto, a novembre
     il 2°. Acconti IRPEF, INPS oltre il minimale e IRAP: 50% + 50%;
     addizionale comunale: 30% tutto a giugno; la regionale non ha acconti. */
  const annoDopo = appState.anno + 1;
  const importoSaldo = (v) => v < 0 ? `credito ${fmtEuro(-v)}` : fmtEuro(v);
  const clsSaldo = (v) => v < 0 ? 'font-semibold text-emerald-700' : 'font-semibold text-slate-900';
  // acconto IRPEF o IRAP: fino a 257,52 € tutto a novembre, oltre metà e metà
  const divisoAcconto = (x) => x <= 0 ? [0, 0] : x <= 257.52 ? [0, cent(x)] : [cent(x * 0.5), cent(x - cent(x * 0.5))];
  /* gli acconti INPS dell'anno dopo: sul reddito di quest'anno, ma con
     minimale e fascia dell'anno dopo (come li calcola l'INPS) */
  // l'INPS calcola l'acconto sul reddito arrotondato all'euro (verificato sulle rate pagate nel 2026)
  const inpsAccS1 = calcolaInpsCommercianti(Math.round(q1), true, appState.inpsAnte96.s1, appState.anno + 1).eccedenza;
  const inpsAccS2 = calcolaInpsCommercianti(Math.round(q2), appState.socio2Inps, appState.inpsAnte96.s2, appState.anno + 1).eccedenza;
  /* Acconti dell'anno dopo: per legge il 100%. Nelle Impostazioni si può indicare
     una percentuale più bassa (quanto si pensa di versare): vale solo se l'anno
     dopo non ha ancora dati, e accanto resta sempre scritta la cifra piena. */
  const pctAcc = (() => { const p = +imp().accontiPct; return p > 0 && p < 100 && !annoConDati(appState.anno + 1) ? p : 100; })();
  const ridotto = (x) => pctAcc === 100 ? x : cent(x * pctAcc / 100);
  const rigaPieni = (pieni) => pctAcc === 100 || pieni <= 0 ? '' :
    riga(`Acconti ridotti al ${fmtPct(pctAcc)} per tua scelta (Impostazioni). Per legge il 100% è:`, fmtEuro(pieni), 'text-amber-700');
  const righeVersamenti = (k, irpef, inpsEcc, add, rit = 0, inpsAcc = inpsEcc) => {
    // le ritenute subite riducono l'IRPEF da versare, e quindi anche gli acconti
    irpef = irpef - rit;
    /* Acconti dell'anno: quelli inseriti; se mancano, quelli dovuti in base
       all'anno prima (metodo storico), pagati o coperti dai crediti. */
    const a = accontiVersati(k), prec = precedente && precedente[k];
    const inseriti = ['irpef', 'inps', 'com'].some((c) => a[c] !== '' && a[c] != null);
    const stimati = !inseriti && prec ? prec.dett : null;
    const accIrpef = +(stimati || a).irpef || 0, accInps = +(stimati || a).inps || 0, accCom = +(stimati || a).com || 0;
    irpef = cent(irpef);
    const sIrpef = cent(irpef - accIrpef), sInps = cent(inpsEcc - accInps), sCom = cent(add.comunale - accCom);
    /* Acconto IRPEF: non è dovuto se l'imposta non supera 51,65 €; fino a
       257,52 € si versa tutto a novembre; oltre, 50% a giugno e 50% a novembre. */
    const baseAcc = Math.max(0, irpef) > 51.65 ? Math.max(0, irpef) : 0;
    const [accIrpef1, accIrpef2] = divisoAcconto(baseAcc);
    const meta = (x) => cent(x * 0.5);
    const acc1Pieno = cent(accIrpef1 + meta(inpsAcc) + cent(add.comunale * 0.3));
    const acc2Pieno = cent(accIrpef2 + inpsAcc - meta(inpsAcc));
    const acc1 = ridotto(acc1Pieno), acc2 = ridotto(acc2Pieno);
    const giugno = cent(Math.max(0, sIrpef) + Math.max(0, sInps) + add.regionale + Math.max(0, sCom) + acc1);
    // credito avanzato dall'anno prima: quello calcolato, oppure quello inserito (rigo RN36 meno RN37) se l'anno prima manca o è diverso
    const credIns = datoSocio(k, 'credPrec');
    const riporto = credIns != null ? cent(credIns) : prec ? prec.resto : 0;
    const crediti = cent(Math.max(0, -sIrpef) + Math.max(0, -sInps) + Math.max(0, -sCom) + riporto);
    versamenti[k] = { saldo: cent(giugno - acc1), acc1, acc2, riporto, stimati: !!stimati, rit, accVersati: cent(accIrpef + accInps + accCom), inpsSaldo: sInps,
      accPieni: cent(acc1Pieno + acc2Pieno), pctAcc,
      dett: { irpef: ridotto(baseAcc), inps: ridotto(inpsAcc), com: ridotto(cent(add.comunale * 0.3)) }, ...compensa(giugno, acc2, crediti, k) };
    return `<div class="mt-2 pt-3 border-t-2 border-dashed border-slate-200 space-y-2.5">` +
      titoloInps(`Versamenti F24 calcolati sul ${appState.anno}: si pagano nel ${annoDopo}`) +
      (rit > 0 ? riga('Ritenute d\'acconto attribuite:', '- ' + fmtEuro(rit), 'text-emerald-700') : '') +
      (stimati ? riga(`Acconti del ${appState.anno} (dovuti in base al ${appState.anno - 1}):`, fmtEuro(accIrpef + accInps + accCom), 'text-slate-500')
        : accIrpef + accInps + accCom > 0
        ? riga(`Acconti già versati nel ${appState.anno}:`, fmtEuro(accIrpef + accInps + accCom), 'text-slate-500')
        : riga(`Acconti versati nel ${appState.anno}:`, inseriti ? 'nessuno' : 'non inseriti', 'text-amber-700')) +
      (riporto > 0 ? riga(`Credito avanzato dal ${appState.anno - 1}:`, fmtEuro(riporto), 'text-emerald-700') : '') +
      riga(`Saldo IRPEF (giugno ${annoDopo}):`, importoSaldo(sIrpef), clsSaldo(sIrpef)) +
      (inpsEcc > 0 || accInps > 0 ? riga('Saldo INPS oltre il minimale:', importoSaldo(sInps), clsSaldo(sInps)) : '') +
      riga('Addizionale regionale (solo a saldo):', fmtEuro(add.regionale)) +
      riga('Saldo addizionale comunale:', importoSaldo(sCom), clsSaldo(sCom)) +
      riga(`1° acconto ${annoDopo} (giugno):`, fmtEuro(acc1)) +
      riga(`2° acconto ${annoDopo} (novembre):`, fmtEuro(acc2)) +
      rigaPieni(cent(acc1Pieno + acc2Pieno)) +
      righeCompensazione(giugno, acc2, crediti, -sIrpef > 5000, k);
  };
  /* I crediti dei saldi si usano nell'F24 (compensazione) per pagare quanto
     dovuto a giugno; quello che avanza copre il 2° acconto di novembre e poi
     resta disponibile. Ogni contribuente compensa solo i propri crediti. */
  /* Se nei dati dell'anno dopo c'è quanto credito è stato DAVVERO usato negli F24
     («compensato»), vale quello: il resto del credito resta disponibile. */
  const compensatoVero = (k) => { const v = k ? appState.fiscale[anno + 1]?.[k]?.compensato : null; return v === '' || v == null ? null : Math.max(0, +v || 0); };
  const compensa = (giugno, novembre, crediti, k) => {
    const vero = compensatoVero(k), usabile = vero == null ? crediti : Math.min(crediti, vero);
    const usatoGiu = cent(Math.min(usabile, giugno)), restoGiu = cent(crediti - usatoGiu);
    if (vero != null) { const usatoNov = cent(Math.min(cent(usabile - usatoGiu), novembre)), resto = cent(restoGiu - usatoNov);
      return { usatoGiu, usatoNov, resto, daGiu: cent(giugno - usatoGiu), daNov: cent(novembre - usatoNov) }; }
    const usatoNov = cent(Math.min(restoGiu, novembre)), resto = cent(restoGiu - usatoNov);
    return { usatoGiu, usatoNov, resto, daGiu: cent(giugno - usatoGiu), daNov: cent(novembre - usatoNov) };
  };
  const versamenti = {};   // per il riquadro del cruscotto
  const righeCompensazione = (giugno, novembre, crediti, avvisoVisto, k) => {
    const { usatoGiu, usatoNov, resto } = compensa(giugno, novembre, crediti, k);
    const totale = (lbl, v, cls) => `<div class="flex justify-between gap-3 text-sm"><span class="font-bold text-slate-900">${lbl}</span><span class="font-extrabold ${cls} whitespace-nowrap">${fmtEuro(v)}</span></div>`;
    if (crediti <= 0) return totale(`Da versare a giugno ${annoDopo}:`, giugno, 'text-indigo-600') + '</div>';
    return riga(`Dovuto a giugno ${annoDopo} prima della compensazione:`, fmtEuro(giugno), 'text-slate-500') +
      riga('Crediti usati in compensazione nell\'F24:', '- ' + fmtEuro(usatoGiu), 'text-emerald-700') +
      totale(`Da versare a giugno ${annoDopo}:`, cent(giugno - usatoGiu), 'text-indigo-600') +
      (usatoNov > 0 ? riga(`Credito usato per il 2° acconto di novembre:`, '- ' + fmtEuro(usatoNov), 'text-emerald-700') : '') +
      riga(`Da versare a novembre ${annoDopo}:`, fmtEuro(cent(novembre - usatoNov)), 'font-semibold text-slate-900') +
      (resto > 0 ? totale('Credito che resta ancora da usare:', resto, 'text-emerald-700') : '') +
      (avvisoVisto ? `<p class="text-[11px] text-slate-500">Per usare oltre 5.000 € di crediti IRPEF per pagare altre imposte o contributi serve il visto di conformità sulla dichiarazione; tra IRPEF e IRPEF (saldo con acconto) non serve.</p>` : '') +
      '</div>';
  };
  const titoloInps = (t) => `<p class="pt-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">${esc(t)}</p>`;
  const righeInps = (x, nome) => !x.totale ? riga(`INPS di ${esc(nome)}:`, 'non dovuto', 'text-slate-500') :
    titoloInps(`INPS di ${nome}`) +
    riga('INPS contributo fisso (minimale):', '- ' + fmtEuro(x.fisso), 'font-semibold text-rose-600') +
    (x.fascia1 > 0 ? riga(`INPS ${fmtPct(s.inpsAliq)} da ${fmtEuro(inpsAnno().min)} a ${fmtEuro(inpsAnno().fascia)}:`, '- ' + fmtEuro(x.fascia1), 'font-semibold text-rose-600') : '') +
    (x.fascia2 > 0 ? riga(`INPS ${fmtPct(s.inpsAliq2)} oltre ${fmtEuro(inpsAnno().fascia)}:`, '- ' + fmtEuro(x.fascia2), 'font-semibold text-rose-600') : '') +
    (x.oltreMassimale ? riga(`Oltre il massimale (${fmtEuro(x.massimale)}):`, 'niente INPS', 'font-semibold text-emerald-700') : '') +
    riga(`Totale INPS di ${esc(nome)}:`, '- ' + fmtEuro(x.totale), 'font-bold text-rose-700', 'pt-1 border-t border-slate-100');
  // l'INPS del collaboratore familiare lo paga il titolare, ma resta una posizione a parte
  const righeCollab = () => !inpsCollab ? '' :
    titoloInps(!s.collabNome || /^collaborat/i.test(s.collabNome) ? 'INPS del collaboratore familiare' : `INPS di ${s.collabNome} (collaboratore familiare)`) +
    riga('Contributo fisso (minimale), pagato dal titolare:', '- ' + fmtEuro(inpsCollab), 'font-semibold text-rose-600') +
    riga('Totale INPS collaboratore:', '- ' + fmtEuro(inpsCollab), 'font-bold text-rose-700', 'pt-1 border-t border-slate-100');
  const righeNetto = (quota, q, irap, ded, lq, tot, netto, inailSocio, extra = '') =>
    `<div class="mt-2 pt-3 border-t-2 border-dashed border-slate-200 space-y-2.5">` +
    titoloInps('Quanti soldi restano al socio') +
    `<p class="text-[11px] text-slate-500">Le imposte e l'INPS qui sopra sono calcolati sulla quota del reddito fiscale, prima dell'IRAP. Qui l'IRAP si toglie solo per contare i soldi che restano.</p>` +
    (risultato >= 0
      ? riga(`Quota del reddito fiscale SNC (${fmtPct(quota)}):`, fmtEuro(q), 'text-slate-700') +
        riga(`Quota IRAP della società (${fmtPct(quota)}):`, '- ' + fmtEuro(irap), 'font-semibold text-rose-600') +
        (ded > 0 ? riga('Deduzione 10% IRAP riaggiunta (non è una spesa):', '+ ' + fmtEuro(ded), 'font-semibold text-slate-700') : '')
      : '') +
    riga(`Soldi che restano dopo l'IRAP (${fmtPct(quota)}):`, fmtEuro(lq), 'font-bold text-slate-900', 'pt-1 border-t border-slate-100') +
    riga(`Totale imposte + INPS sul reddito ${anno} (sopra):`, '- ' + fmtEuro(tot), 'font-semibold text-rose-600') +
    extra +
    `<div class="flex justify-between gap-3 text-sm"><span class="font-bold text-slate-900">Netto sul reddito del ${anno}:</span><span class="font-extrabold ${netto < 0 ? 'text-rose-600' : 'text-emerald-700'} whitespace-nowrap">${fmtEuro(netto)}</span></div>` +
    `<div class="flex justify-between gap-3 text-sm"><span class="font-semibold text-slate-700">Netto al mese (÷ 12):</span><span class="font-bold ${netto < 0 ? 'text-rose-600' : 'text-emerald-700'} whitespace-nowrap">${fmtEuro(netto / 12)}</span></div>` +
    `<p class="text-[11px] text-slate-500">È il guadagno del ${anno} tolte le tasse calcolate sul ${anno}, anche se in buona parte si pagano nel ${annoDopo}. Quanto esce dal conto in ogni anno è nel Cruscotto, «Per anno di pagamento».</p>` +
    `</div>`;

  // quali contributi INPS riducono l'imponibile IRPEF, e da dove viene la cifra
  const rigaInpsDedotto = (k, pagato) => datoSocio(k, 'imponibileDich') != null
    ? riga('Imponibile IRPEF della dichiarazione (rigo RN4):', fmtEuro(datoSocio(k, 'imponibileDich')), 'text-slate-500')
    : inpsDedotto(k) != null
      ? riga(`Contributi INPS pagati nel ${anno} e dedotti (dichiarazione, rigo RP21):`, '- ' + fmtEuro(inpsDedotto(k)), 'text-emerald-700')
      : !(pagato > 0) ? ''
      : annoPrecConDati && precedente && precedente[k] && precedente[k].inpsSaldo != null
        ? riga(`Contributi INPS pagati nel ${anno} e dedotti (4ª rata fissa ${anno - 1}, 3 rate fisse ${anno}${quanteQuoteFisse(k) > 1 ? ` per ${quanteQuoteFisse(k)} persone` : ''}, saldo ${anno - 1} e acconti ${anno}):`, '- ' + fmtEuro(pagato), 'text-emerald-700')
        : riga(`Contributi INPS del ${anno} dedotti (senza il ${anno - 1} non si sa quanto è stato pagato nell'anno):`, '- ' + fmtEuro(pagato), 'text-amber-700');
  $('dettaglio-socio1').innerHTML =
    riga(`Quota del reddito fiscale SNC (${fmtPct(quotaS1())}):`, fmtEuro(q1), 'font-bold text-slate-900') +
    righeInps(inpsS1, s.s1Nome) +
    righeCollab() +
    rigaInpsDedotto('s1', inpsPagS1) +
    riga('Imponibile netto IRPEF:', fmtEuro(impIrpefS1), 'font-bold text-slate-800', 'pt-2 border-t border-slate-100') +
    riga('IRPEF lorda (scaglioni sull\'imponibile):', fmtEuro(irpefLorda(impIrpefS1))) +
    (impIrpefS1 > 0 && detrazioneImpresa(q1) > 0 ? riga(`Detrazione redditi d'impresa (sul reddito complessivo di ${fmtEuro(q1)}):`, '- ' + fmtEuro(Math.min(detrazioneImpresa(q1), irpefLorda(impIrpefS1))), 'text-emerald-700') : '') +
    (detrS1 > 0 ? riga('Altre detrazioni IRPEF:', '- ' + fmtEuro(detrS1), 'text-emerald-700') : '') +
    (saldoIrpefDich('s1') == null ? riga('IRPEF netta stimata:', fmtEuro(irpefS1))
      : riga('IRPEF netta dichiarata (saldo + acconti + ritenute):', fmtEuro(irpefS1), 'font-semibold text-slate-900') +
        riga('Stima dell\'app (non usata):', fmtEuro(irpefStimaS1), 'text-slate-400')) +
    righeAddiz(addizS1) +
    `<div class="flex justify-between gap-3 pt-3 border-t border-slate-200 text-sm"><span class="font-bold text-slate-900">Totale imposte + INPS${inpsCollab ? ' (con il collaboratore)' : ''}:</span><span class="font-extrabold text-rose-600 whitespace-nowrap">${fmtEuro(totS1)}</span></div>` +
    righeNetto(quotaS1(), q1, irapS1, dedS1, l1, totS1, nettoS1, inailS1, inpsS2PagatoDaS1 > 0 ? riga(`INPS fisso di ${esc(s.s2Nome)} pagato da te:`, '- ' + fmtEuro(inpsS2PagatoDaS1), 'font-semibold text-rose-600') : '') +
    righeVersamenti('s1', irpefS1, inpsS1.eccedenza, addizS1, ritS1, inpsAccS1);

  $('dettaglio-socio2').innerHTML =
    riga(`Quota del reddito fiscale SNC (${fmtPct(quotaS2())}):`, fmtEuro(q2), 'font-bold text-slate-900') +
    righeInps(inpsS2, s.s2Nome) +
    rigaInpsDedotto('s2', inpsPagS2) +
    riga('Imponibile netto IRPEF:', fmtEuro(impIrpefS2), 'font-bold text-slate-800', 'pt-2 border-t border-slate-100') +
    riga('IRPEF lorda (scaglioni sull\'imponibile):', fmtEuro(irpefLorda(impIrpefS2))) +
    (impIrpefS2 > 0 && detrazioneImpresa(q2) > 0 ? riga(`Detrazione redditi d'impresa (sul reddito complessivo di ${fmtEuro(q2)}):`, '- ' + fmtEuro(Math.min(detrazioneImpresa(q2), irpefLorda(impIrpefS2))), 'text-emerald-700') : '') +
    (detrS2 > 0 ? riga('Altre detrazioni IRPEF:', '- ' + fmtEuro(detrS2), 'text-emerald-700') : '') +
    (saldoIrpefDich('s2') == null ? riga('IRPEF netta stimata:', fmtEuro(irpefS2))
      : riga('IRPEF netta dichiarata (saldo + acconti + ritenute):', fmtEuro(irpefS2), 'font-semibold text-slate-900') +
        riga('Stima dell\'app (non usata):', fmtEuro(irpefStimaS2), 'text-slate-400')) +
    righeAddiz(addizS2) +
    `<div class="flex justify-between gap-3 pt-3 border-t border-slate-200 text-sm"><span class="font-bold text-slate-900">Totale imposte + INPS:</span><span class="font-extrabold text-rose-600 whitespace-nowrap">${fmtEuro(totS2)}</span></div>` +
    righeNetto(quotaS2(), q2, irapS2, dedS2, l2, totS2, nettoS2, inailS2, inpsS2PagatoDaS1 > 0 ? riga(`INPS fisso pagato da ${esc(s.s1Nome)}:`, '+ ' + fmtEuro(inpsS2PagatoDaS1), 'font-semibold text-emerald-700') : '') +
    righeVersamenti('s2', irpefS2, inpsS2.eccedenza, addizS2, ritS2, inpsAccS2);

  // tab INAIL: premio di ogni socio, totale tra i costi deducibili e le 4 rate
  $('inail-riepilogo').innerHTML = inailTot > 0
    ? (+inail.s1 > 0 ? riga(`Premio di ${esc(s.s1Nome)}:`, fmtEuro(+inail.s1), 'text-slate-700') : '') +
      (+inail.s2 > 0 ? riga(`Premio di ${esc(s.s2Nome)}:`, fmtEuro(+inail.s2), 'text-slate-700') : '') +
      `<div class="flex justify-between gap-3 pt-2 border-t border-slate-200"><span class="font-bold text-slate-900">INAIL ${appState.anno} tra i costi deducibili:</span><span class="font-extrabold text-rose-600 whitespace-nowrap">${fmtEuro(inailTot)}</span></div>` +
      (redditoDich != null ? riga('Il reddito dichiarato (quadro RN) lo comprende già.', '', 'text-slate-500') : '') +
      (() => { const r = cent(inailTot / 4), u = cent(inailTot - 3 * r);
        return '<p class="pt-2 text-xs font-bold uppercase text-slate-500">Se pagato in 4 rate <span class="normal-case font-normal">(dalla 2ª si aggiungono piccoli interessi)</span></p>' +
          [[2, 16], [5, 16], [8, 20], [11, 16]].map(([m, g], i) => riga(`${scadenza(appState.anno, m, g)}:`, fmtEuro(i < 3 ? r : u), 'text-slate-700')).join(''); })()
    : `<p class="text-slate-500">Nessun premio INAIL inserito per il ${appState.anno}.</p>`;

  $('dettaglio-societa').innerHTML =
    riga(risultato < 0 ? 'Perdita fiscale SNC (reddito fiscale):' : 'Reddito fiscale SNC (base di IRPEF e INPS dei soci):', fmtEuro(risultato), risultato < 0 ? 'font-bold text-rose-600' : 'font-bold text-slate-900') +
    (redditoDich != null ? riga('Dalle registrazioni sarebbe (non usato):', fmtEuro(risultatoConti), 'text-slate-500') : '') +
    (inailTot > 0 && redditoDich == null ? riga('di cui INAIL soci già dedotto:', fmtEuro(inailTot), 'text-slate-500') : '') +
    (dedIrap > 0 && redditoDich == null ? riga(`di cui 10% dell'IRAP versata nel ${appState.anno} (${fmtEuro(irapVersataAnno)}) già dedotto:`, fmtEuro(dedIrap), 'text-slate-500') : '') +
    (dedIrap > 0 && redditoDich == null ? riga('Deduzione 10% IRAP (riaggiunta: vale solo per IRPEF):', '+ ' + fmtEuro(dedIrap), 'font-semibold text-slate-700') : '') +
    (interessiPassivi > 0 ? riga('Interessi passivi (non deducibili IRAP):', '+ ' + fmtEuro(interessiPassivi), 'font-semibold text-slate-700') : '') +
    (irapDich != null
      ? riga('IRAP dichiarata (Modello IRAP, rigo IR21):', fmtEuro(irapSocieta), 'font-bold text-slate-900') +
        riga('Stima dell\'app (non usata):', fmtEuro(irapStimata), 'text-slate-500')
      : riga('Deduzione base IRAP stimata:', '- ' + fmtEuro(s.irapDed), 'font-semibold text-emerald-700') +
        riga(`IRAP (${fmtPct(s.irap)}):`, fmtEuro(irapSocieta), 'font-bold text-slate-900')) +
    `<div class="flex justify-between gap-3 pt-3 border-t border-slate-200 text-sm"><span class="font-bold text-slate-900">Imposta della società (IRAP):</span><span class="font-extrabold text-rose-600 whitespace-nowrap">${fmtEuro(impSocieta)}</span></div>` +
    (() => {
      const valIrap = fiscaleAnno().irap, prec = precedente && precedente.soc;
      const stimato = (valIrap === '' || valIrap == null) && prec;
      const acc = stimato ? cent(prec.acc1 + prec.acc2) : +valIrap || 0, saldo = cent(irapSocieta - acc);
      const [irapAcc1P, irapAcc2P] = divisoAcconto(irapSocieta > 51.65 ? irapSocieta : 0);   // stesse soglie dell'IRPEF
      const irapAcc1 = ridotto(irapAcc1P), irapAcc2 = ridotto(irapAcc2P);
      const riporto = prec ? prec.resto : 0, crediti = Math.max(0, -saldo) + riporto;
      versamenti.soc = { saldo: Math.max(0, saldo), acc1: irapAcc1, acc2: irapAcc2, riporto, stimati: !!stimato, rit: 0, accVersati: acc, accPieni: cent(irapAcc1P + irapAcc2P), pctAcc,
        ...compensa(cent(Math.max(0, saldo) + irapAcc1), irapAcc2, crediti, 'soc') };
      return `<div class="mt-2 pt-3 border-t-2 border-dashed border-slate-200 space-y-2.5">` +
        titoloInps(`IRAP: versamenti F24 calcolati sul ${appState.anno}, si pagano nel ${annoDopo}`) +
        (stimato ? riga(`Acconti IRAP del ${appState.anno} (dovuti in base al ${appState.anno - 1}):`, fmtEuro(acc), 'text-slate-500')
          : acc > 0 ? riga(`Acconti IRAP versati nel ${appState.anno}:`, fmtEuro(acc), 'text-slate-500')
          : riga(`Acconti IRAP versati nel ${appState.anno}:`, valIrap === '' || valIrap == null ? 'non inseriti' : 'nessuno', 'text-amber-700')) +
        (riporto > 0 ? riga(`Credito IRAP avanzato dal ${appState.anno - 1}:`, fmtEuro(riporto), 'text-emerald-700') : '') +
        riga(`Saldo IRAP (giugno ${annoDopo}):`, importoSaldo(saldo), clsSaldo(saldo)) +
        riga(`1° acconto IRAP ${annoDopo} (giugno):`, fmtEuro(irapAcc1)) +
        riga(`2° acconto IRAP ${annoDopo} (novembre):`, fmtEuro(irapAcc2)) +
        rigaPieni(cent(irapAcc1P + irapAcc2P)) +
        righeCompensazione(cent(Math.max(0, saldo) + irapAcc1), irapAcc2, crediti, false, 'soc');
    })();
  versamentiAnno[anno] = versamenti;

  /* il 10% dell'IRAP versata nell'anno (saldo dell'anno prima + acconti), ma
     non oltre gli interessi passivi: il calcolo si mostra tra parentesi */
  const dedLordo = cent(irapVersataAnno * 0.1);
  const testoDedIrap = `10% di ${fmtEuro(irapVersataAnno)} = ${fmtEuro(dedLordo)}` +
    (dedIrap < dedLordo ? `, ma non oltre gli interessi passivi di ${fmtEuro(interessiPassivi)}` : '');
  $('societa-catena').innerHTML =
    (redditoDich == null
      ? riga(`Ricavi lordi ${appState.anno} (IVA inclusa):`, fmtEuro(totRicaviLordi), 'text-slate-700') +
        riga(`IVA a debito ${appState.anno}:`, '- ' + fmtEuro(totIvaVendite), 'font-semibold text-rose-600') +
        (ricaviRinviati > 0 ? riga(`Ricavi rinviati dal ${anno - 1} (fatturati allora, merce consegnata nel ${anno}):`, '+ ' + fmtEuro(ricaviRinviati), 'font-semibold text-emerald-700') : '') +
        riga('Ricavi imponibili:', fmtEuro(ricaviAnno), 'font-semibold text-slate-900', 'pt-1 border-t border-slate-100') +
        riga(`Costi deducibili (${inailTot > 0 ? `con l'INAIL di ${fmtEuro(inailTot)}, ` : ''}senza IRAP):`, '- ' + fmtEuro(costiReali), 'font-semibold text-rose-600')
      : riga('Reddito dichiarato (quadro RN, INAIL già tolto):', fmtEuro(risultato), 'text-slate-700')) +
    (dedApplicata > 0 && redditoDich == null ? riga(`10% dell'IRAP versata nel ${appState.anno} (${testoDedIrap}), dedotto:`, '- ' + fmtEuro(dedApplicata), 'font-semibold text-rose-600') : '') +
    riga(risultato < 0 ? 'Perdita lorda società/Perdita fiscale:' : 'Utile lordo società/Reddito fiscale:', fmtEuro(risultato), risultato < 0 ? 'font-bold text-rose-600' : 'font-bold text-slate-900', 'pt-1 border-t border-slate-100') +
    riga(irapDich != null ? `IRAP ${appState.anno} dichiarata (Modello IRAP):` : `IRAP ${appState.anno} (${fmtPct(s.irap)}, calcolo qui accanto):`, '- ' + fmtEuro(irapSocieta), 'font-semibold text-rose-600') +
    (dedApplicata > 0 ? riga(`10% dell'IRAP riaggiunto (si deduce dalle tasse, ma non è una spesa):`, '+ ' + fmtEuro(dedApplicata), 'font-semibold text-emerald-700') : '') +
    `<div class="mt-2 pt-3 border-t-2 border-dashed border-slate-200 space-y-2.5">` +
    titoloInps(`Soldi che restano dopo l'IRAP (${fmtEuro(utileNettoSoc)}), per quota`) +
    riga(`${esc(s.s1Nome)} (${fmtPct(quotaS1())}):`, fmtEuro(l1), 'font-semibold text-slate-900') +
    riga(`${esc(s.s2Nome)} (${fmtPct(quotaS2())}):`, fmtEuro(l2), 'font-semibold text-slate-900') +
    `<p class="text-[11px] text-slate-500 pt-1">Queste quote dicono solo quanti soldi restano ai soci dopo l'IRAP. IRPEF, addizionali e INPS dei soci non si calcolano su queste quote: si calcolano sul reddito fiscale della SNC (${fmtEuro(risultato)}), cioè prima dell'IRAP, perché l'IRAP non si deduce (salvo il 10%). Il calcolo è nel tab Imposte Soci &amp; INPS.</p>` +
    `</div>`;

  // 6. Cruscotto
  $('kpi-ricavi').textContent = fmtEuro(totRicaviLordi);
  $('kpi-iva').textContent = fmtEuro(totIvaVendite);
  $('kpi-imp').textContent = fmtEuro(ricaviAnno);
  $('kpi-imp-sub').textContent = (ricaviRinviati > 0
    ? `Ricavi lordi - IVA a debito + ${fmtEuro(ricaviRinviati)} rinviati dal ${anno - 1} (fatturati allora, merce consegnata nel ${anno}).` : 'Ricavi lordi - IVA a debito.') + (totScontiTotale > 0
    ? ` Comprende ${fmtEuro(totScontiTotale)} di sconti fatti sul totale delle fatture: l'IVA resta quella scritta in fattura.` : '');
  // utili in verde (dal più scuro al più chiaro), in rosso se negativi
  const colore = (id, v, verde) => { $(id).classList.toggle(verde, v >= 0); $(id).classList.toggle('text-rose-600', v < 0); };
  $('kpi-costi').textContent = fmtEuro(costiReali);
  $('kpi-dedirap').textContent = fmtEuro(redditoDich != null ? dedIrapDich : dedIrap);
  $('kpi-dedirap-sub').textContent = redditoDich != null
    ? (dedIrapDichNum == null ? "Vale il reddito dichiarato, che comprende già l'eventuale deduzione: scrivi il rigo RF55 codice 12 nel tab Imposte Società."
      : dedIrapDich > 0 ? `Il 10% dell'IRAP versata nel ${appState.anno} è stato dedotto (dichiarazione, rigo RF55 codice 12). È già compreso nel reddito dichiarato.`
      : "Nella dichiarazione non c'è la deduzione (rigo RF55, codice 12).")
    : dedIrap > 0 ? `Il 10% dell'IRAP versata nel ${appState.anno} verrà dedotto (${testoDedIrap}).`
    : irapVersataAnno > 0 ? `Nessuna deduzione: spetta solo se la società ha interessi passivi.` : `Nessuna IRAP versata nel ${appState.anno}.`;
  $('kpi-utile').textContent = fmtEuro(risultato);
  colore('kpi-utile', risultato, 'text-emerald-800');
  $('kpi-utile-titolo').textContent = risultato < 0 ? 'Perdita lorda società/Perdita fiscale' : 'Utile lordo società/Reddito fiscale';
  $('kpi-utile-sub').textContent = 'Da qui si calcolano le tasse (IRAP, IRPEF, INPS e acconti).' + (redditoDich != null ? ' È il reddito dichiarato.' : '');
  $('kpi-soc').textContent = fmtEuro(impSocieta);
  $('kpi-soc-pct').textContent = risultato > 0 ? `${new Intl.NumberFormat('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(impSocieta / risultato * 100)}% dell'utile lordo/reddito fiscale` : '';
  $('kpi-soc-sub').textContent = 'IRAP pagata dalla società.';
  $('kpi-tasse').textContent = fmtEuro(caricoSoci);
  // quota dell'utile lordo della società che se ne va in imposte e INPS dei soci
  $('kpi-tasse-pct').textContent = risultato > 0
    ? `${new Intl.NumberFormat('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(caricoSoci / risultato * 100)}% dell'utile lordo/reddito fiscale`
    : 'Nessun utile su cui calcolare la percentuale';
  $('kpi-tasse-base').textContent = fmtEuro(risultato);
  $('kpi-netto-sub').textContent = `Guadagno da spartire tra i soci (${fmtPct(quotaS1())} e ${fmtPct(quotaS2())})` +
    (dedApplicata > 0 ? `. Comprende i ${fmtEuro(dedApplicata)} del 10% dell'IRAP: abbassano le tasse ma non sono una spesa.` : '');
  $('kpi-netto').textContent = fmtEuro(utileNettoSoci); colore('kpi-netto', utileNettoSoci, 'text-emerald-500');
  $('kpi-netto-pct').textContent = risultato > 0 ? `${new Intl.NumberFormat('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(utileNettoSoci / risultato * 100)}% dell'utile lordo/reddito fiscale` : '';
  { // giroconti e prelievi dei soci dell'anno (come nel tab «Giroconti/Prelievi Soci») e quello che resta dell'utile netto
    const vp = vociPrelieviSoci(appState.anno), presi = cent(vp.reduce((t, v) => t + (v.tipo === 'versamento' ? -v.netto : v.netto), 0) / 100);
    const pct = (x) => utileNettoSoci > 0 ? `${new Intl.NumberFormat('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(x / utileNettoSoci * 100)}% dell'utile netto soci` : '';
    const ultimo = movBanca().map((m) => m.data).filter((d) => annoDi(d) === appState.anno).sort().pop();
    $('kpi-prelievi').textContent = fmtEuro(presi);
    $('kpi-prelievi-pct').textContent = pct(presi);
    $('kpi-prelievi-sub').textContent = `Prelevamenti + giroconti − versamenti (${vp.length === 1 ? '1 movimento' : vp.length + ' movimenti'})` + (ultimo ? `, movimenti letti fino al ${fmtData(ultimo)}.` : ': nessun movimento del conto in questo anno.');
    const resta = cent(utileNettoSoci - presi);
    $('kpi-rimanente').textContent = fmtEuro(resta); colore('kpi-rimanente', resta, 'text-emerald-500');
    $('kpi-rimanente-pct').textContent = pct(resta);
  }

  const maxVal = Math.max(totRicaviLordi, 1);
  $('bars').innerHTML =
    barra('Ricavi lordi (IVA inclusa)', totRicaviLordi, totRicaviLordi > 0 ? 100 : 0, 'bg-slate-800', 'text-slate-900') +
    barra(`IVA a debito ${appState.anno} (va allo Stato)`, totIvaVendite, Math.abs(totIvaVendite) / maxVal * 100, 'bg-rose-300', 'text-rose-600') +
    barra(ricaviRinviati > 0 ? `Ricavi imponibili (senza IVA, con i rinviati dal ${anno - 1})` : 'Ricavi imponibili (senza IVA)', ricaviAnno, Math.abs(ricaviAnno) / maxVal * 100, 'bg-sky-600', 'text-sky-700') +
    barra('Costi deducibili (INAIL compreso, IRAP a parte)', costiReali, costiReali / maxVal * 100, 'bg-amber-500', 'text-amber-700') +
    (dedApplicata > 0 ? barra(`10% dell'IRAP versata nel ${appState.anno} (dedotto)`, dedApplicata, dedApplicata / maxVal * 100, 'bg-slate-400', 'text-slate-700') : '') +
    (risultato < 0
      ? barra('Perdita lorda società/Perdita fiscale', risultato, -risultato / maxVal * 100, 'bg-rose-500', 'text-rose-600')
      : barra('Utile lordo società/Reddito fiscale', risultato, risultato / maxVal * 100, 'bg-emerald-700', 'text-emerald-800')) +
    barra(`Imposta della società (IRAP) del ${appState.anno}`, impSocieta, impSocieta / maxVal * 100, 'bg-rose-500', 'text-rose-600') +
    barra(`Carico fiscale + INPS soci del ${appState.anno}`, caricoSoci, caricoSoci / maxVal * 100, 'bg-rose-600', 'text-rose-600') +
    barra(`Utile netto soci (dopo IRPEF, addizionali e INPS del ${appState.anno})`, utileNettoSoci, Math.abs(utileNettoSoci) / maxVal * 100, utileNettoSoci < 0 ? 'bg-rose-500' : 'bg-emerald-300', utileNettoSoci < 0 ? 'text-rose-600' : 'text-emerald-500');

  const scheda = (nome, quota, q, utile, irpef, inps, netto, collab = 0, altro = '') => `
    <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
      <div class="flex justify-between items-center gap-2">
        <span class="text-xs font-bold text-slate-800">${esc(nome)} (${fmtPct(quota)})</span>
        <span class="text-xs font-bold text-slate-900 whitespace-nowrap">${risultato >= 0 ? `${fmtEuro(q)} di reddito fiscale` : `${fmtEuro(utile)} di perdita`}</span>
      </div>
      ${risultato >= 0 ? `<p class="text-[11px] text-slate-500">IRPEF, addizionali e INPS si calcolano su questa quota, prima dell'IRAP.</p>` : ''}
      <div class="mt-2 flex justify-between text-xs text-slate-600"><span>IRPEF + addizionali:</span><span class="font-semibold text-slate-900">${fmtEuro(irpef)}</span></div>
      <div class="flex justify-between text-xs text-slate-600"><span>INPS ${esc(nome)}:</span><span class="font-semibold text-slate-900">${fmtEuro(inps)}</span></div>
      ${collab ? `<div class="flex justify-between text-xs text-slate-600"><span>INPS collaboratore familiare:</span><span class="font-semibold text-slate-900">${fmtEuro(collab)}</span></div>` : ''}
      ${altro}
      ${risultato >= 0 && cent(q - utile) ? `<div class="flex justify-between text-xs text-slate-600"><span>Quota IRAP della società${dedApplicata > 0 ? ' (tolto il 10% riaggiunto)' : ''}:</span><span class="font-semibold text-slate-900">${fmtEuro(cent(q - utile))}</span></div>` : ''}
      <div class="mt-1 pt-1.5 border-t border-slate-200 flex justify-between text-xs"><span class="font-semibold text-slate-700">Netto sul reddito ${appState.anno}:</span><span class="font-bold ${netto < 0 ? 'text-rose-600' : 'text-emerald-700'} whitespace-nowrap">${fmtEuro(netto)} · ${fmtEuro(netto / 12)}/mese</span></div>
    </div>`;
  const rs = (lbl, val, cls = 'text-slate-900') => `<div class="flex justify-between gap-3 text-xs text-slate-600"><span>${lbl}</span><span class="font-semibold ${cls} whitespace-nowrap">${fmtEuro(val)}</span></div>`;
  $('dash-societa').innerHTML = `<div class="p-3.5 rounded-xl bg-rose-50/60 border border-rose-100 space-y-1">
      ${rs(risultato < 0 ? 'Perdita lorda società/Perdita fiscale:' : 'Utile lordo società/Reddito fiscale:', risultato, 'text-slate-900')}
      ${rs(`IRAP ${appState.anno} (${fmtPct(s.irap)}):`, irapSocieta)}
      <div class="flex justify-between gap-3 text-xs"><span class="font-semibold text-slate-700">Imposta della società (IRAP):</span><span class="font-bold text-rose-600 whitespace-nowrap">${fmtEuro(impSocieta)}</span></div>
    </div>`;
  $('dash-soci').innerHTML =
    scheda(s.s1Nome, quotaS1(), q1, l1, irpefS1 + addS1, inpsS1.totale, nettoS1, inpsCollab,
      inpsS2PagatoDaS1 > 0 ? `<div class="flex justify-between text-xs text-slate-600"><span>INPS fisso di ${esc(s.s2Nome)}:</span><span class="font-semibold text-slate-900">${fmtEuro(inpsS2PagatoDaS1)}</span></div>` : '') +
    scheda(s.s2Nome, quotaS2(), q2, l2, irpefS2 + addS2, inpsS2.totale, nettoS2, 0,
      inpsS2PagatoDaS1 > 0 ? `<div class="flex justify-between text-xs text-slate-600"><span>di cui pagato da ${esc(s.s1Nome)}:</span><span class="font-semibold text-emerald-700">+ ${fmtEuro(inpsS2PagatoDaS1)}</span></div>` : '') +
    `<div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
      <div class="flex justify-between items-center gap-2">
        <span class="text-xs font-bold text-slate-800">${esc(s.collabNome || 'Collaboratore familiare')}</span>
        <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full ${appState.collabInps ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-700'}">${appState.collabInps ? 'Attivo (solo INPS)' : 'Cessato'}</span>
      </div>
      <p class="text-[11px] text-slate-500 mt-1">Nessun compenso. I contributi INPS si attivano nel tab Imposte Soci &amp; INPS.</p>
    </div>`;
  disegnaVersamentiDash(versamenti, annoDopo, s, ivaVers, {
    inps: { s1: inpsS1.fisso, s2: inpsS2.fisso, collab: inpsCollab, s2DaS1: inpsS2PagatoDaS1 > 0 },
    inail: { s1: +inail.s1 || 0, s2: +inail.s2 || 0 },
    carico: caricoSoci,
    irpefAdd: cent(irpefS1 + addS1 + irpefS2 + addS2),   // la parte di imposte del carico; il resto è INPS
    irap: irapSocieta,
  });
  risultatiAnno[anno] = { ricavi: ricaviAnno, costi: costiReali, reddito: risultato, irap: impSocieta, irpefAdd: cent(irpefS1 + addS1 + irpefS2 + addS2),
    carico: caricoSoci, netto: utileNettoSoci, pagamenti: pagamentiAnno[anno] || [] };
  risultatiAnno[anno].dich = { redditoConti: chiusuraUsata ? redditoChiusura : risultatoConti, s1: { q: q1, rit: ritS1, irpef: irpefS1, imponibile: impIrpefS1 }, s2: { q: q2, rit: ritS2, irpef: irpefS2, imponibile: impIrpefS2 } };
  disegnaAvvisiPolizze();
  disegnaBanca();
  disegnaPrelieviSoci();
  if (!profonditaCalcolo && !scenarioRinvio) disegnaScadenziari();
  if (!profonditaCalcolo && !scenarioRinvio) disegnaStrategia(provaRinvio);
  if (!profonditaCalcolo && !scenarioRinvio) disegnaDichiarazioni();
  ordinaPerData();
  applicaRicerche();
}

/* ---------------------------------------------------------------------------
   Strategia fiscale: fatture emesse nell'anno per lavori dell'anno dopo.
   Il ricavo segue la consegna (art. 109 TUIR), l'IVA resta nell'anno della fattura. */
const strategiaPossibile = (anno) => {   // con il bilancio o la dichiarazione dell'anno i ricavi sono già decisi
  const f = fiscaleAnno(anno), v = (x) => x !== '' && x != null;
  return !v(f.chiusura?.ricavi) && !v(f.soc?.reddito);
};
function fattureRinviateStrategia(anno) {
  const ids = new Set(appState.strategia.rinviate);
  const lista = appState.entrate.filter((x) => x.tipo === 'Fattura' && !x.nc && annoDi(x.data) === anno && ids.has(x.id));
  let imponibile = 0, iva = 0;
  for (const x of lista) { const b = calcEntrataBreakdown(x); imponibile += b.imponibile; iva += b.iva; }
  return { lista, imponibile: cent(imponibile), iva: cent(iva) };
}

function disegnaStrategia(prova) {
  const anno = appState.anno, dopo = anno + 1, base = risultatiAnno[anno], scelte = fattureRinviateStrategia(anno);
  const ids = new Set(appState.strategia.rinviate);
  const fatture = appState.entrate.filter((x) => x.tipo === 'Fattura' && !x.nc && annoDi(x.data) === anno).sort((a, b) => b.data.localeCompare(a.data));
  $('tbody-strategia').innerHTML = fatture.map((x) => { const b = calcEntrataBreakdown(x);
    return `<tr class="hover:bg-slate-50/80 ${ids.has(x.id) ? 'bg-amber-50/60' : ''}">
      <td class="py-2.5 px-4"><input type="checkbox" data-strategia-id="${x.id}" ${ids.has(x.id) ? 'checked' : ''} class="w-4 h-4 accent-amber-500" aria-label="Rinvia all'anno dopo"></td>
      <td class="py-2.5 px-4 whitespace-nowrap text-slate-600">${fmtData(x.data)}</td>
      <td class="py-2.5 px-4 min-w-[240px] text-slate-900">${esc(x.desc || '')}</td>
      <td class="py-2.5 px-4 text-right whitespace-nowrap font-semibold">${fmtEuro(b.imponibile)}</td>
      <td class="py-2.5 px-4 text-right whitespace-nowrap text-slate-600">${fmtEuro(b.iva)}</td></tr>`; }).join('') ||
    `<tr><td colspan="5" class="py-8 text-center text-slate-400 text-xs">Nessuna fattura emessa nel ${anno}.</td></tr>`;

  const avviso = (testo) => `<div class="bg-white p-5 rounded-2xl border border-dashed border-slate-300 text-sm text-slate-600">${testo}</div>`;
  if (!strategiaPossibile(anno)) { $('strategia-prospetti').innerHTML = avviso(`Per il ${anno} hai già inserito i ricavi del bilancio o il reddito dichiarato: i ricavi dell'anno sono quelli, e il confronto non serve più.`); return; }
  if (!scelte.lista.length || !prova || !base) { $('strategia-prospetti').innerHTML = avviso(`Nessuna fattura spuntata. Spunta qui sotto le fatture del ${anno} per lavori che farai nel ${dopo}: compaiono i prospetti.`); return; }

  const diff = (a, b) => { const d = cent(b - a); return Math.abs(d) < 0.005 ? '–' : (d < 0 ? '− ' : '+ ') + fmtEuro(Math.abs(d)); };
  const tabella = (titolo, sotto, righe, c1, c2) => `<div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
    <div class="p-5 border-b border-slate-200"><h3 class="text-base font-bold text-slate-900">${titolo}</h3><p class="text-xs text-slate-500">${sotto}</p></div>
    <div class="overflow-x-auto"><table class="w-full text-left border-collapse">
      <thead><tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
        <th class="py-3 px-4"></th><th class="py-3 px-4 text-right">${c1}</th><th class="py-3 px-4 text-right">${c2}</th><th class="py-3 px-4 text-right">Differenza</th></tr></thead>
      <tbody class="divide-y divide-slate-100 text-xs sm:text-sm">${righe.map(([nome, a, b, forte]) => `<tr class="${forte ? 'bg-slate-50 font-bold text-slate-900' : 'text-slate-700'}">
        <td class="py-2.5 px-4">${nome}</td><td class="py-2.5 px-4 text-right whitespace-nowrap">${fmtEuro(a)}</td>
        <td class="py-2.5 px-4 text-right whitespace-nowrap">${fmtEuro(b)}</td>
        <td class="py-2.5 px-4 text-right whitespace-nowrap ${cent(b - a) < 0 ? 'text-emerald-700' : ''}">${diff(a, b)}</td></tr>`).join('')}</tbody>
    </table></div></div>`;
  const c1 = `Tutte nel ${anno}`, c2 = `Spuntate nel ${dopo}`;
  const tasse = (r) => cent(r.carico + r.irap);
  const p1 = tabella(`Imposte Anno ${anno}`, `Stima dell'app sui dati di oggi. Imposte e INPS sono quelle calcolate sul reddito del ${anno}, senza gli acconti del ${dopo}.`, [
    ['Ricavi imponibili', base.ricavi, prova.ricavi], ['Costi', base.costi, prova.costi], ['Reddito fiscale della società', base.reddito, prova.reddito],
    ['IRPEF e addizionali dei soci', base.irpefAdd, prova.irpefAdd], ['INPS dei soci (fisso e sul reddito)', cent(base.carico - base.irpefAdd), cent(prova.carico - prova.irpefAdd)],
    ['IRAP della società', base.irap, prova.irap], [`Totale imposte e INPS sul ${anno}`, tasse(base), tasse(prova), true], ['Utile netto dei soci', base.netto, prova.netto],
  ], c1, c2);

  // F24 che escono dal conto nell'anno dopo (IVA esclusa), per data e voce
  const delDopo = (r) => r.pagamenti.filter((p) => p.voce !== 'IVA' && p.data.getFullYear() === dopo);
  const chiavi = new Map();
  for (const [k, r] of [[0, base], [1, prova]]) for (const p of delDopo(r)) {
    const acconto = new RegExp(`acconto ${dopo}`).test(p.rif || ''), nome = /rata/.test(p.rif || '') ? `INPS fisso, ${p.rif}` : p.rif || p.voce;
    const id = +p.data + '|' + nome;
    if (!chiavi.has(id)) chiavi.set(id, { data: p.data, nome, acconto, v: [0, 0] });
    chiavi.get(id).v[k] += p.importo;
  }
  const scad = [...chiavi.values()].sort((a, b) => a.data - b.data || a.acconto - b.acconto || a.nome.localeCompare(b.nome));
  const giorno = (d) => d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
  const tot = (k, soloAcc) => cent(scad.filter((x) => !soloAcc || x.acconto).reduce((t, x) => t + x.v[k], 0));
  const p2 = tabella(`F24 da pagare nel ${dopo} per Anno d'Imposta ${anno}`, `Versamenti che nascono dai conti del ${anno}, per soci e società insieme. IVA, INAIL e INPS fisso del ${dopo} non ci sono: oggi non si conoscono.`, [
    ...scad.map((x) => [`<span class="inline-block w-28 text-slate-500">${giorno(x.data)}</span>${esc(x.nome)}`, cent(x.v[0]), cent(x.v[1])]),
    [`Totale F24 nel ${dopo}`, tot(0), tot(1), true], [`di cui acconti ${dopo} (si scalano dalle tasse del ${dopo})`, tot(0, true), tot(1, true)],
  ], c1, c2);

  const n = scelte.lista.length;
  const p3 = `<div class="bg-white p-5 rounded-2xl border border-amber-200 shadow-xs">
    <h3 class="text-base font-bold text-slate-900">Cosa passa al ${dopo}</h3>
    <div class="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div><p class="text-[11px] font-bold uppercase text-slate-500">Ricavi rinviati al ${dopo}</p><p class="text-xl font-extrabold text-slate-900">${fmtEuro(scelte.imponibile)}</p><p class="text-xs text-slate-500">${n === 1 ? '1 fattura' : n + ' fatture'}, senza IVA</p></div>
      <div><p class="text-[11px] font-bold uppercase text-slate-500">IVA che resta nel ${anno}</p><p class="text-xl font-extrabold text-slate-900">${fmtEuro(scelte.iva)}</p><p class="text-xs text-slate-500">Nel ${dopo} non si paga di nuovo</p></div>
      <div><p class="text-[11px] font-bold uppercase text-slate-500">Tasse in meno sul ${anno}</p><p class="text-xl font-extrabold text-emerald-700">${fmtEuro(cent(tasse(base) - tasse(prova)))}</p><p class="text-xs text-slate-500">Non sono cancellate: vedi sotto</p></div>
    </div>
    <ul class="mt-4 space-y-1 text-xs text-slate-600 list-disc pl-5">
      <li>Nel ${dopo} questi ricavi si sommano a quelli dell'anno, insieme alle fatture dei fornitori per la stessa merce: paghi sul guadagno del lavoro, non sull'intero incasso.</li>
      <li>Le tasse su quel guadagno arrivano con il saldo ${dopo}, a giugno ${dopo + 1}.</li>
      <li>Tieni le conferme d'ordine e i documenti di consegna dei fornitori: mostrano che la merce è arrivata nel ${dopo}.</li>
      <li>Quando inserirai i ricavi del bilancio ${anno} nel tab «Imposte Società», tutta l'app userà quelle cifre e questo confronto si chiuderà.</li>
    </ul></div>`;
  $('strategia-prospetti').innerHTML = p3 + p1 + p2;
}
document.addEventListener('change', (e) => {
  const id = e.target.dataset && e.target.dataset.strategiaId;
  if (!id) return;
  const r = appState.strategia.rinviate.filter((x) => String(x) !== id);
  if (e.target.checked) r.push(isNaN(+id) ? id : +id);
  appState.strategia.rinviate = r;
  saveState(); renderAll();
});

// ---------------------------------------------------------------------------
// Comandi dal menu dell'app desktop
// ---------------------------------------------------------------------------
if (DESKTOP && window.gestionale.onMenu) {
  window.gestionale.onMenu((cmd) => {
    if (cmd === 'esporta') exportDataJSON();
    else if (cmd === 'importa') importDataJSON();
    else if (cmd === 'impostazioni') openSettings();
    else if (cmd === 'stampa') window.print();
    else if (cmd === 'modifica-descrizione') apriModificaDescrizione();
    else if (cmd === 'ripristina-descrizione') ripristinaDescrizione();
  });
}

// ---------------------------------------------------------------------------
// Descrizioni dei riquadri modificabili (tasto destro → Modifica)
// ---------------------------------------------------------------------------
/* Si possono cambiare i testi di un riquadro (titolo, spiegazione, voci di tabella), non le cifre.
   La modifica è legata alla sezione e al testo originale senza le cifre: così resta
   valida quando cambiano anno e importi, e sparisce da sola se l'app cambia la frase. */
const NUM_DESC = /\d+(?:[.,]\d+)*/g;
const descNorm = (t) => t.replace(/\s+/g, ' ').trim().replace(NUM_DESC, '#');
/* Le cifre dentro una descrizione restano dell'app: nel testo salvato ogni numero
   dell'originale diventa un segnaposto (⟦0⟧, ⟦1⟧…) e a ogni disegno si rimette
   il numero calcolato in quel momento. Un numero scritto a mano resta com'è. */
function descModello(testo, originale) {
  const nums = originale.match(NUM_DESC) || [];
  const usati = new Set();
  return testo.replace(/[⟦⟧]/g, '').replace(NUM_DESC, (n) => {
    const i = nums.findIndex((x, k) => x === n && !usati.has(k));
    if (i < 0) return n;
    usati.add(i);
    return '⟦' + i + '⟧';
  });
}
function descRiempi(modello, originale) {
  const nums = originale.match(NUM_DESC) || [];
  return modello.replace(/⟦(\d+)⟧/g, (_, i) => nums[+i] ?? '');
}
/* Modificabili: le frasi di spiegazione, i titoli dei riquadri (h2-h4 e le etichette
   in maiuscolo) e i testi delle tabelle (intestazioni e voci scritte dall'app).
   Non lo sono cifre e date, moduli e pulsanti, né le righe degli elenchi di documenti
   e movimenti: quelle sono dati, si cambiano dalla loro scheda. */
const DESC_SEL = 'p, h2, h3, h4, th, td';
const DESC_DATI = 'tbody[id^="tbody-"], #prelievi-elenchi, [id^="scad-"]';
const descOrigEl = (el) => el.querySelector(':scope > span[data-desc-orig]');
const descVisEl = (el) => el.querySelector(':scope > span[data-desc-vis]');
function descEditabile(el) {
  const p = el && el.closest ? el.closest(DESC_SEL) : null;
  if (!p || !p.closest('.tab-content') || p.closest('form, button, label, a')) return null;
  const cella = p.closest('td');
  if (cella && cella.closest(DESC_DATI)) return null;
  if (descOrigEl(p)) return p;
  if (p.querySelector('input, select, textarea, button, a, p, div, ul, table, svg')) return null;
  const t = p.textContent.replace(/\s+/g, ' ').trim();
  const lettere = (x) => x.replace(/[^A-Za-zÀ-ÿ]/g, '').length;
  if (p.matches('h2, h3, h4, th, td') || /\buppercase\b/.test(p.className)) return lettere(t) >= 3 ? p : null;
  if (/font-(extra)?bold|font-semibold|text-2xl|text-xl|text-lg/.test(p.className)) return null;
  if (lettere(t) < 20) return null;
  const dp = t.indexOf(': ');
  if (dp > 0 && dp <= 40 && lettere(t.slice(dp)) < 30) return null;     // «Scadenza: lun 18 maggio 2026», «Fatture nell'anno: 45»
  return p;
}
const chiaveDesc = (p, testo) => p.closest('.tab-content').id + '|' + descNorm(testo);
/* Il testo originale non si butta: resta nascosto dentro l'elemento, così l'app continua
   ad aggiornarne anno e cifre, e il testo modificato li riprende a ogni disegno. */
function applicaDescrizioni() {
  const d = appState.descrizioni || {};
  if (!Object.keys(d).length && !document.querySelector('[data-desc-orig]')) return;
  document.querySelectorAll('.tab-content :is(' + DESC_SEL + ')').forEach((p) => {
    const o = descOrigEl(p);
    if (o) {
      const m = d[chiaveDesc(p, o.textContent)], v = descVisEl(p);
      if (m != null && v) { const t = descRiempi(m, o.textContent); if (v.textContent !== t) v.textContent = t; return; }
      if (v) v.remove();                                           // modifica tolta: torna l'originale
      o.replaceWith(...o.childNodes);
      return;
    }
    if (!descEditabile(p)) return;
    const m = d[chiaveDesc(p, p.textContent)];
    if (m == null) return;
    const s = document.createElement('span'), v = document.createElement('span');
    s.dataset.descOrig = '1'; s.hidden = true; s.append(...p.childNodes);
    v.dataset.descVis = '1'; v.textContent = descRiempi(m, s.textContent);
    p.append(s, v);
  });
}
let descInCorso = null;       // paragrafo su cui si è fatto clic col tasto destro
let descAttesa = false;
new MutationObserver(() => {
  if (descAttesa) return;
  descAttesa = true;
  queueMicrotask(() => { descAttesa = false; applicaDescrizioni(); });
}).observe(document.querySelector('main'), { childList: true, subtree: true, characterData: true });
document.addEventListener('contextmenu', (e) => {
  descInCorso = e.defaultPrevented ? null : descEditabile(e.target);
  // il menu lo disegna l'app desktop: deve sapere se aggiungere «Modifica»
  if (DESKTOP && window.gestionale.menuDescrizione) window.gestionale.menuDescrizione(!descInCorso ? 0 : descOrigEl(descInCorso) ? 2 : 1);
});
function apriModificaDescrizione() {
  if (!descInCorso || !descInCorso.isConnected) return;
  $('desc-testo').value = (descVisEl(descInCorso) || descInCorso).textContent.replace(/\s+/g, ' ').trim();
  $('desc-ripristina').classList.toggle('hidden', !descOrigEl(descInCorso));
  apri($('desc-modal'));
  $('desc-testo').focus();
}
function salvaDescrizione(testo) {
  const p = descInCorso;
  chiudi($('desc-modal'));
  if (!p || !p.isConnected) return;
  const orig = (descOrigEl(p) || p).textContent;
  const k = chiaveDesc(p, orig);
  appState.descrizioni = { ...(appState.descrizioni || {}) };
  if (testo == null || !testo.trim()) delete appState.descrizioni[k]; else appState.descrizioni[k] = descModello(testo.trim(), orig);
  saveState();
  applicaDescrizioni();
  renderAll();               // i testi originali con anno e nomi si ridisegnano
}
const ripristinaDescrizione = () => { if (descInCorso && descOrigEl(descInCorso)) salvaDescrizione(null); };

// ---------------------------------------------------------------------------
// Ricerca nelle tabelle
// ---------------------------------------------------------------------------
/* Ogni tab con un elenco ha la sua barra di ricerca: filtra le righe dell'anno
   aperto per descrizione, cliente o fornitore, Partita IVA, data o importo
   (più parole: devono esserci tutte) e conta i risultati negli altri anni.
   Ctrl+F porta alla barra del tab aperto, Esc la svuota. */
const RICERCHE = [
  { tbody: 'tbody-fatture', tipo: 'entrata', voci: () => appState.entrate.filter((x) => x.tipo === 'Fattura' && !x.nc), ph: 'Cerca cliente, numero, data o importo…' },
  { tbody: 'tbody-notecredito', tipo: 'entrata', voci: () => appState.entrate.filter((x) => x.tipo === 'Fattura' && x.nc), ph: 'Cerca cliente, numero, data o importo…' },
  { tbody: 'tbody-corrispettivi', tipo: 'entrata', voci: () => appState.entrate.filter((x) => x.tipo !== 'Fattura'), ph: 'Cerca mese, data o importo…' },
  { tbody: 'tbody-fornitori', tipo: 'acquisto', voci: () => appState.acquisti.filter((x) => x.sezione === 'fornitori'), ph: 'Cerca fornitore, numero, data o importo…' },
  { tbody: 'tbody-estero', tipo: 'acquisto', voci: () => appState.acquisti.filter((x) => x.sezione === 'estero'), ph: 'Cerca fornitore, numero, data o importo…' },
  { tbody: 'tbody-acquisti', tipo: 'acquisto', voci: () => appState.acquisti.filter((x) => !['fornitori', 'estero', 'polizze', 'carta', 'scalare'].includes(x.sezione)), ph: 'Cerca spesa, fornitore, categoria, data o importo…' },
  { tbody: 'tbody-polizze', tipo: 'acquisto', voci: () => appState.acquisti.filter((x) => x.sezione === 'polizze'), ph: 'Cerca compagnia, polizza, data o importo…', riquadri: (lista, filtrata) => riquadriPolizze(lista, filtrata) },
  { tbody: 'tbody-scalare', tipo: 'acquisto', voci: () => appState.acquisti.filter((x) => x.sezione === 'scalare'), ph: 'Cerca interessi, oneri, data o importo…', riquadri: (lista, filtrata) => riquadriScalare(lista, filtrata), colonne: 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4' },
  { tbody: 'tbody-carta', tipo: 'acquisto', voci: () => appState.acquisti.filter((x) => x.sezione === 'carta'), ph: 'Cerca esercente, data o importo…', riquadri: (lista, filtrata) => riquadriCarta(lista, filtrata), colonne: 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4' },
  { tbody: 'tbody-parcelle', tipo: 'parcella', voci: () => appState.parcelle, ph: 'Cerca professionista, numero, data o importo…' },
  { tbody: 'tbody-banca', tipo: 'banca', voci: () => appState.banca.movimenti, ph: 'Cerca descrizione, voce, data o importo…', riquadri: (lista, filtrata) => riquadriBanca(lista, filtrata) },
];
const normTesto = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').toLowerCase();
const importoTesti = (n) => {
  const v = Math.round((+n || 0) * 100) / 100;
  return [fmtEuro(v), v.toFixed(2).replace('.', ','), String(v).replace('.', ',')];
};
const NOMI_REGIME = { IT_22: 'IVA 22%', IT_10: 'IVA 10%', IT_4: 'IVA 4%', ESENTE: 'esente', CH_ART8: 'Svizzera art. 8', UE_ART41: 'UE art. 41' };

function testoVoce(tipo, x) {
  const parti = [x.desc, fmtData(x.data), x.data, x.compagnia, x.numero, x.dal && fmtData(x.dal), x.al && fmtData(x.al)];
  const cp = controparteDi(tipo, x);
  if (cp) parti.push(cp.nome, cp.piva);
  if (tipo === 'banca') {
    return normTesto([x.descrizione, fmtData(x.data), x.data, x.valuta && fmtData(x.valuta), ...importoTesti(Math.abs(x.c) / 100), CATEGORIE_BANCA[categoriaBanca(x)].nome, x.c > 0 ? 'entrata' : 'uscita'].filter(Boolean).join(' | '));
  }
  if (tipo === 'entrata') {
    const b = calcEntrataBreakdown(x);
    parti.push(...importoTesti(b.imponibile), ...importoTesti(b.iva), ...importoTesti(b.totale), NOMI_REGIME[x.regime]);
  } else if (tipo === 'acquisto') {
    const b = calcAcquistoBreakdown(x);
    parti.push(...importoTesti(b.imponibile), ...importoTesti(b.ivaDocumento), ...importoTesti(b.imponibile + b.ivaDocumento),
      ...importoTesti(b.ivaDetraibile), ...importoTesti(b.costoDeducibile), b.rule.label, b.notaEstero);
  } else {
    const b = calcParcella(x);
    parti.push(...importoTesti(b.imponibileIva), ...importoTesti(b.iva), ...importoTesti(b.totale), ...importoTesti(b.ritenuta), ...importoTesti(b.netto), x.regime);
  }
  if (x.xml) parti.push('xml');
  return normTesto(parti.filter(Boolean).join(' | '));
}
const trovata = (testo, parole) => parole.every((p) => testo.includes(p));

function installaRicerche() {
  const lente = '<svg aria-hidden="true" viewBox="0 0 20 20" class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" fill="none" stroke="currentColor" stroke-width="2"><circle cx="8.5" cy="8.5" r="5.5"/><path d="m13 13 4.5 4.5" stroke-linecap="round"/></svg>';
  for (const r of RICERCHE) {
    const card = $(r.tbody).closest('.rounded-2xl');
    if (!card || card.querySelector('[data-cerca]')) continue;
    const barra = document.createElement('div');
    barra.className = 'px-5 py-3 border-b border-slate-200 bg-slate-50/60 flex flex-wrap items-center gap-x-3 gap-y-1.5 no-print';
    barra.innerHTML = `<label class="relative flex-1 min-w-[200px] max-w-md">
        <span class="sr-only">Cerca</span>${lente}
        <input type="search" data-cerca="${r.tbody}" placeholder="${esc(r.ph)}" autocomplete="off" spellcheck="false"
          class="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-amber-500 outline-none" />
      </label>
      <span data-cerca-esito="${r.tbody}" class="text-xs text-slate-500" aria-live="polite"></span>`;
    card.firstElementChild.after(barra);
    const riquadri = document.createElement('div');
    riquadri.dataset.riquadri = r.tbody;
    riquadri.className = r.colonne || 'grid grid-cols-1 sm:grid-cols-3 gap-4';
    card.before(riquadri);
  }
}

/* Ordine per data delle tabelle: cliccando l'intestazione «Data» si passa
   dalla meno recente alla più recente e viceversa. La scelta resta salvata
   (per tabella) su questo computer. */
const TABELLE_DATA = ['tbody-fatture', 'tbody-notecredito', 'tbody-corrispettivi', 'tbody-fornitori', 'tbody-estero', 'tbody-acquisti', 'tbody-polizze', 'tbody-scalare', 'tbody-carta', 'tbody-parcelle', 'tbody-banca'];
let ordineDate = {};
try { ordineDate = JSON.parse(localStorage.getItem('ordineDate') || '{}') || {}; } catch (_) { ordineDate = {}; }
function dataDiVoce(rif) {
  const [t, id] = String(rif).split(':');
  const lista = t === 'entrata' ? appState.entrate : t === 'parcella' ? appState.parcelle : t === 'banca' ? appState.banca.movimenti : appState.acquisti;
  const x = lista.find((v) => String(v.id) === id);
  return x ? String(x.data || '') : '';
}
function ordinaPerData() {
  for (const tb of TABELLE_DATA) {
    const el = $(tb);
    if (!el) continue;
    const recentiPrima = ordineDate[tb] === 'desc';
    // gruppi: un'intestazione (i mesi della carta) e le sue righe; senza intestazioni un gruppo solo
    const gruppi = [];
    let g = null;
    for (const tr of [...el.children]) {
      if (tr.hasAttribute('data-gruppo')) { g = { testa: tr, righe: [] }; gruppi.push(g); }
      else if (tr.dataset.voce) { if (!g) { g = { testa: null, righe: [] }; gruppi.push(g); } g.righe.push(tr); }
    }
    if (!gruppi.length) continue;
    const chiave = (tr) => dataDiVoce(tr.dataset.voce) + '|' + String(tr.dataset.voce.split(':')[1]).padStart(16, '0');
    for (const x of gruppi) {
      x.righe.sort((a, b) => chiave(a).localeCompare(chiave(b)));
      if (recentiPrima) x.righe.reverse();
      x.min = x.righe.length ? chiave(x.righe[recentiPrima ? x.righe.length - 1 : 0]) : '';
    }
    gruppi.sort((a, b) => a.min.localeCompare(b.min));
    if (recentiPrima) gruppi.reverse();
    for (const x of gruppi) { if (x.testa) el.appendChild(x.testa); x.righe.forEach((tr) => el.appendChild(tr)); }
  }
  aggiornaIntestazioniData();
}
function aggiornaIntestazioniData() {
  for (const tb of TABELLE_DATA) {
    const th = $(tb) && $(tb).closest('table').querySelector('thead th');
    if (!th) continue;
    if (!th.dataset.etichetta) th.dataset.etichetta = th.textContent.trim();
    const desc = ordineDate[tb] === 'desc';
    th.innerHTML = `<button type="button" data-ordina-data="${tb}" class="inline-flex items-center gap-1 uppercase font-bold hover:text-slate-900 transition" title="Clicca per invertire l'ordine">${esc(th.dataset.etichetta)} <span aria-hidden="true">${desc ? '↓' : '↑'}</span><span class="normal-case font-semibold text-slate-400">${desc ? 'più recenti prima' : 'meno recenti prima'}</span></button>`;
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ordina-data]');
  if (!b) return;
  const tb = b.dataset.ordinaData;
  ordineDate[tb] = ordineDate[tb] === 'desc' ? 'asc' : 'desc';
  try { localStorage.setItem('ordineDate', JSON.stringify(ordineDate)); } catch (_) {}
  ordinaPerData();
});

function applicaRicerche() {
  for (const r of RICERCHE) {
    const input = document.querySelector(`[data-cerca="${r.tbody}"]`);
    if (!input) continue;
    const esito = document.querySelector(`[data-cerca-esito="${r.tbody}"]`);
    const tb = $(r.tbody);
    tb.querySelectorAll('[data-nessuno]').forEach((el) => el.remove());
    const parole = normTesto(input.value).split(' ').filter(Boolean);
    const righe = [...tb.querySelectorAll('tr[data-voce]')];
    // la riga «nessun movimento» resta solo senza ricerca
    tb.querySelectorAll('tr:not([data-voce])').forEach((tr) => tr.classList.toggle('hidden', parole.length > 0));
    const voci = r.voci();
    if (!parole.length) {
      righe.forEach((tr) => tr.classList.remove('hidden')); esito.textContent = '';
      disegnaRiquadri(r, voci.filter((x) => annoDi(x.data) === appState.anno), false);
      continue;
    }
    const visibili = [];
    const perRif = new Map(voci.map((x) => [`${r.tipo}:${x.id}`, x]));
    let n = 0;
    for (const tr of righe) {
      const x = perRif.get(tr.dataset.voce);
      const ok = !!x && trovata(testoVoce(r.tipo, x), parole);
      tr.classList.toggle('hidden', !ok);
      if (ok) { n++; visibili.push(x); }
    }
    disegnaRiquadri(r, visibili, true);
    const altri = new Map();
    for (const x of voci) {
      const a = annoDi(x.data);
      if (a && a !== appState.anno && trovata(testoVoce(r.tipo, x), parole)) altri.set(a, (altri.get(a) || 0) + 1);
    }
    let html = `<strong class="text-slate-800">${n}</strong> ${n === 1 ? 'risultato' : 'risultati'} su ${righe.length} nel ${appState.anno}`;
    if (altri.size) html += ' · anche ' + [...altri].sort((a, b) => b[0] - a[0])
      .map(([a, k]) => `<button type="button" data-action="cerca-anno" data-anno="${a}" class="text-amber-700 font-semibold hover:underline">${k} nel ${a}</button>`).join(', ');
    esito.innerHTML = html;
    if (!n) {
      const col = tb.closest('table').querySelectorAll('thead th').length;
      tb.insertAdjacentHTML('beforeend', `<tr data-nessuno><td colspan="${col}" class="py-8 text-center text-slate-400 text-xs">Nessun risultato per «${esc(input.value.trim())}» nel ${appState.anno}.</td></tr>`);
    }
  }
}

/* Riquadri sopra ogni tabella: totale, imponibile e IVA delle righe che si
   vedono (tutto l'anno, o solo i risultati della ricerca). */
function sommeVoci(tipo, lista) {
  const t = { totale: 0, imponibile: 0, iva: 0, det: 0, rc: 0, netto: 0, ritenuta: 0, n: lista.length };
  for (const x of lista) {
    if (tipo === 'entrata') {
      const b = calcEntrataBreakdown(x);
      t.totale += b.totale; t.imponibile += b.imponibile; t.iva += b.iva;
    } else if (tipo === 'acquisto') {
      const b = calcAcquistoBreakdown(x);
      t.totale += b.imponibile + b.ivaDocumento; t.imponibile += b.imponibile; t.iva += b.ivaDocumento;
      t.det += b.ivaDetraibile; t.rc += b.ivaDebitoRC;
    } else {
      const b = calcParcella(x);
      t.totale += b.totale; t.imponibile += b.imponibileIva; t.iva += b.iva; t.netto += b.netto; t.ritenuta += b.ritenuta;
    }
  }
  return t;
}

function disegnaRiquadri(r, lista, filtrata) {
  const box = document.querySelector(`[data-riquadri="${r.tbody}"]`);
  if (!box) return;
  if (r.riquadri) { box.innerHTML = r.riquadri(lista, filtrata); return; }
  const t = sommeVoci(r.tipo, lista);
  const corr = r.tbody === 'tbody-corrispettivi';
  const quante = corr ? (t.n === 1 ? 'registrazione' : 'registrazioni') : r.tbody === 'tbody-notecredito' ? (t.n === 1 ? 'nota di credito' : 'note di credito') : r.tipo === 'parcella' ? (t.n === 1 ? 'parcella' : 'parcelle') : (t.n === 1 ? 'fattura' : 'fatture');
  const dove = filtrata ? ' · solo i risultati della ricerca' : ` nel ${appState.anno}`;
  let subTot = `${t.n} ${quante}${dove}`;
  let titIva = 'IVA', colIva = 'text-slate-900', subIva = '', subImp = 'Senza IVA';
  if (r.tbody === 'tbody-notecredito') { titIva = 'IVA a debito stornata'; colIva = 'text-emerald-700'; subIva = 'Si toglie dall\'IVA da versare'; subImp = 'Ricavi senza IVA stornati'; }
  else if (r.tipo === 'entrata') { titIva = 'IVA a debito'; colIva = 'text-rose-600'; subIva = 'Da versare con la liquidazione'; }
  else if (r.tipo === 'acquisto') {
    titIva = 'IVA delle fatture';
    subIva = `Detraibile <strong class="text-emerald-700">${fmtEuro(t.det)}</strong>` + (t.rc ? ` · reverse charge ${fmtEuro(t.rc)}` : '');
  } else {
    titIva = 'IVA delle parcelle';
    subImp = 'Onorario + cassa';
    subTot += ` · pagato a lui ${fmtEuro(t.netto)} + ritenuta ${fmtEuro(t.ritenuta)}`;
  }
  const cella = (titolo, valore, sub, colore, forte) => `<div class="bg-white rounded-2xl border ${filtrata ? 'border-amber-300' : 'border-slate-200'} shadow-xs p-4">
      <div class="text-[11px] font-bold uppercase tracking-wide text-slate-500">${titolo}</div>
      <div class="mt-1 ${forte ? 'text-2xl' : 'text-xl'} font-bold ${colore} whitespace-nowrap">${fmtEuro(valore)}</div>
      <div class="mt-1 text-[11px] text-slate-500">${sub}</div>
    </div>`;
  box.innerHTML = cella(corr ? 'Totale incassato' : 'Totale', t.totale, subTot, 'text-slate-900', true)
    + cella('Imponibile', t.imponibile, subImp, 'text-slate-900')
    + cella(titIva, t.iva, subIva, colIva);
}

function cambiaAnnoRicerca(anno) {
  if (!anno) return;
  $('sel-anno').value = anno;
  $('sel-anno').dispatchEvent(new Event('change'));
}

document.addEventListener('input', (e) => { if (e.target.dataset && e.target.dataset.cerca) applicaRicerche(); });
document.addEventListener('keydown', (e) => {
  if (e.target.dataset && e.target.dataset.cerca && e.key === 'Escape' && e.target.value) {
    e.target.value = ''; applicaRicerche(); e.stopImmediatePropagation(); return;
  }
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'f') {
    if ([...document.querySelectorAll('.fixed.inset-0')].some((m) => !m.classList.contains('hidden'))) return;
    const tab = document.querySelector('.tab-content:not(.hidden)');
    const input = tab && tab.querySelector('[data-cerca]');
    if (input) { e.preventDefault(); input.focus(); input.select(); }
  }
}, true);

// ---------------------------------------------------------------------------
// Spostare una fattura in un altro tab (tasto destro) e regole per controparte
// ---------------------------------------------------------------------------
/* Una fattura finita nel tab sbagliato si sposta col tasto destro: l'app
   converte la voce (fattura emessa, acquisto di una delle tre sezioni o
   parcella) tenendo data, descrizione, importi e collegamento all'XML.
   Per le fatture di cui si conosce il cliente o il fornitore si può creare
   una regola: le altre già registrate si spostano subito e quelle importate
   in futuro vengono proposte direttamente in quel tab. */
const SPOSTABILI = ['fatture', 'fornitori', 'estero', 'spese', 'polizze', 'commercialista'];
const NOMI_TAB = {
  fatture: '2. Fatture emesse', fornitori: '5. Fatture ricevute fornitori', estero: '6. Autofatture/Fatture estere',
  spese: '7. Abbonamenti/Acquisti/Spese', polizze: '8. Polizze/Assicurazioni', commercialista: '13. Commercialista',
};
const TAB_DI_DEST = { fatture: 'fatture', fornitori: 'fornitori', estero: 'estero', spese: 'acquisti', polizze: 'polizze', commercialista: 'commercialista' };
const COLLEZIONE = { entrata: 'entrate', acquisto: 'acquisti', parcella: 'parcelle' };
const r2 = (n) => Math.round((+n || 0) * 100) / 100;
const normNome = (s) => normTesto(s).replace(/[^a-z0-9]/g, '');

function trovaVoce(rif) {
  const [tipo, id] = String(rif || '').split(':');
  const lista = appState[COLLEZIONE[tipo]];
  const x = lista && lista.find((v) => String(v.id) === id);
  return x ? { tipo, x } : null;
}
const destDi = (tipo, x) => (tipo === 'entrata' ? 'fatture' : tipo === 'parcella' ? 'commercialista' : x.sezione || 'spese');
const tutteLeVoci = () => [
  ...appState.entrate.filter((x) => x.tipo === 'Fattura').map((x) => ({ tipo: 'entrata', x })),
  ...appState.acquisti.map((x) => ({ tipo: 'acquisto', x })),
  ...appState.parcelle.map((x) => ({ tipo: 'parcella', x })),
];

/* Cliente o fornitore della fattura elettronica, secondo dove va registrata */
function controparteFattura(f, dest) {
  const c = dest === 'fatture' ? f.cessionario : f.cedente;
  return { nome: String(c.nome || '').trim(), piva: pulisciPiva(c.piva || c.cf) };
}
/* Le fatture importate prima della 2.5 non hanno la controparte salvata: si
   ricava dalla descrizione e, per le ricevute, dalla chiave dell'XML. */
function controparteDi(tipo, x) {
  if (x.cp && (x.cp.nome || x.cp.piva)) return x.cp;
  if (!x.xml) return null;
  const d = String(x.desc || '');
  let m = d.match(/^(?:Nota di credito |Fatt\. )n\. \S+ - (.+)$/);
  let nome = m ? m[1] : '';
  if (!nome) { m = d.match(/^(.+?) - (?:Nota di credito |Fatt\. )n\. /); nome = m ? m[1] : ''; }
  const seg = String(x.xml).split('|')[0];
  const piva = tipo === 'entrata' || seg === pulisciPiva(imp().piva) ? '' : seg;
  return nome || piva ? { nome: nome.trim(), piva } : null;
}
function stessaControparte(a, b) {
  if (!a || !b) return false;
  if (a.piva && b.piva) return a.piva === b.piva;
  const na = normNome(a.nome);
  return !!na && na === normNome(b.nome);
}
function regolaPer(cp) {
  if (!cp || (cp.piva && cp.piva === pulisciPiva(imp().piva))) return null;
  return appState.regole.find((r) => stessaControparte(r, cp)) || null;
}

function importiDi(tipo, x) {
  if (tipo === 'entrata') { const b = calcEntrataBreakdown(x); return { imponibile: b.imponibile, iva: b.iva }; }
  if (tipo === 'parcella') { const b = calcParcella(x); return { imponibile: b.imponibileIva + b.esenti + b.bollo, iva: b.iva }; }
  return { imponibile: parseFloat(x.imponibile) || 0, iva: parseFloat(x.iva) || 0 };
}

/* Converte una voce nel tipo del tab di destinazione */
function convertiVoce(tipo, x, dest, opz = {}) {
  const cp = controparteDi(tipo, x);
  const base = { id: x.id, data: x.data, desc: x.desc };
  for (const k of ['xml', 'xmlFile', 'xmlCorpo', 'xmlTesto', 'allegato', 'prof', 'totaleDoc', 'rate']) if (x[k] != null) base[k] = x[k];
  if (cp) base.cp = cp;
  // i dati del professionista restano da parte, per un eventuale ritorno
  if (tipo === 'parcella') {
    base.prof = { regime: x.regime, cassaPct: +x.cassaPct || 0, esenti: +x.esenti || 0, bollo: calcParcella(x).bollo, pagamento: x.pagamento || '', ritenutaVersata: !!x.ritenutaVersata };
  }
  const { imponibile, iva } = importiDi(tipo, x);

  if (dest === 'fatture') {
    return { tipo: 'entrata', voce: { ...base, tipo: 'Fattura', regime: iva ? 'IT_22' : 'ESENTE', totale: r2(imponibile + iva), imponibile: r2(imponibile), iva: r2(iva) } };
  }
  if (dest === 'commercialista') {
    const pr = base.prof || {};
    delete base.prof;
    const cassaPct = +pr.cassaPct || 0, esenti = +pr.esenti || 0, bollo = +pr.bollo || 0;
    const forf = pr.regime ? pr.regime === 'forfettario' : !iva;
    return {
      tipo: 'parcella',
      voce: {
        ...base, regime: forf ? 'forfettario' : 'ordinario',
        onorario: r2((imponibile - esenti - bollo) / (1 + cassaPct / 100)), cassaPct, esenti,
        pagamento: pr.pagamento || '', ritenutaVersata: !!pr.ritenutaVersata,
      },
    };
  }
  // una delle tre sezioni degli acquisti
  const prima = tipo === 'acquisto' ? x : {};
  const voce = tipo === 'acquisto' ? { ...x } : { ...base, imponibile: r2(imponibile), iva: r2(iva) };
  let provenienza = opz.provenienza || prima.provenienza || 'IT';
  if (dest === 'fornitori' || dest === 'polizze') provenienza = 'IT';
  // fuori dal tab delle polizze la compagnia resta nella descrizione
  if (prima.sezione === 'polizze' && dest !== 'polizze' && prima.compagnia && !normTesto(voce.desc).includes(normTesto(prima.compagnia))) voce.desc = `${prima.compagnia} - ${voce.desc}`;
  if (dest === 'polizze' && !voce.compagnia && cp && cp.nome) voce.compagnia = cp.nome;
  Object.assign(voce, { sezione: dest, sezioneManuale: true, provenienza, categoria: opz.categoria || prima.categoria || 'merce_100_100' });
  if (cp) voce.cp = cp;
  return { tipo: 'acquisto', voce };
}

function applicaSpostamento(tipo, x, dest, opz) {
  const { tipo: nuovoTipo, voce } = convertiVoce(tipo, x, dest, opz);
  appState[COLLEZIONE[tipo]] = appState[COLLEZIONE[tipo]].filter((v) => v !== x);
  const arrivo = appState[COLLEZIONE[nuovoTipo]];
  while (arrivo.some((v) => v.id === voce.id)) voce.id = Date.now() + Math.floor(Math.random() * 100000);
  arrivo.push(voce);
}

// --- menu col tasto destro ---
let menuVoce = null;
function chiudiMenuVoce() {
  if (!menuVoce) return false;
  menuVoce.remove(); menuVoce = null;
  return true;
}

document.addEventListener('contextmenu', (e) => {
  chiudiMenuVoce();
  const tr = e.target.closest('tr[data-voce]');
  if (!tr || e.target.closest('input, select, textarea')) return;
  const v = trovaVoce(tr.dataset.voce);
  if (!v || (v.tipo === 'entrata' && v.x.tipo !== 'Fattura')) return;
  if (v.x.sezione === 'carta' || v.x.sezione === 'scalare') return;   // carta e conto si gestiscono dalla riga
  e.preventDefault();
  const qui = destDi(v.tipo, v.x);
  const cp = controparteDi(v.tipo, v.x);
  const regola = regolaPer(cp);
  const m = document.createElement('div');
  m.setAttribute('role', 'menu');
  m.className = 'fixed z-[60] w-72 max-w-[calc(100vw-16px)] bg-white rounded-xl shadow-2xl border border-slate-200 py-1.5 text-sm';
  m.innerHTML = `<div class="px-3.5 pt-1 pb-2 border-b border-slate-100">
      <div class="font-semibold text-slate-900 truncate">${esc(cp && cp.nome ? cp.nome : v.x.desc)}</div>
      <div class="text-[11px] text-slate-500 truncate">${esc(fmtData(v.x.data))} · ora in ${esc(NOMI_TAB[qui])}</div>
      ${regola ? `<div class="text-[11px] text-amber-700 font-semibold mt-0.5 truncate">Regola: sempre in ${esc(NOMI_TAB[regola.dest])}</div>` : ''}
    </div>
    ${v.x.xml ? `<button type="button" role="menuitem" data-action="vedi-xml" data-voce="${esc(tr.dataset.voce)}" class="w-full text-left px-3.5 py-2 hover:bg-amber-50 focus:bg-amber-50 outline-none text-slate-900 font-semibold">Vedi la fattura (XML)</button>
    <div class="my-1 border-t border-slate-100"></div>` : ''}
    <div class="px-3.5 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">Sposta in</div>
    ${SPOSTABILI.filter((d) => d !== qui).map((d) => `<button type="button" role="menuitem" data-action="menu-sposta" data-voce="${esc(tr.dataset.voce)}" data-dest="${d}"
      class="w-full text-left px-3.5 py-2 hover:bg-amber-50 focus:bg-amber-50 outline-none text-slate-800">${esc(NOMI_TAB[d])}</button>`).join('')}
    <div class="my-1 border-t border-slate-100"></div>
    <button type="button" role="menuitem" data-action="menu-elimina" data-voce="${esc(tr.dataset.voce)}" class="w-full text-left px-3.5 py-2 hover:bg-rose-50 focus:bg-rose-50 outline-none text-rose-600">Elimina…</button>`;
  document.body.appendChild(m);
  const w = m.offsetWidth, h = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(e.clientX, innerWidth - w - 8)) + 'px';
  m.style.top = Math.max(8, Math.min(e.clientY, innerHeight - h - 8)) + 'px';
  menuVoce = m;
  m.querySelector('button').focus({ preventScroll: true });
});
document.addEventListener('mousedown', (e) => { if (menuVoce && !menuVoce.contains(e.target)) chiudiMenuVoce(); });
window.addEventListener('resize', chiudiMenuVoce);
window.addEventListener('blur', chiudiMenuVoce);
document.addEventListener('scroll', (e) => { if (menuVoce && !menuVoce.contains(e.target)) chiudiMenuVoce(); }, true);
document.addEventListener('keydown', (e) => {
  if (!menuVoce || !['ArrowDown', 'ArrowUp', 'Tab'].includes(e.key)) return;
  e.preventDefault();
  const voci = [...menuVoce.querySelectorAll('button')];
  const i = voci.indexOf(document.activeElement);
  const su = e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey);
  voci[(i + (su ? -1 : 1) + voci.length) % voci.length].focus();
});

function eliminaVoce(rif) {
  const v = trovaVoce(rif);
  if (!v) return;
  ({ entrata: deleteEntrata, acquisto: deleteAcquisto, parcella: deleteParcella })[v.tipo](v.x.id);
}

// --- finestra di conferma dello spostamento ---
let spostamento = null;

function chiediSpostamento(rif, dest) {
  const v = trovaVoce(rif);
  if (!v || !SPOSTABILI.includes(dest)) return;
  const cp = controparteDi(v.tipo, v.x);
  const mia = pulisciPiva(imp().piva);
  const conRegola = !!cp && !(cp.piva && cp.piva === mia) && !!(cp.piva || normNome(cp.nome));
  const altre = conRegola ? tutteLeVoci().filter((w) => w.x !== v.x && stessaControparte(controparteDi(w.tipo, w.x), cp)) : [];
  const daSpostare = altre.filter((w) => destDi(w.tipo, w.x) !== dest).length;
  const regola = conRegola ? regolaPer(cp) : null;
  spostamento = { rif, v, dest, cp, conRegola };

  $('sposta-titolo').textContent = `Spostare in «${NOMI_TAB[dest]}»?`;
  $('sposta-desc').textContent = `${fmtData(v.x.data)} — ${v.x.desc}`;

  // categoria e provenienza servono solo agli acquisti
  const campi = [];
  if (dest === 'estero') {
    const attuale = v.tipo === 'acquisto' && v.x.provenienza !== 'IT' ? v.x.provenienza : (regola && regola.provenienza) || 'CH_SERVIZI';
    campi.push(`<label class="block text-xs font-semibold text-slate-700">Che acquisto dall'estero è
      <select id="sposta-provenienza" class="mt-1 w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-amber-500 outline-none">
        ${[['UE_MERCE', 'Merce da fornitore UE (reverse charge TD18)'], ['CH_BOLLA', 'Svizzera / extra-UE (merce + bolla doganale)'], ['CH_SERVIZI', 'Servizi da fornitore UE o extra-UE (reverse charge TD17)']]
          .map(([k, l]) => `<option value="${k}" ${k === attuale ? 'selected' : ''}>${l}</option>`).join('')}
      </select></label>`);
  }
  if (dest === 'fornitori' || dest === 'estero' || dest === 'spese' || dest === 'polizze') {
    let attuale = (v.tipo === 'acquisto' && v.x.categoria) || (regola && regola.categoria) || 'merce_100_100';
    if (dest === 'polizze') attuale = catPolizza(attuale);
    else if (attuale.startsWith('polizza_')) attuale = 'esente_0_100';
    campi.push(`<label class="block text-xs font-semibold text-slate-700">Categoria fiscale
      <select id="sposta-categoria" class="mt-1 w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-amber-500 outline-none">
        ${Object.entries(CATEGORIE_SPESA).filter(([k]) => (dest === 'polizze') === k.startsWith('polizza_')).map(([k, r]) => `<option value="${k}" ${k === attuale ? 'selected' : ''}>${esc(r.label)} (${esc(r.badge)})</option>`).join('')}
      </select></label>`);
  }
  $('sposta-campi').innerHTML = campi.join('');
  $('sposta-campi').classList.toggle('hidden', !campi.length);

  const note = [];
  if (dest === 'fatture') note.push('Diventa una fattura emessa: conta tra i ricavi e la sua IVA è a debito.');
  else if (v.tipo === 'entrata') note.push('Non sarà più un ricavo: diventa un costo.');
  if (dest === 'polizze') note.push('Diventa una polizza: premio esente IVA, costo deducibile secondo il tipo. Nel tab Polizze puoi indicare il periodo di copertura per gli avvisi di scadenza.');
  if (dest === 'commercialista') note.push('Diventa una parcella: se il professionista non è forfettario l\'app calcola la ritenuta d\'acconto del 20% sull\'onorario, da versare con F24.');
  $('sposta-nota').textContent = note.join(' ');
  $('sposta-nota').classList.toggle('hidden', !note.length);

  $('sposta-regola-box').classList.toggle('hidden', !conRegola);
  $('sposta-regola').checked = false;
  if (conRegola) {
    const chi = `<strong>${esc(cp.nome || 'P.IVA ' + cp.piva)}</strong>`;
    let testo = daSpostare
      ? `Sposta qui anche ${daSpostare === 1 ? 'l\'altra fattura' : `le altre ${daSpostare} fatture`} di ${chi} già registrate (tutti gli anni) e metti qui anche quelle che importerai in futuro.`
      : `Metti qui in automatico anche le fatture di ${chi} che importerai in futuro.`;
    if (regola && regola.dest !== dest) testo += ` <span class="text-amber-700">Sostituisce la regola attuale (sempre in ${esc(NOMI_TAB[regola.dest])}).</span>`;
    $('sposta-regola-testo').innerHTML = testo;
  }
  $('sposta-ok').textContent = 'Sposta';
  apri($('sposta-modal'));
  $('sposta-ok').focus();
}

function confermaSpostamento() {
  if (!spostamento) return;
  const { v, dest, cp, conRegola } = spostamento;
  const opz = {
    categoria: $('sposta-categoria') ? $('sposta-categoria').value : '',
    provenienza: $('sposta-provenienza') ? $('sposta-provenienza').value : '',
  };
  if (!trovaVoce(spostamento.rif)) { chiudi($('sposta-modal')); spostamento = null; return; }
  applicaSpostamento(v.tipo, v.x, dest, opz);
  let n = 1;
  const conTutte = conRegola && $('sposta-regola').checked;
  if (conTutte) {
    appState.regole = appState.regole.filter((r) => !stessaControparte(r, cp));
    const regola = { nome: cp.nome, piva: cp.piva, dest, creata: oggi() };
    if (opz.categoria) regola.categoria = opz.categoria;
    if (dest === 'estero' && opz.provenienza) regola.provenienza = opz.provenienza;
    appState.regole.push(regola);
    for (const w of tutteLeVoci()) {
      if (!stessaControparte(controparteDi(w.tipo, w.x), cp)) continue;
      if (destDi(w.tipo, w.x) !== dest) { applicaSpostamento(w.tipo, w.x, dest, opz); n++; }
      else if (w.tipo === 'acquisto' && opz.categoria) w.x.categoria = opz.categoria;
    }
  }
  for (const k of ['entrate', 'acquisti', 'parcelle']) appState[k].sort((a, b) => a.data.localeCompare(b.data));
  saveState();
  chiudi($('sposta-modal'));
  spostamento = null;
  renderAll();
  const dove = NOMI_TAB[dest];
  showToast(conTutte
    ? `${n === 1 ? 'Spostata 1 fattura' : `Spostate ${n} fatture`} di ${cp.nome || cp.piva} in ${dove}. Le prossime che importi andranno lì da sole.`
    : `Spostata in ${dove}.`);
}

// --- regole salvate (elenco nelle impostazioni) ---
function disegnaRegole() {
  const el = $('regole-lista');
  if (!el) return;
  const R = appState.regole;
  el.innerHTML = R.length
    ? `<ul class="divide-y divide-slate-100 rounded-xl border border-slate-200">${R.map((r, i) => `<li class="flex items-center justify-between gap-3 px-3 py-2">
        <div class="min-w-0">
          <div class="text-sm font-medium text-slate-900 truncate">${esc(r.nome || 'P.IVA ' + r.piva)}</div>
          <div class="text-[11px] text-slate-500">${r.piva ? 'P.IVA ' + esc(r.piva) + ' · ' : ''}sempre in <strong>${esc(NOMI_TAB[r.dest] || r.dest)}</strong>${r.categoria && CATEGORIE_SPESA[r.categoria] ? ' · ' + esc(CATEGORIE_SPESA[r.categoria].badge) : ''}</div>
        </div>
        <button type="button" data-action="del-regola" data-indice="${i}" class="shrink-0 text-rose-500 hover:text-rose-700 text-xs font-semibold px-2 py-1 rounded-lg hover:bg-rose-50">Elimina</button>
      </li>`).join('')}</ul>`
    : '<p class="text-xs text-slate-400">Nessuna regola. Fai clic col tasto destro su una fattura importata, scegli «Sposta in» e spunta la casella per le altre fatture della stessa ditta.</p>';
}
function eliminaRegola(i) {
  const r = appState.regole[i];
  if (!r) return;
  appState.regole.splice(i, 1);
  saveState(); disegnaRegole();
  showToast(`Regola tolta: le prossime fatture di ${r.nome || r.piva} saranno proposte come prima. Quelle già spostate restano dove sono.`);
}

installaRicerche();

// ---------------------------------------------------------------------------
// Visualizzare la fattura elettronica (XML)
// ---------------------------------------------------------------------------
/* All'importazione il file XML (estratto dal P7M se firmato) viene copiato in
   allegati/fatture/<anno>: dal pulsante XML della riga, dal menu del tasto
   destro o col doppio clic la fattura si apre in forma leggibile, con righe,
   riepilogo IVA, pagamento e allegati, e volendo il testo XML originale.
   Le fatture importate prima della 2.6 non hanno il file: reimportandolo,
   l'app lo collega senza registrarle di nuovo. */
const haFileXml = (x) => !!(x.xmlFile || x.xmlTesto);

async function conservaXml(r) {
  const f = r.f;
  if (!f.grezzo) return null;
  const corpo = f.corpo || 0;
  if (!DESKTOP) return { xmlTesto: window.FatturaPA.testoXml(f.grezzo), xmlCorpo: corpo };
  const nome = `${r.chiave.split('|')[0] || 'fattura'}_${f.numero}_${f.data}`;
  try {
    const res = await window.gestionale.salvaAllegato(`fatture/${annoDi(f.data) || 'senza-data'}`, nome, f.grezzo);
    return res && res.ok ? { xmlFile: res.rel, xmlCorpo: corpo } : null;
  } catch (_) { return null; }
}
const voceSenzaXml = (chiave) => [...appState.entrate, ...appState.acquisti, ...appState.parcelle].find((x) => x.xml === chiave && !haFileXml(x)) || null;

const badgeXml = (rif, x) => (haFileXml(x)
  ? `<button type="button" data-action="vedi-xml" data-voce="${rif}" class="ml-1.5 align-middle px-1.5 py-0.5 rounded bg-amber-100 hover:bg-amber-200 text-amber-800 text-[10px] font-bold" title="Vedi la fattura elettronica">XML</button>`
  : `<button type="button" data-action="vedi-xml" data-voce="${rif}" class="ml-1.5 align-middle px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-500 text-[10px] font-bold" title="Importata dalla fattura elettronica: il file non è ancora conservato nell'app">XML</button>`);

const MODALITA_PAGAMENTO = {
  MP01: 'Contanti', MP02: 'Assegno', MP03: 'Assegno circolare', MP04: 'Contanti presso Tesoreria', MP05: 'Bonifico',
  MP06: 'Vaglia cambiario', MP07: 'Bollettino bancario', MP08: 'Carta di pagamento', MP09: 'RID', MP10: 'RID utenze',
  MP11: 'RID veloce', MP12: 'RiBa', MP13: 'MAV', MP14: 'Quietanza erario', MP15: 'Giroconto su conti di contabilità speciale',
  MP16: 'Domiciliazione bancaria', MP17: 'Domiciliazione postale', MP18: 'Bollettino postale', MP19: 'SEPA Direct Debit',
  MP20: 'SEPA Direct Debit CORE', MP21: 'SEPA Direct Debit B2B', MP22: 'Trattenuta su somme già riscosse', MP23: 'PagoPA',
};
const CONDIZIONI_PAGAMENTO = { TP01: 'A rate', TP02: 'Pagamento completo', TP03: 'Anticipo' };
const REGIMI_FISCALI = { RF01: 'Regime ordinario', RF02: 'Contribuenti minimi', RF04: 'Agricoltura', RF05: 'Vendita sali e tabacchi', RF10: 'Intrattenimenti', RF12: 'Agriturismo', RF14: 'Agenzie di viaggio', RF17: 'IVA per cassa', RF18: 'Altro', RF19: 'Regime forfettario' };
const NATURE_IVA = {
  N1: 'Escluse art. 15', N2: 'Non soggette', 'N2.1': 'Non soggette artt. 7-7septies', 'N2.2': 'Non soggette, altri casi',
  N3: 'Non imponibili', 'N3.1': 'Non imponibili: esportazioni', 'N3.2': 'Non imponibili: cessioni intracomunitarie',
  'N3.3': 'Non imponibili: San Marino', 'N3.4': 'Non imponibili: operazioni assimilate', 'N3.5': 'Non imponibili: dichiarazione d\'intento',
  'N3.6': 'Non imponibili: altre', N4: 'Esenti', N5: 'Regime del margine', N6: 'Reverse charge', N7: 'IVA assolta in altro Stato UE',
};
const ESIGIBILITA = { I: 'immediata', D: 'differita', S: 'scissione dei pagamenti' };
const TIPI_RITENUTA = { RT01: 'persone fisiche', RT02: 'persone giuridiche', RT03: 'INPS', RT04: 'ENASARCO', RT05: 'ENPAM', RT06: 'altro' };
const nomeNatura = (n) => NATURE_IVA[n] || (n && n.startsWith('N6') ? 'Reverse charge' : NATURE_IVA[String(n).slice(0, 2)]) || n;

/* L'XML dello SDI è spesso su una riga sola: lo si va a capo per leggerlo.
   Gli allegati in base64 (anche di megabyte) si riassumono. */
function xmlLeggibile(t) {
  t = t.replace(/(<(?:[\w.-]+:)?Attachment\b[^>]*>)([\s\S]*?)(<\/(?:[\w.-]+:)?Attachment>)/g,
    (_m, a, b, c) => `${a}[… allegato di ${Math.max(1, Math.round(b.replace(/\s/g, '').length * 0.75 / 1024))} KB in base64 …]${c}`);
  if ((t.match(/\n/g) || []).length > 8) return t;
  let livello = 0;
  return t.replace(/>\s*</g, '>\n<').split('\n').map((riga) => {
    if (/^<\//.test(riga)) livello = Math.max(0, livello - 1);
    const out = '  '.repeat(livello) + riga;
    if (/^<[^!?/][^>]*[^/]>$|^<[^!?/]>$/.test(riga) && !/<\/[^>]+>$/.test(riga)) livello++;
    return out;
  }).join('\n');
}

function htmlFattura(d) {
  const soldi = (n) => (d.divisa === 'EUR' ? fmtEuro(n) : `${new Intl.NumberFormat('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0)} ${esc(d.divisa)}`);
  const numero = (n, max = 4) => new Intl.NumberFormat('it-IT', { maximumFractionDigits: max }).format(n || 0);
  const data = (iso) => esc(fmtData(iso));
  const etichetta = (t) => `<div class="text-[11px] font-bold uppercase tracking-wide text-slate-500">${t}</div>`;
  const ivaDi = (aliquota, natura) => (natura ? `<span title="${esc(nomeNatura(natura))}">${esc(natura)}</span>` : `${numero(aliquota, 2)}%`);

  const soggetto = (titolo, s) => `<div class="p-4 rounded-xl bg-slate-50 border border-slate-200 min-w-0">
      ${etichetta(titolo)}
      <div class="mt-1 font-bold text-slate-900 break-words">${esc(s.nome)}</div>
      <div class="mt-1 text-xs text-slate-600 space-y-0.5">
        ${s.piva ? `<div>P.IVA ${esc((s.paese || 'IT') + s.piva)}</div>` : ''}
        ${s.cf && s.cf !== s.piva ? `<div>Codice fiscale ${esc(s.cf)}</div>` : ''}
        ${s.indirizzo ? `<div>${esc(s.indirizzo)}</div>` : ''}
        ${s.regime ? `<div>${esc(REGIMI_FISCALI[s.regime] || s.regime)}</div>` : ''}
        ${s.rea ? `<div>REA ${esc(s.rea)}</div>` : ''}
        ${s.email || s.telefono ? `<div>${esc([s.telefono, s.email].filter(Boolean).join(' · '))}</div>` : ''}
      </div>
    </div>`;

  const riferimenti = [
    ...d.ordini.map((x) => `Ordine ${esc(x.numero)}${x.data ? ' del ' + data(x.data) : ''}`),
    ...d.contratti.map((x) => `Contratto ${esc(x.numero)}${x.data ? ' del ' + data(x.data) : ''}`),
    ...d.ddt.map((x) => `DDT ${esc(x.numero)}${x.data ? ' del ' + data(x.data) : ''}`),
    ...d.fattureCollegate.map((x) => `Fattura collegata ${esc(x.numero)}${x.data ? ' del ' + data(x.data) : ''}`),
  ];

  const righe = d.linee.map((l) => `<tr class="align-top">
      <td class="py-2 px-2 text-slate-400">${esc(l.n)}</td>
      <td class="py-2 px-2 text-slate-900 min-w-[220px]"><div class="whitespace-pre-line break-words">${esc(l.descrizione)}</div>
        ${l.codice ? `<div class="text-[11px] text-slate-500">Cod. ${esc(l.codice)}</div>` : ''}
        ${l.inizio || l.fine ? `<div class="text-[11px] text-slate-500">Periodo ${data(l.inizio)} – ${data(l.fine)}</div>` : ''}
        ${l.sconti.length ? `<div class="text-[11px] text-slate-500">${l.sconti.map((s) => `${s.tipo === 'MG' ? 'Maggiorazione' : 'Sconto'} ${s.percentuale ? numero(s.percentuale, 2) + '%' : soldi(s.importo)}`).join(', ')}</div>` : ''}
        ${l.ritenuta ? '<div class="text-[11px] text-rose-600">Soggetta a ritenuta</div>' : ''}</td>
      <td class="py-2 px-2 text-right whitespace-nowrap">${l.quantita != null ? numero(l.quantita) + (l.um ? ' ' + esc(l.um) : '') : ''}</td>
      <td class="py-2 px-2 text-right whitespace-nowrap">${soldi(l.prezzo)}</td>
      <td class="py-2 px-2 text-right whitespace-nowrap font-semibold text-slate-900">${soldi(l.totale)}</td>
      <td class="py-2 px-2 text-right whitespace-nowrap">${ivaDi(l.aliquota, l.natura)}</td>
    </tr>`).join('');

  const riepiloghi = d.riepiloghi.map((r) => `<tr>
      <td class="py-2 px-2">${r.natura ? `${esc(r.natura)} · ${esc(nomeNatura(r.natura))}` : `IVA ${numero(r.aliquota, 2)}%`}${r.norma ? `<div class="text-[11px] text-slate-500">${esc(r.norma)}</div>` : ''}</td>
      <td class="py-2 px-2 text-right whitespace-nowrap">${soldi(r.imponibile)}</td>
      <td class="py-2 px-2 text-right whitespace-nowrap">${soldi(r.imposta)}</td>
      <td class="py-2 px-2 text-slate-500">${esc(ESIGIBILITA[r.esigibilita] || r.esigibilita || '')}</td>
    </tr>`).join('');

  const imponibile = d.riepiloghi.reduce((t, r) => t + r.imponibile, 0);
  const iva = d.riepiloghi.reduce((t, r) => t + r.imposta, 0);
  const totale = d.totale != null ? d.totale : imponibile + iva + d.bollo;
  const ritenuta = d.ritenute.reduce((t, r) => t + r.importo, 0);
  const riga = (lbl, v, cls = 'text-slate-900') => `<div class="flex justify-between gap-4"><span class="text-slate-600">${lbl}</span><span class="font-semibold whitespace-nowrap ${cls}">${v}</span></div>`;
  const totali = [
    riga('Imponibile', soldi(imponibile)),
    riga('IVA', soldi(iva)),
    d.cassa ? riga(`Cassa previdenziale ${esc(d.cassa.tipo)} ${numero(d.cassa.aliquota, 2)}% (compresa nell'imponibile)`, soldi(d.cassa.importo), 'text-slate-600') : '',
    d.bollo ? riga('Bollo', soldi(d.bollo)) : '',
    d.arrotondamento ? riga('Arrotondamento', soldi(d.arrotondamento)) : '',
    d.sconti.length ? riga('Sconti sul totale', d.sconti.map((s) => (s.percentuale ? numero(s.percentuale, 2) + '%' : soldi(s.importo))).join(', ')) : '',
    `<div class="border-t border-slate-200 pt-2 mt-1">${riga('<strong class="text-slate-900">Totale documento</strong>', soldi(totale))}</div>`,
    ...d.ritenute.map((r) => riga(`Ritenuta d'acconto ${numero(r.aliquota, 2)}% (${esc(TIPI_RITENUTA[r.tipo] || r.tipo)})`, '− ' + soldi(r.importo), 'text-rose-600')),
    ritenuta ? riga('<strong class="text-slate-900">Netto a pagare</strong>', soldi(totale - ritenuta)) : '',
  ].join('');

  const pagamenti = d.pagamenti.map((p) => p.rate.map((r) => `<div class="p-3 rounded-xl border border-slate-200 text-xs text-slate-700 space-y-0.5">
      <div class="font-semibold text-slate-900">${esc(MODALITA_PAGAMENTO[r.modalita] || r.modalita || 'Pagamento')}${p.condizioni ? ` · ${esc(CONDIZIONI_PAGAMENTO[p.condizioni] || p.condizioni)}` : ''}</div>
      ${r.importo ? `<div>Importo <strong>${soldi(r.importo)}</strong>${r.scadenza ? ` entro il <strong>${data(r.scadenza)}</strong>` : ''}</div>` : r.scadenza ? `<div>Scadenza ${data(r.scadenza)}</div>` : ''}
      ${r.iban ? `<div>IBAN <span class="font-mono">${esc(r.iban)}</span>${r.istituto ? ' · ' + esc(r.istituto) : ''}</div>` : r.istituto ? `<div>${esc(r.istituto)}</div>` : ''}
      ${r.beneficiario ? `<div>Beneficiario ${esc(r.beneficiario)}</div>` : ''}
    </div>`).join('')).join('');

  const allegati = d.allegati.map((a) => `<li class="flex items-center justify-between gap-3 px-3 py-2">
      <div class="min-w-0"><div class="text-sm font-medium text-slate-900 truncate">${esc(a.nome)}</div>
        <div class="text-[11px] text-slate-500">${esc([a.formato, a.descrizione, a.dimensione ? Math.max(1, Math.round(a.dimensione / 1024)) + ' KB' : ''].filter(Boolean).join(' · '))}</div></div>
      <button type="button" data-action="apri-allegato-xml" data-i="${a.i}" class="shrink-0 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700">Apri</button>
    </li>`).join('');

  const tr = d.trasmissione;
  return `<div class="space-y-5 text-sm">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        ${etichetta(`${esc(TIPI_DOC[d.tipoDoc] || 'Documento')} · ${esc(d.tipoDoc)}`)}
        <div class="text-xl font-bold text-slate-900">n. ${esc(d.numero)} del ${data(d.data)}</div>
        ${d.corpi > 1 ? `<div class="text-xs text-slate-500">Documento ${d.corpo + 1} di ${d.corpi} nello stesso file</div>` : ''}
      </div>
      <div class="text-right">
        ${etichetta('Totale documento')}
        <div class="text-2xl font-bold text-slate-900">${soldi(totale)}</div>
        ${ritenuta ? `<div class="text-xs text-slate-500">Netto a pagare ${soldi(totale - ritenuta)}</div>` : ''}
      </div>
    </div>
    <div class="grid sm:grid-cols-2 gap-3">
      ${soggetto('Cedente / prestatore (chi emette)', d.cedente)}
      ${soggetto('Cessionario / committente (chi riceve)', d.cessionario)}
    </div>
    ${d.causale ? `<div class="p-3 rounded-xl bg-amber-50 border border-amber-200">${etichetta('Causale')}<div class="mt-1 text-slate-800 whitespace-pre-line break-words">${esc(d.causale)}</div></div>` : ''}
    ${riferimenti.length ? `<div class="text-xs text-slate-600">${riferimenti.join(' · ')}</div>` : ''}
    <div>
      ${etichetta(`Righe (${d.linee.length})`)}
      <div class="mt-2 overflow-x-auto rounded-xl border border-slate-200">
        <table class="w-full text-left text-xs sm:text-sm">
          <thead><tr class="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
            <th class="py-2 px-2">#</th><th class="py-2 px-2">Descrizione</th><th class="py-2 px-2 text-right">Quantità</th>
            <th class="py-2 px-2 text-right">Prezzo</th><th class="py-2 px-2 text-right">Importo</th><th class="py-2 px-2 text-right">IVA</th>
          </tr></thead>
          <tbody class="divide-y divide-slate-100">${righe || '<tr><td colspan="6" class="py-4 text-center text-slate-400 text-xs">Nessuna riga</td></tr>'}</tbody>
        </table>
      </div>
    </div>
    <div class="grid md:grid-cols-2 gap-4 items-start">
      <div>
        ${etichetta('Riepilogo IVA')}
        <div class="mt-2 overflow-x-auto rounded-xl border border-slate-200">
          <table class="w-full text-left text-xs sm:text-sm">
            <thead><tr class="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
              <th class="py-2 px-2">Aliquota</th><th class="py-2 px-2 text-right">Imponibile</th><th class="py-2 px-2 text-right">Imposta</th><th class="py-2 px-2">Esigibilità</th>
            </tr></thead>
            <tbody class="divide-y divide-slate-100">${riepiloghi}</tbody>
          </table>
        </div>
      </div>
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">${totali}</div>
    </div>
    ${pagamenti ? `<div>${etichetta('Pagamento')}<div class="mt-2 grid sm:grid-cols-2 gap-2">${pagamenti}</div></div>` : ''}
    ${allegati ? `<div>${etichetta(`Allegati nella fattura (${d.allegati.length})`)}<ul class="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">${allegati}</ul></div>` : ''}
    <div class="text-[11px] text-slate-400">${[tr.codice ? 'Codice destinatario ' + esc(tr.codice) : '', tr.pec ? 'PEC ' + esc(tr.pec) : '', tr.progressivo ? 'Progressivo invio ' + esc(tr.progressivo) : '', d.versione ? 'Formato ' + esc(d.versione) : ''].filter(Boolean).join(' · ')}</div>
  </div>`;
}

let xmlAperto = null;

async function vediFatturaXml(rif) {
  const v = trovaVoce(rif);
  if (!v || !v.x.xml) return;
  let testo = v.x.xmlTesto || null, errore = '';
  if (!testo && v.x.xmlFile && DESKTOP) {
    try {
      const r = await window.gestionale.leggiAllegato(v.x.xmlFile);
      if (r && r.ok) testo = window.FatturaPA.testoXml(new Uint8Array(r.bytes));
      else errore = (r && r.errore) || 'File non leggibile.';
    } catch (e) { errore = e.message || String(e); }
  }
  $('xml-titolo').textContent = v.x.desc;
  $('xml-grezzo').classList.add('hidden');
  $('xml-grezzo').textContent = '';
  $('xml-mostra').textContent = 'Mostra l\'XML originale';
  xmlAperto = null;
  let d = null;
  if (testo) {
    try { d = window.FatturaPA.dettaglio(testo, v.x.xmlCorpo || 0); } catch (e) { errore = 'Il file XML non si legge: ' + (e.message || e); }
  }
  if (!d) {
    $('xml-corpo').innerHTML = `<div class="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 space-y-2">
        <p>${errore ? esc(errore) : 'Questa fattura è stata importata prima della versione 2.6, quando l\'app non conservava ancora il file XML.'}</p>
        <p>Per vederla, <strong>importa di nuovo lo stesso file</strong> (XML, P7M o lo ZIP scaricato da «Fatture e Corrispettivi») con il pulsante <strong>Importa fatture XML</strong>: l'app la riconosce come già registrata, non la duplica e le collega il file.</p>
      </div>`;
    $('xml-mostra').classList.add('hidden');
  } else {
    xmlAperto = { testo, corpo: v.x.xmlCorpo || 0, nome: String(v.x.xml).replace(/[^\w.-]+/g, '_') };
    $('xml-corpo').innerHTML = htmlFattura(d);
    $('xml-mostra').classList.remove('hidden');
  }
  apri($('xml-modal'));
  $('xml-modal').querySelector('.overflow-y-auto').scrollTop = 0;
}

function mostraXmlGrezzo() {
  if (!xmlAperto) return;
  const pre = $('xml-grezzo');
  const visibile = !pre.classList.contains('hidden');
  if (!visibile && !pre.textContent) pre.textContent = xmlLeggibile(xmlAperto.testo);
  pre.classList.toggle('hidden', visibile);
  $('xml-mostra').textContent = visibile ? 'Mostra l\'XML originale' : 'Nascondi l\'XML';
  if (!visibile) pre.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

async function apriAllegatoFattura(i) {
  if (!xmlAperto) return;
  let a;
  try { a = window.FatturaPA.allegatoIncorporato(xmlAperto.testo, xmlAperto.corpo, i); } catch (_) { a = null; }
  if (!a || !a.bytes.length) { showToast('Allegato non leggibile.', true); return; }
  const pdf = a.bytes[0] === 0x25 && a.bytes[1] === 0x50 && a.bytes[2] === 0x44 && a.bytes[3] === 0x46;
  if (!pdf) { showToast('Si possono aprire solo gli allegati in PDF.', true); return; }
  if (DESKTOP) {
    const r = await window.gestionale.salvaAllegato('fatture/allegati', `${xmlAperto.nome}_${a.nome || 'allegato'}`, a.bytes);
    if (r && r.ok) await apriAllegato(r.rel);
    else showToast('Non riesco a salvare l\'allegato: ' + ((r && r.errore) || ''), true);
  } else {
    window.open(URL.createObjectURL(new Blob([a.bytes], { type: 'application/pdf' })), '_blank');
  }
}

document.addEventListener('dblclick', (e) => {
  const tr = e.target.closest('tr[data-voce]');
  if (!tr || e.target.closest('input, select, textarea, button')) return;
  const v = trovaVoce(tr.dataset.voce);
  if (v && v.x.xml) vediFatturaXml(tr.dataset.voce);
});

// ---------------------------------------------------------------------------
// Polizze / assicurazioni
// ---------------------------------------------------------------------------
/* Le polizze sono acquisti della sezione «polizze»: premio esente IVA
   (art. 10), costo deducibile secondo il tipo. In più hanno compagnia,
   numero e periodo di copertura, da cui l'app ricava le scadenze: una
   polizza è «rinnovata» se c'è una registrazione successiva della stessa
   polizza (stesso numero, o stessa compagnia e descrizione). */
const CATEGORIE_POLIZZA = Object.keys(CATEGORIE_SPESA).filter((k) => k.startsWith('polizza_'));
const catPolizza = (k) => (CATEGORIE_POLIZZA.includes(k) ? k : 'polizza_100');
const polizze = () => appState.acquisti.filter((x) => x.sezione === 'polizze');
const PREAVVISO_GIORNI = 45;

const chiavePolizza = (x) => (x.numero ? 'n:' + normNome(x.numero) : 'd:' + normNome(x.compagnia || '') + '|' + normNome(x.desc));
function statoPolizza(x, tutte = polizze()) {
  if (!x.al) return null;
  const adesso = new Date(); adesso.setHours(0, 0, 0, 0);
  const [y, m, d] = x.al.split('-').map(Number);
  const giorni = Math.round((new Date(y, m - 1, d) - adesso) / 86400000);
  const k = chiavePolizza(x);
  const rinnovata = tutte.some((z) => z !== x && z.al && z.al > x.al && chiavePolizza(z) === k);
  if (rinnovata) return { giorni, tipo: 'rinnovata', testo: 'Rinnovata', cls: 'bg-slate-100 text-slate-600' };
  if (giorni < 0) return { giorni, tipo: 'scaduta', testo: `Scaduta il ${fmtData(x.al)}`, cls: 'bg-rose-100 text-rose-700' };
  if (giorni <= PREAVVISO_GIORNI) return { giorni, tipo: 'in-scadenza', testo: giorni === 0 ? 'Scade oggi' : giorni === 1 ? 'Scade domani' : `Scade tra ${giorni} giorni`, cls: 'bg-amber-100 text-amber-800' };
  return { giorni, tipo: 'attiva', testo: 'Attiva', cls: 'bg-emerald-50 text-emerald-700' };
}

function notaPolizza(x) {
  return [x.compagnia, x.numero ? 'polizza n. ' + x.numero : '', x.dal || x.al ? `copertura ${fmtData(x.dal) || '…'} – ${fmtData(x.al) || '…'}` : ''].filter(Boolean).join(', ');
}

function rigaPolizza(item, b) {
  const st = statoPolizza(item);
  const chi = [item.compagnia || (controparteDi('acquisto', item) || {}).nome, item.numero ? 'n. ' + item.numero : ''].filter(Boolean).join(' · ');
  return `<tr data-voce="acquisto:${item.id}" class="hover:bg-slate-50/80 transition align-top">
      <td class="py-3 px-4 whitespace-nowrap text-slate-600">${fmtData(item.data)}</td>
      <td class="py-3 px-4 min-w-[220px]"><div class="font-medium text-slate-900">${esc(item.desc)}${item.xml ? badgeXml('acquisto:' + item.id, item) : ''}${item.allegato && DESKTOP ? ` <button type="button" data-action="apri-allegato" data-rel="${esc(item.allegato)}" class="ml-1 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold hover:bg-emerald-100 align-middle" title="Apri il PDF">📎 PDF</button>` : ''}</div>${chi ? `<div class="text-[11px] text-slate-500 mt-0.5">${esc(chi)}</div>` : ''}</td>
      <td class="py-3 px-4 text-xs text-slate-700 min-w-[130px]" title="${esc(b.rule.label)}"><span class="font-semibold">${esc(b.rule.breve || b.rule.label)}</span><div class="text-[10px] font-semibold text-slate-500 mt-0.5">${esc(b.rule.badge)}</div></td>
      <td class="py-3 px-4 text-xs whitespace-nowrap">${item.dal || item.al ? `<div class="text-slate-700">${esc(fmtData(item.dal) || '…')} – ${esc(fmtData(item.al) || '…')}</div>` : '<span class="text-slate-400">Non indicata</span>'}
        ${st ? `<span class="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold ${st.cls}">${esc(st.testo)}</span>` : ''}</td>
      <td class="py-3 px-4 text-right font-bold text-slate-900 whitespace-nowrap">${fmtEuro(b.imponibile + b.ivaDocumento)}</td>
      <td class="py-3 px-4 text-right font-semibold whitespace-nowrap ${b.costoDeducibile ? 'text-slate-900' : 'text-slate-400'}">${fmtEuro(b.costoDeducibile)}</td>
      <td class="py-3 px-4 text-center"><button data-action="del-acquisto" data-id="${item.id}" class="text-rose-500 hover:text-rose-700 text-xs font-semibold px-2 py-1 rounded-lg hover:bg-rose-50">Elimina</button></td>
    </tr>`;
}

/* Polizze da rinnovare: in scadenza entro il preavviso o scadute da poco
   senza un rinnovo registrato */
function polizzeDaRinnovare() {
  const tutte = polizze();
  return tutte.map((x) => ({ x, st: statoPolizza(x, tutte) }))
    .filter(({ st }) => st && (st.tipo === 'in-scadenza' || (st.tipo === 'scaduta' && st.giorni >= -60)))
    .sort((a, b) => a.st.giorni - b.st.giorni);
}

/* Cruscotto «Cosa pagare e quando»: tutto ciò che si paga per l'anno scelto,
   con la data di ogni versamento (spostata al lunedì se cade nel fine
   settimana). Sopra l'IVA, poi un riquadro per la società e uno per socio,
   in fondo i totali per trimestre in base alla data di pagamento. */
const pagamentiAnno = {};   // anno -> scadenze F24 calcolate (per il tab Estratto conto bancario)
function disegnaVersamentiDash(v, annoDopo, s, iva, extra) {
  const anno = annoDopo - 1;
  const giorno = (a, m, g) => {
    const d = new Date(a, m - 1, g);
    while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
    return d;
  };
  const fmtData = (d) => d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  const RATE = [giorno(anno, 5, 16), giorno(anno, 8, 20), giorno(anno, 11, 16), giorno(annoDopo, 2, 16)];      // INPS fisso
  const RATE_INAIL = [giorno(anno, 2, 16), giorno(anno, 5, 16), giorno(anno, 8, 20), giorno(anno, 11, 16)];
  const GIUGNO = giorno(annoDopo, 6, 30), NOVEMBRE = giorno(annoDopo, 11, 30);
  const DATE_IVA = { 1: giorno(anno, 5, 16), 2: giorno(anno, 8, 20), 3: giorno(anno, 11, 16), 4: giorno(annoDopo, 3, 16), acc: giorno(anno, 12, 27) };

  // elenco dei pagamenti: { chi: 'iva' | 'soc' | 's1' | 's2', data, importo } (l'IVA è della società)
  const pagamenti = [];
  const paga = (chi, data, importo, voce, rif) => { if (importo > 0.005) pagamenti.push({ chi, data, importo, voce, rif }); return importo; };

  // 1. IVA
  const casella = (x) => {
    const d = x.acconto ? DATE_IVA.acc : DATE_IVA[x.q];
    paga('soc', d, x.daVersare, 'IVA', x.acconto ? 'acconto' : `${x.q}° trim. ${anno}`);
    return `<div class="p-3 rounded-xl border ${x.daVersare > 0 ? 'border-slate-200 bg-slate-50' : 'border-emerald-200 bg-emerald-50/50'}">
      <p class="text-[11px] font-semibold text-slate-500">${x.acconto ? 'Acconto IVA' : `${x.q}° trimestre`}</p>
      <p class="text-[11px] text-slate-500">${fmtData(d)}</p>
      <p class="text-lg font-extrabold whitespace-nowrap ${x.daVersare > 0 ? 'text-slate-900' : 'text-emerald-700'}">${x.daVersare > 0 ? fmtEuro(x.daVersare) : 'niente'}</p>
      ${x.daVersare > 0 || !x.credito ? '' : `<p class="text-[11px] text-emerald-700">credito ${fmtEuro(x.credito)}</p>`}
    </div>`;
  };
  const caselleIva = iva.map(casella).join('');
  const totIva = iva.reduce((t, x) => t + x.daVersare, 0);

  // 2. riquadri della società e dei soci
  const riga = (d, lbl, importo) => `<div class="flex justify-between gap-3 text-xs py-1">
      <span class="text-slate-600"><span class="inline-block w-32 text-slate-500">${fmtData(d)}</span>${lbl}</span>
      <span class="font-semibold text-slate-900 whitespace-nowrap">${fmtEuro(importo)}</span></div>`;
  const gruppo = (titolo, nota, righe) => `<div class="pt-3">
      <p class="text-xs font-bold text-slate-800">${titolo}</p>${nota ? `<p class="text-[11px] text-slate-500">${nota}</p>` : ''}
      <div class="mt-1 divide-y divide-slate-100">${righe}</div></div>`;
  const rate4 = (chi, date, totale, nomi, voce, importi = [0, 1, 2, 3].map((i) => i < 3 ? cent(totale / 4) : cent(totale - 3 * cent(totale / 4)))) => date.map((d, i) => riga(d, nomi[i], paga(chi, d, importi[i], voce, `${nomi[i]} ${anno}`))).join('');
  const NOMI_INPS = ['1ª rata', '2ª rata', '3ª rata', '4ª rata'];
  const imposte = (chi, x, lbl, voce) => !x ? '' : gruppo(lbl, `Saldo ${anno} e acconti ${annoDopo}, già tolti i crediti compensati nell'F24 (prima dal saldo, poi dal 1° acconto).`,
    /* giugno in due righe: il saldo dell'anno e il 1° acconto dell'anno dopo.
       I crediti compensati tolgono prima dal saldo, poi dall'acconto. */
    (() => { const saldoPag = cent(Math.min(x.daGiu, Math.max(0, cent((+x.saldo || 0) - (+x.usatoGiu || 0))))), accPag = cent(x.daGiu - saldoPag);
      return riga(GIUGNO, `saldo ${anno}`, paga(chi, GIUGNO, saldoPag, voce, `saldo ${anno}`)) +
        riga(GIUGNO, `1° acconto ${annoDopo}`, paga(chi, GIUGNO, accPag, voce, `1° acconto ${annoDopo}`)); })() + riga(NOVEMBRE, `2° acconto ${annoDopo}`, paga(chi, NOVEMBRE, x.daNov, voce, `2° acconto ${annoDopo}`)) +
    (x.resto > 0 ? `<p class="text-[11px] text-emerald-700 pt-1">Credito che avanza: ${fmtEuro(x.resto)}</p>` : ''));
  const totaleDi = (chi) => pagamenti.filter((p) => p.chi === chi && p.voce !== 'IVA').reduce((t, p) => t + p.importo, 0);
  const scheda = (chi, titolo, sotto, contenuto) => {
    const tot = totaleDi(chi), acc = v[chi] ? cent((+v[chi].acc1 || 0) + (+v[chi].acc2 || 0)) : 0;
    return `<div class="p-4 rounded-xl bg-white border border-slate-200 flex flex-col">
      <p class="text-sm font-bold text-slate-900">${esc(titolo)}</p><p class="text-[11px] text-slate-500">${sotto}</p>
      <div class="flex-1">${contenuto}</div>
      <div class="flex justify-between gap-3 text-sm pt-3 mt-3 border-t border-slate-200"><span class="font-bold text-slate-900">Totale di questi versamenti${chi === 'soc' ? ' (IVA esclusa)' : ''}:</span><span class="font-extrabold text-rose-600 whitespace-nowrap">${fmtEuro(tot)}</span></div>
      ${acc > 0.005 ? `<p class="text-[11px] text-slate-500 mt-1">Dentro ci sono ${fmtEuro(acc)} di acconti ${annoDopo} (prima dei crediti): sono un anticipo sulle tasse del ${annoDopo}, non tasse del ${anno}.${v[chi] && v[chi].pctAcc < 100 ? ` Sono ridotti al ${fmtPct(v[chi].pctAcc)} per tua scelta: per legge il 100% è ${fmtEuro(v[chi].accPieni)}.` : ''}</p>` : ''}
    </div>`;
  };

  // società: INAIL dei soci e IRAP (l'IVA è sopra)
  const inailTot = extra.inail.s1 + extra.inail.s2;
  const contSoc =
    (inailTot > 0 ? gruppo(`INAIL ${anno}`, 'Premio per i soci: in un\'unica volta a febbraio oppure in 4 rate (dalla 2ª con piccoli interessi).',
      rate4('soc', RATE_INAIL, inailTot, NOMI_INPS, 'INAIL')) : gruppo(`INAIL ${anno}`, 'Nessun premio inserito: si inserisce nel tab INAIL.', '')) +
    imposte('soc', v.soc, `IRAP ${anno}`, 'IRAP');
  const schedaSoc = scheda('soc', 'Società', 'INAIL e IRAP', contSoc);

  const schedaSocio = (chi, nome, fisso, collab, x, altro = null) => {
    const pagatoDaAltri = chi === 's2' && extra.inps.s2DaS1 && extra.inps.s2 > 0;
    if (pagatoDaAltri) fisso = 0;
    const cont =
      (fisso > 0 ? gruppo(`INPS ${anno}, contributo fisso`, 'Sul minimale, in 4 rate: le prime tre uguali, l\'ultima con il resto.', rate4(chi, RATE, fisso, NOMI_INPS, 'INPS contributo fisso', rateInps(fisso))) : '') +
      (collab > 0 ? gruppo(`INPS ${anno} del collaboratore familiare`, 'Pagato dal titolare, in 4 rate.', rate4(chi, RATE, collab, NOMI_INPS, 'INPS del collaboratore familiare', rateInps(collab))) : '') +
      (altro ? gruppo(`INPS ${anno} di ${esc(altro.nome)}, contributo fisso`, `Pagato da ${esc(nome)}, in 4 rate.`, rate4(chi, RATE, altro.importo, NOMI_INPS, `INPS fisso di ${esc(altro.nome)}`, rateInps(altro.importo))) : '') +
      (pagatoDaAltri ? gruppo(`INPS ${anno}, contributo fisso`, `Lo paga ${esc(s.s1Nome)}: le rate sono nel suo riquadro.`, '') : '') +
      imposte(chi, x, 'IRPEF, addizionali e INPS sul reddito', 'IRPEF, addizionali e INPS sul reddito');
    return scheda(chi, nome, fisso > 0 || altro ? 'INPS, IRPEF e addizionali' : pagatoDaAltri ? `IRPEF e addizionali (INPS pagato da ${esc(s.s1Nome)})` : 'IRPEF e addizionali (INPS non dovuto)', cont);
  };
  const schede = schedaSoc +
    schedaSocio('s1', s.s1Nome, extra.inps.s1, extra.inps.collab, v.s1, extra.inps.s2DaS1 && extra.inps.s2 > 0 ? { nome: s.s2Nome, importo: extra.inps.s2 } : null) +
    schedaSocio('s2', s.s2Nome, extra.inps.s2, 0, v.s2);

  // 3. totali per scadenza: in colonna le date ufficiali di pagamento (già
  //    spostate al lunedì se cadono nel fine settimana), voci in riga; per
  //    l'IVA ogni cella dice a quale trimestre si riferisce. Una tabella per
  //    la società e una per i soci, ognuna con le sue scadenze.
  const fmtCol = (t) => new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' });
  const td = (n, sotto = '', cls = '') => `<td class="px-3 py-2 text-right whitespace-nowrap ${cls}">${n > 0.005 ? fmtEuro(n) : '<span class="text-slate-300">—</span>'}${sotto ? `<span class="block text-[10px] font-normal text-slate-500">${sotto}</span>` : ''}</td>`;
  const tabella = (lista, righe) => {
    if (!lista.length) return '<p class="text-xs text-slate-500 mt-2">Nessun versamento.</p>';
    const colonne = [...new Set(lista.map((p) => p.data.getTime()))].sort((x, y) => x - y);
    const celle = (filtro) => colonne.map((t) => lista.filter((p) => filtro(p) && p.data.getTime() === t));
    const somma = (ps) => ps.reduce((x, p) => x + p.importo, 0);
    const rigaT = (lbl, filtro, cls = '', clsLbl = 'text-slate-700', conRif = false) => {
      const gruppi = celle(filtro);
      return `<tr class="border-b border-slate-100 ${cls}"><td class="py-2 pr-3 ${clsLbl}">${lbl}</td>${gruppi.map((ps) => td(somma(ps), conRif ? ps.map((p) => p.rif).filter(Boolean).join(', ') : '')).join('')}${td(somma(gruppi.flat()), '', 'font-bold')}</tr>`;
    };
    const intestazione = (testo) => `<tr><td colspan="${colonne.length + 2}" class="pt-4 pb-1 text-xs font-bold uppercase tracking-wider text-slate-500">${testo}</td></tr>`;
    return `<div class="overflow-x-auto mt-2"><table class="w-full min-w-[760px] text-sm">
      <thead><tr class="border-b border-slate-200 text-slate-500">
        <th class="w-56 py-2 pr-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400">Voce</th>
        ${colonne.map((t) => `<th class="px-3 py-2 text-right whitespace-nowrap text-xs font-bold text-slate-800">${fmtCol(t)}</th>`).join('')}
        <th class="px-3 py-2 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-400">Totale</th></tr></thead>
      <tbody>${righe(rigaT, intestazione)}</tbody></table></div>`;
  };
  pagamentiAnno[anno] = pagamenti;

  /* Per anno di pagamento: quello che esce dal conto in un anno di calendario non
     coincide con le tasse di quell'anno. Nell'anno si pagano IVA, INAIL e INPS fisso
     dell'anno, più il saldo dell'anno prima e gli acconti (calcolati sull'anno prima). */
  const nomeChi = { soc: 'Società', s1: s.s1Nome, s2: s.s2Nome };
  const prima = pagamentiAnno[anno - 1] || null;
  const colonnaCassa = (titolo, nota, lista) => {
    lista = [...lista].sort((x, y) => x.p.data - y.p.data);
    const tot = cent(lista.reduce((t, x) => t + x.p.importo, 0));
    return `<div class="p-4 rounded-xl border border-slate-200 flex flex-col">
      <p class="text-sm font-bold text-slate-900">${titolo}</p><p class="text-[11px] text-slate-500">${nota}</p>
      <div class="flex-1 mt-2 divide-y divide-slate-100">${lista.map(({ p, conti }) => `<div class="flex justify-between gap-3 text-xs py-1">
        <span class="text-slate-600"><span class="inline-block w-24 text-slate-500">${fmtCol(p.data.getTime())}</span>${esc(p.voce)}${p.rif ? ` (${esc(p.rif)})` : ''}, ${esc(nomeChi[p.chi])} <span class="text-slate-400">· conti del ${conti}</span></span>
        <span class="font-semibold text-slate-900 whitespace-nowrap">${fmtEuro(p.importo)}</span></div>`).join('') || '<p class="text-xs text-slate-500 py-1">Nessun versamento.</p>'}</div>
      <div class="flex justify-between gap-3 text-sm pt-3 mt-3 border-t border-slate-200"><span class="font-bold text-slate-900">Totale:</span><span class="font-extrabold text-rose-600 whitespace-nowrap">${fmtEuro(tot)}</span></div>
    </div>`;
  };
  const conAnno = (lista, conti, a) => lista.filter((p) => p.data.getFullYear() === a).map((p) => ({ p, conti }));
  $('dash-cassa').innerHTML =
    `<h2 class="text-base font-bold text-slate-900">Per anno di pagamento</h2>
    <p class="text-xs text-slate-500">Quando escono davvero i soldi. Le imposte sul reddito e l'INPS oltre il minimale di un anno si pagano l'anno dopo (saldo a giugno), insieme agli acconti dell'anno in corso, che si calcolano sull'anno prima. IVA, INAIL e INPS fisso si pagano invece quasi tutti nell'anno stesso. Sono le cifre dei conti dell'app, già tolti i crediti compensati.</p>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
      ${colonnaCassa(`Si paga nel ${anno}`,
        prima ? `Dai conti del ${anno - 1} (4° trimestre IVA, ultima rata INPS, saldo ${anno - 1} e acconti ${anno}) e dai conti del ${anno} (IVA, INAIL, INPS fisso).`
          : `Solo i conti del ${anno}: senza i dati del ${anno - 1} mancano il saldo ${anno - 1} e gli acconti ${anno}.`,
        [...conAnno(prima || [], anno - 1, anno), ...conAnno(pagamenti, anno, anno)])}
      ${colonnaCassa(`Si paga nel ${annoDopo}, dai conti del ${anno}`,
        `Nel ${annoDopo} si aggiungeranno IVA, INAIL e INPS fisso del ${annoDopo}, che oggi non si conoscono.`,
        conAnno(pagamenti, anno, annoDopo))}
    </div>`;
  const voci = (chi) => [...new Set(pagamenti.filter((p) => p.chi === chi).map((p) => p.voce))];
  const tabSoc = tabella(pagamenti.filter((p) => p.chi === 'soc'), (rigaT) =>
    voci('soc').map((vo) => rigaT(vo, (p) => p.voce === vo, '', 'text-slate-700', vo === 'IVA')).join('') +
    rigaT('Totale società', () => true, 'bg-slate-50 font-bold', 'font-bold text-slate-900'));
  const tabSoci = tabella(pagamenti.filter((p) => p.chi !== 'soc'), (rigaT, intestazione) =>
    [['s1', s.s1Nome], ['s2', s.s2Nome]].filter(([chi]) => voci(chi).length).map(([chi, nome]) =>
      intestazione(esc(nome)) +
      voci(chi).map((vo) => rigaT(vo, (p) => p.chi === chi && p.voce === vo)).join('') +
      rigaT(`Totale ${esc(nome)}`, (p) => p.chi === chi, 'font-semibold', 'font-semibold text-slate-900')).join('') +
    rigaT('Totale soci', () => true, 'bg-slate-50 font-bold', 'font-bold text-slate-900'));
  $('dash-trimestri').innerHTML =
    `<h2 class="text-base font-bold text-slate-900">Totale da pagare per scadenza: conti del ${anno}</h2>
    <p class="text-xs text-slate-500">Gli stessi versamenti del riquadro sopra (acconti ${annoDopo} compresi, crediti già tolti), alle date ufficiali dell'F24 (se la scadenza cade di sabato o domenica si paga il lunedì). Sotto l'IVA è indicato il trimestre a cui si riferisce.</p>
    <div class="mt-4 p-4 rounded-xl border border-slate-200">
      <p class="text-sm font-bold text-slate-900">Società</p>${tabSoc}</div>
    <div class="mt-4 p-4 rounded-xl border border-slate-200">
      <p class="text-sm font-bold text-slate-900">Soci</p>${tabSoci}</div>`;

  /* 4. Dal «Carico fiscale» in alto ai versamenti F24 di imposte e INPS (IVA e
     INAIL a parte): ogni voce è calcolata, non scritta a mano, e il risultato
     si confronta con la somma dei versamenti elencati nei riquadri. */
  const parti = ['s1', 's2', 'soc'].map((k) => v[k]).filter(Boolean);
  const somma = (f) => cent(parti.reduce((t, x) => t + (+f(x) || 0), 0));
  const rit = somma((x) => x.rit), accPrima = somma((x) => x.accVersati), accDopo = somma((x) => cent(x.acc1 + x.acc2));
  const credPrima = somma((x) => x.riporto), credResta = somma((x) => x.resto);
  const atteso = cent(extra.carico + extra.irap - rit - accPrima + accDopo - credPrima + credResta);
  const versSoci = cent(pagamenti.filter((p) => p.chi !== 'soc').reduce((t, p) => t + p.importo, 0));
  const versIrap = cent(pagamenti.filter((p) => p.voce === 'IRAP').reduce((t, p) => t + p.importo, 0));
  const versato = cent(versSoci + versIrap);
  const rp = (lbl, val, segno = '', cls = '') => `<div class="flex justify-between gap-3 py-1 ${cls}"><span>${lbl}</span><span class="font-semibold whitespace-nowrap">${segno}${fmtEuro(val)}</span></div>`;
  const ponte = `<div class="mt-3 p-4 rounded-xl bg-indigo-50 border border-indigo-100 text-xs text-indigo-900">
      <p class="font-bold">Dal «Carico fiscale» in alto a quanto si versa con gli F24</p>
      <p class="mt-1">Il Carico fiscale è quanto costano ai soci, in imposte e INPS, i redditi del ${anno}; l'IRAP la paga la società. Con gli F24 si versa un'altra cifra: ecco il passaggio, voce per voce.</p>
      <div class="mt-2 max-w-xl divide-y divide-indigo-100">
        ${rp(`IRPEF e addizionali dei soci del ${anno}`, extra.irpefAdd)}
        ${rp(`INPS dei soci del ${anno} (fisso e sul reddito${extra.inps.collab > 0 ? ', con il collaboratore' : ''})`, cent(extra.carico - extra.irpefAdd), '+ ')}
        ${rp(`Carico fiscale + INPS soci del ${anno} (in alto)`, extra.carico, '= ', 'font-bold')}
        ${extra.irap > 0.005 ? rp(`IRAP ${anno} della società (dalle imposte della società, in alto)`, extra.irap, '+ ') : ''}
        ${rit > 0.005 ? rp("Ritenute d'acconto subite dalla società", rit, '− ') : ''}
        ${accPrima > 0.005 ? rp(`Acconti ${anno} già versati o compensati con i crediti nel ${anno} (soci e IRAP)`, accPrima, '− ') : ''}
        ${accDopo > 0.005 ? rp(`Acconti ${annoDopo}: anticipo sulle tasse dell'anno dopo (soci e IRAP)${parti.some((x) => x.pctAcc < 100) ? `, ridotti al ${fmtPct(parti.find((x) => x.pctAcc < 100).pctAcc)} per tua scelta: per legge il 100% è ${fmtEuro(somma((x) => x.accPieni))}` : ''}`, accDopo, '+ ') : ''}
        ${credPrima > 0.005 ? rp(`Crediti avanzati dal ${anno - 1}, usati nell'F24`, credPrima, '− ') : ''}
        ${credResta > 0.005 ? rp('Crediti che restano da usare (non scalati qui)', credResta, '+ ') : ''}
        ${rp('Da versare con gli F24 per imposte e INPS', atteso, '= ', 'font-bold text-sm')}
        ${rp(`di cui nei riquadri dei soci`, versSoci, '', 'pl-4 text-indigo-800')}
        ${rp(`di cui IRAP nel riquadro della società`, versIrap, '', 'pl-4 text-indigo-800')}
      </div>
      ${Math.abs(atteso - versato) > 0.005 ? `<p class="mt-2 font-bold text-rose-700">Attenzione: i versamenti elencati sommano ${fmtEuro(versato)}, ${fmtEuro(Math.abs(atteso - versato))} ${atteso > versato ? 'in meno' : 'in più'} del conto qui sopra. Controlla i dati inseriti.</p>` : ''}
      <p class="mt-2 text-[11px] text-indigo-800">IVA e INAIL non sono in questo conto: sono a parte, qui sotto.</p>
    </div>`;

  $('dash-versamenti').innerHTML =
    `<h2 class="text-base font-bold text-slate-900">Cosa pagare e quando: conti del ${anno}</h2>
    <p class="text-xs text-slate-500">Tutti i versamenti che nascono dai conti del ${anno}, ognuno con la sua data: IVA, INAIL e INPS fisso si pagano quasi tutti nel ${anno}; saldo ${anno} e acconti ${annoDopo} (calcolati sul reddito del ${anno}) si pagano nel ${annoDopo}. Se la scadenza cade di sabato o domenica, si paga il lunedì.</p>
    ${ponte}
    <div class="mt-5">
      <div class="flex justify-between items-baseline gap-2"><p class="text-sm font-bold text-slate-800">IVA della società ${anno}</p><p class="text-xs text-slate-500">totale <strong class="text-slate-900">${fmtEuro(totIva)}</strong></p></div>
      <div class="grid grid-cols-2 md:grid-cols-5 gap-3 mt-2">${caselleIva}</div>
      ${iva.some((x) => x.acconto && x.daVersare > 0) ? `<p class="text-[11px] text-slate-500 mt-2">Il 4° trimestre è già al netto dell'acconto di dicembre.</p>` : ''}
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-6">${schede}</div>
    <p class="text-[11px] text-slate-500 mt-4">Il dettaglio dei calcoli è nei tab INAIL, Liquidazione IVA, Imposte Società e Imposte Soci &amp; INPS.</p>`;
}

function disegnaAvvisiPolizze() {
  const lista = polizzeDaRinnovare();
  const voce = ({ x, st }) => `<li><strong>${esc(x.desc)}</strong>${x.compagnia ? ` (${esc(x.compagnia)})` : ''}: ${st.tipo === 'scaduta' ? `<span class="text-rose-700 font-semibold">scaduta il ${esc(fmtData(x.al))}</span>` : `scade il <strong>${esc(fmtData(x.al))}</strong> (${st.giorni === 0 ? 'oggi' : st.giorni === 1 ? 'domani' : `tra ${st.giorni} giorni`})`}</li>`;
  const testo = lista.length ? `<div class="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs sm:text-sm text-amber-900 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
      <div><div class="font-bold mb-1">${lista.length === 1 ? 'Una polizza da rinnovare' : `${lista.length} polizze da rinnovare`}</div>
        <ul class="list-disc pl-5 space-y-0.5">${lista.map(voce).join('')}</ul>
        <p class="mt-1.5 text-[11px] text-amber-800">Quando paghi il rinnovo, registralo con il nuovo periodo di copertura e l'avviso sparisce.</p></div>
      <button data-tab="polizze" class="dash-solo shrink-0 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition">Vai alle polizze</button>
    </div>` : '';
  for (const id of ['po-avvisi', 'dash-polizze']) {
    const el = $(id);
    if (!el) continue;
    el.innerHTML = testo;
    el.classList.toggle('hidden', !lista.length);
    if (id === 'po-avvisi') el.querySelectorAll('.dash-solo').forEach((b) => b.remove());
  }
}

function riquadriPolizze(lista, filtrata) {
  const t = { premi: 0, ded: 0, n: lista.length };
  for (const x of lista) { const b = calcAcquistoBreakdown(x); t.premi += b.imponibile + b.ivaDocumento; t.ded += b.costoDeducibile; }
  const daRinnovare = polizzeDaRinnovare();
  const prossima = polizze().map((x) => ({ x, st: statoPolizza(x) })).filter(({ st }) => st && st.tipo !== 'rinnovata' && st.giorni >= 0).sort((a, b) => a.st.giorni - b.st.giorni)[0];
  const bordo = filtrata ? 'border-amber-300' : 'border-slate-200';
  const cella = (titolo, valore, sub, colore = 'text-slate-900', forte = false) => `<div class="bg-white rounded-2xl border ${bordo} shadow-xs p-4">
      <div class="text-[11px] font-bold uppercase tracking-wide text-slate-500">${titolo}</div>
      <div class="mt-1 ${forte ? 'text-2xl' : 'text-xl'} font-bold ${colore} whitespace-nowrap">${valore}</div>
      <div class="mt-1 text-[11px] text-slate-500">${sub}</div>
    </div>`;
  const dove = filtrata ? ' · solo i risultati della ricerca' : ` nel ${appState.anno}`;
  return cella('Premi pagati', fmtEuro(t.premi), `${t.n} ${t.n === 1 ? 'polizza' : 'polizze'}${dove}`, 'text-slate-900', true)
    + cella('Costo deducibile', fmtEuro(t.ded), t.premi - t.ded > 0.004 ? `Non deducibile ${fmtEuro(t.premi - t.ded)}` : 'Esenti IVA: conta solo il costo')
    + cella('Da rinnovare', String(daRinnovare.length), prossima ? `Prossima scadenza ${esc(fmtData(prossima.x.al))}` : 'Nessuna scadenza in vista', daRinnovare.length ? 'text-amber-600' : 'text-emerald-700');
}

// --- modulo ---
$('po-categoria').innerHTML = CATEGORIE_POLIZZA.map((k) => `<option value="${k}">${esc(CATEGORIE_SPESA[k].label)} (${esc(CATEGORIE_SPESA[k].badge)})</option>`).join('');
const NOTE_POLIZZA = {
  polizza_100: 'Premio esente IVA: tutto costo deducibile della società.',
  polizza_auto_20: 'Auto usata anche privatamente: il costo è deducibile al 20%.',
  polizza_personale_0: 'Non è un costo della società: vita, infortuni e malattia dei soci possono dare una detrazione nella loro dichiarazione personale (chiedi al commercialista).',
};
function updatePolizzaPreview() {
  const b = calcAcquistoBreakdown({ imponibile: $('po-premio').value, iva: 0, provenienza: 'IT', categoria: $('po-categoria').value });
  $('po-preview').innerHTML = `Costo deducibile: <strong class="text-slate-900">${fmtEuro(b.costoDeducibile)}</strong> <span class="text-slate-500">· ${esc(NOTE_POLIZZA[$('po-categoria').value] || '')}</span>`;
}
['po-premio', 'po-categoria'].forEach((id) => { $(id).addEventListener('input', updatePolizzaPreview); $(id).addEventListener('change', updatePolizzaPreview); });
// la copertura di solito dura un anno: la scadenza si propone da sola
$('po-dal').addEventListener('change', () => {
  const v = $('po-dal').value;
  if (!v || $('po-al').value) return;
  const [y, m, d] = v.split('-').map(Number);
  const fine = new Date(y + 1, m - 1, d - 1);
  $('po-al').value = `${fine.getFullYear()}-${String(fine.getMonth() + 1).padStart(2, '0')}-${String(fine.getDate()).padStart(2, '0')}`;
});
$('form-polizze').addEventListener('submit', function (e) {
  e.preventDefault();
  if ($('po-dal').value && $('po-al').value && $('po-al').value < $('po-dal').value) { showToast('La scadenza viene prima dell\'inizio della copertura.', true); $('po-al').focus(); return; }
  const nuovo = {
    id: Date.now(), data: $('po-data').value, desc: $('po-desc').value.trim(),
    compagnia: $('po-compagnia').value.trim(), numero: $('po-numero').value.trim(),
    dal: $('po-dal').value, al: $('po-al').value,
    provenienza: 'IT', categoria: catPolizza($('po-categoria').value),
    imponibile: parseFloat($('po-premio').value) || 0, iva: 0, sezione: 'polizze',
  };
  const categoria = nuovo.categoria;
  appState.acquisti.push(nuovo);
  appState.acquisti.sort((a, b) => a.data.localeCompare(b.data));
  saveState(); this.reset();
  $('po-data').value = nuovo.data; $('po-categoria').value = categoria;
  updatePolizzaPreview(); renderAll();
  confermaRegistrazione(nuovo.data, 'Polizza registrata.', 'po-compagnia');
});
updatePolizzaPreview();

// --- PDF delle polizze e delle quietanze ---
/* Le compagnie mandano ricevute di pagamento, quietanze e schede di polizza
   in PDF (i premi sono esenti IVA: spesso niente fattura elettronica). Il
   lettore (polizze-pdf.js) ne ricava compagnia, numero, premio e periodo;
   qui si controllano e si correggono prima di registrarli, e il PDF resta
   allegato alla riga. Un PDF già registrato (stessa polizza e stesso
   periodo) si riconosce e si salta. */
let caricamentoPolizze = null;

const giaRegistrata = (d) => polizze().find((x) => d.numero && x.numero && normNome(x.numero) === normNome(d.numero)
  && (x.dal || '') === (d.dal || '') && (x.al || '') === (d.al || ''));

async function apriPdfPolizze(lista, xmlDiretti = []) {
  ricordaOrigine('polizze', lista);
  showToast(`Lettura di ${lista.length} ${lista.length === 1 ? 'file' : 'file'}…`);
  let r;
  try { r = await window.PolizzePDF.leggiFile(lista); }
  catch (e) { showToast('Lettura non riuscita: ' + e.message, true); return; }
  const dopo = [...xmlDiretti, ...r.altri];
  if (!r.documenti.length) {
    if (dopo.length) { apriImport(dopo, 'polizze'); return; }
    showToast(r.errori.length ? `${r.errori[0].file}: ${r.errori[0].errore}` : 'Nessun PDF di polizze trovato.', true);
    return;
  }
  caricamentoPolizze = {
    errori: r.errori, dopo,
    righe: r.documenti.map((d) => {
      const doppia = giaRegistrata(d);
      return { d, incluso: !doppia, doppia: !!doppia, v: {
        data: d.data || oggi(), compagnia: d.compagnia, desc: d.desc, numero: d.numero,
        categoria: catPolizza(d.categoria), premio: d.premio != null ? d.premio.toFixed(2) : '', dal: d.dal, al: d.al,
      } };
    }),
  };
  disegnaPdfPolizze();
  apri($('popdf-modal'));
}

function disegnaPdfPolizze() {
  const { righe, errori, dopo } = caricamentoPolizze;
  const campo = (i, k, etichetta, tipo = 'text', extra = '') => `<label class="block text-[11px] font-semibold text-slate-600">${etichetta}
      <input type="${tipo}" data-popdf="${i}" data-campo="${k}" value="${esc(righe[i].v[k] ?? '')}" ${extra} class="mt-0.5 w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400" /></label>`;
  const blocchi = righe.map(({ d, incluso, doppia, v }, i) => `<div class="rounded-xl border ${incluso ? 'border-slate-200' : 'border-slate-200 opacity-60'} p-3 sm:p-4 space-y-3">
      <div class="flex items-start justify-between gap-3">
        <label class="flex items-start gap-2 cursor-pointer">
          <input type="checkbox" data-popdf="${i}" data-campo="incluso" ${incluso ? 'checked' : ''} class="mt-0.5 w-4 h-4 accent-emerald-600" />
          <span><span class="font-bold text-slate-900">${esc(d.file)}</span>
            <span class="ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${d.tipoDoc === 'quietanza' ? 'bg-emerald-50 text-emerald-700' : 'bg-sky-50 text-sky-700'}">${d.tipoDoc === 'quietanza' ? 'Ricevuta / quietanza' : 'Scheda di polizza'}</span>
            ${doppia ? '<span class="ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">Già registrata</span>' : ''}
            ${d.frazionamento ? `<span class="block text-[11px] text-slate-500 mt-0.5">Frazionamento ${esc(d.frazionamento.toLowerCase())}${d.pagato ? ` · pagata il ${esc(fmtData(d.pagato))}` : ''}</span>` : d.pagato ? `<span class="block text-[11px] text-slate-500 mt-0.5">Pagata il ${esc(fmtData(d.pagato))}</span>` : ''}</span>
        </label>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        ${campo(i, 'data', 'Data pagamento', 'date')}
        ${campo(i, 'compagnia', 'Compagnia')}
        <div class="col-span-2">${campo(i, 'desc', 'Descrizione')}</div>
        ${campo(i, 'numero', 'Numero polizza')}
        <label class="block text-[11px] font-semibold text-slate-600">Tipo
          <select data-popdf="${i}" data-campo="categoria" class="mt-0.5 w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white">
            ${CATEGORIE_POLIZZA.map((k) => `<option value="${k}" ${k === v.categoria ? 'selected' : ''}>${esc(CATEGORIE_SPESA[k].label)} (${esc(CATEGORIE_SPESA[k].badge)})</option>`).join('')}
          </select></label>
        ${campo(i, 'premio', 'Premio pagato (€)', 'number', 'step="0.01" min="0"')}
        <div class="col-span-2 grid grid-cols-2 gap-2">${campo(i, 'dal', 'Coperta dal', 'date')}${campo(i, 'al', 'al', 'date')}</div>
      </div>
      ${d.avvisi.length ? `<ul class="text-[11px] text-amber-800 list-disc pl-5 space-y-0.5">${d.avvisi.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
    </div>`);
  if (errori.length) blocchi.push(`<div class="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-900"><strong>${errori.length === 1 ? 'Un file non letto' : `${errori.length} file non letti`}:</strong> ${errori.map((e) => `${esc(e.file)} (${esc(e.errore)})`).join('; ')}</div>`);
  if (dopo.length) blocchi.push(`<div class="p-2.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-900">${dopo.length === 1 ? 'C\'è anche una fattura elettronica' : `Ci sono anche ${dopo.length} fatture elettroniche`}: dopo questi PDF si apre l'importazione XML.</div>`);
  $('popdf-corpo').innerHTML = blocchi.join('');
  aggiornaRiepilogoPolizze();
}

function aggiornaRiepilogoPolizze() {
  const scelte = caricamentoPolizze.righe.filter((r) => r.incluso);
  const tot = scelte.reduce((t, r) => t + (parseFloat(r.v.premio) || 0), 0);
  $('popdf-riepilogo').textContent = scelte.length ? `${scelte.length} ${scelte.length === 1 ? 'polizza' : 'polizze'} da registrare, premi ${fmtEuro(tot)}.` : 'Nessuna polizza scelta.';
  $('popdf-ok').textContent = scelte.length ? `Registra ${scelte.length}` : 'Chiudi';
}

const aggiornaCampoPolizza = (e) => {
  const el = e.target;
  if (!caricamentoPolizze || el.dataset.popdf == null) return;
  const r = caricamentoPolizze.righe[+el.dataset.popdf];
  if (!r) return;
  if (el.dataset.campo === 'incluso') { r.incluso = el.checked; el.closest('.rounded-xl').classList.toggle('opacity-60', !el.checked); }
  else r.v[el.dataset.campo] = el.value;
  aggiornaRiepilogoPolizze();
};
document.addEventListener('input', aggiornaCampoPolizza);
document.addEventListener('change', aggiornaCampoPolizza);

function chiudiPdfPolizze() {
  const dopo = caricamentoPolizze?.dopo || [];
  caricamentoPolizze = null;
  chiudi($('popdf-modal'));
  if (dopo.length) apriImport(dopo, 'polizze');
}

async function confermaPdfPolizze() {
  if (!caricamentoPolizze) return;
  const scelte = caricamentoPolizze.righe.filter((r) => r.incluso);
  for (const { v } of scelte) {
    if (!v.data) { showToast('Manca la data del pagamento di una polizza.', true); return; }
    if (!(parseFloat(v.premio) > 0)) { showToast(`Manca il premio di «${v.desc || v.compagnia || 'una polizza'}».`, true); return; }
    if (v.dal && v.al && v.al < v.dal) { showToast(`«${v.desc}»: la scadenza viene prima dell'inizio della copertura.`, true); return; }
  }
  $('popdf-ok').disabled = true;
  let id = Date.now(), persi = 0;
  const nuove = [];
  try {
    for (const { d, v } of scelte) {
      let allegato = '';
      if (DESKTOP) {
        const nome = [v.compagnia, v.numero, v.dal || v.data].filter(Boolean).join(' ') || d.file;
        try { const r = await window.gestionale.salvaAllegato(`polizze/${annoDi(v.data) || 'senza-data'}`, nome, d.bytes); allegato = r.ok ? r.rel : ''; } catch (_) { allegato = ''; }
        if (!allegato) persi++;
      }
      const voce = {
        id: id++, data: v.data, desc: v.desc.trim() || 'Polizza', compagnia: v.compagnia.trim(), numero: v.numero.trim(),
        dal: v.dal || '', al: v.al || '', provenienza: 'IT', categoria: catPolizza(v.categoria),
        imponibile: Math.round(parseFloat(v.premio) * 100) / 100, iva: 0, sezione: 'polizze',
      };
      if (allegato) voce.allegato = allegato;
      nuove.push(voce);
    }
  } finally { $('popdf-ok').disabled = false; }
  appState.acquisti.push(...nuove);
  appState.acquisti.sort((a, b) => a.data.localeCompare(b.data));
  saveState();
  const anni = [...new Set(nuove.map((x) => annoDi(x.data)))];
  chiudiPdfPolizze();
  popolaAnni();
  if (anni.length === 1 && anni[0] && anni[0] !== appState.anno) cambiaAnnoRicerca(anni[0]);
  else renderAll();
  switchTab('polizze');
  if (nuove.length) showToast(`${nuove.length === 1 ? 'Registrata 1 polizza' : `Registrate ${nuove.length} polizze`}.${persi ? ' Non è stato possibile copiare ' + persi + ' PDF nella cartella dei dati.' : ''}`, !!persi);
}

$('po-pdf-input').addEventListener('change', (e) => {
  const lista = [...e.target.files]; e.target.value = '';
  if (lista.length) apriPdfPolizze(lista);
});

// ---------------------------------------------------------------------------
// Carta Business
// ---------------------------------------------------------------------------
/* I pagamenti fatti con la carta aziendale: spesso c'è solo lo scontrino o
   la ricevuta, non la fattura. Sono acquisti della sezione «carta» con
   l'importo pagato tutto a costo (senza fattura l'IVA non si detrae),
   deducibile secondo il tipo di spesa. Ricariche, accrediti e rimborsi
   della carta restano nel tab come movimenti, ma non sono spese; i
   pagamenti che hanno anche la fattura, già registrata in un altro tab, si
   segnano «Già fatturata» e non contano due volte. Ogni movimento ha una
   chiave (data, importo, descrizione): ricaricare un estratto che si
   sovrappone a uno già caricato aggiunge solo i movimenti nuovi. */
const cartaVoci = () => appState.acquisti.filter((x) => x.sezione === 'carta');
const NON_SPESA_CARTA = ['carta_movimento'];
const importoCarta = (x) => (x.carta && Number.isFinite(+x.carta.importo) ? +x.carta.importo : -(parseFloat(x.imponibile) || 0));
const chiaveMovCarta = (m) => `${m.data}|${Math.round(m.importo * 100)}|${normNome(m.desc)}`;
const chiaveCarta = (x) => (x.carta && x.carta.k) || chiaveMovCarta({ data: x.data, importo: importoCarta(x), desc: x.desc });
/* l'esercente: le prime due parole della descrizione, senza numeri */
const chiaveEsercente = (desc) => normTesto(desc).replace(/[^a-z ]/g, ' ').split(' ').filter((p) => p.length >= 2).slice(0, 2).join(' ');

const OPZIONI_CARTA = Object.keys(CATEGORIE_SPESA).filter((k) => !k.startsWith('polizza_'));
const opzioniCarta = (scelta) => OPZIONI_CARTA.map((k) => `<option value="${k}" ${k === scelta ? 'selected' : ''} title="${esc(CATEGORIE_SPESA[k].badge)}">${esc(CATEGORIE_SPESA[k].label)}</option>`).join('');

function categoriaCarta(desc, importo) {
  const t = normTesto(desc);
  if (importo > 0) return 'carta_movimento';
  // le commissioni (anche «per ricarica») sono spese bancarie, non movimenti
  if (/commission|canone|\bsms\b|allert|alert|imposta di bollo|spese (tenuta|gestione)|interessi|quota (annuale|associativa) carta/.test(t)) return 'esente_0_100';
  if (/ricarica|primo caricamento|accredito|rimborso totale|giroconto|ric\.? ?prep|trasferimento (da|verso)|storno/.test(t)) return 'carta_movimento';
  const ricordata = appState.cartaCategorie[chiaveEsercente(desc)];
  if (ricordata && CATEGORIE_SPESA[ricordata]) return ricordata;
  if (/infocamere|camera di commercio|\bc\.?c\.?i\.?a\.?a\b|pagopa|agenzia (delle )?entrate|diritto annuale|inps|comune di/.test(t)) return 'esente_0_100';
  if (/distribut|carburant|benzin|gasolio|\bagip\b|\beni(station)?\b|\bq8\b|tamoil|\besso\b|\bip\b|stazione di servizio|autostrad|telepass|parcheggi|autolavaggio/.test(t)) return 'furgone_100_100';
  if (/hotel|albergo|\bb ?& ?b\b|ostello|agriturismo|locanda|\brist|ristorant|pizzeria|trattoria|osteria|autogrill|mcdonald|burger|sushi|tavola calda|panific|pasticceri/.test(t)) return 'trasferta_0_75';
  if (/\bbar\b/.test(t)) return 'trasferta_0_75';
  if (/caff[eè]/.test(t)) return 'caffe_0_75';
  if (/\b(tim|vodafone|wind|windtre|iliad|very mobile|kena)\b|ricarica telefon/.test(t)) return 'tel_mob_50_80';
  return 'merce_100_100';
}

/* Un pagamento con la carta che ha anche la fattura (registrata in un altro
   tab con lo stesso totale, entro 5 giorni) diventa «Già fatturata»: il costo
   lo conta la fattura, non la carta. Se cambi tu il tipo della riga, la scelta
   resta (carta.noFattura). Se la fattura sparisce, la riga torna com'era. */
const GIORNI_CARTA_FATTURA = 5, GIORNI_AUTOFATTURA = 45;
const totaleFattura = (a) => Math.round(((parseFloat(a.imponibile) || 0) + (parseFloat(a.iva) || 0)) * 100);
function collegaCartaFatture() {
  let cambiate = 0;
  const giorni = (a, b) => Math.abs(new Date(a).getTime() - new Date(b).getTime()) / 864e5;
  const fatture = appState.acquisti.filter((a) => a.sezione !== 'carta');
  const ids = new Set(fatture.map((a) => a.id));
  const usate = new Set();
  for (const v of cartaVoci()) {
    if (v.categoria !== 'carta_fatturata' || !v.carta || !v.carta.fattura) continue;
    if (ids.has(v.carta.fattura)) { usate.add(v.carta.fattura); continue; }
    v.categoria = CATEGORIE_SPESA[v.carta.categoriaPrima] ? v.carta.categoriaPrima : categoriaCarta(v.desc, importoCarta(v));
    delete v.carta.fattura; delete v.carta.categoriaPrima; cambiate++;
  }
  for (const v of cartaVoci()) {
    const importo = importoCarta(v);
    if (importo >= 0 || !v.carta || v.carta.noFattura) continue;
    if (['carta_fatturata', 'carta_personale', ...NON_SPESA_CARTA].includes(v.categoria)) continue;
    const tot = Math.round(-importo * 100);
    // l'autofattura di un acquisto dall'estero si emette dopo il pagamento, anche settimane dopo
    const vicina = (a) => (a.sezione === 'estero' ? a.data >= v.data && giorni(a.data, v.data) <= GIORNI_AUTOFATTURA : giorni(a.data, v.data) <= GIORNI_CARTA_FATTURA);
    // una fattura divisa in più righe (es. toner + caffè) si paga col totale del documento
    const totDoc = (a) => (a.totaleDoc != null ? Math.round(+a.totaleDoc * 100) : null);
    const f = fatture.filter((a) => !usate.has(a.id) && (Math.abs(totaleFattura(a) - tot) <= 2 || (totDoc(a) != null && Math.abs(totDoc(a) - tot) <= 2)) && vicina(a))
      .sort((a, b) => giorni(a.data, v.data) - giorni(b.data, v.data))[0];
    if (!f) continue;
    usate.add(f.id);
    if (f.xml) for (const a of fatture) if (a.xml === f.xml) usate.add(a.id);
    v.carta.categoriaPrima = v.categoria; v.carta.fattura = f.id; v.categoria = 'carta_fatturata'; cambiate++;
  }
  return cambiate;
}

function badgeCarta(x) {
  const c = [];
  if (x.carta && x.carta.provvisorio) c.push('<span class="ml-1 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 text-[10px] font-bold align-middle" title="Sull\'estratto risultava ancora da contabilizzare">Da contabilizzare</span>');
  if (x.categoria === 'carta_movimento') c.push('<span class="ml-1 px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold align-middle">Non è una spesa</span>');
  if (x.categoria === 'carta_fatturata') c.push('<span class="ml-1 px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 text-[10px] font-bold align-middle">Fattura in un altro tab</span>');
  return c.join('');
}

function disegnaCarta(voci) {
  const ordinate = voci.slice().sort((a, b) => a.item.data.localeCompare(b.item.data) || a.item.id - b.item.id);
  const mesi = new Map();
  for (const v of ordinate) {
    const k = v.item.data.slice(0, 7);
    if (!mesi.has(k)) mesi.set(k, []);
    mesi.get(k).push(v);
  }
  let html = '', spese = 0, ded = 0;
  for (const [k, lista] of mesi) {
    const [a, m] = k.split('-').map(Number);
    let sp = 0, dd = 0, ent = 0;
    for (const { item, b } of lista) {
      const imp = importoCarta(item);
      if (NON_SPESA_CARTA.includes(item.categoria)) { if (imp > 0) ent += imp; continue; }
      if (item.categoria !== 'carta_fatturata') sp += -imp;
      dd += b.costoDeducibile;
    }
    spese += sp; ded += dd;
    html += `<tr data-gruppo class="bg-slate-50 border-t-2 border-slate-200"><td colspan="6" class="py-2 px-4 text-xs">
        <span class="font-bold text-slate-900">${esc(nomeMese(m))} ${a}</span>
        <span class="text-slate-500"> · spese <strong class="text-slate-800">${fmtEuro(sp)}</strong> · costo deducibile <strong class="text-slate-800">${fmtEuro(dd)}</strong>${ent ? ` · ricariche e accrediti ${fmtEuro(ent)}` : ''} · ${lista.length} ${lista.length === 1 ? 'movimento' : 'movimenti'}</span>
      </td></tr>`;
    for (const { item, b } of lista) {
      const imp = importoCarta(item);
      const nonSpesa = NON_SPESA_CARTA.includes(item.categoria) || item.categoria === 'carta_fatturata' || item.categoria === 'carta_personale';
      html += `<tr data-voce="acquisto:${item.id}" class="hover:bg-slate-50/80 transition ${nonSpesa ? 'text-slate-400' : ''}">
        <td class="py-2.5 px-4 whitespace-nowrap ${nonSpesa ? '' : 'text-slate-600'}">${fmtData(item.data)}</td>
        <td class="py-2.5 px-4 min-w-[220px]"><span class="font-medium ${nonSpesa ? '' : 'text-slate-900'}">${esc(item.desc)}</span>${badgeCarta(item)}</td>
        <td class="py-2.5 px-4"><select data-carta-cat="${item.id}" aria-label="Tipo di spesa" title="${esc(b.rule.badge)}" class="w-full min-w-[200px] max-w-[300px] px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 focus:ring-2 focus:ring-amber-500 outline-none">${opzioniCarta(item.categoria)}</select></td>
        <td class="py-2.5 px-4 text-right font-bold whitespace-nowrap ${imp > 0 ? 'text-emerald-700' : nonSpesa ? '' : 'text-slate-900'}">${imp > 0 ? '+' : ''}${fmtEuro(imp)}</td>
        <td class="py-2.5 px-4 text-right font-semibold whitespace-nowrap ${b.costoDeducibile ? 'text-slate-900' : ''}">${fmtEuro(b.costoDeducibile)}</td>
        <td class="py-2.5 px-4 text-center"><button data-action="del-acquisto" data-id="${item.id}" class="text-rose-500 hover:text-rose-700 text-xs font-semibold px-2 py-1 rounded-lg hover:bg-rose-50">Elimina</button></td>
      </tr>`;
    }
  }
  $('tbody-carta').innerHTML = html || `<tr><td colspan="6" class="py-8 text-center text-slate-400 text-xs">Nessun pagamento con la carta nel ${appState.anno}. Carica l'estratto conto (PDF, ZIP, Excel o CSV) o registra un pagamento qui sopra.</td></tr>`;
  $('tot-ca-spese').textContent = fmtEuro(spese);
  $('tot-ca-ded').textContent = fmtEuro(ded);
  disegnaEstrattiCarta();
}

function disegnaEstrattiCarta() {
  const lista = appState.cartaEstratti.filter((e) => annoDi(e.al) === appState.anno || annoDi(e.dal) === appState.anno)
    .sort((a, b) => String(a.dal).localeCompare(String(b.dal)));
  const el = $('carta-estratti');
  el.classList.toggle('hidden', !lista.length);
  el.innerHTML = lista.length ? `<span class="text-[11px] font-bold uppercase tracking-wide text-slate-500 mr-1">Estratti caricati</span>` + lista.map((e) => `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs text-slate-700">
      ${esc(fmtData(e.dal))} – ${esc(fmtData(e.al))}${e.saldoFinale != null ? ` · saldo ${esc(fmtEuro(e.saldoFinale))}` : ''}
      ${e.allegato && DESKTOP ? `<button type="button" data-action="apri-allegato" data-rel="${esc(e.allegato)}" class="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold hover:bg-emerald-100" title="Apri ${esc(e.file)}">📎 PDF</button>` : `<span class="text-slate-400 text-[10px]" title="${esc(e.file)}">${esc(String(e.file).split('.').pop().toUpperCase())}</span>`}
    </span>`).join('') : '';
}

/* Saldo della carta a inizio anno (il saldo iniziale del primo estratto
   dell'anno, o quello finale dell'ultimo dell'anno prima) e l'ultimo segnato */
function saldiCarta(anno) {
  const conSaldi = appState.cartaEstratti.filter((e) => e.saldoIniziale != null || e.saldoFinale != null);
  const iniziali = conSaldi.filter((e) => e.saldoIniziale != null).map((e) => ({ data: e.dataSaldoIniziale || e.dal, importo: e.saldoIniziale }));
  const finali = conSaldi.filter((e) => e.saldoFinale != null).map((e) => ({ data: e.dataSaldoFinale || e.al, importo: e.saldoFinale }));
  const inizio = iniziali.filter((x) => annoDi(x.data) === anno).sort((a, b) => a.data.localeCompare(b.data))[0]
    || finali.filter((x) => annoDi(x.data) === anno - 1).sort((a, b) => b.data.localeCompare(a.data))[0] || null;
  const fine = finali.filter((x) => annoDi(x.data) === anno).sort((a, b) => b.data.localeCompare(a.data))[0] || null;
  return { inizio, fine: fine && inizio && fine.data === inizio.data ? null : fine };
}

function riquadriCarta(lista, filtrata) {
  let spese = 0, n = 0, fatturate = 0, ded = 0, entrate = 0;
  for (const x of lista) {
    const imp = importoCarta(x);
    if (NON_SPESA_CARTA.includes(x.categoria)) { if (imp > 0) entrate += imp; continue; }
    ded += calcAcquistoBreakdown(x).costoDeducibile;
    if (x.categoria === 'carta_fatturata') { fatturate += -imp; continue; }
    spese += -imp; n++;
  }
  const s = saldiCarta(appState.anno);
  const bordo = filtrata ? 'border-amber-300' : 'border-slate-200';
  const cella = (titolo, valore, sub, colore = 'text-slate-900', forte = false) => `<div class="bg-white rounded-2xl border ${bordo} shadow-xs p-4">
      <div class="text-[11px] font-bold uppercase tracking-wide text-slate-500">${titolo}</div>
      <div class="mt-1 ${forte ? 'text-2xl' : 'text-xl'} font-bold ${colore} whitespace-nowrap">${valore}</div>
      <div class="mt-1 text-[11px] text-slate-500">${sub}</div>
    </div>`;
  const dove = filtrata ? ' · solo i risultati della ricerca' : ` nel ${appState.anno}`;
  return cella('Spese con la carta', fmtEuro(spese), `${n} ${n === 1 ? 'pagamento' : 'pagamenti'}${dove}${fatturate ? ` · più ${fmtEuro(fatturate)} già fatturate` : ''}`, 'text-slate-900', true)
    + cella('Costo deducibile', fmtEuro(ded), 'Senza fattura l\'IVA non si detrae: va tutta a costo')
    + cella('Ricariche e accrediti', fmtEuro(entrate), 'Soldi messi sulla carta: non sono ricavi', 'text-emerald-700')
    + `<div class="bg-white rounded-2xl border ${bordo} shadow-xs p-4">
      <div class="text-[11px] font-bold uppercase tracking-wide text-slate-500">Saldo della carta</div>
      ${s.inizio || s.fine ? `<div class="mt-1.5 space-y-1">
        ${s.inizio ? `<div class="flex items-baseline justify-between gap-3"><span class="text-xs text-slate-500">Al ${esc(fmtData(s.inizio.data))}</span><span class="text-lg font-bold ${s.inizio.importo < 0 ? 'text-rose-600' : 'text-slate-700'} whitespace-nowrap">${fmtEuro(s.inizio.importo)}</span></div>` : ''}
        ${s.fine ? `<div class="flex items-baseline justify-between gap-3"><span class="text-xs text-slate-500">Al ${esc(fmtData(s.fine.data))}</span><span class="text-xl font-bold ${s.fine.importo < 0 ? 'text-rose-600' : 'text-slate-900'} whitespace-nowrap">${fmtEuro(s.fine.importo)}</span></div>` : ''}
      </div>
      <div class="mt-1 text-[11px] text-slate-500">${s.inizio && s.fine ? `Variazione ${fmtEuro(s.fine.importo - s.inizio.importo)}` : 'Dai saldi degli estratti in PDF'}</div>`
      : '<div class="mt-1 text-xl font-bold text-slate-400">—</div><div class="mt-1 text-[11px] text-slate-500">Si legge dagli estratti in PDF che riportano i saldi</div>'}
    </div>`;
}

// cambio del tipo di spesa direttamente nella riga: vale anche per le altre
// spese dello stesso esercente e per i prossimi estratti
document.addEventListener('change', (e) => {
  const sel = e.target.closest('[data-carta-cat]');
  if (!sel) return;
  const x = appState.acquisti.find((v) => String(v.id) === sel.dataset.cartaCat);
  if (!x || !CATEGORIE_SPESA[sel.value]) return;
  const cat = sel.value;
  x.categoria = cat;
  if (x.carta) {
    // scelta a mano: non si ricollega più da sola a una fattura
    if (cat === 'carta_fatturata') delete x.carta.noFattura;
    else { x.carta.noFattura = true; delete x.carta.fattura; delete x.carta.categoriaPrima; }
  }
  let altre = 0;
  const es = chiaveEsercente(x.desc);
  if (es && !NON_SPESA_CARTA.includes(cat) && cat !== 'carta_fatturata') {
    appState.cartaCategorie[es] = cat;
    for (const v of cartaVoci()) {
      if (v !== x && chiaveEsercente(v.desc) === es && v.categoria !== cat && !NON_SPESA_CARTA.includes(v.categoria) && v.categoria !== 'carta_fatturata' && importoCarta(v) < 0) { v.categoria = cat; altre++; }
    }
  }
  saveState(); renderAll();
  showToast(altre ? `Tipo cambiato anche per le altre ${altre === 1 ? 'spesa' : `${altre} spese`} dello stesso esercente: verrà proposto così anche nei prossimi estratti.` : 'Tipo di spesa aggiornato.');
});

// --- caricamento dell'estratto conto ---
let caricamentoCarta = null;

async function apriEstrattoCarta(lista) {
  ricordaOrigine('carta', lista);
  showToast(`Lettura di ${lista.length === 1 ? '1 file' : `${lista.length} file`}…`);
  let r;
  try { r = await window.CartaEstratto.leggiFile(lista); }
  catch (e) { showToast('Lettura non riuscita: ' + e.message, true); return; }
  if (!r.estratti.length) {
    showToast(r.errori.length ? `${r.errori[0].file}: ${r.errori[0].errore}` : 'Nessun movimento trovato.', true);
    return;
  }
  // movimenti già registrati: stessa data, importo e descrizione (contando i doppi dello stesso giorno)
  const visti = new Map();
  for (const x of cartaVoci()) { const k = chiaveCarta(x); visti.set(k, (visti.get(k) || 0) + 1); }
  const estratti = r.estratti.sort((a, b) => String(a.dal).localeCompare(String(b.dal))).map((e) => {
    const qui = new Map();
    const movimenti = e.movimenti.map((m) => {
      const k = chiaveMovCarta(m);
      const occ = (qui.get(k) || 0) + 1; qui.set(k, occ);
      const doppio = occ <= (visti.get(k) || 0);
      const proposta = categoriaCarta(m.desc, m.importo);
      return { m, k, doppio, incluso: !doppio, categoria: proposta, proposta };
    });
    for (const [k, n] of qui) visti.set(k, Math.max(visti.get(k) || 0, n));
    return { e, movimenti };
  });
  caricamentoCarta = { estratti, errori: r.errori };
  disegnaEstrattoCarta();
  apri($('carta-modal'));
}

function disegnaEstrattoCarta() {
  const { estratti, errori } = caricamentoCarta;
  const blocchi = estratti.map(({ e, movimenti }, i) => {
    const nuovi = movimenti.filter((x) => !x.doppio).length;
    const verifiche = e.verifiche.map((v) => v.ok
      ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[11px] font-semibold">✓ ${esc(v.cosa)}: ${fmtEuro(v.atteso)}</span>`
      : `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 text-rose-700 text-[11px] font-semibold">✗ ${esc(v.cosa)}: l'estratto dice ${fmtEuro(v.atteso)}, letti ${fmtEuro(e.somma)}</span>`).join(' ');
    const righe = movimenti.map((x, j) => `<tr class="${x.incluso ? '' : 'opacity-50'}">
        <td class="py-1.5 px-2"><input type="checkbox" data-carta-mov="${i}:${j}" data-campo="incluso" ${x.incluso ? 'checked' : ''} class="w-4 h-4 accent-emerald-600" aria-label="Registra" /></td>
        <td class="py-1.5 px-2 whitespace-nowrap text-slate-600">${esc(fmtData(x.m.data))}</td>
        <td class="py-1.5 px-2 text-slate-900">${esc(x.m.desc)}${x.m.provvisorio ? ' <span class="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 text-[10px] font-bold">Da contabilizzare</span>' : ''}${x.doppio ? ' <span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">Già registrato</span>' : ''}</td>
        <td class="py-1.5 px-2 text-right font-semibold whitespace-nowrap ${x.m.importo > 0 ? 'text-emerald-700' : 'text-slate-900'}">${x.m.importo > 0 ? '+' : ''}${fmtEuro(x.m.importo)}</td>
        <td class="py-1.5 px-2"><select data-carta-mov="${i}:${j}" data-campo="categoria" class="w-full min-w-[180px] px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px]">${opzioniCarta(x.categoria)}</select></td>
      </tr>`).join('');
    return `<div class="rounded-xl border border-slate-200 overflow-hidden">
      <div class="px-3 sm:px-4 py-3 bg-slate-50 border-b border-slate-200 space-y-1.5">
        <div class="flex flex-wrap items-baseline justify-between gap-2">
          <div class="font-bold text-slate-900">${esc(e.file)}</div>
          <div class="text-[11px] text-slate-500">${esc(fmtData(e.dal))} – ${esc(fmtData(e.al))} · ${movimenti.length} movimenti, ${nuovi === movimenti.length ? 'tutti nuovi' : `${nuovi} nuovi`}</div>
        </div>
        ${verifiche ? `<div class="flex flex-wrap gap-1.5">${verifiche}</div>` : `<div class="text-[11px] text-slate-500">Il file non riporta totali o saldi: controlla che i movimenti ci siano tutti.</div>`}
      </div>
      <div class="overflow-x-auto"><table class="w-full text-left text-xs">
        <thead><tr class="text-[10px] font-bold uppercase text-slate-500 border-b border-slate-100"><th class="py-1.5 px-2"></th><th class="py-1.5 px-2">Data</th><th class="py-1.5 px-2">Descrizione</th><th class="py-1.5 px-2 text-right">Importo</th><th class="py-1.5 px-2">Tipo di spesa</th></tr></thead>
        <tbody class="divide-y divide-slate-100">${righe}</tbody>
      </table></div>
    </div>`;
  });
  if (errori.length) blocchi.push(`<div class="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-900"><strong>${errori.length === 1 ? 'Un file non letto' : `${errori.length} file non letti`}:</strong> ${errori.map((x) => `${esc(x.file)} (${esc(x.errore)})`).join('; ')}</div>`);
  $('carta-corpo').innerHTML = blocchi.join('');
  aggiornaRiepilogoCarta();
}

function aggiornaRiepilogoCarta() {
  let n = 0, spese = 0;
  for (const { movimenti } of caricamentoCarta.estratti) for (const x of movimenti) {
    if (!x.incluso) continue;
    n++;
    if (x.m.importo < 0 && !NON_SPESA_CARTA.includes(x.categoria) && x.categoria !== 'carta_fatturata') spese += -x.m.importo;
  }
  $('carta-riepilogo').textContent = n ? `${n} ${n === 1 ? 'movimento' : 'movimenti'} da registrare, spese ${fmtEuro(spese)}.` : 'Nessun movimento nuovo da registrare.';
  $('carta-ok').textContent = n ? `Registra ${n}` : 'Chiudi';
}

const aggiornaMovCarta = (e) => {
  const el = e.target;
  if (!caricamentoCarta || !el.dataset || el.dataset.cartaMov == null) return;
  const [i, j] = el.dataset.cartaMov.split(':').map(Number);
  const x = caricamentoCarta.estratti[i]?.movimenti[j];
  if (!x) return;
  if (el.dataset.campo === 'incluso') { x.incluso = el.checked; el.closest('tr').classList.toggle('opacity-50', !el.checked); }
  else x.categoria = el.value;
  aggiornaRiepilogoCarta();
};
document.addEventListener('change', aggiornaMovCarta);

function chiudiEstrattoCarta() { caricamentoCarta = null; chiudi($('carta-modal')); }

async function confermaEstrattoCarta() {
  if (!caricamentoCarta) return;
  const lavoro = caricamentoCarta;
  $('carta-ok').disabled = true;
  let id = Date.now(), aggiornati = 0, persi = 0;
  const nuove = [];
  try {
    for (const { e, movimenti } of lavoro.estratti) {
      for (const x of movimenti) {
        if (x.doppio && !x.m.provvisorio) {
          // il movimento era «da contabilizzare» e ora è definitivo
          const gia = cartaVoci().find((v) => chiaveCarta(v) === x.k && v.carta && v.carta.provvisorio);
          if (gia) { gia.carta.provvisorio = false; aggiornati++; }
        }
        if (!x.incluso) continue;
        const cat = CATEGORIE_SPESA[x.categoria] ? x.categoria : 'merce_100_100';
        nuove.push({
          id: id++, data: x.m.data, desc: x.m.desc, provenienza: 'IT', categoria: cat,
          imponibile: Math.abs(x.m.importo), iva: 0, sezione: 'carta', sezioneManuale: true,
          carta: { k: x.k, importo: x.m.importo, ...(x.m.provvisorio ? { provvisorio: true } : {}) },
        });
        // il tipo scelto a mano si ricorda per l'esercente
        const es = chiaveEsercente(x.m.desc);
        if (cat !== x.proposta && es && !NON_SPESA_CARTA.includes(cat) && cat !== 'carta_fatturata') appState.cartaCategorie[es] = cat;
      }
      let allegato = '';
      if (DESKTOP && e.bytes) {
        try { const r = await window.gestionale.salvaAllegato(`carta/${annoDi(e.al) || 'senza-data'}`, `Estratto carta ${e.dal} ${e.al}`, e.bytes); allegato = r.ok ? r.rel : ''; } catch (_) { allegato = ''; }
        if (!allegato) persi++;
      }
      appState.cartaEstratti = appState.cartaEstratti.filter((v) => !(v.dal === e.dal && v.al === e.al));
      appState.cartaEstratti.push({ file: e.file, dal: e.dal, al: e.al, saldoIniziale: e.saldoIniziale, saldoFinale: e.saldoFinale, dataSaldoIniziale: e.dataSaldoIniziale || e.dal, dataSaldoFinale: e.dataSaldoFinale || e.al, allegato, caricato: oggi() });
    }
  } finally { $('carta-ok').disabled = false; }
  appState.acquisti.push(...nuove);
  appState.acquisti.sort((a, b) => a.data.localeCompare(b.data));
  saveState();
  chiudiEstrattoCarta();
  const anni = [...new Set(nuove.map((x) => annoDi(x.data)))];
  popolaAnni();
  if (anni.length === 1 && anni[0] && anni[0] !== appState.anno) cambiaAnnoRicerca(anni[0]);
  else renderAll();
  switchTab('carta');
  const testo = nuove.length ? `${nuove.length === 1 ? 'Registrato 1 movimento' : `Registrati ${nuove.length} movimenti`} della carta.` : 'Nessun movimento nuovo: l\'estratto era già caricato.';
  showToast(testo + (aggiornati ? ` ${aggiornati} da contabilizzare ora confermati.` : '') + (persi ? ` Non è stato possibile copiare ${persi} PDF nella cartella dei dati.` : ''), !!persi);
}

$('carta-input').addEventListener('change', (e) => {
  const lista = [...e.target.files]; e.target.value = '';
  if (lista.length) apriEstrattoCarta(lista);
});

// --- modulo: un pagamento con la carta inserito a mano ---
$('ca-categoria').innerHTML = opzioniCarta('merce_100_100');
let caCategoriaToccata = false;
$('ca-categoria').addEventListener('change', () => { caCategoriaToccata = true; updateCartaPreview(); });
$('ca-desc').addEventListener('change', () => {
  if (caCategoriaToccata || !$('ca-desc').value.trim()) return;
  $('ca-categoria').value = categoriaCarta($('ca-desc').value, -1);
  updateCartaPreview();
});
function updateCartaPreview() {
  const b = calcAcquistoBreakdown({ imponibile: $('ca-importo').value, iva: 0, provenienza: 'IT', categoria: $('ca-categoria').value });
  $('ca-preview').innerHTML = `${esc(b.rule.badge)} → costo deducibile: <strong class="text-slate-900">${fmtEuro(b.costoDeducibile)}</strong> <span class="text-slate-500">· senza fattura l'IVA non si detrae</span>`;
}
$('ca-importo').addEventListener('input', updateCartaPreview);
$('form-carta').addEventListener('submit', function (e) {
  e.preventDefault();
  const importo = Math.round((parseFloat($('ca-importo').value) || 0) * 100) / 100;
  if (!(importo > 0)) { showToast('Inserisci l\'importo pagato.', true); return; }
  const desc = $('ca-desc').value.trim();
  const nuovo = {
    id: Date.now(), data: $('ca-data').value, desc, provenienza: 'IT', categoria: $('ca-categoria').value,
    imponibile: importo, iva: 0, sezione: 'carta', sezioneManuale: true, carta: { importo: -importo },
  };
  nuovo.carta.k = chiaveMovCarta({ data: nuovo.data, importo: -importo, desc });
  appState.acquisti.push(nuovo);
  appState.acquisti.sort((a, b) => a.data.localeCompare(b.data));
  saveState(); this.reset(); caCategoriaToccata = false;
  $('ca-data').value = nuovo.data; $('ca-categoria').value = 'merce_100_100';
  updateCartaPreview(); renderAll();
  confermaRegistrazione(nuovo.data, 'Pagamento con carta registrato.', 'ca-desc');
});
updateCartaPreview();

// ---------------------------------------------------------------------------
// Estratto conto scalare
// ---------------------------------------------------------------------------
/* Il conteggio delle competenze del conto: gli oneri del fido (CFA), le
   commissioni e le spese si addebitano con la valuta del conteggio e
   contano in quell'anno; gli interessi debitori dell'anno si addebitano il
   1° marzo dell'anno dopo (art. 120 TUB) ma, con la contabilità ordinaria
   (competenza, art. 109 TUIR), sono un costo dell'anno in cui maturano: la
   voce ha la data del conteggio (31 dicembre). Durante l'anno gli interessi
   già maturati si possono registrare come voce provvisoria (scalare.provvisorio),
   che sparisce quando si carica il conteggio di fine anno. Ogni voce è un
   acquisto della sezione «scalare»; gli estratti caricati restano in
   appState.scalari con fido, tasso e saldo. Gli interessi passivi non si
   deducono ai fini IRAP: il calcolo dell'IRAP li riaggiunge. */
const fmtTasso = (t) => (+t).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 4 }) + '%';
const vociScalare = () => appState.acquisti.filter((x) => x.sezione === 'scalare');
const chiaveScalare = (d, tipo) => `${normNome(d.conto || d.banca || 'conto')}|${d.conteggio}|${tipo}`;
const TIPI_SCALARE = {
  interessi: { categoria: 'interessi_passivi', nome: 'Interessi passivi', badge: 'bg-rose-50 text-rose-700' },
  oneri: { categoria: 'esente_0_100', nome: 'Oneri fido e spese', badge: 'bg-slate-100 text-slate-700' },
};
const descScalare = (d, tipo) => {
  const conto = d.conto ? ` c/c n. ${d.conto}` : '';
  return tipo === 'interessi'
    ? `Interessi passivi ${d.annoCompetenza} sul fido${conto}${d.banca ? ` - ${d.banca}` : ''}`
    : `Oneri fido (CFA), commissioni e spese al ${fmtData(d.conteggio)}${conto}${d.banca ? ` - ${d.banca}` : ''}`;
};

function disegnaScalare(voci) {
  const ordinate = voci.slice().sort((a, b) => a.item.data.localeCompare(b.item.data) || a.item.id - b.item.id);
  let html = '', tot = 0, ded = 0;
  for (const { item, b } of ordinate) {
    const tipo = (item.scalare && item.scalare.tipo) || (item.categoria === 'interessi_passivi' ? 'interessi' : 'oneri');
    const t = TIPI_SCALARE[tipo];
    const comp = item.scalare && item.scalare.anno ? (tipo === 'interessi' ? `Maturati nel ${item.scalare.anno}` : `Conteggio al ${fmtData(item.scalare.conteggio)}`) : '';
    tot += b.imponibile; ded += b.costoDeducibile;
    html += `<tr data-voce="acquisto:${item.id}" class="hover:bg-slate-50/80 transition">
      <td class="py-3 px-4 whitespace-nowrap text-slate-600">${fmtData(item.data)}</td>
      <td class="py-3 px-4 min-w-[240px]"><div class="font-medium text-slate-900">${esc(item.desc)}</div>
        <span class="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold ${t.badge}">${esc(t.nome)}</span></td>
      <td class="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">${esc(comp)}</td>
      <td class="py-3 px-4 text-right font-bold text-slate-900 whitespace-nowrap">${fmtEuro(b.imponibile)}</td>
      <td class="py-3 px-4 text-right font-semibold whitespace-nowrap">${fmtEuro(b.costoDeducibile)}</td>
      <td class="py-3 px-4 text-center"><button data-action="del-acquisto" data-id="${item.id}" class="text-rose-500 hover:text-rose-700 text-xs font-semibold px-2 py-1 rounded-lg hover:bg-rose-50">Elimina</button></td>
    </tr>`;
  }
  $('tbody-scalare').innerHTML = html || `<tr><td colspan="6" class="py-8 text-center text-slate-400 text-xs">Nessun addebito del conto nel ${appState.anno}. Carica il PDF dell'estratto conto scalare: gli interessi dell'anno compaiono qui alla data del conteggio (31 dicembre).</td></tr>`;
  $('tot-sc-importo').textContent = fmtEuro(tot);
  $('tot-sc-ded').textContent = fmtEuro(ded);
  disegnaEstrattiScalare();
}

/* gli estratti che riguardano l'anno: quelli del conteggio e quelli i cui interessi si pagano nell'anno */
function disegnaEstrattiScalare() {
  const anno = appState.anno;
  const lista = appState.scalari.filter((d) => annoDi(d.conteggio) === anno || (d.dataInteressi && annoDi(d.dataInteressi) === anno))
    .sort((a, b) => a.conteggio.localeCompare(b.conteggio));
  const el = $('scalare-estratti');
  el.classList.toggle('hidden', !lista.length);
  el.innerHTML = lista.map((d) => `<div class="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 text-xs text-slate-700 space-y-1">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="font-bold text-slate-900 text-sm">Conteggio al ${esc(fmtData(d.conteggio))}${d.banca ? ` · ${esc(d.banca)}` : ''}${d.conto ? ` · c/c ${esc(d.conto)}` : ''}</div>
        ${d.allegato && DESKTOP ? `<button type="button" data-action="apri-allegato" data-rel="${esc(d.allegato)}" class="px-2 py-1 rounded bg-emerald-50 text-emerald-700 text-[11px] font-bold hover:bg-emerald-100">📎 Apri PDF</button>` : ''}
      </div>
      <div class="flex flex-wrap gap-x-4 gap-y-1 text-slate-600">
        ${d.fido != null ? `<span>Fido <strong class="text-slate-900">${fmtEuro(d.fido)}</strong></span>` : ''}
        ${d.tasso != null ? `<span>Tasso debitore <strong class="text-slate-900">${esc(fmtTasso(d.tasso))}</strong></span>` : ''}
        ${d.interessiPeriodo != null ? `<span>Interessi del periodo ${fmtEuro(d.interessiPeriodo)}</span>` : ''}
        ${d.oneri != null ? `<span>Oneri addebitati il ${esc(fmtData(d.dataOneri))}: <strong class="text-slate-900">${fmtEuro(d.oneri)}</strong>${d.cfa != null ? ` (CFA ${fmtEuro(d.cfa)} + spese ${fmtEuro(d.spese || 0)})` : ''}</span>` : ''}
        ${d.interessiDaAddebitare != null ? `<span>Interessi ${d.annoCompetenza} da addebitare il ${esc(fmtData(d.dataInteressi))}: <strong class="text-rose-700">${fmtEuro(d.interessiDaAddebitare)}</strong></span>` : ''}
        ${d.saldoFinale != null ? `<span>Saldo al ${esc(fmtData(d.conteggio))}: <strong class="${d.saldoSegno === 'D' ? 'text-rose-700' : 'text-slate-900'}">${fmtEuro(d.saldoFinale)}${d.saldoSegno === 'D' ? ' a debito' : d.saldoSegno === 'C' ? ' a credito' : ''}</strong></span>` : ''}
      </div>
    </div>`).join('');
}

function riquadriScalare(lista, filtrata) {
  let interessi = 0, oneri = 0, ded = 0;
  const anniInt = new Set();
  for (const x of lista) {
    const b = calcAcquistoBreakdown(x);
    ded += b.costoDeducibile;
    if (x.categoria === 'interessi_passivi') { interessi += b.imponibile; if (x.scalare && x.scalare.anno) anniInt.add(x.scalare.anno); } else oneri += b.imponibile;
  }
  const anno = appState.anno;
  const ultimo = appState.scalari.filter((d) => annoDi(d.conteggio) <= anno).sort((a, b) => b.conteggio.localeCompare(a.conteggio))[0];
  const prossimi = appState.scalari.filter((d) => d.annoCompetenza === anno && d.interessiDaAddebitare != null)[0];
  const bordo = filtrata ? 'border-amber-300' : 'border-slate-200';
  const cella = (titolo, valore, sub, colore = 'text-slate-900', forte = false) => `<div class="bg-white rounded-2xl border ${bordo} shadow-xs p-4">
      <div class="text-[11px] font-bold uppercase tracking-wide text-slate-500">${titolo}</div>
      <div class="mt-1 ${forte ? 'text-2xl' : 'text-xl'} font-bold ${colore} whitespace-nowrap">${valore}</div>
      <div class="mt-1 text-[11px] text-slate-500">${sub}</div>
    </div>`;
  const dove = filtrata ? ' · solo i risultati della ricerca' : '';
  // interessi di anni prima contati nell'anno dell'addebito (per cassa), come ha fatto il commercialista fino al 2024
  const altriAnni = [...anniInt].filter((a) => a !== anno).sort();
  return cella(altriAnni.length ? `Interessi passivi nel costo del ${anno}` : `Interessi maturati nel ${anno}`, fmtEuro(interessi),
    (altriAnni.length ? `Comprende quelli maturati nel ${altriAnni.join(', ')} e addebitati nel ${anno}, contati per cassa come nella dichiarazione` : `Costo del ${anno} (competenza): la banca li addebita il 1° marzo ${anno + 1}`) + dove, 'text-rose-600', true)
    + cella('Oneri fido e spese', fmtEuro(oneri), 'CFA, commissioni e spese: contano nell\'anno dell\'addebito' + dove)
    + cella('Costo deducibile', fmtEuro(ded), 'Gli interessi passivi non si deducono dall\'IRAP')
    + cella('Fido', ultimo && ultimo.fido != null ? fmtEuro(ultimo.fido) : '—',
      ultimo ? [ultimo.tasso != null ? `Tasso ${esc(fmtTasso(ultimo.tasso))}` : '', ultimo.saldoFinale != null ? `saldo al ${esc(fmtData(ultimo.conteggio))} ${fmtEuro(ultimo.saldoFinale)}${ultimo.saldoSegno === 'D' ? ' a debito' : ''}` : '',
        prossimi ? `<br><strong class="text-slate-700">Interessi ${anno} da pagare il ${esc(fmtData(prossimi.dataInteressi))}: ${fmtEuro(prossimi.interessiDaAddebitare)}</strong>` : ''].filter(Boolean).join(' · ') : 'Si legge dall\'estratto scalare');
}

// --- caricamento del PDF ---
let caricamentoScalare = null;

async function apriPdfScalare(lista) {
  ricordaOrigine('scalare', lista);
  showToast(`Lettura di ${lista.length === 1 ? '1 file' : `${lista.length} file`}…`);
  let r;
  try { r = await window.ScalarePDF.leggiFile(lista); }
  catch (e) { showToast('Lettura non riuscita: ' + e.message, true); return; }
  if (!r.documenti.length) {
    showToast(r.errori.length ? `${r.errori[0].file}: ${r.errori[0].errore}` : 'Nessun estratto scalare trovato.', true);
    return;
  }
  const gia = new Set(vociScalare().map((x) => x.scalare && x.scalare.k).filter(Boolean));
  caricamentoScalare = {
    errori: r.errori,
    documenti: r.documenti.sort((a, b) => a.conteggio.localeCompare(b.conteggio)).map((d) => ({
      d,
      voci: ['oneri', 'interessi'].filter((t) => (t === 'oneri' ? d.oneri : d.interessiDaAddebitare) != null && (t === 'oneri' ? d.oneri : d.interessiDaAddebitare) > 0).map((tipo) => {
        const k = chiaveScalare(d, tipo);
        return { tipo, k, doppio: gia.has(k), incluso: !gia.has(k),
          v: { data: tipo === 'oneri' ? d.dataOneri : d.conteggio, importo: (tipo === 'oneri' ? d.oneri : d.interessiDaAddebitare).toFixed(2), desc: descScalare(d, tipo) } };
      }),
    })),
  };
  disegnaPdfScalare();
  apri($('scalare-modal'));
}

function disegnaPdfScalare() {
  const { documenti, errori } = caricamentoScalare;
  const blocchi = documenti.map(({ d, voci }, i) => {
    const verifiche = d.verifiche.map((v) => v.ok
      ? `<span class="inline-flex px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[11px] font-semibold">✓ ${esc(v.cosa)}: ${fmtEuro(v.atteso)}</span>`
      : `<span class="inline-flex px-2 py-0.5 rounded bg-rose-50 text-rose-700 text-[11px] font-semibold">✗ ${esc(v.cosa)}: il PDF dice ${fmtEuro(v.atteso)}, la somma fa ${fmtEuro(v.letto)}</span>`).join(' ');
    const tasso = d.tassi.length ? d.tassi[d.tassi.length - 1].tasso : null;
    const righe = voci.map((x, j) => `<div class="rounded-lg border ${x.incluso ? 'border-slate-200' : 'border-slate-200 opacity-60'} p-3 space-y-2">
        <label class="flex items-start gap-2 cursor-pointer">
          <input type="checkbox" data-scalare="${i}:${j}" data-campo="incluso" ${x.incluso ? 'checked' : ''} class="mt-0.5 w-4 h-4 accent-emerald-600" />
          <span><span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${TIPI_SCALARE[x.tipo].badge}">${esc(TIPI_SCALARE[x.tipo].nome)}</span>
            ${x.doppio ? '<span class="ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">Già registrato</span>' : ''}
            <span class="block text-[11px] text-slate-500 mt-1">${x.tipo === 'interessi' ? `Interessi maturati nel ${d.annoCompetenza}: la banca li addebita il 1° marzo ${d.annoCompetenza + 1}, ma con la contabilità ordinaria sono un costo del ${d.annoCompetenza} (competenza).` : `Addebitati in conto con valuta ${esc(fmtData(d.dataOneri))}: contano come costo del ${annoDi(d.dataOneri)}.`}</span></span>
        </label>
        <div class="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <label class="block text-[11px] font-semibold text-slate-600">Data addebito
            <input type="date" data-scalare="${i}:${j}" data-campo="data" value="${esc(x.v.data)}" class="mt-0.5 w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs" /></label>
          <label class="block sm:col-span-2 text-[11px] font-semibold text-slate-600">Descrizione
            <input type="text" data-scalare="${i}:${j}" data-campo="desc" value="${esc(x.v.desc)}" class="mt-0.5 w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs" /></label>
          <label class="block text-[11px] font-semibold text-slate-600">Importo (€)
            <input type="number" step="0.01" min="0" data-scalare="${i}:${j}" data-campo="importo" value="${esc(x.v.importo)}" class="mt-0.5 w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs" /></label>
        </div>
      </div>`).join('');
    return `<div class="rounded-xl border border-slate-200 p-3 sm:p-4 space-y-3">
      <div>
        <div class="font-bold text-slate-900">${esc(d.file)}</div>
        <div class="text-[11px] text-slate-500 mt-0.5">${[`Conteggio al ${fmtData(d.conteggio)}`, d.banca, d.conto ? 'c/c ' + d.conto : '', d.fido != null ? 'fido ' + fmtEuro(d.fido) : '', tasso != null ? `tasso ${fmtTasso(tasso)}` : '', d.saldoFinale != null ? `saldo ${fmtEuro(d.saldoFinale)}${d.saldoSegno === 'D' ? ' a debito' : ''}` : ''].filter(Boolean).map(esc).join(' · ')}</div>
      </div>
      ${verifiche ? `<div class="flex flex-wrap gap-1.5">${verifiche}</div>` : ''}
      ${righe || '<div class="text-slate-500">Nessun addebito da registrare in questo estratto.</div>'}
      ${d.avvisi.length ? `<ul class="text-[11px] text-amber-800 list-disc pl-5 space-y-0.5">${d.avvisi.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
    </div>`;
  });
  if (errori.length) blocchi.push(`<div class="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-900"><strong>${errori.length === 1 ? 'Un file non letto' : `${errori.length} file non letti`}:</strong> ${errori.map((x) => `${esc(x.file)} (${esc(x.errore)})`).join('; ')}</div>`);
  $('scalare-corpo').innerHTML = blocchi.join('');
  aggiornaRiepilogoScalare();
}

function aggiornaRiepilogoScalare() {
  let n = 0, tot = 0;
  for (const { voci } of caricamentoScalare.documenti) for (const x of voci) if (x.incluso) { n++; tot += parseFloat(x.v.importo) || 0; }
  $('scalare-riepilogo').textContent = n ? `${n} ${n === 1 ? 'addebito' : 'addebiti'} da registrare, ${fmtEuro(tot)}.` : 'Niente di nuovo da registrare.';
  $('scalare-ok').textContent = n ? `Registra ${n}` : 'Salva l\'estratto';
}

const aggiornaCampoScalare = (e) => {
  const el = e.target;
  if (!caricamentoScalare || !el.dataset || el.dataset.scalare == null) return;
  const [i, j] = el.dataset.scalare.split(':').map(Number);
  const x = caricamentoScalare.documenti[i]?.voci[j];
  if (!x) return;
  if (el.dataset.campo === 'incluso') { x.incluso = el.checked; el.closest('.rounded-lg').classList.toggle('opacity-60', !el.checked); }
  else x.v[el.dataset.campo] = el.value;
  aggiornaRiepilogoScalare();
};
document.addEventListener('input', aggiornaCampoScalare);
document.addEventListener('change', aggiornaCampoScalare);

function chiudiPdfScalare() { caricamentoScalare = null; chiudi($('scalare-modal')); }

async function confermaPdfScalare() {
  if (!caricamentoScalare) return;
  for (const { voci } of caricamentoScalare.documenti) for (const x of voci) {
    if (!x.incluso) continue;
    if (!x.v.data) { showToast('Manca la data di un addebito.', true); return; }
    if (!(parseFloat(x.v.importo) > 0)) { showToast('Manca l\'importo di un addebito.', true); return; }
  }
  const lavoro = caricamentoScalare;
  $('scalare-ok').disabled = true;
  let id = Date.now(), persi = 0;
  const nuove = [];
  try {
    for (const { d, voci } of lavoro.documenti) {
      for (const x of voci) {
        if (!x.incluso) continue;
        nuove.push({
          id: id++, data: x.v.data, desc: x.v.desc.trim() || descScalare(d, x.tipo), provenienza: 'IT', categoria: TIPI_SCALARE[x.tipo].categoria,
          imponibile: Math.round(parseFloat(x.v.importo) * 100) / 100, iva: 0, sezione: 'scalare', sezioneManuale: true,
          scalare: { k: x.k, tipo: x.tipo, anno: d.annoCompetenza, conteggio: d.conteggio },
        });
      }
      let allegato = '';
      if (DESKTOP && d.bytes) {
        try { const r = await window.gestionale.salvaAllegato(`scalare/${d.annoCompetenza}`, `Estratto scalare ${d.conteggio}${d.conto ? ' ' + d.conto : ''}`, d.bytes); allegato = r.ok ? r.rel : ''; } catch (_) { allegato = ''; }
        if (!allegato) persi++;
      }
      const k = chiaveScalare(d, 'doc');
      const tasso = d.tassi.length ? d.tassi[d.tassi.length - 1].tasso : null;
      appState.scalari = appState.scalari.filter((v) => v.k !== k);
      appState.scalari.push({
        k, file: d.file, banca: d.banca, conto: d.conto, conteggio: d.conteggio, annoCompetenza: d.annoCompetenza,
        fido: d.fido ?? null, cfaPct: d.cfaPct ?? null, tasso, interessiPeriodo: d.interessiPeriodo ?? null, giaConteggiati: d.giaConteggiati,
        cfa: d.cfa ?? null, spese: d.spese ?? null, oneri: d.oneri ?? null, dataOneri: d.dataOneri,
        interessiDaAddebitare: d.interessiDaAddebitare ?? null, dataInteressi: d.dataInteressi,
        saldoFinale: d.saldoFinale ?? null, saldoSegno: d.saldoSegno || '', allegato, caricato: oggi(),
      });
    }
  } finally { $('scalare-ok').disabled = false; }
  // il conteggio di fine anno sostituisce gli interessi maturati registrati in via provvisoria
  const anniInt = new Set(nuove.filter((x) => x.scalare.tipo === 'interessi').map((x) => x.scalare.anno));
  appState.acquisti = appState.acquisti.filter((a) => !(a.scalare && a.scalare.provvisorio && anniInt.has(a.scalare.anno)));
  appState.acquisti.push(...nuove);
  appState.acquisti.sort((a, b) => a.data.localeCompare(b.data));
  saveState();
  chiudiPdfScalare();
  popolaAnni();
  // si va nell'anno in cui maturano gli interessi, se ci sono
  const int = nuove.find((x) => x.scalare.tipo === 'interessi');
  const verso = int ? annoDi(int.data) : nuove.length ? annoDi(nuove[nuove.length - 1].data) : 0;
  if (verso && verso !== appState.anno) cambiaAnnoRicerca(verso);
  else renderAll();
  switchTab('scalare');
  const anni = [...new Set(nuove.map((x) => annoDi(x.data)))].sort();
  showToast((nuove.length ? `${nuove.length === 1 ? 'Registrato 1 addebito' : `Registrati ${nuove.length} addebiti`}${anni.length > 1 ? ` (nel ${anni.join(' e nel ')})` : ''}.` : 'Estratto salvato: niente di nuovo da registrare.') + (persi ? ' Non è stato possibile copiare il PDF nella cartella dei dati.' : ''), !!persi);
}

$('scalare-input').addEventListener('change', (e) => {
  const lista = [...e.target.files]; e.target.value = '';
  if (lista.length) apriPdfScalare(lista);
});

// --- modulo: un addebito inserito a mano ---
$('sc-form').addEventListener('submit', function (e) {
  e.preventDefault();
  const importo = Math.round((parseFloat($('sc-importo').value) || 0) * 100) / 100;
  if (!(importo > 0)) { showToast('Inserisci l\'importo addebitato.', true); return; }
  const tipo = $('sc-tipo').value === 'interessi' ? 'interessi' : 'oneri';
  const nuovo = {
    id: Date.now(), data: $('sc-data').value, desc: $('sc-desc').value.trim(), provenienza: 'IT', categoria: TIPI_SCALARE[tipo].categoria,
    imponibile: importo, iva: 0, sezione: 'scalare', sezioneManuale: true, scalare: { tipo },
  };
  appState.acquisti.push(nuovo);
  appState.acquisti.sort((a, b) => a.data.localeCompare(b.data));
  saveState(); this.reset();
  $('sc-data').value = nuovo.data;
  renderAll();
  confermaRegistrazione(nuovo.data, 'Addebito del conto registrato.', 'sc-desc');
});

// ---------------------------------------------------------------------------
// Estratto conto bancario: saldo, entrate e uscite del conto della società
// ---------------------------------------------------------------------------
/* Si caricano gli estratti conto mensili e la lista movimenti dell'home
   banking (PDF): i movimenti uguali presenti in più file si tengono una volta
   sola. Il saldo di ogni giorno si calcola dal saldo letto più recente e deve
   tornare al centesimo con tutti gli altri saldi letti. Gli importi del conto
   sono in centesimi interi (campo «c»): niente arrotondamenti. */
const eu = (c) => fmtEuro((c || 0) / 100);
const CATEGORIE_BANCA = {
  incassi:    { nome: 'Incassi da clienti (bonifici e POS)', badge: 'bg-emerald-50 text-emerald-700' },
  versamenti: { nome: 'Versamenti di contanti', badge: 'bg-emerald-50 text-emerald-700' },
  rimborsi:   { nome: 'Rimborsi e storni', badge: 'bg-emerald-50 text-emerald-700' },
  fornitori:  { nome: 'Fornitori (RiBa, effetti, bonifici)', badge: 'bg-slate-100 text-slate-700' },
  f24:        { nome: 'Imposte e contributi (F24)', badge: 'bg-rose-50 text-rose-700' },
  ritenute:   { nome: 'Ritenute d\'acconto sui bonifici (si recuperano)', badge: 'bg-amber-50 text-amber-800' },
  soci:       { nome: 'Prelievi dei soci', badge: 'bg-indigo-50 text-indigo-700' },
  utenze:     { nome: 'Utenze e addebiti diretti (SDD)', badge: 'bg-sky-50 text-sky-700' },
  carta:      { nome: 'Ricariche della carta', badge: 'bg-slate-100 text-slate-600' },
  interessi:  { nome: 'Interessi passivi del fido', badge: 'bg-rose-50 text-rose-700' },
  banca:      { nome: 'Banca: commissioni, bolli, spese del fido', badge: 'bg-slate-100 text-slate-700' },
  altro:      { nome: 'Altro', badge: 'bg-slate-100 text-slate-600' },
};
/* i nomi dei soci, per riconoscere giroconti e prelievi: dalla ragione sociale
   («… di Rossi Mario & C.») e dai nomi nelle impostazioni, in tutti e due gli ordini */
function nomiSoci() {
  const s = imp(), nomi = [];
  const m = /\bdi\s+([^&]+?)\s*(?:&|\be\b)\s*c\b/i.exec(s.ragione || '');
  if (m) nomi.push(m[1]);
  for (const n of [s.s1Nome, s.s2Nome]) if (n && !/^socio\s*\d$/i.test(n.trim())) nomi.push(n);
  const out = new Set();
  for (const n of nomi) {
    const p = n.toUpperCase().replace(/[^A-ZÀ-Ý' ]/g, ' ').split(/\s+/).filter((x) => x.length > 1);
    if (p.length >= 2) { out.add(p.join(' ')); out.add(p.slice().reverse().join(' ')); }
  }
  return [...out];
}
const nominaSocio = (t) => nomiSoci().some((n) => t.includes(n));
function categoriaBanca(m) {
  const t = String(m.descrizione || '').toUpperCase(), entra = m.c > 0;
  if (/RIT\. D'ACCONTO/.test(t)) return 'ritenute';
  if (!entra && /PRELEVAMENTO ALLO SPORTELLO|PRELIEVO TITOLARE|PRELIEVO DEL TITOLARE/.test(t) && !/^COMMISSION/.test(t)) return 'soci';
  if (/COMPETENZE DARE|INTERESSI DEBITORI/.test(t)) return entra ? 'rimborsi' : 'interessi';
  if (/COMMISSION|COMM\. BON|CANONE|IMPOSTA DI BOLLO|COMPETENZE|SPESE ED ONERI/.test(t)) return entra ? 'rimborsi' : 'banca';
  if (/F24|IMPOSTE E TASSE|TRIBUTI/.test(t)) return entra ? 'rimborsi' : 'f24';
  if (/RICARICA CARTA|CARTA PREPAGATA|RIC\.PREP/.test(t)) return entra ? 'rimborsi' : 'carta';
  if (!entra && (/PRELIEV|PRELEVAMENTO/.test(t) || (/GIROCONTO|A FAVORE DI|BEN:|FV\./.test(t) && nominaSocio(t)))) return 'soci';
  if (/\bSDD\b|ADDEBITI PREAUTORIZZATI/.test(t)) return entra ? 'rimborsi' : 'utenze';
  if (entra) return /VERSAMENTO/.test(t) ? 'versamenti' : /RIMBORSO|STORNO/.test(t) ? 'rimborsi' : 'incassi';
  if (/EFFETTO|RIBA|BONIFICO|DISPOSIZIONE/.test(t)) return 'fornitori';
  return 'altro';
}
const movBanca = () => appState.banca.movimenti;

/* ---------------------------------------------------------------------------
   Giroconti e prelievi dei soci: letti dai movimenti del conto.
   - prelevamenti: «PRELEVAMENTO ALLO SPORTELLO» e disposizioni con causale
     «PRELIEVO (DEL) TITOLARE»;
   - disposizioni e giroconti: bonifici a favore di un socio (anche senza la
     parola «giroconto»); le ricariche della carta aziendale restano fuori;
   - versamenti: bonifici in entrata ordinati da un socio o «versamento socio».
   La commissione della banca non è un prelievo: si toglie dall'importo,
   ma solo quando la causale la riporta. */
function vociPrelieviSoci(anno) {
  const out = [];
  for (const m of movBanca()) {
    if (annoDi(m.data) !== anno) continue;
    const t = String(m.descrizione || '').toUpperCase();
    if (m.c > 0) {
      // il socio deve essere chi ordina il bonifico: il suo nome compare anche nella ragione sociale di chi lo riceve
      const ord = /(?:\bORD:|O\/C:)\s*(.{0,60})/.exec(t);
      if (/VERSAMENTO SOCI/.test(t) || (ord && nomiSoci().some((n) => ord[1].startsWith(n)))) out.push({ m, tipo: 'versamento', comm: 0, netto: m.c });
      continue;
    }
    if (categoriaBanca(m) !== 'soci') continue;
    const sportello = /PRELEVAMENTO/.test(t);
    const scritta = /APPLICAZIONE DI\s+([\d.]+,\d{2})\s+EURO DI COMMISSIONE/.exec(t);
    // la commissione si toglie solo se la causale la riporta: altrimenti non c'è, o è un movimento a parte
    const comm = scritta ? Math.round(parseFloat(scritta[1].replace(/\./g, '').replace(',', '.')) * 100) : 0;
    out.push({ m, tipo: sportello || /PRELIEV/.test(t) ? 'prelievo' : 'giroconto', comm, netto: -m.c - comm });
  }
  return out.sort((a, b) => b.m.data.localeCompare(a.m.data));
}

function disegnaPrelieviSoci() {
  const anno = appState.anno, voci = vociPrelieviSoci(anno);
  const di = (tipo) => voci.filter((v) => v.tipo === tipo), somma = (l) => l.reduce((t, v) => t + v.netto, 0);
  const pre = di('prelievo'), giro = di('giroconto'), ver = di('versamento');
  const tPre = somma(pre), tGiro = somma(giro), tVer = somma(ver), comm = voci.reduce((t, v) => t + v.comm, 0);
  const carta = (titolo, valore, sotto, colore) => `<div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
    <p class="text-[11px] font-bold uppercase text-slate-500">${titolo}</p>
    <p class="text-2xl font-extrabold mt-1 ${colore}">${valore}</p>
    <p class="text-xs text-slate-500 mt-1">${sotto}</p></div>`;
  const quanti = (l) => l.length === 1 ? '1 movimento' : `${l.length} movimenti`;
  $('prelievi-riquadri').innerHTML =
    carta('Prelevamenti allo sportello', eu(tPre), quanti(pre), 'text-slate-900') +
    carta('Disposizioni e giroconti', eu(tGiro), quanti(giro), 'text-slate-900') +
    carta('Versamenti dei soci alla ditta', (tVer ? '− ' : '') + eu(tVer), quanti(ver), 'text-emerald-700') +
    carta(`Netto preso dai soci nel ${anno}`, eu(tPre + tGiro - tVer), 'Prelevamenti + giroconti − versamenti', 'text-indigo-700');
  const tabella = (titolo, sotto, lista, totale, segno) => `<div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
    <div class="p-5 border-b border-slate-200"><h3 class="text-base font-bold text-slate-900">${titolo}</h3><p class="text-xs text-slate-500">${sotto}</p></div>
    <div class="overflow-x-auto"><table class="w-full text-left border-collapse">
      <thead><tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
        <th class="py-3 px-4">Data</th><th class="py-3 px-4">Causale della banca</th><th class="py-3 px-4 text-right">Sul conto</th><th class="py-3 px-4 text-right">Commissione</th><th class="py-3 px-4 text-right">Importo</th></tr></thead>
      <tbody class="divide-y divide-slate-100 text-xs sm:text-sm">${lista.map((v) => `<tr class="align-top hover:bg-slate-50/80">
        <td class="py-2.5 px-4 whitespace-nowrap text-slate-600">${fmtData(v.m.data)}</td>
        <td class="py-2.5 px-4 min-w-[280px] text-xs leading-snug text-slate-900">${esc(v.m.descrizione)}</td>
        <td class="py-2.5 px-4 text-right whitespace-nowrap text-slate-600">${eu(Math.abs(v.m.c))}</td>
        <td class="py-2.5 px-4 text-right whitespace-nowrap text-slate-600">${v.comm ? eu(v.comm) : ''}</td>
        <td class="py-2.5 px-4 text-right whitespace-nowrap font-semibold text-slate-900">${segno}${eu(v.netto)}</td></tr>`).join('') ||
        `<tr><td colspan="5" class="py-8 text-center text-slate-400 text-xs">Nessun movimento di questo tipo nel ${anno}.</td></tr>`}</tbody>
      <tfoot><tr class="bg-slate-50 border-t border-slate-200 text-sm font-bold text-slate-900"><td class="py-3 px-4" colspan="4">Totale</td><td class="py-3 px-4 text-right whitespace-nowrap">${segno}${eu(totale)}</td></tr></tfoot>
    </table></div></div>`;
  $('prelievi-elenchi').innerHTML =
    tabella('Prelevamenti allo sportello', 'Contanti ritirati in banca e disposizioni con causale «prelievo».', pre, tPre, '') +
    tabella('Disposizioni e giroconti', 'Bonifici dal conto della società a un socio.', giro, tGiro, '') +
    tabella('Versamenti dei soci alla ditta', 'Bonifici di un socio verso il conto della società: si tolgono dal totale.', ver, tVer, ver.length ? '− ' : '');
  const ultimo = movBanca().map((m) => m.data).sort().pop();
  $('prelievi-regole').innerHTML = `<h3 class="text-base font-bold text-slate-900">Come sono contati</h3>
    <ul class="mt-2 space-y-1 text-xs text-slate-600 list-disc pl-5">
      <li>Commissioni della banca: non sono soldi presi dal socio, quindi sono tolte dall'importo${comm ? ` (${eu(comm)} nel ${anno})` : ''}. Si tolgono solo quando la causale le riporta: dove non sono scritte non ci sono, oppure sono un movimento a parte.</li>
      <li>Ricariche della carta aziendale: non sono contate, anche se la carta è intestata a un socio.</li>
      <li>Movimenti letti fino al ${ultimo ? fmtData(ultimo) : '(nessun estratto caricato)'}: per aggiornarli carica i nuovi estratti nel tab «Estratto Conto Bancario».</li>
    </ul>`;
}
const ritenuteBanca = (anno) => cent(-movBanca().filter((m) => annoDi(m.data) === anno && categoriaBanca(m) === 'ritenute').reduce((t, m) => t + m.c, 0) / 100);
const statoBancaPdf = () => ({ documenti: appState.banca.documenti.map((d) => ({ ...d })), movimenti: movBanca().map((m) => ({ ...m, fonti: [...m.fonti], importo: m.c })) });

/* saldi del conto: dal saldo letto più recente, all'indietro e in avanti */
function calcoloBanca() {
  const r = window.BancaPDF.calcola(statoBancaPdf());
  const saldoDopo = new Map();   // saldo dopo ogni movimento, nell'ordine della banca
  let s = r.base;
  for (const m of r.mov) { s = s == null ? null : s + m.importo; saldoDopo.set(m.id, s); }
  const ultimaData = r.mov.length ? r.mov[r.mov.length - 1].data : r.ancora ? r.ancora.data : '';
  // fido: dalla lista movimenti (disponibile − contabile dello stesso giorno), altrimenti dall'estratto scalare
  const lista = appState.banca.documenti.filter((d) => d.disponibile != null && (d.saldi || []).some((x) => x.cosa === 'Saldo contabile')).sort((a, b) => b.al.localeCompare(a.al))[0];
  let fido = null, disponibile = null, dataDisp = '';
  if (lista) {
    const sc = lista.saldi.find((x) => x.cosa === 'Saldo contabile');
    fido = lista.disponibile - sc.saldo; disponibile = lista.disponibile; dataDisp = sc.data;
  } else {
    const sca = appState.scalari.filter((d) => d.fido != null).sort((a, b) => b.conteggio.localeCompare(a.conteggio))[0];
    if (sca) fido = Math.round(sca.fido * 100);
  }
  /* prima del primo saldo letto (o del giorno prima del primo movimento) il saldo non si conosce:
     potrebbero mancare dei movimenti */
  const giornoPrima = (iso) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() - 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const inizi = [...r.punti.map((p) => p.data), ...(r.mov.length ? [giornoPrima(r.mov[0].data)] : [])].sort();
  const dataMinima = inizi[0] || '';
  const saldoAl = (data) => (!dataMinima || data < dataMinima ? null : r.saldoAl(data));
  return { ...r, saldoAl, dataMinima, saldoDopo, ultimaData, fido, disponibile, dataDisp };
}

/* Le spese che passano dal conto ma non sono ancora registrate nell'app:
   commissioni e bolli del conto, bollo del furgone, commissioni POS, quote
   associative... Ogni proposta dice in quale tab va e con quale regola. */
const MESI_IT = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const giorniTra = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 86400000;
function speseDaBanca(anno) {
  const collegati = new Set(appState.acquisti.flatMap((a) => Array.isArray(a.banca) ? a.banca : []));
  const totaleSpesa = (a) => cent((+a.imponibile || 0) + (+a.iva || 0));
  // l'importo pagato può essere imponibile + IVA oppure il totale scritto nella fattura (che a volte ha un arrotondamento)
  const importiPagati = (a) => [Math.round(totaleSpesa(a) * 100), ...(a.totaleDoc != null ? [Math.round(+a.totaleDoc * 100)] : [])];
  // le parcelle del commercialista si pagano al netto della ritenuta
  const parcellaPagata = (m, giorni) => appState.parcelle.some((p) => { const b = calcParcella(p);
    return [b.netto, b.totale].map((v) => Math.round(v * 100)).includes(-m.c) && giorniTra(p.data, m.data) <= giorni; });
  const giaRegistrata = (m, giorni, sezioni) => appState.acquisti.some((a) => a.sezione !== 'carta' && (!sezioni || sezioni.includes(a.sezione))
    && importiPagati(a).some((x) => Math.abs(x + m.c) <= 2) && giorniTra(a.data, m.data) <= giorni) || (!sezioni && parcellaPagata(m, giorni));   // fino a 2 centesimi di arrotondamento
  const spiegati = appState.banca.spiegati || {};
  const proposte = [], controllare = [], annoPrima = [], spiegate = [];
  const perMese = new Map();
  for (const m of movBanca()) {
    if (annoDi(m.data) !== anno || m.c >= 0 || collegati.has(m.id)) continue;
    if (spiegati[m.id] != null) { spiegate.push({ m, nota: spiegati[m.id] }); continue; }   // già spiegata da te
    const cat = categoriaBanca(m), t = m.descrizione.toUpperCase();
    if (cat === 'banca') {
      if (/COMPETENZE|SPESE ED ONERI/.test(t)) {
        // gli interessi dell'anno prima, addebitati il 1° marzo: con la contabilità ordinaria sono un costo dell'anno in cui maturano
        const interessi = /INTERESSI DEBITORI|DARE AUTORIZZATE/.test(t);
        if (giaRegistrata(m, interessi ? 75 : 10, ['scalare'])) continue;
        if (interessi) {
          const del = +((/AL 31\/12\/(20\d\d)/.exec(t) || [])[1] || annoDi(m.data) - 1);
          proposte.push({ ids: [m.id], data: `${del}-12-31`, c: -m.c, sezione: 'scalare', categoria: 'interessi_passivi', scalare: 'interessi', anno: del,
            desc: `Interessi passivi ${del} sul fido, addebitati il ${fmtData(m.data)} - c/c società`,
            perche: `Interessi maturati nel ${del}: con la contabilità ordinaria sono un costo del ${del} (competenza), anche se la banca li addebita a marzo. Se il ${del} è già dichiarato, guarda in quale anno li ha messi il commercialista.` });
          continue;
        }
        proposte.push({ ids: [m.id], data: m.data, c: -m.c, sezione: 'scalare', categoria: 'esente_0_100', scalare: true,
          desc: `Oneri del fido (CFA) e spese addebitati il ${fmtData(m.data)} - c/c società`, perche: 'Oneri del fido e spese del conto: costo deducibile per intero, esente IVA.' });
      } else {
        const k = m.data.slice(0, 7);
        if (!perMese.has(k)) perMese.set(k, []);
        perMese.get(k).push(m);
      }
      continue;
    }
    if (cat === 'utenze' || cat === 'fornitori' || cat === 'altro') {
      if (giaRegistrata(m, 75)) continue;
      let p = null;
      if (/DIRITTO ANNUALE|C\.C\.I\.A\.A|CAMERA DI COMMERCIO/.test(t)) p = { sezione: 'spese', categoria: 'esente_0_100', desc: `Diritto annuale ${(/DIRITTO ANNUALE (20\d\d)/.exec(t) || [])[1] || annoDi(m.data)} - Camera di Commercio`, perche: 'Diritto annuale della Camera di Commercio: costo deducibile nell\'anno in cui si paga, senza IVA.' };
      else if (/REGIONE|TASSA AUTOMOBILISTICA|BOLLO AUTO|BOLLO FURGONE/.test(t)) {
        // il bollo di un anno passato (arretrato) si deduce quando si paga; sanzioni e interessi no
        const targa = (/TARGA(?:TO)?\s+([A-Z]{2}\s?\d{3}\s?[A-Z]{2})\b/.exec(t) || [])[1];
        const del = +((/\b(20\d\d)\b/.exec(t.replace(/\d{6,}/g, '')) || [])[1] || 0);
        const arretrato = del && del < annoDi(m.data);
        p = { sezione: 'spese', categoria: 'furgone_100_100',
          desc: `Bollo del furgone (tassa automobilistica)${targa ? ` targa ${targa.replace(/\s/g, '')}` : ''}${arretrato ? ` - arretrato ${del}` : ''}${/REGIONE LOMBARDIA/.test(t) ? ' - Regione Lombardia' : ''}`,
          perche: `Tassa automobilistica del furgone: costo deducibile per intero, senza IVA.${arretrato ? ` È il bollo del ${del} pagato in ritardo: se nell'importo ci sono sanzione e interessi, quella parte non è deducibile (guarda la ricevuta).` : ''} Se è il bollo di un'auto usata anche dai soci, cambia la categoria in «Auto promiscua».` };
      }
      else if (/NEXI/.test(t)) p = { sezione: 'spese', categoria: 'esente_0_100', desc: 'Commissioni POS Nexi (addebito diretto)', perche: 'Commissioni sugli incassi con il POS: costo deducibile per intero, esenti IVA.' };
      else if (/UNIONE COMMERCIO|CONFCOMMERCIO|CONFESERCENTI|CONFARTIGIANATO/.test(t)) p = { sezione: 'spese', categoria: 'esente_0_100', desc: 'Quota associativa Unione Commercio e Turismo', perche: 'Quota dell\'associazione di categoria: costo deducibile per intero, senza IVA.' };
      else if (/\bIMU\b/.test(t) && /COMODATO/.test(t.replace(/\s/g, ''))) p = { sezione: 'spese', categoria: 'esente_0_100', desc: `IMU ${annoDi(m.data)} del locale in comodato d'uso, rimborsata al proprietario`, perche: `Rimborso dell'IMU previsto dal contratto di comodato del locale usato dall'attività: costo deducibile per intero, senza IVA.` };
      else if (/\bCUP\b/.test(t) && /COMUNE/.test(t)) p = { sezione: 'spese', categoria: 'esente_0_100', desc: 'Canone unico patrimoniale (insegna / suolo pubblico) - Comune', perche: 'Canone del Comune (CUP), qui riscosso da San Marco S.p.A.: costo deducibile per intero, senza IVA.' };
      if (p) { proposte.push({ ids: [m.id], data: m.data, c: -m.c, ...p }); continue; }
      if (cat === 'fornitori' && /EFFETTO|RIBA/.test(t)) continue;   // pagano fatture già registrate (spesso dell'anno prima)
      let nota = 'Non trovo una spesa registrata con questo importo: se è un costo della società, registra la fattura o la ricevuta.';
      if (/IMU/.test(t)) nota = `Pagamento IMU: se è l'IMU del locale in comodato rimborsata al proprietario è un costo dell'attività (registrala tra le spese); se è l'IMU di un immobile dei soci no.`;
      else if (/POLIZZA|ASSICUR/.test(t)) nota = nominaSocio(t) ? 'Polizza intestata a un socio: se è personale non è un costo della società.' : 'Polizza: se è dell\'attività, registrala nel tab Polizze.';
      else if (/ECCEDENZA|PAGAT[OI] IN PI|IN ECCESSO/.test(t)) nota = `Restituzione a un cliente di quanto pagato in più: non è una spesa e non cambia i ricavi, che restano quelli della fattura.`;
      else if (/RIMBORSO/.test(t)) nota = `Rimborso a un cliente: se restituisci un pagamento in più non cambia nulla; se è uno sconto o un reso serve una nota di credito.`;
      else if (/AMAZON/.test(t)) nota = 'Acquisto Amazon: registra la fattura (si scarica dall\'account Amazon).';
      /* a gennaio le uscite senza spesa dell'anno pagano quasi sempre fatture di dicembre
         o dell'anno prima: sono costi di quell'anno, non di questo */
      if (m.data.slice(5, 7) === '01') { annoPrima.push({ m, nota: `Pagamento di inizio anno: quasi certamente una fattura di dicembre ${anno - 1} o comunque del ${anno - 1}, che è un costo di quell'anno e non del ${anno}.` }); continue; }
      controllare.push({ m, nota });
    }
  }
  for (const [k, lista] of [...perMese].sort((a, b) => a[0].localeCompare(b[0]))) {
    const [a, mm] = k.split('-');
    proposte.push({ ids: lista.map((m) => m.id), data: lista[lista.length - 1].data, c: -lista.reduce((t, m) => t + m.c, 0), sezione: 'scalare', categoria: 'esente_0_100', scalare: true,
      desc: `Commissioni e bolli del conto corrente - ${MESI_IT[+mm - 1]} ${a} (${lista.length} ${lista.length === 1 ? 'addebito' : 'addebiti'})`,
      perche: lista.map((m) => `${fmtData(m.data)} ${eu(-m.c)} ${m.descrizione.slice(0, 60)}`).join('\n') });
  }
  proposte.sort((a, b) => a.data.localeCompare(b.data));
  proposte.forEach((p) => { p.k = p.ids.join('-'); });
  return { proposte, controllare, annoPrima, spiegate };
}

/* Le fatture registrate prima della 2.21.2 non hanno il totale del documento:
   si legge una volta sola dal loro file XML */
async function completaTotaliXml(tutte = false) {
  let n = 0;
  for (const a of appState.acquisti) {
    if (!a.xml || (!tutte && a.totaleDoc !== undefined)) continue;   // null = già letto, autofattura
    try {
      let testo = a.xmlTesto || null;
      if (!testo && a.xmlFile && DESKTOP) {
        const r = await window.gestionale.leggiAllegato(a.xmlFile);
        if (r && r.ok) testo = window.FatturaPA.testoXml(new Uint8Array(r.bytes));
      }
      if (!testo) continue;
      const d = window.FatturaPA.dettaglio(testo, a.xmlCorpo || 0);
      const nuovo = d.totale == null ? null : totalePagato(d.tipoDoc, (NOTE_CREDITO.has(d.tipoDoc) ? -1 : 1) * d.totale);
      if (a.totaleDoc !== nuovo) { a.totaleDoc = nuovo; n++; }
    } catch (e) { /* file mancante o illeggibile: resta il confronto con imponibile + IVA */ }
  }
  if (n) { saveState(); renderAll(); }
  return n;
}

/* ---------------------------------------------------------------------------
   Scadenziario: le rate scritte nelle fatture elettroniche (data, importo e
   modalità di pagamento), divise tra RiBa e SDD e confrontate con il conto. */
const rateDaXml = (tipoDoc, scadenze) => NOTE_CREDITO.has(tipoDoc) ? [] :
  (scadenze || []).filter((r) => r.data && r.importo > 0).map((r) => ({ s: r.data, i: cent(r.importo), m: r.modalita || '' }));
/* Le fatture registrate prima della 2.22.43 non hanno le rate: si leggono una
   volta sola dal loro file XML */
async function completaRateXml(tutte = false) {
  let n = 0;
  for (const a of [...appState.acquisti, ...appState.parcelle]) {
    if (!a.xml || (!tutte && a.rate !== undefined)) continue;
    try {
      let testo = a.xmlTesto || null;
      if (!testo && a.xmlFile && DESKTOP) {
        const r = await window.gestionale.leggiAllegato(a.xmlFile);
        if (r && r.ok) testo = window.FatturaPA.testoXml(new Uint8Array(r.bytes));
      }
      if (!testo) continue;
      const d = window.FatturaPA.dettaglio(testo, a.xmlCorpo || 0);
      const nuove = rateDaXml(d.tipoDoc, d.pagamenti.flatMap((p) => p.rate.map((r) => ({ data: r.scadenza, importo: r.importo, modalita: r.modalita }))));
      if (JSON.stringify(a.rate) !== JSON.stringify(nuove)) { a.rate = nuove; n++; }
    } catch (e) { /* file mancante o illeggibile: la fattura resta fuori dallo scadenziario */ }
  }
  if (n) { saveState(); renderAll(); }
  return n;
}
const MODI_RIBA = new Set(['MP12']), MODI_SDD = new Set(['MP09', 'MP10', 'MP11', 'MP16', 'MP19', 'MP20', 'MP21']);
const tipoRata = (m) => MODI_RIBA.has(m) ? 'riba' : MODI_SDD.has(m) ? 'sdd' : 'altro';

/* tabelle e mesi dello scadenziario aperti o chiusi a mano: la scelta resta finché l'app è aperta */
const scadAperti = {};
document.addEventListener('toggle', (e) => { const k = e.target.dataset && e.target.dataset.scadK; if (k) scadAperti[k] = e.target.open; }, true);
function disegnaScadenziari() {
  const anno = appState.anno;
  const ultima = movBanca().map((m) => m.data).sort().pop() || '';
  // tutte le rate RiBa e SDD, in ordine di scadenza: ognuna cerca il suo addebito sul conto
  const docs = [...appState.acquisti.map((x) => ({ x, tab: x.sezione === 'spese' ? 'acquisti' : x.sezione })), ...appState.parcelle.map((x) => ({ x, tab: 'commercialista' }))]
    .filter((d) => Array.isArray(d.x.rate) && d.x.rate.length);
  const rate = docs.flatMap((d) => d.x.rate.map((r, n) => ({ ...r, tipo: tipoRata(r.m), doc: d.x, tab: d.tab, n: n + 1, di: d.x.rate.length }))).sort((a, b) => a.s.localeCompare(b.s));
  const usati = new Set(), giorni = (a, b) => Math.round((new Date(a) - new Date(b)) / 864e5);
  const addebiti = { riba: movBanca().filter((m) => m.c < 0 && /EFFETTO|RI\.?BA\b/i.test(m.descrizione) && !/RIBA PER N\.\s*\d+/i.test(m.descrizione) && !/^COMMISSION/i.test(m.descrizione)),
    sdd: movBanca().filter((m) => m.c < 0 && /\bSDD\b|ADDEBIT\w* PREAUTORIZZAT/i.test(m.descrizione) && !/^COMMISSION/i.test(m.descrizione)) };
  for (const r of rate) {
    if (r.tipo === 'altro') continue;
    // stesso importo al centesimo, addebitato tra 7 giorni prima e 20 dopo la scadenza
    const c = addebiti[r.tipo].filter((m) => !usati.has(m.id) && -m.c === Math.round(r.i * 100) && giorni(m.data, r.s) >= -7 && giorni(m.data, r.s) <= 20)
      .sort((a, b) => Math.abs(giorni(a.data, r.s)) - Math.abs(giorni(b.data, r.s)))[0];
    if (c) { usati.add(c.id); r.pagata = c.data; }
  }
  /* La banca addebita più RiBa dello stesso giorno in un movimento solo («RIBA PER N. 0009»):
     si cercano, tra le rate non ancora trovate e vicine a quella data, le N che danno quell'importo */
  for (const m of movBanca().filter((x) => x.c < 0 && /RIBA PER N\.\s*\d+/i.test(x.descrizione)).sort((x, y) => x.data.localeCompare(y.data))) {
    const quante = +/RIBA PER N\.\s*(\d+)/i.exec(m.descrizione)[1], totale = -m.c;
    const cand = rate.filter((r) => r.tipo === 'riba' && !r.pagata && giorni(m.data, r.s) >= -3 && giorni(m.data, r.s) <= 7).map((r) => ({ r, c: Math.round(r.i * 100) })).sort((x, y) => y.c - x.c);
    if (!quante || !cand.length || cand.length > 40) continue;
    let passi = 0, trovate = null;
    const cerca = (da, presi, resto) => {
      if (trovate || ++passi > 300000) return;
      if (presi.length === quante) { if (resto === 0) trovate = presi.slice(); return; }
      for (let i = da; i <= cand.length - (quante - presi.length); i++) {
        if (cand[i].c > resto) continue;
        presi.push(cand[i]); cerca(i + 1, presi, resto - cand[i].c); presi.pop();
        if (trovate) return;
      }
    };
    if (cand.length >= quante) cerca(0, [], totale);
    if (trovate) for (const t of trovate) t.r.pagata = m.data;
    else {
      // manca una fattura tra gli XML: se le rate di quei giorni sono meno di N e stanno dentro l'importo, sono in quell'addebito
      const vicine = cand.filter((x) => Math.abs(giorni(m.data, x.r.s)) <= 3), tot = vicine.reduce((t, x) => t + x.c, 0);
      if (vicine.length && vicine.length < quante && tot < totale) for (const t of vicine) t.r.pagata = m.data;
    }
  }
  const stato = (r) => r.tipo === 'altro' ? '' : r.pagata ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 whitespace-nowrap">Addebitata il ${fmtData(r.pagata).slice(0, 5)}</span>`
    : r.s > ultima ? '<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 whitespace-nowrap">Da pagare</span>'
    : '<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 whitespace-nowrap">Non trovata sul conto</span>';
  const somma = (l) => cent(l.reduce((t, r) => t + r.i, 0));
  const colonna = (titolo, lista, conStato, tab) => {
    const aperto = (k, base) => `data-scad-k="${esc(k)}" ${(k in scadAperti ? scadAperti[k] : base) ? 'open' : ''}`, kt = `${tab}|${titolo}`;
    if (!lista.length) return `<div class="rounded-xl border border-slate-200 p-4"><p class="text-sm font-bold text-slate-900">${titolo}</p><p class="text-xs text-slate-400 mt-2">Nessuna rata.</p></div>`;
    const aperte = lista.filter((r) => !r.pagata), mesi = new Map();
    for (const r of lista) { const k = annoDi(r.s) > anno ? 'dopo' : r.s.slice(0, 7); if (!mesi.has(k)) mesi.set(k, []); mesi.get(k).push(r); }
    return `<details ${aperto(kt, true)} class="rounded-xl border border-slate-200 p-4">
      <summary class="flex justify-between items-baseline gap-3 cursor-pointer"><span class="text-sm font-bold text-slate-900">${titolo}</span><span class="text-sm font-extrabold text-slate-900 whitespace-nowrap">${fmtEuro(somma(lista))}</span></summary>
      ${conStato ? `<p class="text-xs text-slate-500">${lista.length === 1 ? '1 rata' : lista.length + ' rate'}, di cui ancora da addebitare ${fmtEuro(somma(aperte))}</p>` : `<p class="text-xs text-slate-500">${lista.length === 1 ? '1 rata' : lista.length + ' rate'}</p>`}
      <div class="mt-2 space-y-1">${[...mesi].map(([k, l]) => { const da = l.filter((r) => !r.pagata);
        return `<details ${aperto(`${kt}|${anno}|${k}`, conStato && da.length > 0)} class="border-t border-slate-100 pt-1">
          <summary class="flex justify-between gap-3 text-xs font-semibold text-slate-800 cursor-pointer py-1"><span class="${k === 'dopo' ? '' : 'capitalize'}">${k === 'dopo' ? `Dopo il ${anno}` : MESI_IT[+k.slice(5) - 1] + ' ' + k.slice(0, 4)}</span><span class="whitespace-nowrap">${fmtEuro(somma(l))}</span></summary>
          <div class="divide-y divide-slate-100">${l.map((r) => `<div class="flex items-center justify-between gap-2 py-1.5 text-xs">
            <span class="text-slate-600 min-w-0"><span class="inline-block w-20 text-slate-500">${fmtData(r.s)}</span>${esc(r.doc.desc || '')}${r.di > 1 ? ` <span class="text-slate-400">(rata ${r.n} di ${r.di})</span>` : ''}${conStato ? '' : ` <span class="text-slate-400">· ${esc(MODALITA_PAGAMENTO[r.m] || r.m || 'pagamento')}</span>`}</span>
            <span class="flex items-center gap-2 shrink-0">${stato(r)}<span class="font-semibold text-slate-900 whitespace-nowrap">${fmtEuro(r.i)}</span></span></div>`).join('')}</div></details>`; }).join('')}</div></details>`;
  };
  for (const tab of ['fornitori', 'acquisti', 'polizze', 'commercialista']) {
    const el = $('scad-' + tab), conXml = docs.some((d) => d.tab === tab);
    // le rate che scadono nell'anno, più quelle delle fatture dell'anno che scadono dopo
    const mie = rate.filter((r) => r.tab === tab && (annoDi(r.s) === anno || (annoDi(r.s) > anno && annoDi(r.doc.data) <= anno)));
    el.classList.remove('hidden');
    const altro = mie.filter((r) => r.tipo === 'altro');
    el.innerHTML = `<h3 class="text-base font-bold text-slate-900">Scadenziario ${anno}</h3>
      <p class="text-xs text-slate-500">Rate scritte nelle fatture elettroniche, per data di scadenza. «Addebitata» vuol dire che sul conto c'è un addebito dello stesso importo vicino alla scadenza${ultima ? ` (movimenti letti fino al ${fmtData(ultima)})` : ''}.</p>` +
      (!mie.length ? `<p class="text-xs text-slate-400 mt-3">${conXml ? `Nessuna rata in scadenza nel ${anno}.` : 'Nessuna rata: in questo tab non ci sono fatture elettroniche con le scadenze di pagamento.'}</p>`
        : `<div class="mt-3 grid grid-cols-1 xl:grid-cols-2 gap-4">${colonna('RiBa', mie.filter((r) => r.tipo === 'riba'), true, tab)}${colonna('SDD', mie.filter((r) => r.tipo === 'sdd'), true, tab)}</div>` +
          (altro.length ? `<div class="mt-4">${colonna('Altri pagamenti (bonifico, carta, contanti, assegno)', altro, false, tab)}</div>` : ''));
  }
}

const TAB_DI_SEZIONE = { spese: 'Abbonamenti/Acquisti/Spese', scalare: 'Estratto Conto Scalare' };
function registraSpeseBanca(chiavi) {
  const { proposte } = speseDaBanca(appState.anno);
  const scelte = proposte.filter((p) => !chiavi || chiavi.includes(p.k));
  if (!scelte.length) return 0;
  let id = Date.now();
  for (const p of scelte) {
    appState.acquisti.push({
      id: id++, data: p.data, desc: p.desc, provenienza: 'IT', categoria: p.categoria, imponibile: p.c / 100, iva: 0,
      sezione: p.sezione, sezioneManuale: true, banca: p.ids, ...(p.scalare === 'interessi' ? { scalare: { tipo: 'interessi', anno: p.anno, conteggio: p.data } } : p.scalare ? { scalare: { tipo: 'oneri' } } : {}),
    });
  }
  appState.acquisti.sort((a, b) => a.data.localeCompare(b.data));
  saveState(); renderAll();
  return scelte.length;
}

function disegnaBanca() {
  const anno = appState.anno;
  const vuoto = !movBanca().length && !appState.banca.documenti.length;
  $('banca-pieno').classList.toggle('hidden', vuoto);
  if (vuoto) { $('tbody-banca').innerHTML = `<tr><td colspan="5" class="py-8 text-center text-slate-400 text-xs">Nessun movimento: carica gli estratti conto o la lista movimenti in PDF.</td></tr>`; return; }
  const k = calcoloBanca();
  const mov = k.mov.filter((m) => annoDi(m.data) === anno);

  // tabella dei movimenti dell'anno, con il saldo dopo ogni movimento
  $('tbody-banca').innerHTML = mov.map((m) => {
    const cat = CATEGORIE_BANCA[categoriaBanca(m)], s = k.saldoDopo.get(m.id);
    return `<tr data-voce="banca:${m.id}" class="hover:bg-slate-50/80 transition align-top">
      <td class="py-2.5 px-4 whitespace-nowrap text-slate-600">${fmtData(m.data)}${m.valuta && m.valuta !== m.data ? `<span class="block text-[10px] text-slate-400">valuta ${fmtData(m.valuta)}</span>` : ''}</td>
      <td class="py-2.5 px-4 min-w-[280px]"><div class="text-slate-900 text-xs leading-snug">${esc(m.descrizione)}</div>
        <span class="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold ${cat.badge}">${esc(cat.nome)}</span></td>
      <td class="py-2.5 px-4 text-right font-semibold whitespace-nowrap text-emerald-700">${m.importo > 0 ? eu(m.importo) : ''}</td>
      <td class="py-2.5 px-4 text-right font-semibold whitespace-nowrap text-rose-600">${m.importo < 0 ? eu(-m.importo) : ''}</td>
      <td class="py-2.5 px-4 text-right whitespace-nowrap ${s < 0 ? 'text-rose-700' : 'text-slate-900'}">${s == null ? '' : eu(s)}</td>
    </tr>`;
  }).join('') || `<tr><td colspan="5" class="py-8 text-center text-slate-400 text-xs">Nessun movimento del conto nel ${anno}.</td></tr>`;

  // situazione: saldo, fido, entrate e uscite dell'anno, imposte ancora da pagare
  const fineAnno = `${anno}-12-31`, inizio = `${anno - 1}-12-31`;
  const dataFine = k.ultimaData && k.ultimaData < fineAnno ? k.ultimaData : fineAnno;
  const saldoFine = k.saldoAl(dataFine), saldoInizio = k.base == null ? null : k.saldoAl(inizio);
  const ent = mov.filter((m) => m.importo > 0).reduce((t, m) => t + m.importo, 0);
  const usc = -mov.filter((m) => m.importo < 0).reduce((t, m) => t + m.importo, 0);
  const perCat = {};
  for (const m of mov) { const c = categoriaBanca(m); const x = (perCat[c] = perCat[c] || { e: 0, u: 0, n: 0 }); if (m.importo > 0) x.e += m.importo; else x.u -= m.importo; x.n++; }
  const s = imp();
  const nomeChi = { soc: 'Società', s1: s.s1Nome, s2: s.s2Nome };
  // imposte e contributi con scadenza dopo l'ultimo movimento (calendario F24 dell'anno prima e di quest'anno)
  const ultimo = k.ultimaData ? new Date(k.ultimaData + 'T23:59:59') : null;
  const futuri = ultimo && annoDi(k.ultimaData) === anno
    ? [...(pagamentiAnno[anno - 1] || []), ...(pagamentiAnno[anno] || [])].filter((p) => p.data > ultimo).sort((a, b) => a.data - b.data) : [];
  const totFuturi = Math.round(cent(futuri.reduce((t, p) => t + p.importo, 0)) * 100);
  const cella = (titolo, valore, sub, colore = 'text-slate-900') => `<div class="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 flex flex-col">
      <div class="text-[11px] font-bold uppercase tracking-wide text-slate-500 leading-4 min-h-8">${titolo}</div>
      <div class="mt-1 text-2xl font-bold ${colore} whitespace-nowrap">${valore}</div>
      <div class="mt-1 text-[11px] text-slate-500">${sub}</div></div>`;
  const rosso = (c) => c < 0 ? 'text-rose-600' : 'text-emerald-700';
  const piu = (c) => (c > 0 ? '+ ' : '') + eu(c);
  /* prima riga: saldo al 1° gennaio + entrate − uscite = saldo di oggi; il saldo al 1° gennaio
     è quello di fine giornata del 31 dicembre (il 1° gennaio la banca non registra movimenti) */
  const letto = k.controlli.find((c) => c.data === inizio);
  const negativo = (c) => c < 0 ? 'Negativo: per questa cifra stai usando il fido.' : 'Positivo: soldi della società sul conto.';
  $('banca-equazione').innerHTML = cella(`Saldo del conto al ${fmtData(`${anno}-01-01`)}`, saldoInizio == null ? '—' : eu(saldoInizio),
      saldoInizio == null ? 'Serve un estratto conto con il saldo di inizio anno.' : `${negativo(saldoInizio)} È il saldo di fine giornata del ${fmtData(inizio)}${letto ? `, scritto anche nell'estratto conto (${letto.ok ? 'torna al centesimo' : 'NON torna'})` : ''}.`, rosso(saldoInizio || 0))
    + cella(`+ Entrate nel ${anno}`, eu(ent), `Incassi da clienti ${eu(perCat.incassi?.e || 0)}${perCat.versamenti ? ` · versamenti ${eu(perCat.versamenti.e)}` : ''}${perCat.rimborsi ? ` · rimborsi ${eu(perCat.rimborsi.e)}` : ''}`, 'text-emerald-700')
    + cella(`− Uscite nel ${anno}`, eu(usc), `Fornitori ${eu(perCat.fornitori?.u || 0)} · imposte F24 ${eu(perCat.f24?.u || 0)} · prelievi soci ${eu(perCat.soci?.u || 0)}`, 'text-rose-600')
    + cella(`= Saldo del conto al ${fmtData(dataFine)}`, saldoFine == null ? '—' : eu(saldoFine), saldoFine == null ? '' : negativo(saldoFine), rosso(saldoFine || 0));
  let html = cella('Ancora disponibile (fido compreso)', k.fido != null && saldoFine != null ? eu(k.fido + saldoFine) : '—',
      k.fido != null ? `Fido ${eu(k.fido)} ${saldoFine < 0 ? '−' : '+'} saldo ${eu(Math.abs(saldoFine || 0))}${k.disponibile != null && k.dataDisp === dataFine ? ` · la banca scrive ${eu(k.disponibile)}` : ''}` : 'Il fido si legge dalla lista movimenti o dall\'estratto scalare.', k.fido != null && k.fido + saldoFine < 0 ? 'text-rose-600' : 'text-slate-900')
    + cella(`Variazione nel ${anno}`, saldoInizio == null || saldoFine == null ? '—' : piu(saldoFine - saldoInizio),
      saldoInizio == null ? '' : `Dal saldo al ${fmtData(inizio)} (${eu(saldoInizio)}) a quello al ${fmtData(dataFine)}.`, rosso((saldoFine || 0) - (saldoInizio || 0)));
  // F24 già addebitati sul conto nell'anno (fino all'ultimo movimento)
  const pagati = mov.filter((m) => m.importo < 0 && categoriaBanca(m) === 'f24');
  const totPagati = -pagati.reduce((t, m) => t + m.importo, 0);
  const aNomeDi = (m) => {
    const t = String(m.descrizione || '').toUpperCase();
    // con la partita IVA è della società, con un codice fiscale personale è di un socio
    return /[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]/.test(t) ? 'A nome di un socio' : 'A nome della società';
  };
  if (pagati.length) {
    html += cella(`Imposte e contributi già pagati nel ${anno}`, eu(totPagati),
      `${pagati.length} F24 addebitati sul conto dal ${fmtData(pagati[0].data)} al ${fmtData(pagati[pagati.length - 1].data)}: l'elenco è qui sotto.`, 'text-slate-900');
  }
  $('banca-pagati').classList.toggle('hidden', !pagati.length);
  $('banca-pagati').innerHTML = pagati.length ? `<h3 class="text-base font-bold text-slate-900">Imposte e contributi già pagati nel ${anno}</h3>
    <p class="text-xs text-slate-500">Gli F24 addebitati sul conto della società fino al ${fmtData(k.ultimaData)}. L'estratto conto dice solo l'importo e a nome di chi è l'F24: cosa paga (IVA, INAIL, IRAP, ritenute…) è scritto nella ricevuta dell'F24.</p>
    <div class="mt-3 overflow-x-auto"><table class="w-full text-sm"><tbody class="divide-y divide-slate-100">
      ${pagati.map((m) => `<tr><td class="py-1.5 pr-3 whitespace-nowrap text-slate-600">${fmtData(m.data)}</td>
        <td class="py-1.5 pr-3 text-slate-800">F24</td>
        <td class="py-1.5 pr-3 text-slate-500">${esc(aNomeDi(m))}</td>
        <td class="py-1.5 text-right font-semibold whitespace-nowrap text-slate-900">${eu(-m.importo)}</td></tr>`).join('')}
      <tr class="font-bold"><td colspan="3" class="py-2 pr-3 text-slate-900">Totale</td><td class="py-2 text-right whitespace-nowrap text-slate-900">${eu(totPagati)}</td></tr>
    </tbody></table></div>` : '';
  if (futuri.length && saldoFine != null) {
    html += cella('Imposte e contributi ancora da pagare', eu(totFuturi),
      `Scadenze F24 dopo il ${fmtData(k.ultimaData)}. Pagate quelle, il saldo sarebbe <strong class="${rosso(saldoFine - totFuturi)}">${eu(saldoFine - totFuturi)}</strong>${k.fido != null ? ` e resterebbero disponibili ${eu(k.fido + saldoFine - totFuturi)} col fido` : ''}.`, 'text-rose-600');
  }
  $('banca-situazione').innerHTML = html;

  // imposte future, una per riga
  $('banca-futuri').classList.toggle('hidden', !futuri.length);
  $('banca-futuri').innerHTML = futuri.length ? `<h3 class="text-base font-bold text-slate-900">Imposte e contributi da pagare dopo il ${fmtData(k.ultimaData)}</h3>
    <p class="text-xs text-slate-500">Le scadenze F24 calcolate dall'app (IVA, INAIL, IRAP, IRPEF, addizionali, INPS e acconti, già tolti i crediti) che cadono dopo l'ultimo movimento del conto. Ci sono anche quelle dei soci, perché oggi le paga il conto della società.</p>
    <div class="mt-3 overflow-x-auto"><table class="w-full text-sm"><tbody class="divide-y divide-slate-100">
      ${futuri.map((p) => `<tr><td class="py-1.5 pr-3 whitespace-nowrap text-slate-600">${p.data.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}</td>
        <td class="py-1.5 pr-3 text-slate-800">${esc(p.voce)}${p.rif ? ` <span class="text-slate-500">(${esc(p.rif)})</span>` : ''}</td>
        <td class="py-1.5 pr-3 text-slate-500">${esc(nomeChi[p.chi] || '')}</td>
        <td class="py-1.5 text-right font-semibold whitespace-nowrap text-rose-600">${fmtEuro(p.importo)}</td></tr>`).join('')}
      <tr class="font-bold"><td colspan="3" class="py-2 pr-3 text-slate-900">Totale</td><td class="py-2 text-right whitespace-nowrap text-rose-600">${eu(totFuturi)}</td></tr>
    </tbody></table></div>` : '';

  // per categoria e per mese
  const ordineCat = Object.keys(CATEGORIE_BANCA).filter((c) => perCat[c]);
  const ritDich = fiscaleAnno().soc?.ritenute;
  $('banca-categorie').innerHTML = `<h3 class="text-base font-bold text-slate-900">Dove entrano ed escono i soldi nel ${anno}</h3>
    <div class="mt-3 overflow-x-auto"><table class="w-full text-sm">
      <thead><tr class="border-b border-slate-200 text-[11px] uppercase text-slate-500"><th class="py-2 pr-3 text-left">Voce</th><th class="py-2 px-2 text-right">Mov.</th><th class="py-2 px-2 text-right">Entrate</th><th class="py-2 pl-2 text-right">Uscite</th></tr></thead>
      <tbody class="divide-y divide-slate-100">${ordineCat.map((c) => `<tr><td class="py-1.5 pr-3"><span class="px-2 py-0.5 rounded text-[11px] font-bold ${CATEGORIE_BANCA[c].badge}">${esc(CATEGORIE_BANCA[c].nome)}</span></td>
        <td class="py-1.5 px-2 text-right text-slate-500">${perCat[c].n}</td>
        <td class="py-1.5 px-2 text-right whitespace-nowrap text-emerald-700">${perCat[c].e ? eu(perCat[c].e) : ''}</td>
        <td class="py-1.5 pl-2 text-right whitespace-nowrap text-rose-600">${perCat[c].u ? eu(perCat[c].u) : ''}</td></tr>`).join('')}
      <tr class="font-bold border-t border-slate-200"><td class="py-2 pr-3">Totale</td><td class="py-2 px-2 text-right">${mov.length}</td><td class="py-2 px-2 text-right whitespace-nowrap text-emerald-700">${eu(ent)}</td><td class="py-2 pl-2 text-right whitespace-nowrap text-rose-600">${eu(usc)}</td></tr>
      </tbody></table></div>
    ${perCat.ritenute ? `<p class="mt-3 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2.5">Le <strong>ritenute d'acconto</strong> che la banca trattiene sui bonifici per le detrazioni casa (${eu(perCat.ritenute.u)} nel ${anno}) non sono una spesa: sono imposte già pagate per conto della società e si tolgono dall'IRPEF dei soci, divise secondo le quote. ${ritDich === '' || ritDich == null ? 'L\'app le usa già nel calcolo delle imposte; quando avrai la dichiarazione, scrivi la cifra nel tab Imposte Società e varrà quella.' : `Nel tab Imposte Società è scritta la cifra della dichiarazione (${fmtEuro(+ritDich)}): vale quella.`}</p>` : ''}`;
  const mesi = [];
  for (let i = 1; i <= 12; i++) {
    const mm = `${anno}-${String(i).padStart(2, '0')}`;
    if (k.ultimaData && mm > k.ultimaData.slice(0, 7)) break;
    const lista = mov.filter((m) => m.data.startsWith(mm));
    const e = lista.filter((m) => m.importo > 0).reduce((t, m) => t + m.importo, 0), u = -lista.filter((m) => m.importo < 0).reduce((t, m) => t + m.importo, 0);
    mesi.push({ nome: MESI_IT[i - 1], e, u, saldo: k.base == null ? null : k.saldoAl(`${mm}-31`) });
  }
  $('banca-mesi').innerHTML = `<h3 class="text-base font-bold text-slate-900">Mese per mese</h3>
    <div class="mt-3 overflow-x-auto"><table class="w-full text-sm">
      <thead><tr class="border-b border-slate-200 text-[11px] uppercase text-slate-500"><th class="py-2 pr-3 text-left">Mese</th><th class="py-2 px-2 text-right">Entrate</th><th class="py-2 px-2 text-right">Uscite</th><th class="py-2 px-2 text-right">Differenza</th><th class="py-2 pl-2 text-right">Saldo a fine mese</th></tr></thead>
      <tbody class="divide-y divide-slate-100">${mesi.map((x) => `<tr><td class="py-1.5 pr-3 capitalize">${x.nome}</td>
        <td class="py-1.5 px-2 text-right whitespace-nowrap text-emerald-700">${eu(x.e)}</td>
        <td class="py-1.5 px-2 text-right whitespace-nowrap text-rose-600">${eu(x.u)}</td>
        <td class="py-1.5 px-2 text-right whitespace-nowrap ${rosso(x.e - x.u)}">${piu(x.e - x.u)}</td>
        <td class="py-1.5 pl-2 text-right whitespace-nowrap font-semibold ${x.saldo < 0 ? 'text-rose-700' : 'text-slate-900'}">${x.saldo == null ? '—' : eu(x.saldo)}</td></tr>`).join('')}
      <tr class="font-bold border-t border-slate-200"><td class="py-2 pr-3">Totale</td><td class="py-2 px-2 text-right whitespace-nowrap text-emerald-700">${eu(ent)}</td><td class="py-2 px-2 text-right whitespace-nowrap text-rose-600">${eu(usc)}</td><td class="py-2 px-2 text-right whitespace-nowrap ${rosso(ent - usc)}">${piu(ent - usc)}</td><td></td></tr>
      </tbody></table></div>`;

  // spese trovate nel conto e non registrate
  const { proposte, controllare, annoPrima, spiegate } = speseDaBanca(anno);
  const totProp = proposte.reduce((t, p) => t + p.c, 0);
  const nienteSpese = !proposte.length && !controllare.length && !annoPrima.length && !spiegate.length;
  $('banca-spese').classList.toggle('hidden', nienteSpese);
  $('banca-spese').innerHTML = nienteSpese ? '' : `<div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
      <div><h3 class="text-base font-bold text-slate-900">Spese nel conto non ancora registrate (${anno})</h3>
      <p class="text-xs text-slate-500">Costi deducibili che passano dal conto ma non sono in nessun tab: registrandoli abbassano l'utile e quindi le imposte. Commissioni e bolli del conto sono sommati mese per mese.</p></div>
      ${proposte.length ? `<button type="button" data-action="banca-registra" data-k="" class="shrink-0 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition">Registra tutte (${eu(totProp)})</button>` : ''}
    </div>
    ${proposte.length ? `<div class="mt-3 overflow-x-auto"><table class="w-full text-sm"><thead><tr class="border-b border-slate-200 text-[11px] uppercase text-slate-500">
      <th class="py-2 pr-3 text-left">Data</th><th class="py-2 pr-3 text-left">Spesa</th><th class="py-2 pr-3 text-left">Va nel tab</th><th class="py-2 pr-3 text-right">Importo</th><th></th></tr></thead>
      <tbody class="divide-y divide-slate-100">${proposte.map((p) => `<tr class="align-top"><td class="py-2 pr-3 whitespace-nowrap text-slate-600">${fmtData(p.data)}</td>
        <td class="py-2 pr-3"><div class="font-medium text-slate-900">${esc(p.desc)}</div><div class="text-[11px] text-slate-500 whitespace-pre-line">${esc(p.perche)}</div></td>
        <td class="py-2 pr-3 text-xs text-slate-600">${esc(TAB_DI_SEZIONE[p.sezione])}<span class="block text-[10px] text-slate-400">${esc(CATEGORIE_SPESA[p.categoria].badge)}</span></td>
        <td class="py-2 pr-3 text-right font-semibold whitespace-nowrap">${eu(p.c)}</td>
        <td class="py-2 text-right"><button type="button" data-action="banca-registra" data-k="${esc(p.k)}" class="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100">Registra</button></td></tr>`).join('')}
      </tbody></table></div>` : ''}
    ${controllare.length ? `<details class="mt-4"><summary class="cursor-pointer text-sm font-semibold text-amber-800">Da controllare: ${controllare.length} ${controllare.length === 1 ? 'uscita' : 'uscite'} senza una spesa registrata con lo stesso importo</summary>
      <ul class="mt-2 space-y-1.5 text-xs">${controllare.map(({ m, nota }) => `<li class="p-2 rounded-lg bg-amber-50/60 border border-amber-100"><span class="font-semibold">${fmtData(m.data)} · ${eu(-m.c)}</span> · ${esc(m.descrizione.slice(0, 140))}<span class="block text-amber-900 mt-0.5">${esc(nota)}</span>
        <span class="mt-1.5 flex flex-wrap gap-1.5 no-print"><input type="text" data-spiega-testo="${m.id}" placeholder="Cos'è? (es. restituito al cliente un pagamento in più)" class="flex-1 min-w-[220px] px-2 py-1 rounded-lg border border-amber-200 bg-white text-xs" />
        <button type="button" data-action="banca-spiega" data-id="${m.id}" class="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 text-xs font-bold hover:bg-amber-100">Segna come spiegata</button></span></li>`).join('')}</ul></details>` : ''}
    ${spiegate.length ? `<details class="mt-3"><summary class="cursor-pointer text-sm font-semibold text-emerald-800">Uscite spiegate: ${spiegate.length} (${eu(-spiegate.reduce((t, x) => t + x.m.c, 0))}), non sono spese da registrare</summary>
      <ul class="mt-2 space-y-1.5 text-xs">${spiegate.map(({ m, nota }) => `<li class="p-2 rounded-lg bg-emerald-50/50 border border-emerald-100"><span class="font-semibold">${fmtData(m.data)} · ${eu(-m.c)}</span> · ${esc(m.descrizione.slice(0, 140))}<span class="block text-emerald-900 mt-0.5">${esc(nota || 'Spiegata.')}</span>
        <button type="button" data-action="banca-riapri" data-id="${m.id}" class="mt-1 text-[11px] text-slate-500 underline hover:text-slate-800 no-print">Rimetti tra quelle da controllare</button></li>`).join('')}</ul></details>` : ''}
    ${annoPrima.length ? `<details class="mt-3"><summary class="cursor-pointer text-sm font-semibold text-slate-600">Pagamenti di gennaio per fatture del ${anno - 1}: ${annoPrima.length} ${annoPrima.length === 1 ? 'uscita' : 'uscite'} (${eu(-annoPrima.reduce((t, x) => t + x.m.c, 0))}), non sono costi del ${anno}</summary>
      <ul class="mt-2 space-y-1.5 text-xs">${annoPrima.map(({ m, nota }) => `<li class="p-2 rounded-lg bg-slate-50 border border-slate-200"><span class="font-semibold">${fmtData(m.data)} · ${eu(-m.c)}</span> · ${esc(m.descrizione.slice(0, 140))}<span class="block text-slate-600 mt-0.5">${esc(nota)}</span></li>`).join('')}</ul></details>` : ''}`;

  // file caricati e controllo dei saldi
  const docs = appState.banca.documenti.slice().sort((a, b) => (a.dal || '').localeCompare(b.dal || ''));
  $('banca-controlli').innerHTML = `<h3 class="text-base font-bold text-slate-900">File caricati e controllo al centesimo</h3>
    <p class="text-xs text-slate-500">Ogni saldo scritto dalla banca nei PDF deve tornare con quello calcolato dai movimenti. I movimenti presenti in più file si contano una volta sola.</p>
    <ul class="mt-3 space-y-1.5 text-xs">${k.controlli.map((c) => `<li class="${c.ok ? 'text-emerald-800' : 'text-rose-700 font-semibold'}">${c.ok ? '✓' : '✗'} ${esc(c.cosa)} al ${fmtData(c.data)}: la banca scrive ${eu(c.saldo)}, i movimenti danno ${eu(c.calcolato)}${c.ancora ? ' <span class="text-slate-500 font-normal">(punto di partenza del calcolo)</span>' : ''} <span class="text-slate-400 font-normal">· ${esc(c.file)}</span></li>`).join('')}</ul>
    <div class="mt-3 grid grid-cols-1 lg:grid-cols-2 gap-2">${docs.map((d) => `<div class="p-3 rounded-xl border border-slate-200 text-xs text-slate-600">
      <div class="flex flex-wrap items-center justify-between gap-2"><span class="font-semibold text-slate-900 break-all">${esc(d.file)}</span>
        <span class="flex gap-1.5">${d.allegato && DESKTOP ? `<button type="button" data-action="apri-allegato" data-rel="${esc(d.allegato)}" class="px-2 py-1 rounded bg-emerald-50 text-emerald-700 text-[11px] font-bold hover:bg-emerald-100">📎 Apri PDF</button>` : ''}
        <button type="button" data-action="banca-togli-doc" data-k="${esc(d.k)}" class="px-2 py-1 rounded text-rose-600 text-[11px] font-semibold hover:bg-rose-50">Togli</button></span></div>
      <div class="mt-1">${[d.tipo === 'lista' ? 'Lista movimenti' : 'Estratto conto', d.banca, d.ibanBello, `dal ${fmtData(d.dal)} al ${fmtData(d.al)}`, `${d.nMovimenti} movimenti`].filter(Boolean).map(esc).join(' · ')}</div>
      ${(d.verifiche || []).map((v) => `<div class="${v.ok ? 'text-emerald-700' : 'text-rose-700 font-semibold'}">${v.ok ? '✓' : '✗'} ${esc(v.cosa)}: ${eu(v.atteso)}${v.ok ? '' : ` (somma ${eu(v.letto)})`}</div>`).join('')}
      ${(d.avvisi || []).map((a) => `<div class="text-amber-800">${esc(a)}</div>`).join('')}</div>`).join('')}</div>`;
}

function riquadriBanca(lista, filtrata) {
  const ent = lista.filter((m) => m.c > 0).reduce((t, m) => t + m.c, 0), usc = -lista.filter((m) => m.c < 0).reduce((t, m) => t + m.c, 0);
  const dove = filtrata ? ' · solo i risultati della ricerca' : ` nel ${appState.anno}`;
  const cella = (titolo, valore, sub, colore) => `<div class="bg-white rounded-2xl border ${filtrata ? 'border-amber-300' : 'border-slate-200'} shadow-xs p-4">
      <div class="text-[11px] font-bold uppercase tracking-wide text-slate-500">${titolo}</div>
      <div class="mt-1 text-xl font-bold ${colore} whitespace-nowrap">${valore}</div><div class="mt-1 text-[11px] text-slate-500">${sub}</div></div>`;
  return cella('Entrate', eu(ent), `${lista.filter((m) => m.c > 0).length} movimenti${dove}`, 'text-emerald-700')
    + cella('Uscite', eu(usc), `${lista.filter((m) => m.c < 0).length} movimenti${dove}`, 'text-rose-600')
    + cella('Differenza', (ent - usc > 0 ? '+ ' : '') + eu(ent - usc), 'Entrate meno uscite' + dove, ent - usc < 0 ? 'text-rose-600' : 'text-emerald-700');
}

// --- caricamento dei PDF ---
async function apriPdfBanca(lista) {
  ricordaOrigine('banca', lista);
  showToast(`Lettura di ${lista.length === 1 ? '1 file' : `${lista.length} file`}…`);
  let r;
  try { r = await window.BancaPDF.leggiFile(lista); }
  catch (e) { showToast('Lettura non riuscita: ' + e.message, true); return; }
  if (!r.documenti.length) { showToast(r.errori.length ? `${r.errori[0].file}: ${r.errori[0].errore}` : 'Nessun estratto conto trovato.', true); return; }
  await registraDocumentiBanca(r.documenti, r.errori);
}

async function registraDocumentiBanca(documenti, errori = [], silenzioso = false) {
  // prima le liste movimenti (le più complete), poi gli estratti, dal più vecchio
  documenti.sort((a, b) => (a.tipo === b.tipo ? 0 : a.tipo === 'lista' ? -1 : 1) || (a.dal || '').localeCompare(b.dal || ''));
  const stato = statoBancaPdf(), primaN = stato.movimenti.length;
  let id = Math.max(Date.now(), ...movBanca().map((m) => m.id + 1)), aggiunti = 0, gia = 0, persi = 0;
  for (const d of documenti) {
    const bytes = d.bytes; delete d.bytes;
    const r = window.BancaPDF.unisci(stato, d, () => id++);
    aggiunti += r.aggiunti; gia += r.gia;
    const doc = stato.documenti.find((x) => x.k === r.k);
    doc.allegato = '';
    if (DESKTOP && bytes) {
      try { const s = await window.gestionale.salvaAllegato(`banca/${annoDi(d.al) || appState.anno}`, `${d.tipo === 'lista' ? 'Lista movimenti' : 'Estratto conto'} ${d.dal} ${d.al}`, bytes); doc.allegato = s.ok ? s.rel : ''; } catch (_) { doc.allegato = ''; }
      if (!doc.allegato) persi++;
    }
    doc.caricato = oggi();
  }
  appState.banca = { documenti: stato.documenti, movimenti: stato.movimenti.map(({ importo, ...m }) => ({ ...m, c: importo })), spiegati: appState.banca.spiegati || {} };
  saveState();
  if (silenzioso) return stato.movimenti.length - primaN;   // dalla rilettura delle cartelle: conti e messaggio li fa «Ricalcola»
  const ultimo = stato.movimenti.reduce((a, m) => (m.data > a ? m.data : a), '');
  popolaAnni();
  if (ultimo && annoDi(ultimo) !== appState.anno) cambiaAnnoRicerca(annoDi(ultimo)); else renderAll();
  switchTab('banca');
  const sbagliati = calcoloBanca().controlli.filter((c) => !c.ok).length;
  const nuovi = stato.movimenti.length - primaN;
  syncControlsFromState();
  showToast(`${nuovi === 1 ? 'Aggiunto 1 movimento nuovo' : `Aggiunti ${nuovi} movimenti nuovi`} (in tutto ${stato.movimenti.length}); i movimenti presenti in più file sono contati una volta sola. ${sbagliati ? `Attenzione: ${sbagliati === 1 ? 'un saldo non torna' : `${sbagliati} saldi non tornano`}.` : 'Tutti i saldi tornano al centesimo.'}`
    + (errori.length ? ` ${errori.length === 1 ? 'Un file non letto' : `${errori.length} file non letti`}: ${errori.map((x) => x.file).join(', ')}.` : '') + (persi ? ' Non è stato possibile copiare un PDF nella cartella dei dati.' : ''), !!sbagliati || !!errori.length);
}

function togliDocumentoBanca(k) {
  const stato = statoBancaPdf();
  window.BancaPDF.togliDocumento(stato, k);
  appState.banca = { documenti: stato.documenti, movimenti: stato.movimenti.map(({ importo, ...m }) => ({ ...m, c: importo })), spiegati: appState.banca.spiegati || {} };
  saveState(); renderAll();
}

$('banca-input').addEventListener('change', (e) => {
  const lista = [...e.target.files]; e.target.value = '';
  if (lista.length) apriPdfBanca(lista);
});

// ---------------------------------------------------------------------------
// Avvio
// ---------------------------------------------------------------------------
(function avvio() {
  for (const id of CAMPI_DATA) $(id).value = dataDefault();
  syncControlsFromState();
  for (const p of Object.keys(MODULI_ENTRATA)) updateEntrataPreview(p);
  for (const p of Object.keys(MODULI_SPESA)) updateAcquistoPreview(p);
  updateParcellaPreview();
  renderAll();
  let tab = 'dashboard';
  try { tab = sessionStorage.getItem('tab') || tab; } catch (_) {}
  switchTab($('tab-' + tab) ? tab : 'dashboard');
  if (!imp().configurate) openSettings();
  completaTotaliXml().then(completaRateXml);
})();
