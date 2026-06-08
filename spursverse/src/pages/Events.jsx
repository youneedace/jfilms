import React, { useState, useEffect } from 'react';
import SVGMap from '../components/SVGMap';
import { 
  Gift, MapPin, Tag, Compass, CheckCircle, Trash2, ArrowLeft, Search, 
  Store, Utensils, Calendar, Wrench, ShieldAlert, Star, Plus, X 
} from 'lucide-react';

export default function Events({ deals, setDeals, onAddPoints }) {
  const [activeSubView, setActiveSubView] = useState(null); // 'events' or 'faves' or null
  const [searchQuery, setSearchQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState(['ashley carter']);
  
  // Interactive Map / Deal states
  const [selectedDeal, setSelectedDeal] = useState(null);
  const [claimedDeals, setClaimedDeals] = useState({});
  const [rsvpedEvents, setRsvpedEvents] = useState({});

  // Review states
  const [newReviewText, setNewReviewText] = useState('');
  const [newReviewStars, setNewReviewStars] = useState(5);

  // Custom Event Creation
  const [showAddEventModal, setShowAddEventModal] = useState(false);
  const [newEventName, setNewEventName] = useState('');
  const [newEventTime, setNewEventTime] = useState('');
  const [newEventAddress, setNewEventAddress] = useState('');
  const [newEventOffer, setNewEventOffer] = useState('');

  const trendingTags = ["Handyman", "Babysitter", "Electrician", "Plumber", "Fence repair"];

  const browseTiles = [
    { id: 'forsale', title: 'For Sale & Free', img: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=300&auto=format&fit=crop&q=80' },
    { id: 'pro', title: 'Hire a Pro', subtitle: 'sponsored by Thumbtack', img: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=300&auto=format&fit=crop&q=80' },
    { id: 'ask', title: 'Ask San Antonio', img: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=300&auto=format&fit=crop&q=80' },
    { id: 'groups', title: 'Groups', img: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=300&auto=format&fit=crop&q=80' },
    { id: 'faves', title: 'Neighborhood Faves', subtitle: 'Local Deals', img: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&auto=format&fit=crop&q=80' },
    { id: 'events', title: 'Events', subtitle: 'Watch Parties', img: 'https://images.unsplash.com/photo-1560253023-3ec5d502959f?w=300&auto=format&fit=crop&q=80' },
    { id: 'news', title: 'News', img: 'https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?w=300&auto=format&fit=crop&q=80' }
  ];

  const filteredDeals = deals.filter(deal => {
    if (activeSubView === 'faves') {
      return deal.type !== 'event';
    } else {
      return deal.type === 'event';
    }
  });

  // Set default selection when opening subview map
  useEffect(() => {
    if (filteredDeals.length > 0) {
      setSelectedDeal(filteredDeals[0]);
    }
  }, [activeSubView]);

  const handleTileClick = (tile) => {
    if (tile.id === 'events') {
      setActiveSubView('events');
      onAddPoints(2, 'Opened neighborhood events map', 'success');
    } else if (tile.id === 'faves') {
      setActiveSubView('faves');
      onAddPoints(2, 'Opened neighborhood faves business directory', 'success');
    } else {
      onAddPoints(2, `Browsed category: ${tile.title}`, 'points');
    }
  };

  const handleClaimDeal = (dealId) => {
    if (claimedDeals[dealId]) return;
    setClaimedDeals(prev => ({ ...prev, [dealId]: true }));
    onAddPoints(10, `Claimed ${selectedDeal.name} offer`, 'success');
  };

  const handleToggleRsvp = (dealId) => {
    const isRsvped = !rsvpedEvents[dealId];
    setRsvpedEvents(prev => ({ ...prev, [dealId]: isRsvped }));
    if (isRsvped) {
      onAddPoints(10, `RSVP'd to event: ${selectedDeal.name}`, 'success');
    }
  };

  const handleAddReview = (e) => {
    e.preventDefault();
    if (!newReviewText.trim() || !selectedDeal) return;

    const newReview = {
      author: "@spurs_fan_user",
      text: newReviewText,
      stars: parseInt(newReviewStars, 10)
    };

    const updatedDeals = deals.map(d => {
      if (d.id === selectedDeal.id) {
        return {
          ...d,
          reviews: [...(d.reviews || []), newReview]
        };
      }
      return d;
    });

    setDeals(updatedDeals);
    setSelectedDeal(prev => ({ ...prev, reviews: [...(prev.reviews || []), newReview] }));
    setNewReviewText('');
    onAddPoints(15, `Added business recommendation for ${selectedDeal.name}`, 'achievement');
  };

  const handleAddCustomEvent = (e) => {
    e.preventDefault();
    if (!newEventName.trim() || !newEventAddress.trim()) return;

    const newEvent = {
      id: 'e_' + Date.now(),
      name: newEventName,
      location: newEventAddress.split(',')[0].trim(),
      offer: newEventOffer,
      verified: false,
      lat: 50,
      lng: 50,
      type: 'event',
      address: newEventAddress,
      distance: '0.1 mi away',
      phone: 'N/A',
      hours: newEventTime,
      reviews: []
    };

    setDeals([newEvent, ...deals]);
    setSelectedDeal(newEvent);
    setShowAddEventModal(false);
    onAddPoints(20, `Created event: ${newEventName}`, 'achievement');

    // Reset form
    setNewEventName('');
    setNewEventTime('');
    setNewEventAddress('');
    setNewEventOffer('');
  };

  const handleClearHistory = () => {
    setRecentSearches([]);
    onAddPoints(1, 'Cleared search history', 'points');
  };

  const getBusinessIcon = (type) => {
    if (type === 'food') return <Utensils size={18} />;
    if (type === 'bar') return <Store size={18} />;
    if (type === 'event') return <Calendar size={18} />;
    return <Wrench size={18} />;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%', backgroundColor: 'var(--surface-color)', paddingBottom: '90px' }} className="animate-fade-in">
      
      {/* Category Grid / Search View (Screen 5) */}
      {!activeSubView ? (
        <div style={{ padding: '16px 20px' }}>
          
          {/* Top Search Input */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', marginBottom: '20px' }}>
            <Search size={18} style={{ position: 'absolute', left: '16px', color: 'var(--nextdoor-blue-text)' }} />
            <input 
              type="text" 
              placeholder="Search for Roof Repair" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="spurs-input"
              style={{
                paddingLeft: '44px',
                paddingRight: '44px',
                borderRadius: '24px',
                border: '1px solid var(--border-color)',
                backgroundColor: 'var(--nextdoor-bg-light)',
                color: 'var(--nextdoor-blue-text)',
                height: '46px',
                fontSize: '0.92rem'
              }}
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                style={{ position: 'absolute', right: '16px', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontWeight: 'bold' }}
              >
                ✕
              </button>
            )}
          </div>

          {/* Recent Searches */}
          {recentSearches.length > 0 && (
            <div style={{ marginBottom: '20px' }}>
              <div className="explore-recent-searches-box">
                <span className="explore-recent-searches-title">Recent searches</span>
                <button 
                  onClick={handleClearHistory}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
                >
                  <Trash2 size={18} />
                </button>
              </div>
              <div className="explore-recent-tags-row">
                {recentSearches.map((tag, idx) => (
                  <button 
                    key={idx} 
                    className="explore-recent-tag-pill"
                    onClick={() => { setSearchQuery(tag); onAddPoints(1, `Searched for ${tag}`); }}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Trending Block */}
          <div style={{ marginBottom: '24px' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)', marginBottom: '12px' }}>Trending</h3>
            <div className="explore-trending-tags-row">
              {trendingTags.map((tag) => (
                <button 
                  key={tag} 
                  className="explore-trending-pill"
                  onClick={() => { setSearchQuery(tag); onAddPoints(1, `Searched trending ${tag}`); }}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Start Browsing Grid */}
          <div>
            <h3 style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)', marginBottom: '12px' }}>Start browsing</h3>
            <div className="explore-grid-container">
              {browseTiles.map((tile) => (
                <div 
                  key={tile.id} 
                  className="explore-grid-tile"
                  onClick={() => handleTileClick(tile)}
                >
                  <img src={tile.img} className="explore-grid-tile-img" alt={tile.title} />
                  <div className="explore-grid-tile-overlay">
                    <span className="explore-grid-tile-title">{tile.title}</span>
                    {tile.subtitle && (
                      <span className="explore-grid-tile-subtitle">{tile.subtitle}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      ) : (
        /* Sub map view (Slides in when clicking category Events or Faves) */
        <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column' }}>
          
          {/* Header bar back button */}
          <div style={{ display: 'flex', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid var(--border-color)', gap: '16px', position: 'relative' }}>
            <button 
              onClick={() => setActiveSubView(null)}
              className="settings-header-circle-btn"
              aria-label="Back to browse grid"
            >
              <ArrowLeft size={18} />
            </button>
            <h2 style={{ fontSize: '1.15rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>
              {activeSubView === 'events' ? 'Neighborhood Events' : 'Local Faves & Deals'}
            </h2>
            
            {/* Create Custom Event Button */}
            {activeSubView === 'events' && (
              <button
                onClick={() => setShowAddEventModal(true)}
                className="btn-spurs btn-spurs-primary"
                style={{ 
                  backgroundColor: 'var(--nextdoor-green)', 
                  borderColor: 'var(--nextdoor-green)',
                  padding: '4px 10px', 
                  fontSize: '0.75rem',
                  borderRadius: '12px',
                  position: 'absolute',
                  right: '20px'
                }}
              >
                <Plus size={14} /> Add Event
              </button>
            )}
          </div>

          <div style={{ padding: '16px' }}>
            
            {/* SVG Map Layout */}
            <div style={{ border: '1px solid var(--border-color)', borderRadius: '16px', overflow: 'hidden', marginBottom: '16px' }}>
              <SVGMap 
                deals={filteredDeals} 
                selectedDeal={selectedDeal} 
                onSelectDeal={setSelectedDeal} 
              />
            </div>

            {/* List of nearest locations */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '0.88rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>Nearest from you</h3>
              
              {filteredDeals.map((deal) => {
                const isSelected = selectedDeal && selectedDeal.id === deal.id;
                const isClaimed = claimedDeals[deal.id];
                const isRsvped = rsvpedEvents[deal.id];
                return (
                  <div 
                    key={deal.id}
                    onClick={() => setSelectedDeal(deal)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 16px',
                      border: isSelected ? '1px solid var(--nextdoor-blue-text)' : '1px solid var(--border-color)',
                      borderRadius: '12px',
                      cursor: 'pointer',
                      backgroundColor: isSelected ? 'var(--nextdoor-bg-light)' : 'white'
                    }}
                  >
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                      <div style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '8px',
                        backgroundColor: 'var(--nextdoor-bg-light)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--nextdoor-blue-text)'
                      }}>
                        {getBusinessIcon(deal.type)}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontSize: '0.88rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>{deal.name}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{deal.location} ({deal.distance})</span>
                      </div>
                    </div>
                    
                    <span style={{ fontSize: '0.8rem', fontWeight: '700', color: (isClaimed || isRsvped) ? 'var(--text-secondary)' : 'var(--nextdoor-green)' }}>
                      {activeSubView === 'events' 
                        ? (isRsvped ? 'Attending' : 'RSVP') 
                        : (isClaimed ? 'Claimed' : 'Claim')}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Selected Card View */}
            {selectedDeal && (
              <div className="spurs-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <span className="badge-spurs badge-spurs-teal" style={{ textTransform: 'uppercase', fontWeight: '600' }}>
                    {selectedDeal.type}
                  </span>
                  {selectedDeal.verified && (
                    <span className="badge-spurs badge-spurs-teal" style={{ fontSize: '0.65rem' }}>Verified Sponsor</span>
                  )}
                </div>

                <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: 'var(--nextdoor-blue-text)' }}>{selectedDeal.name}</h3>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <MapPin size={13} /> {selectedDeal.address}
                </span>

                {/* Offer Details Box */}
                {selectedDeal.offer && (
                  <div style={{ padding: '12px', backgroundColor: 'var(--nextdoor-bg-light)', borderRadius: '8px' }}>
                    <div style={{ fontSize: '0.68rem', fontWeight: '800', color: 'var(--text-secondary)' }}>
                      {activeSubView === 'events' ? 'EVENT DETAILS' : 'PROMOTION OFFER'}
                    </div>
                    <div style={{ fontSize: '0.88rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)', marginTop: '2px' }}>{selectedDeal.offer}</div>
                  </div>
                )}

                {/* Actions: Claim or RSVP */}
                {activeSubView === 'events' ? (
                  <button 
                    className="btn-spurs btn-spurs-primary"
                    style={{ 
                      width: '100%', 
                      backgroundColor: rsvpedEvents[selectedDeal.id] ? 'var(--text-secondary)' : 'var(--nextdoor-green)', 
                      borderColor: rsvpedEvents[selectedDeal.id] ? 'var(--text-secondary)' : 'var(--nextdoor-green)' 
                    }}
                    onClick={() => handleToggleRsvp(selectedDeal.id)}
                  >
                    {rsvpedEvents[selectedDeal.id] ? 'Cancel RSVP' : 'RSVP to attend (+10 Rep)'}
                  </button>
                ) : (
                  claimedDeals[selectedDeal.id] ? (
                    <div style={{ border: '1px solid var(--border-color)', borderRadius: '8px', padding: '12px', textAlign: 'center' }}>
                      <span style={{ color: 'var(--nextdoor-green)', fontWeight: '700', fontSize: '0.8rem' }}>✓ VOUCHER CLAIMED</span>
                      <div style={{ fontSize: '0.85rem', marginTop: '6px' }}>Code: <strong>{selectedDeal.code}</strong></div>
                    </div>
                  ) : (
                    <button 
                      className="btn-spurs btn-spurs-primary"
                      style={{ width: '100%', backgroundColor: 'var(--nextdoor-green)', borderColor: 'var(--nextdoor-green)' }}
                      onClick={() => handleClaimDeal(selectedDeal.id)}
                    >
                      <Gift size={15} /> Claim Voucher (+10 Rep)
                    </button>
                  )
                )}

                {/* Recommendations Board */}
                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px', marginTop: '4px' }}>
                  <h4 style={{ fontSize: '0.88rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Star size={14} style={{ fill: 'var(--fiesta-orange)', color: 'var(--fiesta-orange)' }} /> Recommendations & Reviews
                  </h4>

                  {/* Reviews list */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '12px', maxHeight: '180px', overflowY: 'auto' }}>
                    {selectedDeal.reviews && selectedDeal.reviews.map((rev, idx) => (
                      <div key={idx} style={{ padding: '10px', backgroundColor: 'var(--nextdoor-bg-light)', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>{rev.author}</span>
                          <div style={{ display: 'flex', color: 'var(--fiesta-orange)' }}>
                            {Array.from({ length: rev.stars }).map((_, s) => (
                              <Star key={s} size={10} style={{ fill: 'var(--fiesta-orange)' }} />
                            ))}
                          </div>
                        </div>
                        <p style={{ fontSize: '0.78rem', color: 'var(--nextdoor-blue-text)' }}>{rev.text}</p>
                      </div>
                    ))}
                    {(!selectedDeal.reviews || selectedDeal.reviews.length === 0) && (
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                        No recommendations yet. Be the first to recommend this business!
                      </span>
                    )}
                  </div>

                  {/* Write a review form */}
                  <form onSubmit={handleAddReview} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>Rating:</span>
                      <select 
                        value={newReviewStars} 
                        onChange={(e) => setNewReviewStars(e.target.value)}
                        className="spurs-select"
                        style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                      >
                        <option value="5">5 Stars</option>
                        <option value="4">4 Stars</option>
                        <option value="3">3 Stars</option>
                        <option value="2">2 Stars</option>
                        <option value="1">1 Star</option>
                      </select>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input 
                        type="text" 
                        placeholder="Write a recommendation review..." 
                        value={newReviewText}
                        onChange={(e) => setNewReviewText(e.target.value)}
                        className="spurs-input"
                        style={{ padding: '6px 12px', fontSize: '0.8rem', flexGrow: 1 }}
                        required
                      />
                      <button 
                        type="submit" 
                        className="btn-spurs" 
                        style={{ padding: '6px 12px', backgroundColor: 'var(--nextdoor-green)', color: 'white', borderColor: 'var(--nextdoor-green)' }}
                      >
                        Send
                      </button>
                    </div>
                  </form>
                </div>

              </div>
            )}

          </div>

        </div>
      )}

      {/* Add Custom Event Modal */}
      {showAddEventModal && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div className="spurs-card animate-fade-in" style={{ width: '100%', maxWidth: '350px', backgroundColor: 'white', padding: '20px', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '16px', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: 'var(--nextdoor-blue-text)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Calendar size={18} /> Create Event
              </h3>
              <button 
                onClick={() => setShowAddEventModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddCustomEvent} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>Event Name</label>
                <input 
                  type="text"
                  placeholder="e.g. Watch Party, Park Cleanup"
                  value={newEventName}
                  onChange={(e) => setNewEventName(e.target.value)}
                  className="spurs-input"
                  required
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>Date & Time</label>
                <input 
                  type="text"
                  placeholder="e.g. Saturday at 7:30 PM"
                  value={newEventTime}
                  onChange={(e) => setNewEventTime(e.target.value)}
                  className="spurs-input"
                  required
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>Location Address</label>
                <input 
                  type="text"
                  placeholder="e.g. 101 Alamo St, San Antonio"
                  value={newEventAddress}
                  onChange={(e) => setNewEventAddress(e.target.value)}
                  className="spurs-input"
                  required
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>Description / Details</label>
                <textarea 
                  placeholder="Event schedule, what to bring, food/drink details..."
                  value={newEventOffer}
                  onChange={(e) => setNewEventOffer(e.target.value)}
                  className="spurs-input"
                  style={{ minHeight: '60px', resize: 'none' }}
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
                Create Neighborhood Event
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
