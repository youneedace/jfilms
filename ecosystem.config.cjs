module.exports = {
  apps: [
    {
      name: 'jfilms-backend',
      script: 'node',
      args: 'server.js',
      cwd: '/Users/nic/CascadeProjects/jfilms',
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production'
      }
    },
    {
      name: 'jfilms-frontend',
      script: 'npm',
      args: 'run dev',
      cwd: '/Users/nic/CascadeProjects/jfilms',
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'development'
      }
    }
  ]
};
