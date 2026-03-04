![React](https://img.shields.io/badge/React-18-blue?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Vite](https://img.shields.io/badge/Vite-6-purple?logo=vite)
![Netlify](https://img.shields.io/badge/Deploy-Netlify-00AD99?logo=netlify)

# Che Tempo Era? ☁️

Sito meteo storico che mostra il meteo reale degli ultimi 7, 14 o 30 giorni per qualsiasi comune italiano, confrontando le previsioni originali con i dati reali.

**Live:** [chetempoera.it](https://chetempoera.it)

## Funzionalità

- Ricerca autocomplete di tutti i comuni italiani
- Meteo reale storico: temperatura min/max/media, precipitazioni, vento, ore di sole
- Confronto previsione vs reale con badge accuratezza (Azzeccata / Vicina / Sbagliata)
- Selezione periodo: 7, 14 o 30 giorni
- Dark mode automatica (da sistema) con toggle manuale
- Preferiti e posizione predefinita salvati in cookie
- Completamente mobile-friendly

## Stack

- **Frontend:** React 18 + TypeScript + Vite
- **Stile:** CSS custom properties (no framework UI)
- **Deploy:** Netlify (statico)

## API

Tutte gratuite, senza API key, CORS-friendly:

| Servizio | URL |
|---|---|
| Geocoding comuni IT | `geocoding-api.open-meteo.com` |
| Dati meteo reali (ERA5) | `archive-api.open-meteo.com` |
| Previsioni storiche | `historical-forecast-api.open-meteo.com` |

## Sviluppo locale

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

Output in `dist/`, pronto per il deploy su Netlify.
