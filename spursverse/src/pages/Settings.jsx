import React from 'react';
import { ChevronLeft, ChevronRight, User, Lock, Bell, FileText, Moon, PlusCircle } from 'lucide-react';

export default function Settings({ onBack, onAddPoints }) {
  const settingsItems = [
    { id: 'account', label: 'Account settings', icon: User },
    { id: 'privacy', label: 'Privacy settings', icon: Lock },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'feed', label: 'Feed preferences', icon: FileText },
    { id: 'appearance', label: 'Appearance', subLabel: ' · Light mode', icon: Moon },
    { id: 'business', label: 'Add business page', icon: PlusCircle },
  ];

  const handleItemClick = (label) => {
    onAddPoints(2, `Opened settings for ${label}`, 'success');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%', backgroundColor: 'var(--surface-color)' }} className="animate-fade-in">
      
      {/* Settings Top Header Bar */}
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
          Settings
        </h2>
      </div>

      {/* Settings List */}
      <div className="settings-list-container">
        {settingsItems.map((item) => {
          const Icon = item.icon;
          return (
            <div 
              key={item.id} 
              className="settings-item-row"
              onClick={() => handleItemClick(item.label)}
            >
              <div className="settings-item-left">
                <Icon className="settings-item-icon" size={20} />
                <span className="settings-item-label">
                  {item.label}
                  {item.subLabel && (
                    <span className="settings-item-subtitle">{item.subLabel}</span>
                  )}
                </span>
              </div>
              <ChevronRight className="settings-item-arrow" size={18} />
            </div>
          );
        })}
      </div>

      {/* Empty visual spacing */}
      <div style={{ height: '36px', backgroundColor: 'var(--surface-color)' }} />

      {/* Settings Footer Text Links */}
      <div className="settings-text-links">
        <button className="settings-text-link" onClick={() => handleItemClick('Help Center')}>Help center</button>
        <button className="settings-text-link" onClick={() => handleItemClick('Privacy Policy')}>Privacy policy</button>
        <button className="settings-text-link" onClick={() => handleItemClick('Member Agreement')}>Member agreement</button>
        <button className="settings-text-link" onClick={() => handleItemClick('Share this app')}>Share this app</button>
        <button className="settings-text-link" onClick={() => handleItemClick('Do Not Sell or Share Personal Data')}>Do Not Sell or Share My Personal Data</button>
        <button 
          className="settings-text-link" 
          style={{ color: 'var(--nextdoor-blue-text)', fontWeight: '700' }}
          onClick={() => {
            onAddPoints(10, 'Logged out (simulated)');
            onBack();
          }}
        >
          Log out
        </button>
      </div>

      {/* Version footer details */}
      <div className="settings-version-footer">
        Version 6.196.4 (645271)
      </div>

    </div>
  );
}
