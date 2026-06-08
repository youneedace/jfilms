# 🎮 Kiro Studio Plugin - Quick Start

## ✅ Server is Running!

Your local server is now live at: **http://localhost:3456**

---

## 🚀 3-Step Setup

### 1️⃣ Open Roblox Studio
- Open your JFilms Brainrot Farm game
- Make sure you're in Edit mode

### 2️⃣ Install the Plugin

**Option A: Quick Install (In-Game Script)**
1. In Studio Explorer, go to **ServerStorage**
2. Insert → **Script**
3. Name it **"KiroPlugin"**
4. Copy everything from `KiroStudioPlugin.lua` into it
5. Change line 8 to:
   ```lua
   local API_ENDPOINT = "http://localhost:3456/api/chat"
   ```

**Option B: Permanent Plugin**
1. Do Option A first
2. Right-click the KiroPlugin script
3. Select **"Save as Local Plugin"**
4. Now it's permanent!

### 3️⃣ Enable HTTP Requests
1. Home → **Game Settings** → **Security**
2. Toggle **"Allow HTTP Requests"** to **ON**
3. Save

---

## 🎯 Using the Plugin

### Chat Button
- Click **"Chat"** in Plugins toolbar
- Type your question
- Get instant answers!

### Sync Code Button  
- Click **"Sync Code"** to fetch latest files
- Bypasses 200k limit
- Paste directly into Studio

---

## 💡 Example Questions

Try asking:
- "How do I add a new brainrot?"
- "Why isn't the billboard updating?"
- "Explain the data save system"
- "How do mutations work?"
- "What's my current code size?"

---

## 📁 Files Created

| File | Purpose |
|------|---------|
| `KiroStudioPlugin.lua` | The Studio plugin code |
| `kiro-plugin-server.js` | Local bridge server (running now) |
| `PLUGIN_INSTALL.md` | Detailed installation guide |
| `QUICK_START.md` | This file |

---

## 🔧 Server Commands

**Check if server is running:**
```bash
curl http://localhost:3456/health
```

**Get latest code:**
```bash
curl http://localhost:3456/api/code/latest
```

**Stop server:**
Press `Ctrl+C` in the terminal running the server

**Restart server:**
```bash
cd /Users/nic/Desktop/jfilms-1
node kiro-plugin-server.js
```

---

## 🐛 Troubleshooting

**"HttpService is not allowed to access ROBLOX resources"**
→ Enable "Allow HTTP Requests" in Game Settings → Security

**"Connection refused" or "Failed to connect"**
→ Make sure server is running: `curl http://localhost:3456/health`

**Plugin button not showing**
→ Save the script as a local plugin, then restart Studio

**Chat not responding**
→ Check the Studio Output window for errors

---

## 🎉 Benefits

✅ **No 200k byte limit** - Paste any size code  
✅ **Instant chat** - Get help without leaving Studio  
✅ **One-click sync** - Pull latest code instantly  
✅ **Faster workflow** - No more terminal ↔ Studio switching  

---

## 🔗 Server Running At:

- Health: http://localhost:3456/health
- Chat API: http://localhost:3456/api/chat
- Code Sync: http://localhost:3456/api/code/latest

---

Ready to go! Open Roblox Studio and install the plugin 🚀
