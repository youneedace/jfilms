import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Crown, Check, Zap, Shield, Download, Copy, MessageCircle, Send, Image as ImageIcon, X as CloseIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { io } from 'socket.io-client';

const socket = io(window.location.origin, {
  transports: ['polling'],
  reconnectionAttempts: 3
});

const PLANS = [
  { key: '30d',  days: '30 Days',  price: '$10', perDay: '$0.33/day', popular: false },
  { key: '90d',  days: '90 Days',  price: '$20', perDay: '$0.22/day', popular: true  },
  { key: '180d', days: '180 Days', price: '$40', perDay: '$0.22/day', popular: false },
  { key: '2yr',  days: '2 Years',  price: '$60', perDay: '$0.08/day', popular: false },
];

const PERKS = [
  { icon: Crown,    text: 'Access ALL movies & TV shows regardless of age' },
  { icon: Zap,      text: 'Skip the queue — never wait for a free server slot' },
  { icon: Shield,   text: 'Full 1080p HD quality on all content' },
  { icon: Download, text: 'Download videos for offline viewing' },
];

function VIPPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [copied, setCopied] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [chatId, setChatId] = useState(null);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const openChat = async () => {
    if (!user) {
      alert('Please sign in to use live support chat');
      return navigate('/login');
    }
    setShowContact(true);
    const token = localStorage.getItem('jflix_token');
    const res = await fetch('/api/support/chat/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
    });
    const data = await res.json();
    if (data.success) {
      setChatId(data.chatId);
      socket.emit('join-chat', data.chatId);
      loadChatHistory(data.chatId);
    }
  };

  const loadChatHistory = async (cid) => {
    const token = localStorage.getItem('jflix_token');
    const res = await fetch(`/api/support/chat/${cid}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();
    if (data.success) {
      setMessages(data.messages);
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }
  };

  const sendMessage = async () => {
    if (!message.trim() || !chatId) return;
    setSending(true);
    try {
      const token = localStorage.getItem('jflix_token');
      const res = await fetch(`/api/support/chat/${chatId}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message })
      });
      const data = await res.json();
      if (data.success) {
        setMessages(prev => [...prev, data.message]);
        setMessage('');
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
      }
    } catch (e) {
      console.error('Failed to send message');
    }
    setSending(false);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const token = localStorage.getItem('jflix_token');
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const data = await res.json();
      if (data.success) {
        await fetch(`/api/support/chat/${chatId}/message`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ imageUrl: data.imageUrl })
        });
      }
    } catch (e) {
      console.error('Failed to upload image');
    }
    setUploading(false);
  };

  useEffect(() => {
    let interval;
    socket.on('new-message', (msg) => {
      if (chatId && msg.chat_id === chatId) {
        setMessages(prev => [...prev, msg]);
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
      }
    });
    
    // Polling fallback for when WebSocket doesn't work
    if (chatId) {
      interval = setInterval(() => {
        loadChatHistory(chatId);
      }, 3000);
    }
    
    return () => {
      socket.off('new-message');
      if (interval) clearInterval(interval);
      if (chatId) socket.emit('leave-chat', chatId);
    };
  }, [chatId]);

  return (
    <div className="min-h-screen bg-[#0a0a0a] py-16 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-14">
          <div className="inline-flex items-center space-x-2 bg-yellow-400/10 border border-yellow-400/30 text-yellow-400 px-4 py-1.5 rounded-full text-sm font-semibold mb-4">
            <Crown size={14} /> <span>JFilms VIP</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">Unlock Everything</h1>
          <p className="text-gray-400 text-lg max-w-xl mx-auto">
            Support JFilms and get unlimited access to all content, highest quality, and no restrictions.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-14">
          {PERKS.map(({ icon: Icon, text }) => (
            <div key={text} className="bg-[#121212] border border-white/5 rounded-xl p-4 text-center">
              <Icon className="text-yellow-400 mx-auto mb-2" size={22} />
              <p className="text-gray-300 text-xs leading-relaxed">{text}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {PLANS.map(plan => (
            <div key={plan.key}
              className={`relative bg-[#121212] border rounded-xl p-6 flex flex-col transition hover:border-white/30 ${plan.popular ? 'border-yellow-400' : 'border-white/5'}`}>
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-yellow-400 text-black text-xs font-bold px-3 py-0.5 rounded-full">
                  BEST VALUE
                </div>
              )}
              <div className="mb-4">
                <p className="text-gray-400 text-sm font-medium mb-1">{plan.days}</p>
                <p className="text-white text-4xl font-bold">{plan.price}</p>
                <p className="text-gray-500 text-xs mt-1">{plan.perDay}</p>
              </div>
              <ul className="space-y-2 mb-6 flex-1">
                {['All content unlocked', '1080p HD', 'No ads', 'Priority servers'].map(f => (
                  <li key={f} className="flex items-center gap-2 text-gray-300 text-xs">
                    <Check size={12} className="text-yellow-400 flex-shrink-0" />{f}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => setSelectedPlan(plan)}
                disabled={!user}
                className={`w-full py-2.5 rounded-lg font-bold text-sm transition disabled:opacity-50 ${plan.popular ? 'bg-yellow-400 text-black hover:bg-yellow-300' : 'bg-white/5 text-white hover:bg-white/10'}`}>
                {!user ? 'Sign In to Buy' : 'Buy Now'}
              </button>
            </div>
          ))}
        </div>

        {/* Payment Modal */}
        {selectedPlan && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setSelectedPlan(null)}>
            <div className="bg-[#121212] border border-white/10 rounded-2xl p-8 max-w-md w-full shadow-2xl" onClick={e => e.stopPropagation()}>
              <h2 className="text-2xl font-bold text-white mb-2">Purchase {selectedPlan.days}</h2>
              <p className="text-gray-400 mb-6">Pay with CashApp</p>
              
              <div className="space-y-4">
                {/* CashApp */}
                <div className="bg-white/5 rounded-lg p-4 border border-white/5">
                  <p className="text-sm text-gray-400 mb-2">Send {selectedPlan.price} to:</p>
                  <div className="bg-black/40 rounded p-3 border border-white/5">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <img src="https://download.logo.wine/logo/Cash_App/Cash_App-Logo.wine.png" alt="CashApp" className="w-6 h-6" />
                        <p className="text-xs text-gray-500">CashApp (JFilms Entertainment)</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <code className="text-sm text-white font-mono">$ashleycarter210</code>
                      <button onClick={() => handleCopy('$ashleycarter210')} className="text-white hover:text-gray-300">
                        {copied ? <Check size={16} /> : <Copy size={16} />}
                      </button>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-gray-500 text-center">
                  After payment, send a screenshot to <span className="text-white">support</span> with your account email. VIP can be added instantly.
                </p>

                <div className="border-t border-white/10 pt-4">
                  <p className="text-sm text-white font-semibold text-center mb-2">Don't have CashApp?</p>
                  <p className="text-xs text-gray-400 text-center mb-3">Contact support for alternative payment methods</p>
                  <button
                    onClick={() => { setSelectedPlan(null); openChat(); }}
                    className="w-full bg-white text-black font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition hover:bg-gray-100">
                    <MessageCircle size={16} /> Contact Support
                  </button>
                </div>
              </div>

              <button onClick={() => setSelectedPlan(null)} className="mt-4 w-full text-gray-400 hover:text-white text-sm">
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Live Chat Modal */}
        {showContact && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowContact(false)}>
            <div className="bg-[#0a0a0a] border border-white/10 rounded-3xl w-full max-w-2xl h-[600px] flex flex-col shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
              <div className="p-4 border-b border-white/5 flex items-center justify-between bg-[#111]">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <MessageCircle size={20} className="text-white" />
                  Live Support Chat
                </h2>
                <button onClick={() => setShowContact(false)} className="text-gray-400 hover:text-white">
                  <CloseIcon size={20} />
                </button>
              </div>
              
              {!chatId ? (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                  <div className="w-20 h-20 bg-white/5 rounded-3xl flex items-center justify-center mb-6">
                    <MessageCircle size={40} className="text-white" />
                  </div>
                  <h3 className="text-2xl font-black text-white uppercase tracking-tighter mb-2">How can we help?</h3>
                  <p className="text-gray-400 mb-8 max-w-xs font-medium">Start a live chat with our support team to get help with any issues.</p>
                  <button
                    onClick={openChat}
                    className="bg-white hover:bg-gray-100 text-black px-10 py-4 rounded-full font-black uppercase tracking-tighter shadow-lg shadow-white/20 transition-all scale-100 hover:scale-105"
                  >
                    Start Chat
                  </button>
                </div>
              ) : (
                <>
                  {/* Chat Messages */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-black">
                    {messages.map((msg, i) => (
                      <div key={i} className={`flex ${msg.sender_type === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[70%] rounded-2xl p-3 ${
                          msg.sender_type === 'user' 
                            ? 'bg-white text-black shadow-lg shadow-white/5' 
                            : 'bg-[#121212] text-white border border-white/5'
                        }`}>
                          {msg.message && <p className="text-sm font-medium">{msg.message}</p>}
                          {msg.image_url && (
                            <img src={msg.image_url} alt="Uploaded" className="mt-2 rounded-lg max-w-full" />
                          )}
                          <p className={`text-[10px] font-bold mt-1 opacity-40 ${msg.sender_type === 'user' ? 'text-right' : 'text-left'}`}>
                            {new Date(msg.timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                  
                  {/* Chat Input */}
                  <div className="p-4 border-t border-white/5 bg-[#111]">
                    <div className="flex gap-2">
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleImageUpload}
                        accept="image/*"
                        className="hidden"
                      />
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                        className="p-3 bg-white/5 hover:bg-white/10 text-white rounded-lg transition disabled:opacity-50"
                      >
                        <ImageIcon size={20} />
                      </button>
                      <input
                        type="text"
                        value={message}
                        onChange={e => setMessage(e.target.value)}
                        onKeyPress={e => e.key === 'Enter' && sendMessage()}
                        placeholder="Type your message..."
                        className="flex-1 bg-white/5 border border-white/10 text-white rounded-lg px-4 py-3 focus:outline-none focus:border-white/40 transition-all"
                        disabled={sending || uploading}
                      />
                      <button
                        onClick={sendMessage}
                        disabled={sending || uploading || !message.trim()}
                        className="p-3 bg-white hover:bg-gray-100 text-black rounded-lg transition disabled:opacity-50"
                      >
                        <Send size={20} />
                      </button>
                    </div>
                    {uploading && <p className="text-xs text-white mt-2 text-center animate-pulse">Uploading Image...</p>}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        <p className="text-center text-gray-600 text-xs mt-8">
          VIP is manually added after payment confirmation. Contact support if you have any issues.
        </p>
      </div>
    </div>
  );
}

export default VIPPage;
