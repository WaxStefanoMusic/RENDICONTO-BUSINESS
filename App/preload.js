'use strict';
const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('gestionale', {
  // i dati si leggono in modo sincrono all'avvio: la pagina parte già piena
  leggiDati:  ()      => ipcRenderer.sendSync('dati:leggi'),
  scriviDati: (json)  => ipcRenderer.sendSync('dati:scrivi', json),

  esportaBackup: (nome, json) => ipcRenderer.invoke('backup:esporta', { nome, json }),
  importaBackup: ()           => ipcRenderer.invoke('backup:importa'),
  esportaFile:   (nome, contenuto, tipo) => ipcRenderer.invoke('file:esporta', { nome, contenuto, tipo }),
  salvaAllegato: (cartella, nome, bytes) => ipcRenderer.invoke('allegato:salva', { cartella, nome, bytes }),
  apriAllegato:  (rel)          => ipcRenderer.invoke('allegato:apri', rel),
  leggiAllegato: (rel)          => ipcRenderer.invoke('allegato:leggi', rel),

  // cartelle dei documenti: «Ricalcola» rilegge i file da cui sono nati i dati
  percorsoFile:       (file)     => { try { return webUtils.getPathForFile(file) || ''; } catch (_) { return ''; } },
  scegliCartella:     ()         => ipcRenderer.invoke('cartella:scegli'),
  scansionaCartelle:  (cartelle) => ipcRenderer.invoke('cartelle:scansiona', cartelle),
  leggiSorgente:      (percorso) => ipcRenderer.invoke('cartelle:leggi', percorso),
  impronteFile:       (percorsi) => ipcRenderer.invoke('cartelle:impronte', percorsi),
  impronteAllegati:   ()         => ipcRenderer.invoke('allegati:impronte'),
  copiaPrimaDiRicalcola: ()      => ipcRenderer.invoke('copia:prima-di-ricalcola'),

  // tasto destro su una descrizione: 0 no, 1 modificabile, 2 già modificata (il menu aggiunge le sue voci)
  menuDescrizione: (stato) => ipcRenderer.sendSync('menu:descrizione', stato),

  onMenu: (cb) => {
    const h = (_e, cmd) => cb(cmd);
    ipcRenderer.on('menu', h);
    return () => ipcRenderer.off('menu', h);
  },
});
