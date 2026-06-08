import React, { useState } from 'react';
import PostCard from '../components/PostCard';
import { Send, ChevronRight, Bell, MessageSquare, AlertOctagon, MapPin, ShieldAlert, Sparkles, Camera } from 'lucide-react';

const CATEGORIES = [
  "General",
  "Question",
  "Recommendation",
  "Lost & Found",
  "Event",
  "Business",
  "Community Update"
];

const SAN_ANTONIO_COMMUNITIES = [
  { name: "Cable-Westwood", members: 420 },
  { name: "Downtown San Antonio", members: 1250 },
  { name: "Stone Oak", members: 890 },
  { name: "Alamo Heights", members: 1100 },
  { name: "Helotes", members: 640 },
  { name: "New Braunfels", members: 1540 },
  { name: "Boerne", members: 780 },
  { name: "Schertz", members: 920 }
];

export default function Home({ 
  posts, 
  setPosts,
  onAddPoints, 
  onUpdatePost,
  onDeletePost,
  userProfile,
  setUserProfile,
  onToggleDrawer,
  onOpenNotifications,
  onOpenMessages,
  searchRadius // in miles, e.g. 5, 15, 30
}) {
  const [alertComment, setAlertComment] = useState('');
  const [activeFeedTab, setActiveFeedTab] = useState('My Neighborhood'); // 'My Neighborhood', 'Nearby', 'Discovery'

  const handleAlertCommentSubmit = (e) => {
    e.preventDefault();
    if (!alertComment.trim()) return;
    onAddPoints(5, 'Replied to emergency flood alert', 'success');
    setAlertComment('');
  };

  const handleSwitchNeighborhood = (neighborhoodName) => {
    setUserProfile(prev => ({
      ...prev,
      neighborhood: neighborhoodName
    }));
    onAddPoints(10, `Joined community: ${neighborhoodName}`, 'achievement');
  };

  // Filter posts based on neighborhood feed tab + search radius settings
  const filteredPosts = posts.filter(post => {
    // If 'My Neighborhood', only show posts matching user's active neighborhood
    if (activeFeedTab === 'My Neighborhood') {
      return post.location === userProfile.neighborhood;
    }
    
    // If 'Nearby', show nearby communities within a mock distance
    if (activeFeedTab === 'Nearby') {
      if (searchRadius <= 5) {
        return post.location === userProfile.neighborhood;
      }
      if (searchRadius <= 15) {
        // Show user's neighborhood + Alamo Heights / Stone Oak / Helotes
        const nearbyGroup = [userProfile.neighborhood, 'Alamo Heights', 'Stone Oak', 'Helotes', 'Cable-Westwood'];
        return nearbyGroup.includes(post.location);
      }
      // Radius of 30+ includes everything (New Braunfels, Boerne, Schertz, etc.)
      return true;
    }

    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', backgroundColor: 'var(--bg-color)', paddingBottom: '90px' }} className="animate-fade-in">
      
      {/* 1. Header Row (Strictly Emoji-Free, Lucide Icons) */}
      <div 
        className="section-header" 
        style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          borderBottom: '1px solid var(--border-color)', 
          padding: '12px 16px',
          backgroundColor: '#FFFFFF',
          position: 'sticky',
          top: 0,
          zIndex: 10
        }}
      >
        {/* Left Side: Sun Crest Vector Logo & Location Dropdown */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Gold Crest SVG */}
          <div style={{ width: '30px', height: '30px', borderRadius: '50%', backgroundColor: '#FFFBEB', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #F59E0B' }}>
            <svg viewBox="0 0 100 100" width="20" height="20" fill="none">
              <circle cx="50" cy="50" r="40" stroke="#D97706" strokeWidth="6" fill="#FEF3C7" />
              <circle cx="50" cy="50" r="24" stroke="#B45309" strokeWidth="4" />
              <circle cx="50" cy="50" r="10" fill="#D97706" />
            </svg>
          </div>
          
          <button 
            onClick={() => handleNavClickToDiscovery()}
            style={{ 
              background: 'none', 
              border: 'none', 
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px',
              fontFamily: 'var(--font-sans)',
              fontSize: '0.95rem',
              fontWeight: '700',
              color: 'var(--nextdoor-blue-text)',
              cursor: 'pointer'
            }}
          >
            {userProfile.neighborhood} 
            <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)' }}>▼</span>
          </button>
        </div>

        {/* Right Side Actions: Bell, Chat, Profile Avatar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          
          {/* Bell Icon with red dot badge */}
          <button 
            onClick={onOpenNotifications}
            style={{ background: 'none', border: 'none', cursor: 'pointer', position: 'relative', display: 'flex', padding: '4px', color: 'var(--nextdoor-blue-text)' }}
            aria-label="View notifications"
          >
            <Bell size={20} />
            <span style={{ 
              position: 'absolute', 
              top: '2px', 
              right: '2px', 
              width: '6px', 
              height: '6px', 
              borderRadius: '50%', 
              backgroundColor: '#EF4444',
              border: '1px solid white' 
            }} />
          </button>

          {/* Chat Icon with red dot badge */}
          <button 
            onClick={onOpenMessages}
            style={{ background: 'none', border: 'none', cursor: 'pointer', position: 'relative', display: 'flex', padding: '4px', color: 'var(--nextdoor-blue-text)' }}
            aria-label="View messages"
          >
            <MessageSquare size={20} />
            <span style={{ 
              position: 'absolute', 
              top: '2px', 
              right: '2px', 
              width: '6px', 
              height: '6px', 
              borderRadius: '50%', 
              backgroundColor: '#EF4444',
              border: '1px solid white' 
            }} />
          </button>

          {/* Avatar Drawer Trigger */}
          <img 
            src={userProfile.avatarUrl} 
            alt="User profile menu avatar" 
            onClick={onToggleDrawer}
            style={{ 
              width: '32px', 
              height: '32px', 
              borderRadius: '50%', 
              objectFit: 'cover', 
              border: '1px solid var(--border-color)', 
              cursor: 'pointer' 
            }} 
          />

        </div>
      </div>

      {/* 2. Neighborhood Scope Tabs ("My Neighborhood", "Nearby", "Discovery") */}
      <div 
        style={{ 
          display: 'flex', 
          backgroundColor: '#FFFFFF', 
          borderBottom: '1px solid var(--border-color)',
          padding: '2px 8px'
        }}
      >
        {['My Neighborhood', 'Nearby', 'Discovery'].map((tab) => {
          const isActive = activeFeedTab === tab;
          return (
            <button
              key={tab}
              onClick={() => {
                setActiveFeedTab(tab);
                onAddPoints(1, `Selected feed: ${tab}`, 'points');
              }}
              style={{
                flex: 1,
                padding: '12px 6px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.82rem',
                fontWeight: '700',
                color: isActive ? 'var(--nextdoor-blue-text)' : 'var(--text-secondary)',
                borderBottom: isActive ? '2px solid var(--nextdoor-blue-text)' : '2px solid transparent',
                transition: 'all 0.15s'
              }}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* 3. Render Discovery List if activeFeedTab is 'Discovery' */}
      {activeFeedTab === 'Discovery' ? (
        <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h3 style={{ fontSize: '0.95rem', fontWeight: '800', color: 'var(--nextdoor-blue-text)', marginBottom: '4px' }}>
            Recommended San Antonio Neighborhoods
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {SAN_ANTONIO_COMMUNITIES.map((comm) => {
              const isActive = userProfile.neighborhood === comm.name;
              return (
                <div 
                  key={comm.name} 
                  className="spurs-card" 
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', marginBottom: 0, border: isActive ? '1px solid var(--nextdoor-green)' : '1px solid var(--border-color)' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <MapPin size={16} color="var(--text-secondary)" />
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: '0.88rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>{comm.name}</span>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{comm.members} neighbors</span>
                    </div>
                  </div>
                  
                  {isActive ? (
                    <span style={{ fontSize: '0.78rem', color: 'var(--nextdoor-green)', fontWeight: '700' }}>Joined</span>
                  ) : (
                    <button 
                      onClick={() => handleSwitchNeighborhood(comm.name)}
                      className="btn-spurs" 
                      style={{ padding: '6px 12px', fontSize: '0.78rem', borderRadius: '16px' }}
                    >
                      Join
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Regular Home Feed Contents (Composer, Alert, Sponsor, Feed Posts) */
        <>
          {/* Post Composer Bar */}
          <div className="home-composer-container">
            <div className="home-composer-top">
              <img 
                src={userProfile.avatarUrl} 
                className="home-composer-avatar" 
                alt="Post Avatar" 
                onClick={onToggleDrawer} 
                style={{ cursor: 'pointer' }}
              />
              <div className="home-composer-input-wrapper">
                <div 
                  className="home-composer-dummy-input" 
                  onClick={() => setCurrentPage('post')}
                >
                  What's happening, neighbor?
                </div>
                <button className="home-composer-camera-btn" onClick={() => setCurrentPage('post')} aria-label="Attach photo">
                  <Camera size={18} />
                </button>
              </div>
              <button className="home-composer-post-btn" onClick={() => setCurrentPage('post')}>
                Post
              </button>
            </div>
          </div>

          {/* Emergency Alert Card: San Antonio Flood Watch */}
          <div className="alert-card-container">
            <div className="alert-card-header" onClick={() => onAddPoints(2, 'Viewed alert details', 'success')} style={{ cursor: 'pointer' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertOctagon size={16} color="#7C2D12" />
                <span>Flood Watch <span style={{ fontWeight: 'normal', opacity: 0.9 }}>updated 1 hr ago</span></span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <div style={{ display: 'flex', marginRight: '4px' }}>
                  <div style={{ width: '16px', height: '16px', borderRadius: '50%', backgroundColor: '#60A5FA', border: '1px solid white', fontSize: '0.5rem', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>S</div>
                  <div style={{ width: '16px', height: '16px', borderRadius: '50%', backgroundColor: '#F87171', border: '1px solid white', marginLeft: '-6px', fontSize: '0.5rem', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>G</div>
                </div>
                <ChevronRight size={16} />
              </div>
            </div>

            {/* Map wrapper showing San Antonio details (with SVG road rendering) */}
            <div className="alert-card-map-wrapper">
              <svg viewBox="0 0 400 200" width="100%" height="100%" style={{ backgroundColor: '#F1F5F9' }}>
                <path d="M 0,50 L 400,120" stroke="#FFFFFF" strokeWidth="6" fill="none" />
                <path d="M 100,0 L 220,200" stroke="#FFFFFF" strokeWidth="8" fill="none" />
                <path d="M 300,0 L 250,200" stroke="#FFFFFF" strokeWidth="4" fill="none" />
                <path d="M 0,160 L 400,100" stroke="#E2E8F0" strokeWidth="3" fill="none" />
                <rect x="20" y="80" width="60" height="40" fill="#D9F99D" rx="4" opacity="0.8" />
                <rect x="310" y="30" width="70" height="50" fill="#D9F99D" rx="6" opacity="0.8" />
                <path d="M 120,40 Q 240,60 280,110 T 180,170 Z" fill="#FDBA74" stroke="#F97316" strokeWidth="2" opacity="0.5" />
                <text x="200" y="100" fill="#9A3412" fontSize="13" fontWeight="bold" fontFamily="var(--font-sans)" textAnchor="middle">
                  San Antonio
                </text>
                <text x="18" y="24" fill="#64748B" fontSize="9" fontWeight="bold" fontFamily="var(--font-sans)">
                  BOERNE
                </text>
                <text x="302" y="55" fill="#64748B" fontSize="9" fontWeight="bold" fontFamily="var(--font-sans)">
                  NEW BRAUNFELS
                </text>
                <text x="320" y="112" fill="#64748B" fontSize="9" fontWeight="bold" fontFamily="var(--font-sans)">
                  SEGUIN
                </text>
                <text x="318" y="174" fill="#64748B" fontSize="9" fontWeight="bold" fontFamily="var(--font-sans)">
                  GONZALES
                </text>
                <text x="60" y="185" fill="#64748B" fontSize="9" fontWeight="bold" fontFamily="var(--font-sans)">
                  HONDO
                </text>
                <text x="210" y="190" fill="#64748B" fontSize="9" fontWeight="bold" fontFamily="var(--font-sans)">
                  FLORESVILLE
                </text>
                <text x="10" y="190" fill="#0F172A" fontSize="10" fontWeight="bold" fontFamily="var(--font-sans)">
                  mapbox
                </text>
                <text x="390" y="192" fill="#64748B" fontSize="7" fontFamily="var(--font-sans)" textAnchor="end">
                  © Mapbox, © OpenStreetMap
                </text>
              </svg>
            </div>

            <div className="alert-card-details-box">
              <h3 className="alert-card-title">Flood Watch from FRI 1:25 PM CDT until SAT 1:00 AM CDT</h3>
              
              <form onSubmit={handleAlertCommentSubmit} className="alert-card-input-row">
                <input 
                  type="text" 
                  placeholder="Write about this alert" 
                  value={alertComment}
                  onChange={(e) => setAlertComment(e.target.value)}
                  className="alert-card-dummy-input"
                  style={{ border: '1px solid var(--border-color)', outline: 'none' }}
                />
                <button type="submit" className="alert-card-share-btn" aria-label="Share alert comment">
                  <Send size={15} />
                </button>
              </form>
            </div>
          </div>

          {/* Sponsored Ad Card: T-Mobile 5G Home Internet */}
          <div className="sponsored-card-container">
            <div className="sponsored-card-banner">
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontWeight: '900', fontSize: '1.2rem', fontFamily: 'var(--font-display)', letterSpacing: '-0.05em' }}>T</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 'bold' }}>5G Home Internet</span>
              </div>
              
              <span className="sponsored-card-banner-title">Delivered same-day</span>
              
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '4px' }}>
                <span className="sponsored-card-banner-offer">$50</span>
                <span style={{ fontSize: '0.95rem', fontWeight: 'bold' }}>/mo.</span>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: '2px' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: '600' }}>POWERED BY DOORDASH</span>
                <div style={{ backgroundColor: 'white', color: '#DB2777', padding: '2px 6px', borderRadius: '4px', fontSize: '0.55rem', fontWeight: 'bold' }}>
                  5-Year Price Guarantee
                </div>
              </div>
              
              <span className="sponsored-card-banner-fine">
                w/AutoPay. plus taxes & fees. Delivered via 5G cellular network. speed vary due to factors affecting network...
              </span>
            </div>

            <div className="sponsored-card-image-wrapper">
              <img 
                src="https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?w=600&auto=format&fit=crop&q=80" 
                className="sponsored-card-image" 
                alt="Ad banner visual" 
              />
            </div>

            <div className="sponsored-card-footer" onClick={() => onAddPoints(5, 'Clicked sponsor ad', 'success')} style={{ cursor: 'pointer' }}>
              <span>Claim DoorDash Promo Voucher</span>
              <span style={{ fontWeight: 'bold' }}>Sponsored by T</span>
            </div>
          </div>

          {/* Main Posts Feed */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {filteredPosts.map((post) => (
              <PostCard 
                key={post.id} 
                post={post} 
                onAddPoints={onAddPoints} 
                onUpdatePost={onUpdatePost} 
                onDeletePost={onDeletePost}
              />
            ))}

            {filteredPosts.length === 0 && (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-secondary)' }}>
                No active discussions in this neighborhood scope yet.
              </div>
            )}
          </div>
        </>
      )}

    </div>
  );

  function handleNavClickToDiscovery() {
    setActiveFeedTab('Discovery');
  }
}
