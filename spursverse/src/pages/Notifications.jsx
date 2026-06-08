import React, { useState } from 'react';
import { ChevronLeft, ShoppingBag } from 'lucide-react';

export default function Notifications({ onBack, onAddPoints }) {
  const [activeFilter, setActiveFilter] = useState('All');

  const notificationsData = [
    {
      id: 1,
      section: 'Today',
      sender: 'Jonathon Moore',
      message: 'Jonathon Moore: They got him!',
      time: '3h',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=60',
      avatarType: 'image',
      thumbnail: 'https://images.unsplash.com/photo-1506015391300-4802dc74de2e?w=100&auto=format&fit=crop&q=60',
      filterType: 'Alerts'
    },
    {
      id: 2,
      section: 'Today',
      sender: 'Frank Anguiano',
      message: 'Frank Anguiano joined your neighborhood.',
      time: '12h',
      avatar: 'F',
      avatarType: 'letter',
      avatarBg: '#3B82F6',
      filterType: 'Neighborhood'
    },
    {
      id: 3,
      section: 'Last 7 days',
      sender: 'Marketplace',
      message: 'Discount your listing to boost: Gucci bag',
      time: '22h',
      avatar: 'marketplace',
      avatarType: 'icon',
      thumbnail: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=100&auto=format&fit=crop&q=60',
      filterType: 'My activity'
    },
    {
      id: 4,
      section: 'Last 7 days',
      sender: 'Marketplace',
      message: 'Discount your listing to boost: MacBook Neo',
      time: '22h',
      avatar: 'marketplace',
      avatarType: 'icon',
      thumbnail: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=100&auto=format&fit=crop&q=60',
      filterType: 'My activity'
    },
    {
      id: 5,
      section: 'Last 7 days',
      sender: 'Adrian Reyes',
      message: 'Adrian Reyes: Free to a family that will care for the...',
      time: '23h',
      avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100&auto=format&fit=crop&q=60',
      avatarType: 'image',
      thumbnail: 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=100&auto=format&fit=crop&q=60',
      filterType: 'Neighborhood'
    },
    {
      id: 6,
      section: 'Last 7 days',
      sender: 'Justin Taylor',
      message: 'Justin Taylor: SAPD right now on Marbach duty.... Edi...',
      time: '1d',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=60',
      avatarType: 'image',
      thumbnail: 'https://images.unsplash.com/photo-1598970434795-0c54fe7c0648?w=100&auto=format&fit=crop&q=60',
      filterType: 'Alerts'
    },
    {
      id: 7,
      section: 'Last 7 days',
      sender: 'Jenn Mendiola',
      message: 'Jenn Mendiola: Does anyone know this lady? I need to get...',
      time: '1d',
      avatar: 'J',
      avatarType: 'letter',
      avatarBg: '#EC4899',
      thumbnail: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&auto=format&fit=crop&q=60',
      filterType: 'Neighborhood'
    },
    {
      id: 8,
      section: 'Last 7 days',
      sender: 'Evelyn Trevino',
      message: 'Evelyn Trevino: I got TWO BABY KITTENS 20$ REHOMI...',
      time: '1d',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=60',
      avatarType: 'image',
      thumbnail: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=100&auto=format&fit=crop&q=60',
      filterType: 'Neighborhood'
    },
    {
      id: 9,
      section: 'Last 7 days',
      sender: 'Angel Nieves',
      message: 'Angel Nieves joined less than a mile from you.',
      time: '2d',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=60',
      avatarType: 'image',
      filterType: 'Neighborhood'
    }
  ];

  const filteredNotifications = notificationsData.filter(n => {
    if (activeFilter === 'All') return true;
    return n.filterType === activeFilter;
  });

  const handleNotificationClick = (item) => {
    onAddPoints(2, `Read notification from ${item.sender}`, 'success');
  };

  // Group filtered notifications by section
  const sections = ['Today', 'Last 7 days'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%', backgroundColor: 'var(--surface-color)', paddingBottom: '80px' }} className="animate-fade-in">
      
      {/* Top Header */}
      <div style={{ display: 'flex', alignItems: 'center', padding: '16px 20px', borderBottom: '1px solid var(--border-color)', position: 'relative' }}>
        <button 
          onClick={onBack}
          className="settings-header-circle-btn"
          aria-label="Go back"
        >
          <ChevronLeft size={20} />
        </button>
        <h2 style={{ 
          fontSize: '1.15rem', 
          fontWeight: '700', 
          color: 'var(--nextdoor-blue-text)', 
          margin: '0 auto', 
          position: 'absolute', 
          left: '50%', 
          transform: 'translateX(-50%)' 
        }}>
          Notifications
        </h2>
      </div>

      {/* Filter Tabs Row */}
      <div className="notifications-tabs-container">
        {['All', 'Neighborhood', 'My activity', 'Alerts'].map((tab) => (
          <button
            key={tab}
            className={`notifications-tab-pill ${activeFilter === tab ? 'active' : ''}`}
            onClick={() => setActiveFilter(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Notifications List */}
      <div style={{ flexGrow: 1 }}>
        {sections.map((sec) => {
          const itemsInSection = filteredNotifications.filter(n => n.section === sec);
          if (itemsInSection.length === 0) return null;

          return (
            <div key={sec}>
              <div className="notifications-section-header">{sec}</div>
              {itemsInSection.map((item) => (
                <div 
                  key={item.id} 
                  className="notification-row-item"
                  onClick={() => handleNotificationClick(item)}
                >
                  <div className="notification-avatar-container">
                    {item.avatarType === 'image' && (
                      <img src={item.avatar} className="notification-avatar-img" alt={item.sender} />
                    )}
                    {item.avatarType === 'letter' && (
                      <div className="notification-avatar-circle-icon" style={{ backgroundColor: item.avatarBg, color: 'white', fontWeight: 'bold' }}>
                        {item.avatar}
                      </div>
                    )}
                    {item.avatarType === 'icon' && (
                      <div className="notification-avatar-circle-icon" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--nextdoor-green)' }}>
                        {item.avatar === 'marketplace' ? <ShoppingBag size={18} /> : null}
                      </div>
                    )}
                  </div>

                  <div className="notification-content-area">
                    <span className="notification-text-msg">{item.message}</span>
                    <span className="notification-time-tag">{item.time}</span>
                  </div>

                  {item.thumbnail && (
                    <div className="notification-thumbnail-container">
                      <img src={item.thumbnail} className="notification-thumbnail-img" alt="Thumbnail" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          );
        })}

        {filteredNotifications.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-secondary)' }}>
            No notifications in this category.
          </div>
        )}
      </div>

    </div>
  );
}
