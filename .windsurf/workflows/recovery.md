# JFilms Recovery Guide

If the website stops working or showing "Cannot GET /", follow these steps to restore the stable version.

## 🔒 Locked Stable Version
- **Git Tag**: `STABLE_WORKING_UI`
- **Stable Commit**: `366bf4e`

## 🛠️ Restoration Steps

### 1. Revert to Stable State
If someone or something broke the code:
```bash
git checkout STABLE_WORKING_UI
```

### 2. Rebuild the Website
Always run a fresh build after making changes or restoring:
```bash
npm run build
```

### 3. Restart the Server
Kill any old processes and start the fresh one:
```bash
# Find and kill the process on port 3001
lsof -ti :3001 | xargs kill -9

# Start the server in the background
nohup node server.js > server.log 2>&1 &
```

### 🍪 Cookie Refresh
If videos stop playing (Infinite loading or "VIP Only" errors), update the cookies in `cookies.json` with a fresh `cf_clearance` and `_clrnc` from your browser.

## 🔍 Diagnostics
- Check **jfilms.net/health**
- It should show: `{"status":"ok","version":"restored-v3-absolute"}`
