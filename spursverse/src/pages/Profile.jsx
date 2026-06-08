import React, { useState } from 'react';
import { 
  Award, ShieldAlert, Sparkles, FileText, Heart, CheckCircle2, 
  MapPin, Bell, Eye, EyeOff, Sliders, Shield, Flame 
} from 'lucide-react';

const SAN_ANTONIO_COMMUNITIES = [
  "Cable-Westwood",
  "Downtown San Antonio",
  "Stone Oak",
  "Alamo Heights",
  "Helotes",
  "New Braunfels",
  "Boerne",
  "Schertz"
];

const ALL_BADGES = [
  { id: 'b1', name: 'Community Organizer', desc: 'Unlocked by creating neighborhood events', icon: CalendarBadgeIcon },
  { id: 'b2', name: 'Verified Resident', desc: 'Unlocked by verifying location details', icon: ShieldBadgeIcon },
  { id: 'b3', name: 'Marketplace Trader', desc: 'Unlocked by creating marketplace listings', icon: TagBadgeIcon },
  { id: 'b4', name: 'Local Recommender', desc: 'Unlocked by recommending local businesses', icon: StarBadgeIcon },
  { id: 'b5', name: 'Active Contributor', desc: 'Gained over 1000 reputation points', icon: AwardBadgeIcon }
];

function CalendarBadgeIcon() { return <Sliders size={16} />; }
function ShieldBadgeIcon() { return <Shield size={16} />; }
function TagBadgeIcon() { return <Award size={16} />; }
function StarBadgeIcon() { return <Sparkles size={16} />; }
function AwardBadgeIcon() { return <Flame size={16} />; }

export default function Profile({ 
  userReputation, 
  onAddPoints, 
  userProfile, 
  setUserProfile, 
  posts,
  searchRadius,
  setSearchRadius,
  locationPrivacy,
  setLocationPrivacy
}) {
  const [editMode, setEditMode] = useState(false);
  const [usernameInput, setUsernameInput] = useState(userProfile.name);
  const [avatarInput, setAvatarInput] = useState(userProfile.avatarUrl);
  const [bioInput, setBioInput] = useState(userProfile.bio || "Active local neighbor, interested in local news, community walks, and supporting San Antonio.");
  const [neighborhoodInput, setNeighborhoodInput] = useState(userProfile.neighborhood);

  const [activeTab, setActiveTab] = useState('posts');

  // Notification Preferences State
  const [notifPreferences, setNotifPreferences] = useState({
    likes: true,
    comments: true,
    replies: true,
    messages: true,
    events: true,
    updates: false
  });

  const handleSaveProfile = (e) => {
    e.preventDefault();
    setUserProfile(prev => ({
      ...prev,
      name: usernameInput,
      avatarUrl: avatarInput.trim() || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&auto=format&fit=crop&q=80',
      bio: bioInput,
      neighborhood: neighborhoodInput
    }));
    setEditMode(false);
    onAddPoints(10, 'Updated neighborhood profile details', 'success');
  };

  const handleTogglePreference = (key) => {
    setNotifPreferences(prev => ({ ...prev, [key]: !prev[key] }));
    onAddPoints(1, 'Updated notification preferences', 'points');
  };

  const bookmarkedPosts = posts.filter(post => post.hasBookmarked);
  const userOwnPosts = posts.filter(post => post.author.handle === '@spurs_fan_user');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', backgroundColor: 'var(--bg-color)', paddingBottom: '90px' }} className="animate-fade-in">
      
      {/* Header Row */}
      <div className="section-header" style={{ padding: '16px 20px' }}>
        <h2 className="section-title" style={{ fontSize: '1.25rem', color: 'var(--nextdoor-blue-text)' }}>My Profile</h2>
      </div>

      <div style={{ padding: '16px' }}>
        
        {/* Profile Card Layout */}
        <div className="spurs-card" style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '16px', backgroundColor: 'white', marginBottom: '16px' }}>
          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
            <img 
              src={userProfile.avatarUrl} 
              style={{ width: '64px', height: '64px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--border-color)' }} 
              alt={userProfile.name}
            />

            <div style={{ display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
              {editMode ? (
                <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <input 
                    type="text" 
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    className="spurs-input"
                    style={{ padding: '6px 10px', fontSize: '0.85rem' }}
                    required
                  />
                  
                  <select 
                    value={neighborhoodInput}
                    onChange={(e) => setNeighborhoodInput(e.target.value)}
                    className="spurs-select"
                    style={{ padding: '6px 10px', fontSize: '0.85rem' }}
                  >
                    {SAN_ANTONIO_COMMUNITIES.map(comm => (
                      <option key={comm} value={comm}>{comm}</option>
                    ))}
                  </select>

                  <input 
                    type="text" 
                    placeholder="Avatar Photo URL..."
                    value={avatarInput}
                    onChange={(e) => setAvatarInput(e.target.value)}
                    className="spurs-input"
                    style={{ padding: '6px 10px', fontSize: '0.80rem' }}
                  />

                  <textarea 
                    placeholder="Short bio..."
                    value={bioInput}
                    onChange={(e) => setBioInput(e.target.value)}
                    className="spurs-input"
                    style={{ padding: '6px 10px', fontSize: '0.80rem', minHeight: '50px', resize: 'none' }}
                  />

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button type="submit" className="btn-spurs btn-spurs-primary" style={{ padding: '4px 10px', fontSize: '0.75rem', backgroundColor: 'var(--nextdoor-green)', borderColor: 'var(--nextdoor-green)' }}>Save</button>
                    <button type="button" className="btn-spurs" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={() => setEditMode(false)}>Cancel</button>
                  </div>
                </form>
              ) : (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h2 style={{ fontSize: '1.15rem', fontWeight: '800', color: 'var(--nextdoor-blue-text)' }}>{userProfile.name}</h2>
                    <CheckCircle2 size={14} color="var(--nextdoor-green)" style={{ fill: '#DCFCE7' }} />
                  </div>
                  
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <MapPin size={12} /> {userProfile.neighborhood}
                  </span>

                  <p style={{ fontSize: '0.78rem', color: 'var(--nextdoor-blue-text)', marginTop: '4px', lineHeight: '1.3' }}>
                    {userProfile.bio || bioInput}
                  </p>

                  <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                    <button 
                      className="btn-spurs" 
                      style={{ padding: '4px 10px', fontSize: '0.72rem', borderRadius: '4px' }}
                      onClick={() => setEditMode(true)}
                    >
                      Edit Profile
                    </button>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', alignSelf: 'center', fontWeight: '500' }}>
                      Reputation Points: <strong>{userReputation}</strong>
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Location & Radius settings controls */}
        <div className="spurs-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px', backgroundColor: 'white', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '0.88rem', fontWeight: '800', color: 'var(--nextdoor-blue-text)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Sliders size={16} /> Location & Privacy Controls
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {/* Radius selector */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--nextdoor-blue-text)', fontWeight: '600' }}>Search Proximity Radius</span>
              <select 
                value={searchRadius} 
                onChange={(e) => { setSearchRadius(parseInt(e.target.value, 10)); onAddPoints(1, 'Updated search radius'); }}
                className="spurs-select"
                style={{ padding: '4px 10px', fontSize: '0.78rem' }}
              >
                <option value="5">5 miles (Neighborhood Only)</option>
                <option value="15">15 miles (Adjacent Areas)</option>
                <option value="30">30 miles (Expand to nearby cities)</option>
              </select>
            </div>

            {/* Privacy toggle */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--nextdoor-blue-text)', fontWeight: '600' }}>Location Privacy Mode</span>
              <button
                onClick={() => { setLocationPrivacy(prev => !prev); onAddPoints(2, 'Toggled location visibility'); }}
                className="btn-spurs"
                style={{ 
                  padding: '4px 12px', 
                  fontSize: '0.78rem', 
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                {locationPrivacy ? (
                  <>
                    <EyeOff size={14} /> Hide Location
                  </>
                ) : (
                  <>
                    <Eye size={14} /> Show Neighborhood
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Notification preferences setup */}
        <div className="spurs-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px', backgroundColor: 'white', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '0.88rem', fontWeight: '800', color: 'var(--nextdoor-blue-text)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Bell size={16} /> Notification Preferences
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            {Object.keys(notifPreferences).map((key) => (
              <label 
                key={key} 
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '8px', 
                  fontSize: '0.8rem', 
                  color: 'var(--nextdoor-blue-text)',
                  cursor: 'pointer',
                  fontWeight: '600'
                }}
              >
                <input 
                  type="checkbox" 
                  checked={notifPreferences[key]} 
                  onChange={() => handleTogglePreference(key)}
                  style={{ accentColor: 'var(--nextdoor-green)' }}
                />
                <span style={{ textTransform: 'capitalize' }}>
                  {key === 'updates' ? 'Community Updates' : key}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Cabinet and Achievements */}
        <div className="spurs-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px', backgroundColor: 'white', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '0.88rem', fontWeight: '800', color: 'var(--nextdoor-blue-text)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Award size={16} /> Badges Cabinets
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {ALL_BADGES.map((badge) => {
              const Icon = badge.icon;
              let isUnlocked = false;
              if (badge.id === 'b1' && userOwnPosts.length >= 1) isUnlocked = true; // Created items
              if (badge.id === 'b2' && userReputation >= 100) isUnlocked = true;
              if (badge.id === 'b3' && userReputation >= 200) isUnlocked = true;
              if (badge.id === 'b4' && userReputation >= 150) isUnlocked = true;
              if (badge.id === 'b5' && userReputation >= 1000) isUnlocked = true;

              return (
                <div 
                  key={badge.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: isUnlocked ? 'var(--nextdoor-bg-light)' : 'transparent',
                    opacity: isUnlocked ? 1 : 0.45
                  }}
                >
                  <div style={{ color: isUnlocked ? 'var(--nextdoor-green)' : 'var(--text-secondary)' }}>
                    <Icon />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>{badge.name}</span>
                    <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>{badge.desc}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

    </div>
  );
}
