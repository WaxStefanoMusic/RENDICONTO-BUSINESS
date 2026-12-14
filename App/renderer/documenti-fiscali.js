'use strict';
/* ==========================================================================
   Lettore dei documenti fiscali che non sono fatture né estratti:
   - dichiarazioni (modello IRAP, IVA, Redditi società di persone, Redditi
     persone fisiche): di ogni rigo compilato si leggono gli importi, così
     come sono stampati. Un rigo con la sola «,00» è vuoto;
   - elenchi dei versamenti F24 scaricati dal cassetto fiscale: una riga per
     tributo, con data, codice, anno di riferimento e importo. La somma
     delle righe si confronta con il «Versamento totale» stampato;
   - inventario di magazzino (PDF o Excel): anno, valore totale, numero di
     articoli; il totale si confronta con la somma delle righe;
   - ricevute della quota associativa: anno, data, numero e importo.
   L'anno si legge dal documento, mai dal nome del file o della cartella.
   Tutto avviene qui: i file non vanno da nessuna parte.
   ========================================================================== */
(function () {
  let pdfjs = null;
  const BASE_URL = typeof document !== 'undefined' ? (document.currentScript?.src || document.baseURI) : '';
  const COD = /^[A-Z]{2}\d{1,3}[A-Z]?$/, INT = /^-?\d{1,3}(\.\d{3})*$/, DEC = /^,\d{2}$/, PIENO = /^-?\d{1,3}(\.\d{3})*,\d{2}$/;
  const num = (s) => { const v = parseFloat(String(s).replace(/[€\s]/g, '').replace(/\./g, '').replace(',', '.')); return Number.isFinite(v) ? v : null; };
  const cent = (n) => Math.round(n * 100);
  const pulisci = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

  /* elementi di testo del PDF: [pagina, x, y, larghezza, testo] */
  async function elementiDelPdf(bytes) {
    if (!pdfjs) {
      pdfjs = await import(new URL('lib/pdf.min.mjs', BASE_URL).href);
      pdfjs.GlobalWorkerOptions.workerSrc = new URL('lib/pdf.worker.min.mjs', BASE_URL).href;
    }
    const doc = await pdfjs.getDocument({ data: bytes.slice(), isEvalSupported: false, disableFontFace: true }).promise;
    const out = [];
    try {
      for (let p = 1; p <= Math.min(doc.numPages, 80); p++) {
        const tc = await (await doc.getPage(p)).getTextContent();
        for (const it of tc.items) { const s = pulisci(it.str); if (s) out.push([p, it.transform[4], it.transform[5], it.width || 0, s]); }
      }
    } finally { doc.destroy(); }
    return out;
  }
  const perPagina = (el) => { const m = new Map(); for (const r of el) { if (!m.has(r[0])) m.set(r[0], []); m.get(r[0]).push(r); } return m; };
  const linee = (el) => {     // righe di testo: stessi pagina e y (entro 1,5 punti)
    const out = [];
    for (const [, it] of perPagina(el)) {
      const sue = [];
      for (const r of it) { let l = sue.find((q) => Math.abs(q.y - r[2]) <= 1.5); if (!l) { l = { p: r[0], y: r[2], pezzi: [] }; sue.push(l); } l.pezzi.push(r); }
      sue.sort((a, b) => b.y - a.y);
      for (const l of sue) { l.pezzi.sort((a, b) => a[1] - b[1]); l.testo = l.pezzi.map((q) => q[4]).join(' '); out.push(l); }
    }
    return out;
  };

  // ------------------------------------------------------------ dichiarazioni
  /* I righi hanno il codice (RN4, IR21…) a sinistra; gli importi stanno sulla riga del codice
     o subito sotto, prima del rigo seguente. La parte intera e la «,00» sono due pezzi vicini. */
  function righiDelModello(el) {
    const righi = {};
    for (const [, it] of perPagina(el)) {
      const codici = it.filter((r) => COD.test(r[4]) && r[1] < 140);
      for (const c of codici) {
        const sotto = codici.filter((q) => q !== c && q[2] < c[2] - 3 && Math.abs(q[1] - c[1]) < 30).sort((a, b) => b[2] - a[2])[0];
        const giu = Math.max(c[2] - 9.5, sotto ? sotto[2] + 2.4 : -1e9), su = c[2] + 2.2;
        const riga = it.filter((r) => r !== c && r[2] <= su && r[2] >= giu && r[1] > c[1]);
        const valori = [];
        for (const v of riga) {
          let n = null;
          if (PIENO.test(v[4])) n = num(v[4]);
          else if (INT.test(v[4])) { const d = riga.find((q) => DEC.test(q[4]) && Math.abs(q[2] - v[2]) < 2.5 && q[1] > v[1] && q[1] - (v[1] + (v[3] || 0)) < 16); if (d) n = num(v[4] + d[4]); }
          if (n != null) valori.push({ x: v[1], n });
        }
        if (!valori.length || righi[c[4]]) continue;      // dei moduli ripetuti vale il primo compilato
        valori.sort((a, b) => a.x - b.x);
        const descr = pulisci(it.filter((r) => r !== c && Math.abs(r[2] - c[2]) <= 5.2 && r[1] > c[1] && r[1] < c[1] + 40 && /[a-zà-ù]{3}/i.test(r[4])).map((r) => r[4]).join(' '));
        righi[c[4]] = { v: valori.map((q) => q.n), d: descr.slice(0, 90) };
      }
    }
    return righi;
  }
  function interpretaDichiarazione(el) {
    const p1 = el.filter((r) => r[0] === 1).map((r) => r[4]);
    const righi = righiDelModello(el);
    const ha = (re) => Object.keys(righi).some((k) => re.test(k));
    let modello = null;
    if (p1.includes('PERSONE FISICHE') || ha(/^RV\d/)) modello = 'pf';
    else if (p1.some((s) => /^SOCIET[ÀA] DI PERSONE$/.test(s)) || (ha(/^RN\d/) && ha(/^RF\d/))) modello = 'sp';
    else if (p1.some((s) => /^MODELLO IVA/.test(s)) || (ha(/^VE\d/) && ha(/^VL\d/))) modello = 'iva';
    else if (ha(/^IR2\d$/) && ha(/^I[PQCE]\d/)) modello = 'irap';
    if (!modello) return null;
    let anno = null;
    for (const s of p1) { const m = /Periodo d.imposta (20\d\d)/.exec(s); if (m) { anno = +m[1]; break; } }
    if (!anno) { const a = p1.map((s) => /^(?:MODELLO IVA |IRAP |REDDITI )?(20\d\d)$/.exec(s)).find(Boolean); if (a) anno = +a[1] - 1; }   // il modello porta l'anno di presentazione
    if (!anno) throw new Error('non trovo il periodo d\'imposta');
    if (!Object.keys(righi).length) throw new Error('non trovo i righi compilati: il PDF è fatto in modo diverso dagli altri modelli (forse è una stampa o una scansione)');
    return { tipo: 'dichiarazione', modello, anno, righi };
  }

  // ------------------------------------------------------------ elenco versamenti F24
  const DATA = /^(\d{1,2})\/(\d{1,2})\/(20\d\d)$/;
  const iso = (g, m, a) => `${a}-${String(m).padStart(2, '0')}-${String(g).padStart(2, '0')}`;
  function interpretaF24(el) {
    const tutto = linee(el);
    const testa = tutto.map((l) => l.testo).find((t) => /^Versamenti (relativi|effettuati)/.test(t));
    if (!testa) return null;
    const titolo = testa.replace(/\s+del contribuente.*$/, '');
    const mAnno = /anno (20\d\d)/.exec(testa) || /dal \d{1,2}\/\d{1,2}\/(20\d\d)/.exec(testa);
    const righe = [];
    let sezione = '', data = '', ultima = null, totale = null;
    for (const l of tutto) {
      const t = l.testo;
      if (/^Sezione\b/.test(t)) { sezione = pulisci(t.replace(/^Sezione\s*/, '').replace(/\s*-\s*Tributi di tipo.*$/, '')); ultima = null; continue; }
      if (/^Versamento totale/.test(t)) { const a = l.pezzi.find((q) => PIENO.test(q[4])); if (a) totale = cent(num(a[4])) + (totale || 0); ultima = null; continue; }
      if (/^(Totali|Data:|Utente:|Versamenti |del contribuente|Tributi a )/.test(t) || /^(Data|Sede|Regione|Reg\.\/Prov\.|Mese rif\.|to|to a|mm\/aaaa)\b/.test(t)) { if (/^Totali/.test(t)) ultima = null; continue; }
      const d = l.pezzi.find((q) => q[1] < 110 && DATA.test(q[4]));
      if (d) { const m = DATA.exec(d[4]); data = iso(+m[1], +m[2], m[3]); }
      const imp = l.pezzi.find((q) => q[1] >= 425 && q[1] < 485 && PIENO.test(q[4]));
      if (!imp) {      // riga di sola descrizione: continua il tributo sopra
        if (ultima && !d && l.pezzi.every((q) => q[1] >= 100 && q[1] < 340)) ultima.descr = pulisci(ultima.descr + ' ' + t);
        continue;
      }
      const cred = l.pezzi.find((q) => q[1] >= 520 && (PIENO.test(q[4]) || q[4] === '0'));
      const codici = l.pezzi.filter((q) => q !== d && /^[A-Z0-9]{2,5}$/.test(q[4]) && (q[1] < 150 || (sezione !== 'ERARIO' && q[1] < 185)));
      const rif = l.pezzi.find((q) => q[1] >= 370 && q[1] < 405 && /^(\d{2}\/)?20\d\d$/.test(q[4]));
      const rate = l.pezzi.find((q) => q[1] >= 315 && q[1] < 350 && q !== rif);
      const descr = l.pezzi.filter((q) => q !== d && !codici.includes(q) && q !== rate && q !== rif && q !== imp && q !== cred && q[1] >= 150 && q[1] < 320).map((q) => q[4]).join(' ');
      ultima = { data, sezione, codice: codici.map((q) => q[4]).join(' '), descr: pulisci(descr), rate: rate ? rate[4] : '', rif: rif ? +rif[4].slice(-4) : null, debito: num(imp[4]), credito: cred && cred[4] !== '0' ? num(cred[4]) : 0 };
      righe.push(ultima);
    }
    if (!righe.length) throw new Error('nessun versamento riconosciuto nell\'elenco F24');
    const somma = righe.reduce((s, r) => s + cent(r.debito), 0);
    return { tipo: 'f24', modello: 'f24', anno: mAnno ? +mAnno[1] : null, titolo, righe, totale: totale == null ? null : totale / 100, quadra: totale != null && somma === totale };
  }

  // ------------------------------------------------------------ inventario di magazzino
  const EURO = /^€?\s*-?\d{1,3}(\.\d{3})*,\d{2}$/;
  function interpretaInventarioPdf(el) {
    const t = el.find((r) => /^INVENTARIO\s+(DI MAGAZZINO\s+)?(AL\s+\S+\s+)?20\d\d$/i.test(r[4]));
    const et = el.find((r) => /TOTALE VALORE INVENTARIO/i.test(r[4]));
    if (!t || !et) return null;
    const sotto = (rif, re) => el.filter((r) => r[0] === rif[0] && r[2] < rif[2] && rif[2] - r[2] < 40 && Math.abs(r[1] - rif[1]) < 80 && re.test(r[4])).sort((a, b) => b[2] - a[2])[0];
    const tot = sotto(et, EURO);
    if (!tot) throw new Error('non trovo il valore totale dell\'inventario');
    const ea = el.find((r) => /ARTICOLI INVENTARIO/i.test(r[4])), art = ea ? sotto(ea, /^\d{1,5}$/) : null;
    // somma della colonna «valore totale»: l'ultimo importo di ogni riga
    let somma = 0, n = 0;
    for (const l of linee(el)) { const imp = l.pezzi.filter((q) => q !== tot && EURO.test(q[4]) && /€/.test(q[4])); if (imp.length) { somma += cent(num(imp[imp.length - 1][4])); n++; } }
    const totale = num(tot[4]);
    return { tipo: 'inventario', anno: +/20\d\d/.exec(t[4])[0], totale, articoli: art ? +art[4] : n, quadra: n > 0 && somma === cent(totale) };
  }
  function interpretaInventarioTabella(righe) {
    let anno = null, totale = null, articoli = null, colVal = -1, somma = 0, n = 0, conta = false;
    for (let i = 0; i < righe.length; i++) {
      const r = righe[i];
      for (let j = 0; j < r.length; j++) {
        const s = typeof r[j] === 'string' ? pulisci(r[j]) : '';
        if (!s) continue;
        const m = /^INVENTARIO\b.*?(20\d\d)\s*$/i.exec(s);
        if (m && anno == null) anno = +m[1];
        if (/TOTALE VALORE INVENTARIO/i.test(s) && totale == null && righe[i + 1] && typeof righe[i + 1][j] === 'number') totale = righe[i + 1][j];
        if (/ARTICOLI INVENTARIO/i.test(s) && articoli == null && righe[i + 1] && typeof righe[i + 1][j] === 'number') articoli = righe[i + 1][j];
        if (/^VALORE TOTALE$/i.test(s)) { colVal = j; conta = true; }
      }
      if (conta && colVal >= 0 && typeof r[colVal] === 'number') { somma += cent(r[colVal]); n++; }
    }
    if (anno == null || totale == null) return null;
    return { tipo: 'inventario', anno, totale: Math.round(totale * 100) / 100, articoli: articoli ?? n, quadra: n > 0 && somma === cent(totale) };
  }

  // ------------------------------------------------------------ ricevuta della quota associativa
  function interpretaRicevuta(el) {
    const tutto = linee(el);
    const doc = tutto.find((l) => l.pezzi.some((q) => q[4] === 'RICEVUTA') && l.pezzi.some((q) => /^\d{2}\.\d{2}\.20\d\d$/.test(q[4])));
    const voci = tutto.filter((l) => l.pezzi[0] && /^[A-Z]{2}\d{2}$/.test(l.pezzi[0][4]) && l.pezzi[0][1] < 30 && l.pezzi.some((q) => PIENO.test(q[4])));
    if (!doc || !voci.length) return null;
    const dt = doc.pezzi.find((q) => /^\d{2}\.\d{2}\.20\d\d$/.test(q[4])), m = /^(\d{2})\.(\d{2})\.(20\d\d)$/.exec(dt[4]);
    const numero = doc.pezzi.find((q) => q[1] > dt[1] && /^\d{1,7}$/.test(q[4]));
    let importo = 0, descr = '', annoQuota = null;
    for (const l of voci) {
      importo += cent(num(l.pezzi.find((q) => PIENO.test(q[4]))[4]));
      const parole = l.pezzi.slice(1).filter((q) => !PIENO.test(q[4]) && q[1] < 400).map((q) => q[4]);
      descr = pulisci(descr + ' ' + parole.join(' '));
      const a = parole.find((s) => /^20\d\d$/.test(s)); if (a && annoQuota == null) annoQuota = +a;
    }
    return { tipo: 'ricevuta', anno: annoQuota ?? +m[3], data: iso(+m[1], +m[2], m[3]), numero: numero ? numero[4] : '', descr, importo: importo / 100 };
  }

  // ------------------------------------------------------------ file
  /* genere: 'dichiarazioni' | 'inventario' | 'ricevute' (dal tipo di cartella scelto nelle Impostazioni) */
  async function leggiBytes(nome, bytes, genere) {
    const pdf = String.fromCharCode(...bytes.subarray(0, 5)) === '%PDF-';
    if (genere === 'inventario' && !pdf) {
      if (!(bytes[0] === 0x50 && bytes[1] === 0x4b)) throw new Error('formato non riconosciuto (servono PDF o Excel .xlsx)');
      const d = interpretaInventarioTabella(await window.CartaEstratto._interni.righeXlsx(bytes));
      if (!d) throw new Error('non trovo anno e valore totale dell\'inventario');
      return d;
    }
    if (!pdf) throw new Error('non è un PDF');
    const el = await elementiDelPdf(bytes);
    if (!el.length) throw new Error('il PDF non contiene testo (è una scansione?)');
    const d = genere === 'inventario' ? interpretaInventarioPdf(el) : genere === 'ricevute' ? interpretaRicevuta(el) : (interpretaF24(el) || interpretaDichiarazione(el));
    if (!d) throw new Error(genere === 'inventario' ? 'non sembra un inventario di magazzino' : genere === 'ricevute' ? 'non sembra una ricevuta' : 'non è una dichiarazione né un elenco di versamenti F24 che so leggere');
    return d;
  }
  async function leggiFile(lista, genere) {
    const documenti = [], errori = [];
    for (const f of lista) {
      try { const d = await leggiBytes(f.name, new Uint8Array(await f.arrayBuffer()), genere); d.file = f.name; documenti.push(d); }
      catch (e) { errori.push({ file: f.name, errore: e.message || String(e) }); }
    }
    return { documenti, errori };
  }

  const API = { leggiFile, _interni: { interpretaDichiarazione, interpretaF24, interpretaInventarioPdf, interpretaInventarioTabella, interpretaRicevuta, righiDelModello, elementiDelPdf } };
  if (typeof window !== 'undefined') window.DocumentiFiscali = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})();
