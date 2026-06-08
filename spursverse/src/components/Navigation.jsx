import React from 'react';
import { Home, Search, ShoppingBag, Edit3 } from 'lucide-react';

export default function Navigation({ currentPage, setCurrentPage, unreadCount, onAddPoints }) {
  const isHome = currentPage === 'home';
  const isSearch = currentPage === 'events'; // explore page grid
  const isForSale = currentPage === 'deals'; // deals list

  const handleNavClick = (page) => {
    setCurrentPage(page);
    if (onAddPoints) {
      onAddPoints(1, `Opened page: ${page}`, 'points');
    }
  };

  return (
    <div className="bottom-nav-pill-container">
      
      {/* Centered White Floating Pill */}
      <nav className="bottom-nav-pill">
        
        {/* Home Tab */}
        <button
          onClick={() => handleNavClick('home')}
          className={`bottom-nav-pill-btn ${isHome ? 'active' : ''}`}
        >
          <Home 
            size={22} 
            color={isHome ? 'var(--nextdoor-blue-text)' : 'var(--text-secondary)'} 
            strokeWidth={isHome ? 2.5 : 2}
          />
          <span style={{ 
            fontSize: '0.65rem', 
            fontWeight: isHome ? '700' : '500',
            color: isHome ? 'var(--nextdoor-blue-text)' : 'var(--text-secondary)',
            marginTop: '2px'
          }}>
            Home
          </span>
        </button>

        {/* Search Tab */}
        <button
          onClick={() => handleNavClick('events')}
          className={`bottom-nav-pill-btn ${isSearch ? 'active' : ''}`}
        >
          <Search 
            size={22} 
            color={isSearch ? 'var(--nextdoor-blue-text)' : 'var(--text-secondary)'} 
            strokeWidth={isSearch ? 2.5 : 2}
          />
          <span style={{ 
            fontSize: '0.65rem', 
            fontWeight: isSearch ? '700' : '500',
            color: isSearch ? 'var(--nextdoor-blue-text)' : 'var(--text-secondary)',
            marginTop: '2px'
          }}>
            Search
          </span>
        </button>

        {/* For Sale Tab */}
        <button
          onClick={() => handleNavClick('deals')}
          className={`bottom-nav-pill-btn ${isForSale ? 'active' : ''}`}
        >
          <ShoppingBag 
            size={22} 
            color={isForSale ? 'var(--nextdoor-blue-text)' : 'var(--text-secondary)'} 
            strokeWidth={isForSale ? 2.5 : 2}
          />
          <span style={{ 
            fontSize: '0.65rem', 
            fontWeight: isForSale ? '700' : '500',
            color: isForSale ? 'var(--nextdoor-blue-text)' : 'var(--text-secondary)',
            marginTop: '2px'
          }}>
            For Sale
          </span>
        </button>

      </nav>

      {/* Floating Action Post Button (FAB) on the right */}
      <div className="fab-post-wrapper">
        <button 
          onClick={() => handleNavClick('post')} 
          className="fab-post-btn"
          aria-label="Create new post"
        >
          <Edit3 size={20} color="white" strokeWidth={2.5} />
        </button>
        <span className="fab-post-label">Post</span>
      </div>

    </div>
  );
}
