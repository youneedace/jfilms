import React, { useState, useEffect } from 'react';
import Navigation from './components/Navigation';
import Toast from './components/Toast';

// Pages
import Home from './pages/Home';
import Community from './pages/Community';
import News from './pages/News';
import GameThread from './components/GameThread';
import Events from './pages/Events';
import Messages from './pages/Messages';
import Profile from './pages/Profile';
import Admin from './pages/Admin';
import Settings from './pages/Settings';
import Notifications from './pages/Notifications';
import Marketplace from './pages/Marketplace';

// Mock Data seed fallbacks
import { 
  initialPosts, 
  initialNews, 
  initialGames, 
  initialDeals, 
  initialContributors, 
  initialMessages,
  initialMarketplaceItems
} from './mockData';

// Icons
import { Calendar, Tag, Flame, TrendingUp, Tv, Users, PlusCircle, User, FileText, UserPlus, Wifi, Battery, MapPin, Compass, Loader2 } from 'lucide-react';

export default function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [showDrawer, setShowDrawer] = useState(false);
  const [postText, setPostText] = useState('');
  const [toasts, setToasts] = useState([]);
  
  // Location and Radius preferences
  const [searchRadius, setSearchRadius] = useState(15);
  const [locationPrivacy, setLocationPrivacy] = useState(false);
  
  // Marketplace Listings State
  const [marketplaceItems, setMarketplaceItems] = useState(() => {
    const saved = localStorage.getItem('sv_marketplace');
    return saved ? JSON.parse(saved) : initialMarketplaceItems;
  });

  // Load state from local storage or seed defaults
  const [posts, setPosts] = useState(() => {
    const saved = localStorage.getItem('sv_posts');
    return saved ? JSON.parse(saved) : initialPosts;
  });

  const [news, setNews] = useState(() => {
    const saved = localStorage.getItem('sv_news');
    return saved ? JSON.parse(saved) : initialNews;
  });

  const [games, setGames] = useState(() => {
    const saved = localStorage.getItem('sv_games');
    return saved ? JSON.parse(saved) : initialGames;
  });

  const [deals, setDeals] = useState(() => {
    const saved = localStorage.getItem('sv_deals');
    return saved ? JSON.parse(saved) : initialDeals;
  });

  const [contributors, setContributors] = useState(() => {
    const saved = localStorage.getItem('sv_contributors');
    return saved ? JSON.parse(saved) : initialContributors;
  });

  const [messages, setMessages] = useState(() => {
    const saved = localStorage.getItem('sv_messages');
    return saved ? JSON.parse(saved) : initialMessages;
  });

  const [userReputation, setUserReputation] = useState(() => {
    const saved = localStorage.getItem('sv_rep');
    return saved ? parseInt(saved, 10) : 1250; // default start
  });

  const [isAdminMode, setIsAdminMode] = useState(() => {
    const saved = localStorage.getItem('sv_admin');
    return saved ? JSON.parse(saved) : false;
  });

  const [userProfile, setUserProfile] = useState(() => {
    const saved = localStorage.getItem('sv_profile');
    return saved ? JSON.parse(saved) : {
      name: "Selah Rodriguez",
      favoritePlayer: "Victor Wembanyama",
      avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&auto=format&fit=crop&q=80",
      neighborhood: "Cable-Westwood"
    };
  });

  // Sync state to local storage when changed
  useEffect(() => {
    localStorage.setItem('sv_posts', JSON.stringify(posts));
  }, [posts]);

  useEffect(() => {
    localStorage.setItem('sv_news', JSON.stringify(news));
  }, [news]);

  useEffect(() => {
    localStorage.setItem('sv_games', JSON.stringify(games));
  }, [games]);

  useEffect(() => {
    localStorage.setItem('sv_deals', JSON.stringify(deals));
  }, [deals]);

  useEffect(() => {
    localStorage.setItem('sv_contributors', JSON.stringify(contributors));
  }, [contributors]);

  useEffect(() => {
    localStorage.setItem('sv_messages', JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    localStorage.setItem('sv_marketplace', JSON.stringify(marketplaceItems));
  }, [marketplaceItems]);

  useEffect(() => {
    localStorage.setItem('sv_rep', userReputation.toString());
  }, [userReputation]);

  useEffect(() => {
    localStorage.setItem('sv_admin', JSON.stringify(isAdminMode));
  }, [isAdminMode]);

  useEffect(() => {
    localStorage.setItem('sv_profile', JSON.stringify(userProfile));
  }, [userProfile]);

  // Points/Toast adder function
  const addPoints = (amount, actionName, toastType = 'points') => {
    setUserReputation(prev => {
      const nextRep = prev + amount;
      
      setContributors(prevList => {
        const list = [...prevList];
        const userIdx = list.findIndex(c => c.name === userProfile.name);
        
        if (userIdx >= 0) {
          list[userIdx].points = nextRep;
        } else {
          list.push({
            rank: 99,
            name: userProfile.name,
            points: nextRep,
            favoritePlayer: userProfile.favoritePlayer,
            avatarGradient: userProfile.avatarGradient,
            badge: "Active Contributor"
          });
        }

        return list
          .sort((a, b) => b.points - a.points)
          .map((item, idx) => ({ ...item, rank: idx + 1 }));
      });

      return nextRep;
    });

    const newToast = {
      id: Date.now(),
      type: toastType,
      title: `+${amount} Reputation`,
      message: actionName
    };
    setToasts(prev => [...prev, newToast]);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const updatePost = (updatedPost) => {
    setPosts(prev => prev.map(p => p.id === updatedPost.id ? updatedPost : p));
  };

  const deletePost = (postId) => {
    setPosts(prev => prev.filter(p => p.id !== postId));
    addPoints(5, 'Deleted your neighborhood post', 'success');
  };

  const contactSeller = (sellerHandle, itemTitle) => {
    // Find existing chat
    const existingChat = messages.find(m => m.sender.handle === sellerHandle);
    
    if (!existingChat) {
      const cleanHandle = sellerHandle.replace('@', '');
      const newChat = {
        id: 'chat_' + Date.now(),
        isRequest: true, // message requests
        sender: {
          name: cleanHandle.charAt(0).toUpperCase() + cleanHandle.slice(1),
          handle: sellerHandle,
          avatarUrl: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=60"
        },
        lastMessage: `Hi, is the ${itemTitle} still available?`,
        time: "Just now",
        unread: false,
        conversation: [
          { sender: "You", text: `Hi, is the ${itemTitle} still available?`, time: "Just now" }
        ]
      };
      setMessages([newChat, ...messages]);
    } else {
      // Append text query to conversation
      setMessages(prev => prev.map(chat => {
        if (chat.sender.handle === sellerHandle) {
          return {
            ...chat,
            lastMessage: `Hi, is the ${itemTitle} still available?`,
            time: "Just now",
            conversation: [
              ...chat.conversation,
              { sender: "You", text: `Hi, is the ${itemTitle} still available?`, time: "Just now" }
            ]
          };
        }
        return chat;
      }));
    }
    setCurrentPage('messages');
    addPoints(5, `Contacted seller regarding ${itemTitle}`, 'success');
  };

  const unreadMessagesCount = messages.filter(m => m.unread).length;

  const renderActivePage = () => {
    switch (currentPage) {
      case 'home':
        return (
          <Home 
            posts={posts}
            setPosts={setPosts}
            news={news}
            games={games}
            deals={deals}
            contributors={contributors}
            setCurrentPage={setCurrentPage}
            onAddPoints={addPoints}
            onUpdatePost={updatePost}
            userProfile={userProfile}
            onToggleDrawer={() => setShowDrawer(true)}
            onOpenNotifications={() => setCurrentPage('notifications')}
            onOpenMessages={() => setCurrentPage('messages')}
          />
        );
      case 'community':
        return (
          <Community 
            posts={posts}
            setPosts={setPosts}
            onAddPoints={addPoints}
            onUpdatePost={updatePost}
          />
        );
      case 'news':
        return (
          <News 
            news={news}
            onAddPoints={addPoints}
          />
        );
      case 'gamethreads':
        return (
          <GameThread 
            game={games.find(g => g.status === 'UPCOMING') || games[0]}
            onAddPoints={addPoints}
            onUpdateGame={updateGame}
          />
        );
      case 'deals':
        return (
          <Marketplace 
            marketplaceItems={marketplaceItems}
            setMarketplaceItems={setMarketplaceItems}
            onContactSeller={contactSeller}
            onAddPoints={addPoints}
          />
        );
      case 'events':
        return (
          <Events 
            deals={deals}
            setDeals={setDeals}
            onAddPoints={addPoints}
          />
        );
      case 'messages':
        return (
          <Messages 
            messages={messages}
            setMessages={setMessages}
            onAddPoints={addPoints}
          />
        );
      case 'post':
        return (
          <div className="animate-fade-in" style={{ padding: '24px', background: 'var(--surface-color)', height: '100%', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: '800', fontFamily: 'var(--font-display)' }}>Create Post</h2>
              <button 
                className="btn-spurs btn-spurs-primary" 
                style={{ padding: '6px 14px' }}
                disabled={!postText.trim()}
                onClick={(e) => {
                  const newPost = {
                    id: Date.now(),
                    author: {
                      name: userProfile.name,
                      handle: "@spurs_fan_user",
                      avatarUrl: userProfile.avatarUrl,
                      favoritePlayer: "Victor Wembanyama",
                      reputation: userReputation,
                      badge: "Active Neighbor"
                    },
                    category: "General",
                    content: postText,
                    image: null,
                    poll: null,
                    likesCount: 0,
                    hasLiked: false,
                    repostsCount: 0,
                    hasReposted: false,
                    bookmarksCount: 0,
                    hasBookmarked: false,
                    tags: postText.match(/#[a-zA-Z0-9_]+/g) || [],
                    comments: [],
                    createdAt: "Just now",
                    location: userProfile.neighborhood
                  };
                  setPosts([newPost, ...posts]);
                  setPostText('');
                  setCurrentPage('home');
                  addPoints(10, 'Created a neighborhood post');
                }}
              >
                Post
              </button>
            </div>
            <textarea
              placeholder="What's happening in San Antonio? Share with your community..."
              value={postText}
              onChange={(e) => setPostText(e.target.value)}
              className="spurs-input"
              style={{
                width: '100%',
                flexGrow: 1,
                border: 'none',
                resize: 'none',
                background: 'transparent',
                outline: 'none',
                fontSize: '0.95rem',
                color: 'var(--text-primary)',
                padding: '10px 0'
              }}
            />
          </div>
        );
      case 'profile':
        return (
          <Profile 
            userReputation={userReputation}
            onAddPoints={addPoints}
            userProfile={userProfile}
            setUserProfile={setUserProfile}
            posts={posts}
            searchRadius={searchRadius}
            setSearchRadius={setSearchRadius}
            locationPrivacy={locationPrivacy}
            setLocationPrivacy={setLocationPrivacy}
          />
        );
      case 'admin':
        return (
          <Admin 
            posts={posts}
            setPosts={setPosts}
            onAddPoints={addPoints}
            deals={deals}
            setDeals={setDeals}
            marketplaceItems={marketplaceItems}
            setMarketplaceItems={setMarketplaceItems}
          />
        );
      case 'settings':
        return (
          <Settings 
            onBack={() => setCurrentPage('home')}
            onAddPoints={addPoints}
          />
        );
      case 'notifications':
        return (
          <Notifications 
            onBack={() => setCurrentPage('home')}
            onAddPoints={addPoints}
          />
        );
      default:
        return (
          <Home 
            posts={posts}
            news={news}
            games={games}
            deals={deals}
            contributors={contributors}
            setCurrentPage={setCurrentPage}
            onAddPoints={addPoints}
            onUpdatePost={updatePost}
          />
        );
    }
  };

  // Helper values for Right Sidebar
  const activeGame = games.find(g => g.status === 'UPCOMING') || games[0];
  const promoDeals = deals.filter(d => d.type !== 'event').slice(0, 2);
  const watchEvents = deals.filter(d => d.type === 'event').slice(0, 2);

  // We only display the right sidebar on Home, Community, News, and Deals/Events tabs for standard desktop flow
  const showRightSidebar = ['home', 'community', 'news', 'deals', 'events'].includes(currentPage);

  return (
    <div className="app-container">
      <div className="device-phone">
        
        {/* Mock Status Bar (matches Screen 2 & 3) */}
        <div className="status-bar">
          <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.85rem' }}>3:03</span>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', color: 'var(--text-primary)' }}>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '1.5px', height: '10px' }} aria-label="Signal Strength">
              <div style={{ width: '2.5px', height: '3px', backgroundColor: 'var(--text-primary)', borderRadius: '0.5px' }}></div>
              <div style={{ width: '2.5px', height: '5px', backgroundColor: 'var(--text-primary)', borderRadius: '0.5px' }}></div>
              <div style={{ width: '2.5px', height: '7px', backgroundColor: 'var(--text-primary)', borderRadius: '0.5px' }}></div>
              <div style={{ width: '2.5px', height: '10px', backgroundColor: 'var(--text-primary)', borderRadius: '0.5px' }}></div>
            </div>
            <Wifi size={14} strokeWidth={2.5} />
            <Battery size={16} strokeWidth={2.5} style={{ transform: 'rotate(90deg)', marginRight: '-2px' }} />
          </div>
        </div>

        {/* Scrollable Mobile Page Body */}
        <main className="center-feed" style={{ position: 'relative' }}>
          {showOnboarding ? (
            <OnboardingView 
              userProfile={userProfile}
              setUserProfile={setUserProfile}
              onStart={() => { setShowOnboarding(false); addPoints(10, 'Completed Onboarding'); }} 
            />
          ) : (
            renderActivePage()
          )}
        </main>

        {/* Bottom Tab Bar Navigation (matches Nextdoor pill indicators) */}
        {!showOnboarding && (
          <Navigation 
            currentPage={currentPage} 
            setCurrentPage={setCurrentPage} 
            unreadCount={unreadMessagesCount}
            onAddPoints={addPoints}
          />
        )}

        {/* Mock Home Indicator Line */}
        <div className="home-indicator-container">
          <div className="home-indicator" />
        </div>

        {/* Slide-out Drawer Overlay & Menu (Screen 3) */}
        {!showOnboarding && (
          <>
            <div 
              className={`drawer-overlay ${showDrawer ? 'active' : ''}`} 
              onClick={() => setShowDrawer(false)}
            />
            <div className={`drawer-content ${showDrawer ? 'active' : ''}`}>
              <div className="drawer-user-info">
                <img 
                  src={userProfile.avatarUrl} 
                  className="drawer-avatar" 
                  alt={userProfile.name} 
                />
                <span className="drawer-name">{userProfile.name}</span>
                <span className="drawer-neighborhood">{userProfile.neighborhood}</span>
              </div>
              
              <div className="drawer-divider" />
              
              <div className="drawer-menu-list">
                <button className="drawer-menu-item" onClick={() => { setShowDrawer(false); addPoints(5, 'Opening business settings'); setCurrentPage('settings'); }}>
                  <PlusCircle size={20} />
                  <span>Add business page</span>
                </button>
                <button className="drawer-menu-item" onClick={() => { setShowDrawer(false); setCurrentPage('profile'); }}>
                  <User size={20} />
                  <span>My profile</span>
                </button>
                <button className="drawer-menu-item" onClick={() => { setShowDrawer(false); setCurrentPage('news'); }}>
                  <FileText size={20} />
                  <span>Local News</span>
                </button>
                <button className="drawer-menu-item" onClick={() => { setShowDrawer(false); setCurrentPage('events'); }}>
                  <Calendar size={20} />
                  <span>Events</span>
                </button>
                <button className="drawer-menu-item" onClick={() => { setShowDrawer(false); setCurrentPage('community'); }}>
                  <Users size={20} />
                  <span>Groups</span>
                </button>
                <button className="drawer-menu-item" onClick={() => { setShowDrawer(false); addPoints(10, 'Invited neighbors (simulated)', 'achievement'); }}>
                  <UserPlus size={20} />
                  <span>Invite neighbors</span>
                </button>
              </div>

              <div className="drawer-footer">
                <button 
                  className="drawer-footer-link" 
                  onClick={() => { setShowDrawer(false); setCurrentPage('settings'); }}
                >
                  Settings
                </button>
                <button 
                  className="drawer-footer-link" 
                  onClick={() => { setShowDrawer(false); addPoints(2, 'Opened Help Center'); }}
                >
                  Help Center
                </button>
              </div>
            </div>
          </>
        )}

      </div>

      {/* Toasts Alert System */}
      <Toast toasts={toasts} removeToast={removeToast} />
    </div>
  );
}

// Onboarding View (matches Screen 1 1:1 with location permissions and setup)
function OnboardingView({ userProfile, setUserProfile, onStart }) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [detectedNeighborhood, setDetectedNeighborhood] = useState('');
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [selectedNeighborhood, setSelectedNeighborhood] = useState('Cable-Westwood');

  const neighborhoods = [
    { name: "Downtown San Antonio", lat: 29.424, lng: -98.493 },
    { name: "Alamo Heights", lat: 29.480, lng: -98.460 },
    { name: "Stone Oak", lat: 29.610, lng: -98.480 },
    { name: "Helotes", lat: 29.578, lng: -98.690 },
    { name: "Cable-Westwood", lat: 29.400, lng: -98.640 },
    { name: "New Braunfels", lat: 29.702, lng: -98.124 },
    { name: "Boerne", lat: 29.794, lng: -98.730 },
    { name: "Schertz", lat: 29.593, lng: -98.272 }
  ];

  const handleRequestLocation = () => {
    setLoading(true);
    setError('');
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      setLoading(false);
      setStep(3);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        let minDistance = Infinity;
        let matched = neighborhoods[0].name;

        neighborhoods.forEach(n => {
          const d = Math.pow(n.lat - latitude, 2) + Math.pow(n.lng - longitude, 2);
          if (d < minDistance) {
            minDistance = d;
            matched = n.name;
          }
        });

        setDetectedNeighborhood(matched);
        setSelectedNeighborhood(matched);
        setLoading(false);
        setStep(2);
      },
      (err) => {
        setError('Location access denied or unavailable. Please select your neighborhood manually.');
        setLoading(false);
        setStep(3);
      },
      { timeout: 8000 }
    );
  };

  const handleFinishOnboarding = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    setUserProfile({
      name: name.trim(),
      avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&auto=format&fit=crop&q=80",
      neighborhood: selectedNeighborhood,
      bio: bio.trim() || `Active local neighbor in ${selectedNeighborhood}, supporting San Antonio.`
    });
    onStart();
  };

  if (step === 1) {
    return (
      <div className="animate-fade-in" style={{ ...onboardingContainerStyle, padding: '24px', justifyContent: 'center', gap: '30px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
          <div className="welcome-bg-circle" style={{ width: '100px', height: '100px', borderRadius: '50%', backgroundColor: 'var(--nextdoor-bg-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {loading ? (
              <Loader2 size={40} className="animate-spin" style={{ color: 'var(--nextdoor-blue-text)' }} />
            ) : (
              <Compass size={40} className="animate-pulse" style={{ color: 'var(--nextdoor-blue-text)' }} />
            )}
          </div>
          
          <h1 style={{ fontSize: '1.6rem', fontWeight: '800', textAlign: 'center', fontFamily: 'var(--font-display)', color: 'var(--nextdoor-blue-text)', marginTop: '16px' }}>
            Find your neighborhood
          </h1>
          
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', textAlign: 'center', maxWidth: '300px', lineHeight: '1.5' }}>
            SpursVerse is a location-aware community. Enable location permissions so we can connect you with local feeds, events, and neighbors.
          </p>
        </div>

        {error && (
          <div style={{ padding: '12px', backgroundColor: '#FEE2E2', border: '1px solid #FCA5A5', borderRadius: '8px', color: '#B91C1C', fontSize: '0.8rem', textAlign: 'center', maxWidth: '300px' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%', maxWidth: '300px', marginTop: '20px' }}>
          <button 
            className="btn-spurs btn-spurs-primary" 
            style={{ width: '100%', padding: '14px 20px', fontSize: '0.92rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', backgroundColor: 'var(--nextdoor-blue-text)', borderColor: 'var(--nextdoor-blue-text)' }}
            onClick={handleRequestLocation}
            disabled={loading}
          >
            {loading ? 'Detecting...' : 'Share My Location'}
          </button>
          <button 
            className="btn-spurs btn-spurs-minimal" 
            style={{ width: '100%', padding: '12px 20px', fontSize: '0.92rem', fontWeight: '700' }}
            onClick={() => setStep(3)}
            disabled={loading}
          >
            Select Manually
          </button>
        </div>
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="animate-fade-in" style={{ ...onboardingContainerStyle, padding: '24px', justifyContent: 'center', gap: '24px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '60px', height: '60px', borderRadius: '50%', backgroundColor: '#DCFCE7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--nextdoor-green)' }}>
            <MapPin size={28} />
          </div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: '800', color: 'var(--nextdoor-blue-text)', textAlign: 'center' }}>Location Found!</h2>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>You have been matched to:</span>
          <div style={{ padding: '10px 20px', backgroundColor: 'var(--nextdoor-bg-light)', borderRadius: '20px', fontWeight: '700', color: 'var(--nextdoor-blue-text)', border: '1px solid var(--border-color)', marginTop: '6px' }}>
            {detectedNeighborhood}
          </div>
        </div>

        <form onSubmit={handleFinishOnboarding} style={{ display: 'flex', flexDirection: 'column', gap: '14px', width: '100%', maxWidth: '300px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>Display Name</label>
            <input 
              type="text" 
              placeholder="Your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="spurs-input"
              style={{ backgroundColor: 'white', border: '1px solid var(--border-color)' }}
              required
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>Bio (Optional)</label>
            <textarea 
              placeholder="Tell your neighbors a bit about yourself..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="spurs-input"
              style={{ minHeight: '80px', resize: 'none', backgroundColor: 'white', border: '1px solid var(--border-color)' }}
            />
          </div>

          <button 
            type="submit" 
            className="btn-spurs btn-spurs-primary"
            style={{ width: '100%', padding: '12px', fontSize: '0.92rem', backgroundColor: 'var(--nextdoor-green)', borderColor: 'var(--nextdoor-green)', marginTop: '8px' }}
          >
            Enter SpursVerse
          </button>
        </form>
      </div>
    );
  }

  // Step 3: Manual fallback Setup
  return (
    <div className="animate-fade-in" style={{ ...onboardingContainerStyle, padding: '24px', justifyContent: 'center', gap: '20px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
        <h2 style={{ fontSize: '1.4rem', fontWeight: '800', color: 'var(--nextdoor-blue-text)', textAlign: 'center' }}>Set Up Profile</h2>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
          Select your neighborhood and display details manually.
        </p>
      </div>

      <form onSubmit={handleFinishOnboarding} style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%', maxWidth: '300px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>Display Name</label>
          <input 
            type="text" 
            placeholder="Your full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="spurs-input"
            style={{ backgroundColor: 'white', border: '1px solid var(--border-color)' }}
            required
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>Select Neighborhood</label>
          <select 
            value={selectedNeighborhood}
            onChange={(e) => setSelectedNeighborhood(e.target.value)}
            className="spurs-select"
            style={{ width: '100%', backgroundColor: 'white', border: '1px solid var(--border-color)' }}
          >
            {neighborhoods.map(n => (
              <option key={n.name} value={n.name}>{n.name}</option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>Bio (Optional)</label>
          <textarea 
            placeholder="Tell your neighbors a bit about yourself..."
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="spurs-input"
            style={{ minHeight: '60px', resize: 'none', backgroundColor: 'white', border: '1px solid var(--border-color)' }}
          />
        </div>

        <button 
          type="submit" 
          className="btn-spurs btn-spurs-primary"
          style={{ width: '100%', padding: '12px', fontSize: '0.92rem', backgroundColor: 'var(--nextdoor-green)', borderColor: 'var(--nextdoor-green)', marginTop: '8px' }}
        >
          Enter SpursVerse
        </button>
      </form>
    </div>
  );
}

const onboardingContainerStyle = {
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
  alignItems: 'center',
  justifyContent: 'space-between',
  paddingTop: '20px',
  background: 'var(--surface-color)'
};
