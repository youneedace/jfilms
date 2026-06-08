import React, { useState, useEffect, useRef } from 'react';
import { Send, Search, MessageSquare, Check, ShieldAlert, Ban } from 'lucide-react';

export default function Messages({ messages, setMessages, onAddPoints }) {
  const [activeTab, setActiveTab] = useState('Inbox'); // 'Inbox' or 'Requests'
  const [activeChatId, setActiveChatId] = useState(null);
  const [typedMessage, setTypedMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const messageEndRef = useRef(null);

  // Filter messages based on accepted/request status
  const requestMessages = messages.filter(m => m.isRequest);
  const inboxMessages = messages.filter(m => !m.isRequest);

  // Set default chat ID when switching tabs
  useEffect(() => {
    const list = activeTab === 'Inbox' ? inboxMessages : requestMessages;
    if (list.length > 0) {
      setActiveChatId(list[0].id);
    } else {
      setActiveChatId(null);
    }
  }, [activeTab]);

  const activeChat = messages.find(m => m.id === activeChatId);

  // Scroll active chat messages to bottom
  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChat?.conversation]);

  // Mark active chat as read
  useEffect(() => {
    if (activeChatId) {
      setMessages(prev => prev.map(m => {
        if (m.id === activeChatId) {
          return { ...m, unread: false };
        }
        return m;
      }));
    }
  }, [activeChatId]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!typedMessage.trim() || !activeChatId) return;

    const userText = typedMessage;
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Append user message
    setMessages(prev => prev.map(chat => {
      if (chat.id === activeChatId) {
        return {
          ...chat,
          lastMessage: userText,
          time: timeStr,
          conversation: [
            ...chat.conversation,
            { sender: "You", text: userText, time: timeStr }
          ]
        };
      }
      return chat;
    }));

    setTypedMessage('');
    onAddPoints(2, 'Sent direct message', 'points');

    // Simulate Reply after 1.5 seconds
    setTimeout(() => {
      const responses = [
        "Sounds good. Let's arrange to meet in a public place.",
        "Perfect. I am in the Cable-Westwood neighborhood as well.",
        "Great! Let me check on that and get back to you.",
        "I can drop it off or meet you at Alamo Heights library.",
        "Excellent. Let's stay in touch here."
      ];
      const randomReply = responses[Math.floor(Math.random() * responses.length)];
      const replyTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      setMessages(prev => prev.map(chat => {
        if (chat.id === activeChatId) {
          return {
            ...chat,
            lastMessage: randomReply,
            time: replyTime,
            conversation: [
              ...chat.conversation,
              { sender: chat.sender.name, text: randomReply, time: replyTime }
            ]
          };
        }
        return chat;
      }));
      onAddPoints(2, 'Received message response', 'success');
    }, 1500);
  };

  const handleAcceptRequest = (id) => {
    setMessages(prev => prev.map(m => {
      if (m.id === id) {
        return { ...m, isRequest: false };
      }
      return m;
    }));
    setActiveTab('Inbox');
    onAddPoints(5, 'Accepted message connection request', 'success');
  };

  const handleBlockUser = (handle) => {
    setMessages(prev => prev.filter(m => m.sender.handle !== handle));
    setActiveChatId(null);
    onAddPoints(5, `Blocked communications with ${handle}`, 'success');
  };

  const listToRender = activeTab === 'Inbox' ? inboxMessages : requestMessages;

  const filteredChats = listToRender.filter(chat => 
    chat.sender.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    chat.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: 'calc(100vh - 142px)', backgroundColor: 'var(--surface-color)', paddingBottom: '90px' }} className="animate-fade-in">
      
      {/* Search Messages */}
      <div style={{ position: 'relative', padding: '12px 16px', borderBottom: '1px solid var(--border-color)', display: 'flex', gap: '10px', alignItems: 'center' }}>
        <div style={{ position: 'relative', flexGrow: 1 }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input
            type="text"
            placeholder="Search messages..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="spurs-input"
            style={{ paddingLeft: '36px', height: '36px', borderRadius: '18px', backgroundColor: 'var(--nextdoor-bg-light)', fontSize: '0.82rem' }}
          />
        </div>
      </div>

      {/* Tabs list (Inbox vs Requests) */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--surface-color)' }}>
        {['Inbox', 'Requests'].map((tab) => {
          const count = tab === 'Inbox' ? inboxMessages.length : requestMessages.length;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                flex: 1,
                padding: '12px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.82rem',
                fontWeight: '700',
                color: activeTab === tab ? 'var(--nextdoor-blue-text)' : 'var(--text-secondary)',
                borderBottom: activeTab === tab ? '2px solid var(--nextdoor-blue-text)' : '2px solid transparent'
              }}
            >
              {tab} {count > 0 && `(${count})`}
            </button>
          );
        })}
      </div>

      {/* Pane Layout */}
      <div style={{ display: 'flex', flexGrow: 1, overflow: 'hidden' }}>
        
        {/* Left Side List */}
        <div style={{ width: '120px', borderRight: '1px solid var(--border-color)', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
          {filteredChats.map((chat) => {
            const isActive = chat.id === activeChatId;
            return (
              <div
                key={chat.id}
                onClick={() => setActiveChatId(chat.id)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  padding: '12px 6px',
                  cursor: 'pointer',
                  borderBottom: '1px solid var(--border-color)',
                  backgroundColor: isActive ? 'var(--nextdoor-bg-light)' : 'transparent',
                  textAlign: 'center',
                  gap: '4px',
                  position: 'relative'
                }}
              >
                <img 
                  src={chat.sender.avatarUrl} 
                  alt={chat.sender.name} 
                  style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover' }} 
                />
                <span style={{ fontSize: '0.7rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)', width: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {chat.sender.name.split(' ')[0]}
                </span>
                
                {chat.unread && (
                  <span style={{ position: 'absolute', top: '8px', right: '8px', width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--nextdoor-green)' }} />
                )}
              </div>
            );
          })}
          {filteredChats.length === 0 && (
            <div style={{ padding: '20px 10px', textAnchor: 'center', color: 'var(--text-secondary)', fontSize: '0.72rem', textAlign: 'center' }}>
              Empty
            </div>
          )}
        </div>

        {/* Right Side Chat Window */}
        <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', backgroundColor: 'var(--nextdoor-bg-light)', overflow: 'hidden' }}>
          {activeChat ? (
            <>
              {/* Request Banner if isRequest */}
              {activeChat.isRequest && (
                <div style={{ padding: '12px 16px', backgroundColor: '#FEF3C7', borderBottom: '1px solid #FDE68A', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <span style={{ fontSize: '0.8rem', color: '#92400E', fontWeight: '600' }}>
                    Connection request from {activeChat.sender.name} ({activeChat.sender.handle})
                  </span>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button 
                      onClick={() => handleAcceptRequest(activeChat.id)}
                      className="btn-spurs btn-spurs-primary"
                      style={{ padding: '4px 10px', fontSize: '0.72rem', backgroundColor: 'var(--nextdoor-green)', borderColor: 'var(--nextdoor-green)' }}
                    >
                      Accept
                    </button>
                    <button 
                      onClick={() => handleBlockUser(activeChat.sender.handle)}
                      className="btn-spurs"
                      style={{ padding: '4px 10px', fontSize: '0.72rem', color: '#EF4444' }}
                    >
                      <Ban size={12} /> Block
                    </button>
                  </div>
                </div>
              )}

              {/* Chat Header info */}
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-color)', backgroundColor: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <img src={activeChat.sender.avatarUrl} style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }} alt={activeChat.sender.name} />
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--nextdoor-blue-text)' }}>{activeChat.sender.name}</span>
                    <span style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>{activeChat.sender.handle}</span>
                  </div>
                </div>
                {!activeChat.isRequest && (
                  <button 
                    onClick={() => handleBlockUser(activeChat.sender.handle)}
                    style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                    title="Block User"
                    aria-label="Block User"
                  >
                    <Ban size={16} />
                  </button>
                )}
              </div>

              {/* Chat Messages Logs */}
              <div style={{ flexGrow: 1, padding: '16px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {activeChat.conversation.map((msg, idx) => {
                  const isOwn = msg.sender === 'You';
                  return (
                    <div 
                      key={idx} 
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2px',
                        maxWidth: '80%',
                        alignSelf: isOwn ? 'flex-end' : 'flex-start'
                      }}
                    >
                      <div 
                        style={{
                          padding: '8px 12px',
                          borderRadius: isOwn ? '12px 12px 0 12px' : '12px 12px 12px 0',
                          backgroundColor: isOwn ? 'var(--nextdoor-green)' : 'white',
                          color: isOwn ? 'white' : 'var(--nextdoor-blue-text)',
                          border: isOwn ? 'none' : '1px solid var(--border-color)'
                        }}
                      >
                        <p style={{ fontSize: '0.82rem', lineHeight: '1.45', fontWeight: '500' }}>{msg.text}</p>
                      </div>
                      <span style={{ fontSize: '0.62rem', color: 'var(--text-secondary)', alignSelf: isOwn ? 'flex-end' : 'flex-start', padding: '0 2px' }}>
                        {msg.time}
                      </span>
                    </div>
                  );
                })}
                <div ref={messageEndRef} />
              </div>

              {/* Send message text box */}
              {!activeChat.isRequest && (
                <form onSubmit={handleSendMessage} style={{ padding: '10px 12px', borderTop: '1px solid var(--border-color)', display: 'flex', gap: '8px', backgroundColor: 'white' }}>
                  <input 
                    type="text" 
                    placeholder="Write a message..." 
                    value={typedMessage}
                    onChange={(e) => setTypedMessage(e.target.value)}
                    className="spurs-input"
                    style={{ padding: '8px 12px', fontSize: '0.82rem', height: '36px' }}
                  />
                  <button 
                    type="submit" 
                    className="btn-spurs btn-spurs-primary" 
                    style={{ width: '36px', height: '36px', padding: '0', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--nextdoor-green)', borderColor: 'var(--nextdoor-green)' }}
                    aria-label="Send message"
                  >
                    <Send size={14} color="white" />
                  </button>
                </form>
              )}
            </>
          ) : (
            <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '10px', color: 'var(--text-secondary)', textAlign: 'center' }}>
              <MessageSquare size={36} />
              <h4 style={{ fontSize: '0.92rem', color: 'var(--nextdoor-blue-text)', fontWeight: 'bold' }}>Select a chat</h4>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', padding: '0 20px' }}>
                Connect with local neighbors and marketplace listings.
              </p>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
