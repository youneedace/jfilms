import React, { useState } from 'react';
import { ShieldAlert, BarChart3, AlertOctagon, Store, Trash2, CheckCircle2, X, Users, Ban } from 'lucide-react';

export default function Admin({ 
  posts, 
  setPosts, 
  onAddPoints, 
  marketplaceItems,
  setMarketplaceItems
}) {
  const [activeTab, setActiveTab] = useState('moderation');
  
  // Pending reported posts queue
  const [reportedPosts, setReportedPosts] = useState([
    { id: 1, postId: 4, reason: "Spam / Ad", reporter: "@anti_spam_bot", contentSnippet: "Found keys near Helotes park. Please check." },
    { id: 2, postId: 99, reason: "Offensive language", reporter: "@polite_neighbor", contentSnippet: "The parking near Alamo Plaza is complete garbage!" }
  ]);

  // Pending reported marketplace items queue
  const [reportedMarketplace, setReportedMarketplace] = useState([
    { id: 'rm1', itemId: 'm2', title: "Vintage 1999 Championship T-Shirt", reason: "Potential Counterfeit", reporter: "@collector_sa" }
  ]);

  // Blocked/suspended users list
  const [blockedUsers, setBlockedUsers] = useState([
    { handle: "@spammer_guy", reason: "Spam advertising", date: "June 1, 2026" },
    { handle: "@troll_neighbor", reason: "Harassment", date: "May 28, 2026" }
  ]);

  const handleDismissPostFlag = (id) => {
    setReportedPosts(prev => prev.filter(r => r.id !== id));
    onAddPoints(10, 'Dismissed post flag in moderation queue', 'success');
  };

  const handleDeleteReportedPost = (reportId, postId) => {
    setReportedPosts(prev => prev.filter(r => r.id !== reportId));
    setPosts(prev => prev.filter(p => p.id !== postId));
    onAddPoints(15, 'Deleted reported post', 'success');
  };

  const handleDismissMarketplaceFlag = (id) => {
    setReportedMarketplace(prev => prev.filter(r => r.id !== id));
    onAddPoints(10, 'Dismissed marketplace flag in moderation queue', 'success');
  };

  const handleDeleteReportedItem = (reportId, itemId) => {
    setReportedMarketplace(prev => prev.filter(r => r.id !== reportId));
    setMarketplaceItems(prev => prev.filter(item => item.id !== itemId));
    onAddPoints(15, 'Deleted flagged marketplace listing', 'success');
  };

  const handleUnblockUser = (handle) => {
    setBlockedUsers(prev => prev.filter(u => u.handle !== handle));
    onAddPoints(10, `Unblocked user ${handle}`, 'success');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', backgroundColor: 'var(--bg-color)', paddingBottom: '90px' }} className="animate-fade-in">
      
      {/* Header */}
      <div className="section-header" style={{ padding: '16px 20px' }}>
        <h2 className="section-title" style={{ fontSize: '1.25rem', color: 'var(--nextdoor-blue-text)' }}>Community Moderation</h2>
      </div>

      <div style={{ padding: '16px' }}>
        
        {/* Navigation Tabs */}
        <div style={{ display: 'flex', gap: '8px', padding: '6px', backgroundColor: 'white', borderRadius: '12px', border: '1px solid var(--border-color)', marginBottom: '16px' }}>
          <button 
            onClick={() => setActiveTab('moderation')}
            style={{
              flex: 1,
              padding: '10px 6px',
              border: 'none',
              background: activeTab === 'moderation' ? 'var(--nextdoor-blue-text)' : 'transparent',
              color: activeTab === 'moderation' ? 'white' : 'var(--text-secondary)',
              borderRadius: '8px',
              fontSize: '0.78rem',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px'
            }}
          >
            <AlertOctagon size={14} /> Feeds ({reportedPosts.length})
          </button>
          <button 
            onClick={() => setActiveTab('marketplace')}
            style={{
              flex: 1,
              padding: '10px 6px',
              border: 'none',
              background: activeTab === 'marketplace' ? 'var(--nextdoor-blue-text)' : 'transparent',
              color: activeTab === 'marketplace' ? 'white' : 'var(--text-secondary)',
              borderRadius: '8px',
              fontSize: '0.78rem',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px'
            }}
          >
            <Store size={14} /> Marketplace ({reportedMarketplace.length})
          </button>
          <button 
            onClick={() => setActiveTab('blocked')}
            style={{
              flex: 1,
              padding: '10px 6px',
              border: 'none',
              background: activeTab === 'blocked' ? 'var(--nextdoor-blue-text)' : 'transparent',
              color: activeTab === 'blocked' ? 'white' : 'var(--text-secondary)',
              borderRadius: '8px',
              fontSize: '0.78rem',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px'
            }}
          >
            <Ban size={14} /> Blocked ({blockedUsers.length})
          </button>
        </div>

        {/* Tab contents */}
        <div>
          {/* 1. Feeds Queue */}
          {activeTab === 'moderation' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {reportedPosts.map(rep => (
                <div key={rep.id} className="spurs-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px', backgroundColor: 'white', marginBottom: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: '700', color: '#EF4444' }}>Reason: {rep.reason}</span>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Reported by {rep.reporter}</span>
                  </div>
                  <div style={{ padding: '8px 12px', backgroundColor: 'var(--nextdoor-bg-light)', borderRadius: '8px' }}>
                    <p style={{ fontSize: '0.8rem', fontStyle: 'italic', color: 'var(--nextdoor-blue-text)' }}>"{rep.contentSnippet}"</p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button 
                      onClick={() => handleDismissPostFlag(rep.id)}
                      className="btn-spurs"
                      style={{ padding: '4px 10px', fontSize: '0.72rem', borderRadius: '4px' }}
                    >
                      Dismiss Flag
                    </button>
                    <button 
                      onClick={() => handleDeleteReportedPost(rep.id, rep.postId)}
                      className="btn-spurs btn-spurs-primary"
                      style={{ padding: '4px 10px', fontSize: '0.72rem', borderRadius: '4px', backgroundColor: '#EF4444', borderColor: '#EF4444' }}
                    >
                      Delete Post
                    </button>
                  </div>
                </div>
              ))}
              {reportedPosts.length === 0 && (
                <div className="spurs-card" style={{ textAlign: 'center', padding: '40px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', backgroundColor: 'white' }}>
                  <CheckCircle2 size={32} color="var(--nextdoor-green)" />
                  <h4 style={{ fontSize: '0.92rem', color: 'var(--nextdoor-blue-text)', fontWeight: 'bold' }}>All Clear</h4>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>No reported neighborhood discussion posts are pending.</p>
                </div>
              )}
            </div>
          )}

          {/* 2. Marketplace Queue */}
          {activeTab === 'marketplace' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {reportedMarketplace.map(rep => (
                <div key={rep.id} className="spurs-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px', backgroundColor: 'white', marginBottom: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: '700', color: '#EF4444' }}>Reason: {rep.reason}</span>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Reported by {rep.reporter}</span>
                  </div>
                  <div style={{ padding: '8px 12px', backgroundColor: 'var(--nextdoor-bg-light)', borderRadius: '8px' }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>{rep.title}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button 
                      onClick={() => handleDismissMarketplaceFlag(rep.id)}
                      className="btn-spurs"
                      style={{ padding: '4px 10px', fontSize: '0.72rem', borderRadius: '4px' }}
                    >
                      Dismiss Flag
                    </button>
                    <button 
                      onClick={() => handleDeleteReportedItem(rep.id, rep.itemId)}
                      className="btn-spurs btn-spurs-primary"
                      style={{ padding: '4px 10px', fontSize: '0.72rem', borderRadius: '4px', backgroundColor: '#EF4444', borderColor: '#EF4444' }}
                    >
                      Delete Listing
                    </button>
                  </div>
                </div>
              ))}
              {reportedMarketplace.length === 0 && (
                <div className="spurs-card" style={{ textAlign: 'center', padding: '40px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', backgroundColor: 'white' }}>
                  <CheckCircle2 size={32} color="var(--nextdoor-green)" />
                  <h4 style={{ fontSize: '0.92rem', color: 'var(--nextdoor-blue-text)', fontWeight: 'bold' }}>All Clear</h4>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>No flagged marketplace listings are pending moderation.</p>
                </div>
              )}
            </div>
          )}

          {/* 3. Blocked Directory */}
          {activeTab === 'blocked' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {blockedUsers.map(user => (
                <div key={user.handle} className="spurs-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', backgroundColor: 'white', marginBottom: 0 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ fontSize: '0.88rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>{user.handle}</span>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Blocked on {user.date} for: {user.reason}</span>
                  </div>
                  <button 
                    onClick={() => handleUnblockUser(user.handle)}
                    className="btn-spurs"
                    style={{ padding: '4px 10px', fontSize: '0.72rem', borderRadius: '4px' }}
                  >
                    Unblock
                  </button>
                </div>
              ))}
              {blockedUsers.length === 0 && (
                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                  No users are blocked.
                </div>
              )}
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
