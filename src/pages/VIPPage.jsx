import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Crown, Check, Zap, Shield, Download } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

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
  const { user, getToken } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(null);
  const [error, setError] = useState('');

  const handleBuy = async (planKey) => {
    if (!user) return navigate('/login', { state: { from: '/vip' } });
    setLoading(planKey);
    setError('');
    try {
      const res = await fetch('/api/checkout/create-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ plan: planKey }),
      });
      const data = await res.json();
      if (data.url) { window.location.href = data.url; }
      else setError(data.error || 'Could not start checkout');
    } catch {
      setError('Connection error. Make sure the server is running.');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-dark py-16 px-4">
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
            <div key={text} className="bg-gray-900 border border-gray-800 rounded-xl p-4 text-center">
              <Icon className="text-yellow-400 mx-auto mb-2" size={22} />
              <p className="text-gray-300 text-xs leading-relaxed">{text}</p>
            </div>
          ))}
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-lg mb-6 text-center">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {PLANS.map(plan => (
            <div key={plan.key}
              className={`relative bg-gray-900 border rounded-xl p-6 flex flex-col transition hover:border-yellow-400/50 ${plan.popular ? 'border-yellow-400' : 'border-gray-800'}`}>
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
                onClick={() => handleBuy(plan.key)}
                disabled={loading === plan.key}
                className={`w-full py-2.5 rounded-lg font-bold text-sm transition disabled:opacity-50 ${plan.popular ? 'bg-yellow-400 text-black hover:bg-yellow-300' : 'bg-gray-800 text-white hover:bg-gray-700'}`}>
                {loading === plan.key ? 'Redirecting...' : 'Get VIP'}
              </button>
            </div>
          ))}
        </div>

        <p className="text-center text-gray-600 text-xs mt-8">
          Payments processed securely via Stripe. VIP is added to your account instantly after payment.
        </p>
      </div>
    </div>
  );
}

export default VIPPage;
