#!/bin/bash
set -e

echo "=== JFilms Server Deployment Script ==="

# 1. Update system packages
echo "Updating apt cache..."
sudo apt-get update -y

# 2. Check and Install Node.js 20
if ! command -v node &> /dev/null; then
    echo "Installing Node.js 20..."
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    sudo apt-get install -y nodejs
else
    echo "Node.js is already installed: $(node -v)"
fi

# 3. Check and Install PM2
if ! command -v pm2 &> /dev/null; then
    echo "Installing PM2 globally..."
    sudo npm install -g pm2
else
    echo "PM2 is already installed: $(pm2 -v)"
fi

# 4. Install sqlite3, build-essential, and nginx
echo "Installing SQLite3, Nginx, and build tools..."
sudo apt-get install -y sqlite3 build-essential nginx

# 5. Configure Nginx Reverse Proxy (Forward port 80 to port 3002)
echo "Configuring Nginx reverse proxy..."
sudo tee /etc/nginx/sites-available/default > /dev/null << 'EOF'
server {
    listen 80 default_server;
    listen [::]:80 default_server;

    server_name _;

    location / {
        proxy_pass http://127.0.0.1:3002;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        client_max_body_size 100M;
    }
}
EOF

# Test Nginx config and restart
sudo nginx -t
sudo systemctl restart nginx
echo "Nginx reverse proxy is running!"

# 6. Install npm dependencies
echo "Installing project dependencies..."
npm install

# 7. Build the Vite React Frontend
echo "Building Frontend production bundle..."
npm run build

# 8. Start/Restart PM2 Backend Process
echo "Starting JFilms backend with PM2..."
if pm2 show jfilms-backend &> /dev/null; then
    echo "Restarting existing PM2 process..."
    pm2 restart ecosystem.config.cjs
else
    echo "Starting new PM2 process..."
    pm2 start ecosystem.config.cjs
fi

# 9. Save PM2 state to start on boot
echo "Configuring PM2 to start on server boot..."
pm2 save
sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u $USER --hp $HOME || true

echo "=== Deployment Completed Successfully! ==="
echo "Your website is live at: http://34.30.11.2/ (Port 80 reverse-proxied to 3002)"
