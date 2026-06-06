module.exports = {
  apps: [
    {
      name: 'jfilms-backend',
      script: 'node',
      args: 'server.js',
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production'
      }
    },
    {
      name: 'cloudflared-tunnel',
      script: 'bash',
      args: 'start-tunnel.sh',
      autorestart: true,
      watch: false
    }
  ]
};

