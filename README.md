# SurveyorOS

A bespoke retail shopfit project manager built around a 9-stage workflow — from Project Initiation through to Closeout. Built with React + Vite.

---

## Local development

### Prerequisites
- [Node.js](https://nodejs.org/) v18 or later
- npm (comes with Node)

### Run locally

```bash
# 1. Install dependencies
npm install

# 2. Start dev server
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Deploy to GitHub Pages

### First-time setup

**Step 1 — Create a GitHub repository**

Go to [github.com/new](https://github.com/new) and create a new repository.
Name it exactly `surveyoros` (or whatever you prefer — just keep note of the name).

**Step 2 — Update the base path**

Open `vite.config.js` and change the `base` value to match your repo name:

```js
base: '/surveyoros/',   // ← change this to '/your-repo-name/'
```

**Step 3 — Initialise git and push**

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/surveyoros.git
git push -u origin main
```

Replace `YOUR_USERNAME` and `surveyoros` with your actual GitHub username and repo name.

**Step 4 — Install dependencies and deploy**

```bash
npm install
npm run deploy
```

This builds the app and pushes the built files to a `gh-pages` branch automatically.

**Step 5 — Enable GitHub Pages**

1. Go to your repository on GitHub
2. Click **Settings** → **Pages**
3. Under **Source**, select **Deploy from a branch**
4. Set branch to `gh-pages`, folder to `/ (root)`
5. Click **Save**

Your app will be live at:
```
https://YOUR_USERNAME.github.io/surveyoros/
```

It may take 1–2 minutes to go live the first time.

---

## Subsequent deployments

Whenever you make changes:

```bash
git add .
git commit -m "Your change description"
git push
npm run deploy
```

---

## Project structure

```
surveyoros/
├── index.html          # HTML entry point
├── vite.config.js      # Vite config (set base path here)
├── package.json        # Dependencies and scripts
├── .gitignore
└── src/
    ├── main.jsx        # React root
    └── App.jsx         # Entire application
```

---

## Notes

- **Data is not persisted** between page refreshes. All project data lives in React state.
  If you want persistence, the next step would be adding `localStorage` save/load
  or connecting a backend (Supabase, Firebase, etc.).
- The app is fully self-contained in `src/App.jsx` — no external API calls or dependencies
  beyond React itself.
