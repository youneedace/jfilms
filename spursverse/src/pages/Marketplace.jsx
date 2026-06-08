import React, { useState } from 'react';
import { Search, ShoppingBag, Plus, Tag, MapPin, Bookmark, ShieldAlert, X, Send } from 'lucide-react';

export default function Marketplace({ 
  marketplaceItems, 
  setMarketplaceItems, 
  onContactSeller, 
  onAddPoints 
}) {
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [savedItems, setSavedItems] = useState({});

  // Form states
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('Sports & Outdoors');
  const [newItemDescription, setNewItemDescription] = useState('');
  const [newItemImageUrl, setNewItemImageUrl] = useState('');

  const categoriesList = ['All', 'Sports & Outdoors', 'Clothing', 'Collectibles', 'Tickets', 'Home Goods'];

  const handleCreateListing = (e) => {
    e.preventDefault();
    if (!newItemTitle.trim() || !newItemPrice.trim()) return;

    const newListing = {
      id: 'm_' + Date.now(),
      title: newItemTitle,
      price: parseFloat(newItemPrice),
      category: newItemCategory,
      description: newItemDescription,
      image: newItemImageUrl.trim() || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&auto=format&fit=crop&q=80',
      seller: '@spurs_fan_user',
      location: 'Cable-Westwood',
      distance: '0.1 mi away'
    };

    setMarketplaceItems([newListing, ...marketplaceItems]);
    setShowAddModal(false);
    onAddPoints(20, `Created listing: ${newItemTitle}`, 'achievement');

    // Reset form
    setNewItemTitle('');
    setNewItemPrice('');
    setNewItemCategory('Sports & Outdoors');
    setNewItemDescription('');
    setNewItemImageUrl('');
  };

  const handleToggleSave = (id, title) => {
    const isSaved = !savedItems[id];
    setSavedItems(prev => ({ ...prev, [id]: isSaved }));
    if (isSaved) {
      onAddPoints(3, `Saved listing: ${title}`, 'success');
    }
  };

  const handleReportListing = (title) => {
    onAddPoints(5, `Reported listing: ${title}`, 'success');
  };

  const filteredItems = marketplaceItems.filter((item) => {
    const matchesCategory = activeCategory === 'All' || item.category === activeCategory;
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', backgroundColor: 'var(--bg-color)', paddingBottom: '90px' }} className="animate-fade-in">
      
      {/* Header Row */}
      <div className="section-header" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '12px', padding: '16px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="section-title" style={{ fontSize: '1.25rem', color: 'var(--nextdoor-blue-text)' }}>Local Marketplace</h2>
          <button 
            onClick={() => setShowAddModal(true)}
            className="btn-spurs btn-spurs-primary"
            style={{ 
              backgroundColor: 'var(--nextdoor-green)', 
              borderColor: 'var(--nextdoor-green)', 
              padding: '6px 12px',
              fontSize: '0.82rem',
              borderRadius: '20px'
            }}
          >
            <Plus size={16} /> Create Listing
          </button>
        </div>

        {/* Search */}
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <Search size={16} style={{ position: 'absolute', left: '14px', color: 'var(--text-secondary)' }} />
          <input 
            type="text" 
            placeholder="Search marketplace listings..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="spurs-input"
            style={{ 
              paddingLeft: '38px', 
              borderRadius: '20px', 
              border: '1px solid var(--border-color)', 
              height: '38px', 
              backgroundColor: 'var(--nextdoor-bg-light)',
              fontSize: '0.88rem' 
            }}
          />
        </div>
      </div>

      {/* Category Pills Row */}
      <div style={{ display: 'flex', gap: '8px', padding: '12px 20px', overflowX: 'auto', scrollbarWidth: 'none', backgroundColor: 'var(--surface-color)', borderBottom: '1px solid var(--border-color)' }}>
        {categoriesList.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`notifications-tab-pill ${activeCategory === cat ? 'active' : ''}`}
            style={{ fontSize: '0.78rem', padding: '6px 12px' }}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Items Listing Grid */}
      <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {filteredItems.map((item) => {
          const isSaved = !!savedItems[item.id];
          const isOwnListing = item.seller === '@spurs_fan_user';

          return (
            <div 
              key={item.id} 
              className="spurs-card" 
              style={{ padding: '0', overflow: 'hidden', display: 'flex', flexDirection: 'column', marginBottom: '0' }}
            >
              {/* Item image */}
              <div style={{ height: '180px', width: '100%', position: 'relative', backgroundColor: 'var(--nextdoor-bg-light)' }}>
                <img src={item.image} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt={item.title} />
                <div style={{ position: 'absolute', top: '12px', right: '12px', display: 'flex', gap: '8px' }}>
                  <button 
                    onClick={() => handleToggleSave(item.id, item.title)}
                    style={{ 
                      width: '32px', 
                      height: '32px', 
                      borderRadius: '50%', 
                      backgroundColor: 'rgba(255,255,255,0.9)', 
                      border: 'none', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      cursor: 'pointer',
                      color: isSaved ? 'var(--nextdoor-green)' : 'var(--text-secondary)'
                    }}
                    aria-label="Save listing"
                  >
                    <Bookmark size={16} style={{ fill: isSaved ? 'var(--nextdoor-green)' : 'none' }} />
                  </button>
                  <button 
                    onClick={() => handleReportListing(item.title)}
                    style={{ 
                      width: '32px', 
                      height: '32px', 
                      borderRadius: '50%', 
                      backgroundColor: 'rgba(255,255,255,0.9)', 
                      border: 'none', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      cursor: 'pointer',
                      color: 'var(--text-secondary)'
                    }}
                    aria-label="Report listing"
                  >
                    <ShieldAlert size={16} />
                  </button>
                </div>
                {/* Price tag */}
                <div style={{ position: 'absolute', bottom: '12px', left: '12px', backgroundColor: 'var(--nextdoor-blue-text)', color: 'white', padding: '4px 10px', borderRadius: '12px', fontSize: '0.9rem', fontWeight: 'bold' }}>
                  ${item.price}
                </div>
              </div>

              {/* Card Body */}
              <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>{item.title}</h3>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', padding: '2px 8px', backgroundColor: 'var(--nextdoor-bg-light)', borderRadius: '10px', fontWeight: '600' }}>
                    {item.category}
                  </span>
                </div>

                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>{item.description}</p>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '10px', marginTop: '4px' }}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <MapPin size={13} /> {item.location} ({item.distance})
                  </span>
                  
                  {isOwnListing ? (
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: '600' }}>Your Listing</span>
                  ) : (
                    <button 
                      onClick={() => onContactSeller(item.seller, item.title)}
                      className="btn-spurs btn-spurs-primary"
                      style={{ 
                        backgroundColor: 'var(--nextdoor-green)', 
                        borderColor: 'var(--nextdoor-green)', 
                        padding: '6px 12px',
                        fontSize: '0.8rem',
                        borderRadius: '6px'
                      }}
                    >
                      Contact Seller
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {filteredItems.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            No marketplace items found match your filters.
          </div>
        )}
      </div>

      {/* Create Listing Modal Overlay */}
      {showAddModal && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="spurs-card animate-fade-in" style={{ width: '100%', maxWidth: '350px', backgroundColor: 'white', padding: '20px', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '16px', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}>
            
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: 'var(--nextdoor-blue-text)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShoppingBag size={18} /> Create Listing
              </h3>
              <button 
                onClick={() => setShowAddModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleCreateListing} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>Item Title</label>
                <input 
                  type="text"
                  placeholder="Cruiser Skateboard, Vintage Tee, etc."
                  value={newItemTitle}
                  onChange={(e) => setNewItemTitle(e.target.value)}
                  className="spurs-input"
                  required
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>Price ($)</label>
                <input 
                  type="number"
                  placeholder="Price in USD"
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(e.target.value)}
                  className="spurs-input"
                  required
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>Category</label>
                <select 
                  value={newItemCategory}
                  onChange={(e) => setNewItemCategory(e.target.value)}
                  className="spurs-select"
                  style={{ width: '100%' }}
                >
                  {categoriesList.slice(1).map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>Description</label>
                <textarea 
                  placeholder="Describe your item condition, size, pick up details..."
                  value={newItemDescription}
                  onChange={(e) => setNewItemDescription(e.target.value)}
                  className="spurs-input"
                  style={{ minHeight: '60px', resize: 'none' }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>Image URL (Optional)</label>
                <input 
                  type="text"
                  placeholder="Paste Unsplash photo link..."
                  value={newItemImageUrl}
                  onChange={(e) => setNewItemImageUrl(e.target.value)}
                  className="spurs-input"
                />
              </div>

              <button 
                type="submit" 
                className="btn-spurs btn-spurs-primary"
                style={{ 
                  backgroundColor: 'var(--nextdoor-green)', 
                  borderColor: 'var(--nextdoor-green)', 
                  width: '100%', 
                  padding: '10px', 
                  marginTop: '6px' 
                }}
              >
                Publish Listing
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
