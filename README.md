# shubhamrpatle.github.io

Personal academic website of Shubham Patle — plain HTML/CSS/JS, no build step.

## Files
- `index.html` — all page content (edit text here)
- `style.css` — design, light/dark themes
- `script.js` — theme toggle
- `assets/` — CV PDF and (optionally) `photo.jpg`
- `.nojekyll` — tells GitHub Pages to serve files as-is

## Preview locally
```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy to GitHub Pages
1. On GitHub, create a **public** repo named exactly `shubhamrpatle.github.io`.
2. From this folder:
   ```bash
   git init -b main
   git add .
   git commit -m "Initial site"
   git remote add origin https://github.com/shubhamrpatle/shubhamrpatle.github.io.git
   git push -u origin main
   ```
3. Repo → **Settings → Pages** → Source: *Deploy from a branch*, Branch: `main` / `(root)`.
4. After ~1 minute the site is live at https://shubhamrpatle.github.io

## Updating
Edit `index.html`, then `git commit -am "Update" && git push`.
