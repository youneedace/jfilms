# Flixtor Proxy Wrapper

A streaming website wrapper that proxies Flixtor.to content through your own domain, keeping users on your site without visibly visiting Flixtor.

## Architecture

- **Backend**: Node.js/Express proxy server on port 3001
- **Frontend**: React/Vite app with embedded iframe player
- **Proxy**: All requests to Flixtor are proxied through your backend

## Setup

### 1. Install Dependencies
```bash
cd flixtor-clone
npm install
```

### 2. Start the Proxy Server
```bash
npm run server
```

The proxy server will run on `http://localhost:3001`

### 3. Start the Frontend (in a new terminal)
```bash
npm run dev
```

The frontend will run on `http://localhost:5173`

### 4. Or Run Both Together
```bash
npm run dev:all
```

## API Endpoints

### Catalog
```
GET http://localhost:3001/api/catalog
```
Returns a list of movies and TV shows scraped from Flixtor.

### Video Proxy
```
GET http://localhost:3001/proxy/watch/{id}
```
Proxies the Flixtor watch page for a specific title.

### Full Site Proxy
```
GET http://localhost:3001/proxy/*
```
Proxies any Flixtor URL through your domain.

## Usage

1. Navigate to `http://localhost:5173`
2. Browse the catalog (uses `/api/catalog`)
3. Click on a title to watch
4. The watch page loads Flixtor through the proxy iframe
5. Users stay on your domain - Flixtor is never visible in the URL

## URL Format

When linking to content, use the full path from the catalog:
- Example: `/watch/tv/3393898/rick-and-morty`
- The Watch component will proxy this to `/proxy/watch/tv/3393898/rick-and-morty`

## Notes

- The proxy handles redirects automatically (rewrites `/home` to `/proxy/home`)
- CORS headers are added to allow frontend access
- User-Agent headers are set to mimic a real browser
- The proxy removes referer/origin headers to hide the source

## Limitations

- Flixtor may have anti-bot protections (Cloudflare, etc.)
- Some embed sources may block iframing
- The catalog scraping uses generic selectors - may need adjustment if Flixtor changes their HTML structure
- For production deployment, you'll need a real domain (embed services often block localhost)

## Deployment

1. Deploy the backend to a hosting service (Vercel, Railway, Render, etc.)
2. Deploy the frontend to a hosting service (Vercel, Netlify, etc.)
3. Update the proxy URL in `Watch.jsx` to your production backend URL
4. Ensure your backend allows CORS from your frontend domain

## Files

- `server.js` - Backend proxy server
- `src/pages/Watch.jsx` - Watch page with embedded proxy iframe
- `src/App.jsx` - Main app with routing
- `package.json` - Dependencies and scripts
