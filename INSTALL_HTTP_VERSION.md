# 🚀 Kiro Plugin - HTTP Version (UPDATED!)

## ✅ What's New:
- Full HTTP/HTTPS support
- Auto-retries with HTTP enable
- Visual connection status (green/red/yellow indicator)
- Better error messages
- Automatic fallback to local responses

---

## 📋 Prerequisites

### 1. Make Sure Local Server is Running

Open Terminal and run:
```bash
cd /Users/nic/Desktop/jfilms-1
node kiro-plugin-server.js
```

Keep this window open! You should see:
```
🎮 Kiro Studio Plugin Server Running
📡 Server: http://localhost:3456
```

---

## 🔧 Installation (3 Steps)

### Step 1: Install Plugin

**Method A: Auto-Install (Easiest)**
1. Open Roblox Studio
2. Open your game
3. Click **Plugins** tab → **Plugins Folder** button
4. This opens: `/Users/nic/Documents/Roblox/Plugins/`
5. Copy `KiroStudioPlugin.lua` from Desktop to Plugins folder
6. Rename to `KiroAssistant.lua`
7. Restart Studio

**Method B: Manual Install**
1. In Studio, go to **ServerStorage**
2. Right-click → Insert Object → **LocalScript**
3. Name it **"KiroPlugin"**
4. Copy all code from `KiroStudioPlugin.lua`
5. Paste into the LocalScript
6. Right-click the script → **"Save as Local Plugin"**
7. Save as **"KiroAssistant"**
8. Restart Studio

### Step 2: Enable HTTP Requests

In Studio:
1. Go to **View** → **Command Bar** (bottom of screen)
2. Paste this exact line:
   ```lua
   game:GetService("HttpService").HttpEnabled = true
   ```
3. Press **Enter**
4. You should see no errors in Output

### Step 3: Test It!

1. Look for **Kiro Assistant** buttons in **Plugins** tab:
   - 💬 **Chat**
   - 📝 **Sync Code**
   - ❓ **Help**

2. Click **Chat** button
3. A window opens on the right side
4. Look at the **status indicator** (small dot next to title):
   - 🟢 **Green** = Connected to server
   - 🔴 **Red** = Connection failed
   - 🟡 **Yellow** = Loading...

5. Type: **"hello"**
6. Press Enter or click Send
7. You should get a response!

---

## 🎯 Using the Plugin

### Chat Interface
- **Green dot** = HTTP working, full AI chat active
- **Red dot** = HTTP failed, local responses only
- Status updates automatically

**Try these:**
- "how do I sync my code?"
- "explain the billboard system"
- "how does data saving work?"
- "help me deploy"

### Sync Code Button
- Fetches latest code from local server
- Shows file sizes and timestamps
- Opens popup with file details

### Help Button
- Shows all available commands
- Quick reference guide

---

## 🐛 Troubleshooting

### Red Status Indicator / "Can't connect to server"

**Check 1: Is the server running?**
```bash
# In Terminal:
curl http://localhost:3456/health
```
Should return: `{"status":"ok"...}`

If not, start it:
```bash
cd /Users/nic/Desktop/jfilms-1
node kiro-plugin-server.js
```

**Check 2: Is HTTP enabled?**
In Studio Command Bar:
```lua
print(game:GetService("HttpService").HttpEnabled)
```
Should print: `true`

If false, enable it:
```lua
game:GetService("HttpService").HttpEnabled = true
```

### Plugin Doesn't Appear

1. Make sure file is named `KiroAssistant.lua`
2. Check it's in `/Users/nic/Documents/Roblox/Plugins/`
3. Restart Studio completely
4. Check Output window for errors

### Chat Works But Gives Local Responses Only

The plugin will work even without HTTP, but gives local responses instead of AI chat.

To enable full chat:
1. Make sure server is running
2. Enable HTTP (see Check 2 above)
3. Restart the plugin or Studio

---

## 🎨 Status Indicator Colors

| Color | Meaning | Action |
|-------|---------|--------|
| 🟢 Green | Connected | Everything works! |
| 🟡 Yellow | Loading | Wait... |
| 🔴 Red | Failed | Check server & HTTP |

---

## 📂 File Locations

**Plugin:**
`/Users/nic/Documents/Roblox/Plugins/KiroAssistant.lua`

**Code Files:**
`/Users/nic/Desktop/jfilms-1/scratch/`
- `temp_maingame.lua`
- `temp_localscript.lua`

**Server:**
```bash
cd /Users/nic/Desktop/jfilms-1
node kiro-plugin-server.js
```

---

## ✨ Features

✅ **Full HTTP chat** - Real-time AI responses  
✅ **Auto-retry** - Enables HTTP automatically if needed  
✅ **Visual feedback** - Status indicator shows connection  
✅ **Smart fallback** - Works even if server is offline  
✅ **Code sync** - One-click code fetching  
✅ **Help system** - Built-in command reference  

---

## 🚀 Quick Start Checklist

- [ ] Server running (`node kiro-plugin-server.js`)
- [ ] Plugin installed in Plugins folder
- [ ] HTTP enabled (`HttpService.HttpEnabled = true`)
- [ ] Studio restarted
- [ ] Chat button visible in Plugins tab
- [ ] Status indicator is green

Once all checked, you're ready to go! 🎉

---

Need help? Just ask in the chat! 😊
