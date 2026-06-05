# TimeMark – YouTube Timestamp Finder

TimeMark is a Chrome extension that lets you ask a question about a YouTube video and jump straight to the exact moment that answers it.

## Features
- Ask natural language questions about any YouTube video
- Get precise timestamps with relevance scores and explanations
- Click a result to jump directly to that moment in the video
- Store the OpenAI API key locally in the browser
- Use a freemium limit of 5 searches per day

## Setup

### Build the extension
1. Install dependencies with `npm install`
2. Run `npm run build`
3. Load the generated `dist/` folder in Chrome

### Load in Chrome
1. Open `chrome://extensions/`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select the `dist/` folder from this project

### Use TimeMark
1. Open a YouTube video with captions enabled
2. Click the TimeMark icon in the toolbar
3. Enter your OpenAI API key when prompted
4. Type a question and click **Find Timestamps**
5. Click any result card to jump to that moment

## Monetization

The popup includes a placeholder upgrade button in [src/App.jsx](src/App.jsx). Replace the URL in `handleUpgrade()` with your payment provider link and set `tm_isPro` in `chrome.storage.local` after purchase.

## Project Structure
```
timestamp/
├── public/
│   └── manifest.json
├── src/
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── services/
│       ├── background.js
│       └── content.js
└── vite.config.js
```

## Notes
- Videos must have captions or subtitles enabled for transcript access
- The transcript fetcher runs in the YouTube page context
- The build copies the service scripts into `dist/src/services/` so the manifest paths stay stable
