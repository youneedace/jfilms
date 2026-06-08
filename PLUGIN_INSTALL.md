# Kiro Studio Plugin Installation Guide

## What This Plugin Does

✅ **Chat with Kiro directly from Roblox Studio**  
✅ **Sync code from your local files to Studio**  
✅ **Bypass 200k byte limit** (paste code directly instead of using API)  
✅ **Get instant help while developing**

---

## Installation Steps

### Step 1: Start the Local Server

Open terminal and run:

```bash
cd /Users/nic/Desktop/jfilms-1
node kiro-plugin-server.js
```

You should see:
```
🎮 Kiro Studio Plugin Server Running
📡 Server: http://localhost:3456
```

Keep this terminal window open while using Studio!

---

### Step 2: Install Plugin in Roblox Studio

1. **Open Roblox Studio**
2. Go to your game (JFilms Brainrot Farm)
3. Click **View** → **Explorer** (if not already visible)
4. In Explorer, find **ServerStorage**
5. Right-click **ServerStorage** → **Insert Object** → **Script**
6. Rename the script to **"KiroPlugin"**
7. **Copy the entire contents** of `KiroStudioPlugin.lua` into this script
8. **Update line 8** in the plugin code:
   ```lua
   local API_ENDPOINT = "http://localhost:3456/api/chat"
   ```
9. **Save** the script

---

### Step 3: Enable HTTP Requests

1. In Studio, go to **Home** → **Game Settings**
2. Click **Security** tab
3. Toggle **Allow HTTP Requests** to **ON**
4. Click **Save**

---

### Step 4: Convert to Plugin (Optional)

To make it a permanent plugin instead of a script:

1. Right-click the **KiroPlugin** script
2. Select **Save as Local Plugin**
3. Name it "KiroAssistant"
4. The plugin will now show in your **Plugins** toolbar!

---

## Using the Plugin

### Chat Interface

1. Look for the **"Chat"** button in your Plugins toolbar
2. Click it to open the Kiro Chat window
3. Type your question and press Enter or click Send
4. Get instant responses!

### Sync Code

1. Click the **"Sync Code"** button in the toolbar
2. The plugin will fetch your latest code from the local server
3. You can paste it directly into Studio scripts

---

## Example Questions to Ask

- "How do I add a new pet?"
- "Why isn't my billboard showing?"
- "How does the data saving work?"
- "What's the mutation system?"
- "Help me debug this error"
- "Explain the growth loop"

---

## Troubleshooting

### "HttpService is not allowed"
- Go to Game Settings → Security → Enable "Allow HTTP Requests"

### "Connection refused"
- Make sure the local server is running: `node kiro-plugin-server.js`
- Check that it's on port 3456

### "API endpoint not configured"
- Update line 8 in the plugin to: `http://localhost:3456/api/chat`

### Plugin button not showing
- Make sure the script is named "KiroPlugin" and is in ServerStorage
- Try saving it as a local plugin
- Restart Studio

---

## Advanced: Full Kiro Integration

To connect the plugin to your actual Kiro account (not just the local server):

1. Get your Kiro API key/endpoint
2. Update the `API_ENDPOINT` in the plugin code
3. Modify the `sendMessage()` function to use your API format

---

## Benefits vs. Regular Deployment

| Feature | Regular (API Deploy) | Plugin Method |
|---------|---------------------|---------------|
| Script size limit | 200,000 bytes | No limit |
| Deployment speed | API call (~2-3 sec) | Instant paste |
| Chat integration | Separate window | Built into Studio |
| Code sync | Manual | One-click |
| Workflow | Terminal → Studio | All in Studio |

---

## Files Created

- `KiroStudioPlugin.lua` - The plugin code
- `kiro-plugin-server.js` - Local bridge server
- `PLUGIN_INSTALL.md` - This guide

---

## Need Help?

Ask in the chat! That's what it's for 😊
