import { Link, useNavigate } from 'react-router-dom';
import { Search, Tv, Crown, User, LogOut } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

function Navbar() {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { user, logout, isVip } = useAuth();

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (q) navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  const handleLogout = () => { logout(); navigate('/home'); };

  return (
    <nav className="bg-black border-b border-gray-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-8">
            <Link to="/home" className="flex items-center space-x-2">
              <Tv className="text-primary" size={28} />
              <span className="text-primary text-2xl font-bold tracking-wide">JFilms</span>
            </Link>
            <div className="hidden md:flex space-x-6">
              <Link to="/home" className="text-gray-300 hover:text-white transition text-sm font-medium">Home</Link>
              <Link to="/movies" className="text-gray-300 hover:text-white transition text-sm font-medium">Movies</Link>
              <Link to="/tvshows" className="text-gray-300 hover:text-white transition text-sm font-medium">TV Shows</Link>
              <Link to="/vip" className="flex items-center gap-1 text-yellow-400 hover:text-yellow-300 transition text-sm font-semibold">
                <Crown size={14} />VIP
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <form onSubmit={handleSearch} className="relative">
              <input
                type="text"
                placeholder="Search Title..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="bg-gray-900 border border-gray-700 text-white px-4 py-2 pr-10 rounded-md focus:outline-none focus:border-primary w-48 md:w-64 text-sm placeholder-gray-500"
              />
              <button type="submit" className="absolute right-3 top-2.5 text-gray-400 hover:text-primary transition">
                <Search size={18} />
              </button>
            </form>

            {user ? (
              <div className="flex items-center gap-2">
                {isVip() && (
                  <span className="hidden md:flex items-center gap-1 text-yellow-400 text-xs font-bold border border-yellow-400/40 px-2 py-1 rounded-full">
                    <Crown size={10} />VIP
                  </span>
                )}
                <Link to="/account" className="text-gray-400 hover:text-white transition p-1.5 rounded-full hover:bg-gray-800" title={user.email}>
                  <User size={20} />
                </Link>
                <button onClick={handleLogout} className="text-gray-500 hover:text-red-400 transition p-1.5 rounded-full hover:bg-gray-800" title="Sign out">
                  <LogOut size={18} />
                </button>
              </div>
            ) : (
              <Link to="/login" className="bg-primary hover:bg-teal-600 text-white text-sm font-semibold px-4 py-2 rounded-md transition">
                Sign In
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
