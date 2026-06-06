import { useState } from 'react';
import { Crown, Users, ServerCrash, RefreshCw, Loader } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function ServerFullModal({ freeSlots = 0, totalSlots = 50, onRetry }) {
  const { user } = useAuth();
  const [checking, setChecking] = useState(false);
  const [justChecked, setJustChecked] = useState(false);

  const handleRetry = async () => {
    setChecking(true);
    setJustChecked(false);
    await new Promise(r => setTimeout(r, 1500)); // brief delay so it feels like a real check
    const stillFull = await onRetry(); // returns true if still full
    setChecking(false);
    if (stillFull) setJustChecked(true); // show "still full" message
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/85 backdrop-blur-sm" />

      {/* Card */}
      <div className="relative bg-gray-900 border border-gray-700 rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">

        {/* Red top bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-red-600 via-red-500 to-orange-500" />

        <div className="p-8 text-center">
          {/* Icon */}
          <div className="relative inline-flex mb-6">
            <div className="w-20 h-20 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center">
              {checking
                ? <Loader className="text-red-400 animate-spin" size={38} />
                : <ServerCrash className="text-red-400" size={38} />
              }
            </div>
            {!checking && (
              <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-red-500 flex items-center justify-center text-white text-xs font-bold">!</span>
            )}
          </div>

          <h2 className="text-white text-2xl font-bold mb-2">
            {checking ? 'Checking...' : 'Server Is Full'}
          </h2>
          <p className="text-gray-400 text-sm leading-relaxed mb-2">
            {checking
              ? 'Looking for a free slot for you...'
              : 'All free streaming slots are currently occupied. Please try again in a few minutes.'
            }
          </p>

          {justChecked && !checking && (
            <p className="text-red-400 text-xs font-semibold mb-2">
              Still full — no free slots available right now.
            </p>
          )}

          <p className="text-gray-500 text-xs mb-8 flex items-center justify-center gap-1.5">
            <Users size={12} className="flex-shrink-0" />
            VIP members always get instant access — no waiting, no limits.
          </p>

          {/* Actions */}
          <div className="flex flex-col gap-3">
            <Link
              to="/vip"
              className="flex items-center justify-center gap-2 bg-yellow-400 hover:bg-yellow-300 text-black font-bold py-3 rounded-xl transition text-sm"
            >
              <Crown size={15} /> Get VIP — Skip the Queue Forever
            </Link>
            {!user && (
              <Link
                to="/login"
                className="flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white font-bold py-3 rounded-xl border border-white/10 transition text-sm"
              >
                Already VIP? Sign In
              </Link>
            )}
            <button
              onClick={handleRetry}
              disabled={checking}
              className="flex items-center justify-center gap-2 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition text-sm"
            >
              {checking
                ? <><Loader size={14} className="animate-spin" /> Checking for free slots...</>
                : <><RefreshCw size={14} /> Try Again</>
              }
            </button>
          </div>

          {/* Free slot counter */}
          <p className="mt-6 text-gray-600 text-xs">
            Free slots available: <span className="text-red-400 font-bold">{freeSlots} / {totalSlots}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

export default ServerFullModal;
