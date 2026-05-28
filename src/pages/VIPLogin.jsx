import { useState } from 'react';
import { Star, Lock, Mail } from 'lucide-react';

function VIPLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Login attempt:', { email, password });
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <Star className="text-yellow-500 fill-yellow-500" size={64} />
          </div>
          <h1 className="text-4xl font-bold text-white mb-2">VIP Login</h1>
          <p className="text-gray-400">Access exclusive content and features</p>
        </div>

        <div className="bg-darkGray border border-gray-800 rounded-lg p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-2">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 text-gray-500" size={20} />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-gray-800 text-white pl-11 pr-4 py-3 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Enter your email"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-300 mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 text-gray-500" size={20} />
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-gray-800 text-white pl-11 pr-4 py-3 rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Enter your password"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-primary hover:bg-red-700 text-white py-3 rounded-md font-semibold transition"
            >
              Sign In
            </button>
          </form>

          <div className="mt-6 text-center">
            <a href="/resetpassword" className="text-sm text-gray-400 hover:text-white transition">
              Forgot Password?
            </a>
          </div>
        </div>

        <div className="mt-8 bg-darkGray border border-gray-800 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-white mb-3">VIP Benefits</h3>
          <ul className="space-y-2 text-gray-400 text-sm">
            <li>✓ Access to ALL Movies and Episodes</li>
            <li>✓ All Videos available in 1080p</li>
            <li>✓ Download Videos</li>
            <li>✓ Google Chromecast and Apple Airplay support</li>
            <li>✓ Request missing Movies and TV Shows</li>
            <li>✓ Ad-free experience</li>
          </ul>
          <button className="w-full mt-4 bg-yellow-500 hover:bg-yellow-600 text-black py-2 rounded-md font-semibold transition">
            Become a VIP User
          </button>
        </div>
      </div>
    </div>
  );
}

export default VIPLogin;
