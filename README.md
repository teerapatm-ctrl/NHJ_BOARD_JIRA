# QA Pond — Jira Test Tracker (auto-deploy)

Static page that shows Pond's QA-Pond Jira board (statuses **TO ASSIGNED → In Progress → DEVELOP → FIXED**),
with a per-browser "tested" checkbox + notes. Data is refreshed automatically by GitHub Actions and published by Netlify.

> **Jira is read-only.** `build.mjs` only *searches* Jira. It never comments, transitions, or edits anything.

## How it works

1. **GitHub Actions** (`.github/workflows/refresh.yml`) runs on a weekday-morning cron (09:00 Bangkok).
2. It runs `node build.mjs`, which queries Jira (REST search, read-only), renders `public/index.html` from `template.html`, and **commits** the result.
3. **Netlify** is linked to this repo and auto-deploys `public/` on every push.

No manual drag-drop. The only moving part you maintain is a Jira API token stored as a GitHub secret.

## One-time setup

### 1. Push this folder to a GitHub repo
```bash
cd qa-pond-tracker-repo
git init && git add . && git commit -m "init: QA Pond tracker"
git branch -M main
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```

### 2. Create a Jira API token
- Go to https://id.atlassian.com/manage-profile/security/api-tokens → **Create API token**.
- Copy it (you only see it once).

### 3. Add GitHub repo secrets
Repo → **Settings → Secrets and variables → Actions → New repository secret**:
- `JIRA_EMAIL` — the email of your Atlassian login (the account that can see the X10 board)
- `JIRA_API_TOKEN` — the token from step 2

### 4. Link Netlify to the repo
- Netlify → **Add new site → Import an existing project → GitHub** → pick this repo.
- Publish directory: **`public`** ; Build command: leave **empty**.
- (You can point the existing `qa-pond-tracker.netlify.app` site at this repo under **Site configuration → Build & deploy → Continuous deployment**.)

### 5. Seed the first build
- Repo → **Actions → Refresh QA Pond tracker → Run workflow**.
- This generates/commits `public/index.html`; Netlify deploys it.

Done — after that it refreshes itself every weekday morning.

## Change the schedule
Edit the `cron` line in `.github/workflows/refresh.yml`. Cron is **UTC**: `0 2 * * 1-5` = 09:00 Bangkok, Mon–Fri.

## Notes
- The "tested ✓ / note" marks are stored in the browser's `localStorage`, so they are **per-device** and do not sync across machines.
- `template.html` is the UI; `build.mjs` injects `__SNAPSHOT__` (build date) and `__ISSUES_JSON__` (the Jira data). Edit `template.html` to change styling/behavior.
