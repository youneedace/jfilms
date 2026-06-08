// Local server for Kiro Studio Plugin
// This runs on your computer and bridges between Roblox Studio and the chat API

import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3456;

app.use(cors());
app.use(express.json());

// Store chat history
let chatHistory = [];

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Get latest code files
app.get('/api/code/latest', (req, res) => {
  try {
    const scratchDir = path.join(__dirname, 'scratch');
    
    // Read main game and local script
    const mainGame = fs.readFileSync(path.join(scratchDir, 'temp_maingame.lua'), 'utf8');
    const localScript = fs.readFileSync(path.join(scratchDir, 'temp_localscript.lua'), 'utf8');
    
    res.json({
      success: true,
      files: {
        mainGame: {
          name: 'MainGame',
          source: mainGame,
          size: mainGame.length
        },
        localScript: {
          name: 'EggCarryController',
          source: localScript,
          size: localScript.length
        }
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Chat endpoint - sends message to Kiro (placeholder)
app.post('/api/chat', (req, res) => {
  const { message, context } = req.body;
  
  if (!message) {
    return res.status(400).json({ error: 'Message required' });
  }
  
  // Add to history
  chatHistory.push({
    role: 'user',
    message,
    context,
    timestamp: new Date().toISOString()
  });
  
  // TODO: Integrate with actual Kiro API
  // For now, just echo back with helpful info
  
  let response = '';
  
  if (message.toLowerCase().includes('sync') || message.toLowerCase().includes('update')) {
    response = 'To sync your latest code:\n1. Click the "Sync Code" button in the plugin\n2. Or visit http://localhost:3456/api/code/latest to see your latest files\n\nYour code is automatically compressed to fit under 200k bytes when deployed.';
  } else if (message.toLowerCase().includes('deploy')) {
    response = 'To deploy your code:\n1. Run: cd /Users/nic/Desktop/jfilms-1/scratch\n2. Run: node roblox_update_scripts.js\n\nThe scripts will be automatically compressed and deployed to your Roblox game.';
  } else if (message.toLowerCase().includes('billboard') || message.toLowerCase().includes('gui')) {
    response = 'Billboard GUI features:\n- Scales down based on distance (0-15 studs: full size, 15-30: scales to 0.7, 30-40: scales to 0.4)\n- Fades automatically at 40+ studs\n- Shows pet name, rarity, BPS, and value\n- Updates every 0.3 seconds';
  } else if (message.toLowerCase().includes('save') || message.toLowerCase().includes('data')) {
    response = 'DataStore saves:\n- Brainrot currency\n- Rebirths count\n- Upgrades (DoubleRewards, AutoHatch)\n- Auto-saves every 5 minutes\n- Saves on player leave\n- Saves on server shutdown';
  } else {
    response = 'I received your message: "' + message + '"\n\nNote: Full Kiro chat integration is not set up yet. For now, this is a local server.\n\nYou can:\n- Ask about billboard, sync, deploy, save, or data\n- Use the Sync Code button to get latest files\n- Continue chatting in your main Kiro interface';
  }
  
  // Add response to history
  chatHistory.push({
    role: 'assistant',
    message: response,
    timestamp: new Date().toISOString()
  });
  
  res.json({
    success: true,
    response: response,
    timestamp: new Date().toISOString()
  });
});

// Get chat history
app.get('/api/chat/history', (req, res) => {
  res.json({
    success: true,
    history: chatHistory,
    count: chatHistory.length
  });
});

// Clear chat history
app.delete('/api/chat/history', (req, res) => {
  chatHistory = [];
  res.json({
    success: true,
    message: 'Chat history cleared'
  });
});

app.listen(PORT, () => {
  console.log('╔════════════════════════════════════════════╗');
  console.log('║   🎮 Kiro Studio Plugin Server Running   ║');
  console.log('╚════════════════════════════════════════════╝');
  console.log('');
  console.log(`📡 Server: http://localhost:${PORT}`);
  console.log(`💬 Chat API: http://localhost:${PORT}/api/chat`);
  console.log(`📝 Code Sync: http://localhost:${PORT}/api/code/latest`);
  console.log('');
  console.log('✅ Roblox Studio can now connect to this server');
  console.log('');
  console.log('Next steps:');
  console.log('1. In Roblox Studio, enable HTTP requests:');
  console.log('   Game Settings → Security → Allow HTTP Requests = ON');
  console.log('2. Install the plugin (see PLUGIN_INSTALL.md)');
  console.log('3. Use the chat interface in Studio!');
  console.log('');
});
