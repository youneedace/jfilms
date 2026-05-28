# Flixtor Clone - Streaming Website

A modern streaming website clone built with React, TailwindCSS, and Vite. Features a Netflix-style interface for browsing and watching movies and TV shows.

## Features

- 🎬 Browse Movies, TV Shows, and Episodes
- 🔍 Search functionality
- ⭐ VIP membership system
- 📱 Responsive design
- 🎨 Modern UI with TailwindCSS
- 🎥 Video player page (ready for integration)
- ❤️ My Lists / Favorites
- 🔐 VIP Login system

## Tech Stack

- **Frontend:** React 18
- **Styling:** TailwindCSS
- **Routing:** React Router DOM
- **Icons:** Lucide React
- **Build Tool:** Vite

## Installation

```bash
npm install
```

## Development

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Build

```bash
npm run build
```

## Project Structure

```
src/
├── components/
│   ├── Navbar.jsx          # Navigation bar with search and VIP menu
│   └── MovieCard.jsx        # Reusable card component for content
├── pages/
│   ├── Home.jsx             # Homepage with featured content
│   ├── Movies.jsx           # Movies listing page
│   ├── TVShows.jsx          # TV Shows listing page
│   ├── Episodes.jsx         # Episodes listing page
│   ├── MyLists.jsx          # User favorites page
│   ├── Watch.jsx            # Video player page
│   └── VIPLogin.jsx         # VIP authentication page
├── data/
│   └── mockData.js          # Mock content data
└── App.jsx                  # Main app with routing
```

## Next Steps

To make this a fully functional streaming site, you would need to:

1. **Backend API** - Set up a server to handle:
   - User authentication
   - Content database
   - Video streaming
   - VIP subscriptions

2. **Video Player** - Integrate a real video player:
   - Video.js
   - Plyr
   - Custom HLS/DASH player

3. **Database** - Store:
   - User accounts
   - Content metadata
   - Favorites/watchlists
   - Viewing history

4. **Payment Integration** - For VIP subscriptions:
   - Stripe
   - PayPal
   - Other payment processors

5. **CDN** - For video delivery:
   - AWS CloudFront
   - Cloudflare Stream
   - Custom CDN solution

## License

MIT
