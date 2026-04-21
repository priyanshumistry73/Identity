# ID Verify 🪪

A polished, production-ready AI-powered ID detection web app built on **TensorFlow.js** and **Teachable Machine**. Works entirely in the browser — no server, no data uploads.

## ✨ Features

- **Webcam detection** — real-time live classification from your camera
- **File upload** — drag-and-drop or browse to classify a static image
- **Confidence breakdown** — animated score bars for each class
- **Detection history** — rolling log of recent predictions
- **On-device inference** — 100% private, nothing leaves your browser

## 🗂 Project Structure

```
id-detector/
├── index.html         # Main HTML
├── src/
│   ├── style.css      # Stylesheet (dark industrial aesthetic)
│   └── app.js         # App logic (model load, webcam, upload, results)
├── model/
│   ├── model.json     # Teachable Machine model topology
│   ├── weights.bin    # Model weights
│   └── metadata.json  # Class labels and metadata
└── README.md
```

## 🏷 Labels

| Class | Description |
|-------|-------------|
| `ID ` | An ID card is present |
| `NO ID (NO ENTRY)` | No ID card visible |

## 🚀 Deployment

### Option 1 — GitHub Pages (Recommended)

1. Push this repo to GitHub
2. Go to **Settings → Pages**
3. Set source to `main` branch, root `/`
4. Your site will be live at `https://<username>.github.io/<repo-name>`

> ⚠️ GitHub Pages serves over HTTPS, which is **required** for camera access.

### Option 2 — Local dev server

```bash
# Python
python3 -m http.server 8080

# Node.js
npx serve .
```

Then open `http://localhost:8080`.

> ❌ Do not open `index.html` directly with `file://` — webcam requires a server context.

### Option 3 — Any static host

Deploy the whole folder to Netlify, Vercel, Cloudflare Pages, etc.

## 🔧 Replacing the Model

To use a different Teachable Machine model:

1. Train your model at [teachablemachine.withgoogle.com](https://teachablemachine.withgoogle.com)
2. Export as **TensorFlow.js** → download
3. Replace `model/model.json`, `model/weights.bin`, and `model/metadata.json`
4. Update the `LABELS` array in `src/app.js` if class names change

## 🧠 Tech Stack

- [TensorFlow.js](https://www.tensorflow.org/js) v4.10
- [@teachablemachine/image](https://www.npmjs.com/package/@teachablemachine/image) v0.8.5
- Vanilla HTML / CSS / JS — zero build step required
- Google Fonts: Syne, DM Mono, DM Sans

## 📄 License

MIT
