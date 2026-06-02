import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Home, 
  Film, 
  Tv, 
  Search,
  MessageCircle,
  Sparkles,
  X as CloseIcon,
  Send,
  Image as ImageIcon
} from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { io } from 'socket.io-client';

const socket = io(window.location.origin, {
  transports: ['polling'],
  reconnectionAttempts: 3
});

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isVip } = useAuth();
  const [showContact, setShowContact] = useState(false);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [chatId, setChatId] = useState(null);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const isActive = (path) => location.pathname === path;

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

  const navItems = [
    { icon: <Home size={20} />, label: 'Home', path: '/home' },
    { icon: <Film size={20} />, label: 'Movies', path: '/movies' },
    { icon: <Tv size={20} />, label: 'Series', path: '/tvshows' },
    { icon: <Sparkles size={20} />, label: 'Support', onClick: openChat },
    { icon: <Search size={20} />, label: 'Search', path: '/search' },
  ];

  return (
    <>
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] w-[88%] max-w-sm">
        <div className="bg-[#0a0a0a]/90 backdrop-blur-3xl border border-white/10 rounded-[2rem] p-1.5 flex items-center justify-between shadow-none">
          {navItems.map((item) => {
            const isItemActive = item.path && isActive(item.path);
            const content = (
              <div className="flex flex-col items-center gap-0">
                <div className={`p-2 rounded-full transition-all duration-300 ${
                  isItemActive ? 'bg-white/10 text-white scale-100 shadow-[0_0_20px_rgba(255,255,255,0.1)]' : 'text-gray-500 hover:text-white'
                }`}>
                  {item.icon}
                </div>
                <span className={`text-[8px] font-black uppercase tracking-widest transition-colors ${
                  isItemActive ? 'text-white' : 'text-gray-600'
                }`}>
                  {item.label}
                </span>
              </div>
            );

            if (item.path) {
              return (
                <Link key={item.label} to={item.path} className="flex-1">
                  {content}
                </Link>
              );
            }

            return (
              <button key={item.label} onClick={item.onClick} className="flex-1">
                {content}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Chat Modal */}
      {showContact && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100] p-4" onClick={() => setShowContact(false)}>
          <div className="bg-[#0a0a0a] border border-white/10 rounded-3xl w-full max-w-2xl h-[600px] flex flex-col shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-white/5 flex items-center justify-between bg-[#111]">
              <h2 className="text-xl font-black text-white uppercase tracking-tighter flex items-center gap-3">
                <MessageCircle size={24} className="text-white" />
                Live Support
              </h2>
              <button onClick={() => setShowContact(false)} className="w-10 h-10 flex items-center justify-center rounded-full bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 transition-all">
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
                <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-black">
                  {messages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.sender_type === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-lg ${
                        msg.sender_type === 'user' 
                          ? 'bg-white text-black rounded-tr-none' 
                          : 'bg-[#1a1a1a] text-white rounded-tl-none border border-white/5'
                      }`}>
                        {msg.message && <p className="text-sm font-medium leading-relaxed">{msg.message}</p>}
                        {msg.image_url && (
                          <img src={msg.image_url} alt="Uploaded" className="mt-2 rounded-xl max-w-full shadow-md" />
                        )}
                        <p className={`text-[10px] font-bold mt-1.5 opacity-40 ${msg.sender_type === 'user' ? 'text-right' : 'text-left'}`}>
                          {new Date(msg.timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>
                
                <div className="p-6 border-t border-white/5 bg-[#111]">
                  <div className="flex gap-3">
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
                      className="w-12 h-12 flex items-center justify-center bg-white/5 hover:bg-white/10 text-white rounded-xl transition-all disabled:opacity-50"
                    >
                      <ImageIcon size={20} />
                    </button>
                    <div className="flex-1 relative">
                      <input
                        type="text"
                        value={message}
                        onChange={e => setMessage(e.target.value)}
                        onKeyPress={e => e.key === 'Enter' && sendMessage()}
                        placeholder="Type your message..."
                        className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 focus:outline-none focus:border-white/40 transition-all font-medium pr-12"
                        disabled={sending || uploading}
                      />
                      <button
                        onClick={sendMessage}
                        disabled={sending || uploading || !message.trim()}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-white hover:text-gray-300 disabled:opacity-0 transition-all"
                      >
                        <Send size={20} />
                      </button>
                    </div>
                  </div>
                  {uploading && <p className="text-[10px] font-bold text-white uppercase tracking-widest mt-3 text-center animate-pulse">Uploading Image...</p>}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default Navbar;
