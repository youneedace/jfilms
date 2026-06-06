import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Crown, Star, Mail, X, Check, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const PLANS = [
  { key: '30d',  days: '30 Days',  price: '$10', perDay: '$0.33/day', popular: false },
  { key: '90d',  days: '90 Days',  price: '$20', perDay: '$0.22/day', popular: true  },
  { key: '180d', days: '180 Days', price: '$40', perDay: '$0.22/day', popular: false },
  { key: '2yr',  days: '2 Years',  price: '$60', perDay: '$0.08/day', popular: false },
];

function VIPPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  // Email Modal state for guest users
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [pendingPlan, setPendingPlan] = useState(null);
  const [emailInput, setEmailInput] = useState('');
  const [confirmEmailInput, setConfirmEmailInput] = useState('');
  const [modalError, setModalError] = useState('');

  const handlePlanClick = (planKey) => {
    if (user) {
      // Logged-in user: redirect directly to Stripe
      handleStripeCheckout(planKey);
    } else {
      // Guest: show confirm email modal first
      setPendingPlan(planKey);
      setEmailInput('');
      setConfirmEmailInput('');
      setModalError('');
      setShowEmailModal(true);
    }
  };

  const handleStripeCheckout = async (planKey, guestEmail = null) => {
    try {
      setCheckoutLoading(true);
      const token = localStorage.getItem('jflix_token');
      const headers = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const body = { plan: planKey };
      if (guestEmail) {
        body.email = guestEmail;
      }

      const res = await fetch('/api/checkout/create-session', {
        method: 'POST',
        headers,
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        alert(data.error || 'Failed to initialize payment gateway.');
      }
    } catch (err) {
      console.error(err);
      alert('Error connecting to payment gateway.');
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handleModalSubmit = (e) => {
    e.preventDefault();
    setModalError('');

    const trimmedEmail = emailInput.trim().toLowerCase();
    const trimmedConfirm = confirmEmailInput.trim().toLowerCase();

    if (!trimmedEmail) {
      setModalError('Email address is required.');
      return;
    }

    if (!trimmedConfirm) {
      setModalError('Please confirm your email address.');
      return;
    }

    if (trimmedEmail !== trimmedConfirm) {
      setModalError('Email addresses do not match.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setModalError('Please enter a valid email address.');
      return;
    }

    if (trimmedEmail.endsWith('@charter.net')) {
      setModalError('Charter.net email addresses are not accepted because they block our messages.');
      return;
    }

    setShowEmailModal(false);
    handleStripeCheckout(pendingPlan, trimmedEmail);
  };

  return (
    <div className="min-h-screen bg-transparent py-16 px-4">
      {/* Loading Overlay */}
      {checkoutLoading && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center z-[9999]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400 mb-4"></div>
          <p className="text-white font-extrabold uppercase tracking-wider text-xs">Redirecting to Stripe...</p>
        </div>
      )}

      <div className="max-w-5xl mx-auto">
        
        {/* Donation Introduction Header */}
        <div className="text-center mb-12 max-w-3xl mx-auto bg-[#121212] border border-white/5 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
          <div className="absolute -left-16 -top-16 w-36 h-36 bg-yellow-400/5 rounded-full filter blur-2xl pointer-events-none"></div>
          
          <div className="inline-flex items-center justify-center bg-yellow-400/10 border border-yellow-400/30 text-yellow-400 font-bold px-6 py-2 rounded-xl text-sm mb-6 select-none">
            Become a VIP User
          </div>

          <h1 className="text-xl md:text-2xl font-extrabold text-white mb-2 tracking-tight uppercase tracking-tighter">
            You want to donate by becoming a VIP User?
          </h1>
          <p className="text-yellow-400 font-black text-lg mb-6 uppercase tracking-wider">That's great!</p>
          
          <div className="space-y-4 text-gray-300 text-sm md:text-base leading-relaxed font-medium">
            <p className="text-white font-bold">
              To become a VIP User, you can purchase VIP Access below.
            </p>
            <p className="text-gray-400 text-xs">
              Just select the number of days you would like to have VIP Access.
            </p>
            
            <div className="border-t border-white/5 my-4 pt-4 text-gray-400 text-xs space-y-3">
              <p>
                They are not memberships/subscriptions. We don't do automatic rebilling/renewal. <br />
                When you're out of days, it's 100% up to you if you want to purchase more days (or not).
              </p>
              <p>
                We support different Payment Methods. If one doesn't work for you, just pick another. <br />
                There are no different types of VIP Access. All VIP Users get everything we have to offer.
              </p>
            </div>
          </div>
        </div>

        {/* Payment Details Container */}
        <div className="bg-[#121212] border border-white/10 rounded-3xl p-8 md:p-10 shadow-2xl max-w-4xl mx-auto text-center mb-10 relative overflow-hidden">
          <div className="absolute -right-24 -bottom-24 w-48 h-48 bg-yellow-400/5 rounded-full filter blur-3xl pointer-events-none"></div>

          {/* Payment Info Notes */}
          <div className="max-w-xl mx-auto space-y-2 text-gray-400 text-xs md:text-sm font-semibold mb-10">
            <p>Payments are accepted Worldwide.</p>
            <p>The prices below are shown in <span className="text-white">USD</span> (US Dollars).</p>
            <p className="text-gray-500 text-[11px] font-medium">Your bank will automatically convert the US Dollar amount to your local currency.</p>
            <p className="text-yellow-400 border-t border-white/5 pt-4 mt-4 font-bold text-xs">
              There are NO VIP Keys needed with this payment method. We will email you the VIP login credentials instantly.
            </p>
          </div>

          {/* Horizontal Plans Grid/Table */}
          <div className="grid grid-cols-1 md:grid-cols-4 border border-white/10 rounded-2xl overflow-hidden bg-black/40 shadow-inner">
            {PLANS.map((plan, i) => {
              const isTwoYears = plan.key === '2yr';
              return (
                <div 
                  key={plan.key} 
                  onClick={() => handlePlanClick(plan.key)}
                  className={`p-6 flex flex-col items-center justify-center cursor-pointer transition-all duration-300 hover:bg-white/5 select-none ${
                    i !== 3 ? 'border-b md:border-b-0 md:border-r border-white/10' : ''
                  } ${plan.popular ? 'bg-yellow-400/5 hover:bg-yellow-400/10' : ''}`}
                >
                  <div className="text-xs font-black uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-1">
                    {isTwoYears && <span className="text-yellow-400 text-sm">★</span>}
                    <span className={plan.popular ? 'text-yellow-400 font-black' : 'text-gray-300'}>
                      {plan.days}
                    </span>
                    {isTwoYears && <span className="text-yellow-400 text-sm">★</span>}
                  </div>
                  
                  <div className="text-2xl md:text-3xl font-extrabold text-white tracking-tight mb-1">
                    {plan.price}
                  </div>
                  
                  <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                    {plan.perDay}
                  </div>

                  <div className="mt-4 w-full">
                    <span className={`inline-block text-[9px] font-black uppercase tracking-widest px-3 py-2 rounded-xl border transition-all ${
                      plan.popular 
                        ? 'bg-yellow-400 text-black border-yellow-400 hover:bg-yellow-300 hover:shadow-[0_0_15px_rgba(250,204,21,0.3)]' 
                        : 'bg-white/5 text-gray-300 border-white/10 hover:bg-white/10 hover:text-white'
                    }`}>
                      Pay with Debit Card or More
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Comparison Table */}
        <div className="bg-[#121212]/90 border border-white/5 rounded-3xl p-6 md:p-8 shadow-2xl max-w-4xl mx-auto mb-10 overflow-hidden relative">
          <div className="absolute -left-24 -bottom-24 w-48 h-48 bg-yellow-400/5 rounded-full filter blur-3xl pointer-events-none"></div>

          <h3 className="text-lg md:text-xl font-extrabold text-white mb-6 uppercase tracking-tighter text-left border-b border-white/5 pb-4 flex items-center gap-2">
            <Crown className="text-yellow-400 w-5 h-5" /> Regular Users vs. VIP Users
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="py-4 px-4 text-xs font-black uppercase tracking-wider text-gray-400 w-1/2">Features</th>
                  <th className="py-4 px-4 text-center text-xs font-black uppercase tracking-wider text-gray-400">Regular Users</th>
                  <th className="py-4 px-4 text-center text-xs font-black uppercase tracking-wider text-yellow-400">VIP Users</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-sm font-medium">
                <tr className="hover:bg-white/2 transition-colors duration-150">
                  <td className="py-4 px-4 text-gray-300">Access to Movies released within the last 6 Months</td>
                  <td className="py-4 px-4 text-center"><Check className="text-emerald-400 w-5 h-5 mx-auto" strokeWidth={3} /></td>
                  <td className="py-4 px-4 text-center"><Check className="text-emerald-400 w-5 h-5 mx-auto" strokeWidth={3} /></td>
                </tr>
                <tr className="hover:bg-white/2 transition-colors duration-150">
                  <td className="py-4 px-4 text-gray-300">Access to Episodes released within the last 3 Months</td>
                  <td className="py-4 px-4 text-center"><Check className="text-emerald-400 w-5 h-5 mx-auto" strokeWidth={3} /></td>
                  <td className="py-4 px-4 text-center"><Check className="text-emerald-400 w-5 h-5 mx-auto" strokeWidth={3} /></td>
                </tr>
                <tr className="hover:bg-white/2 transition-colors duration-150">
                  <td className="py-4 px-4 text-gray-300">Access to <strong className="text-white font-extrabold">ALL</strong> Movies and Episodes</td>
                  <td className="py-4 px-4 text-center"><X className="text-red-500/70 w-5 h-5 mx-auto" strokeWidth={3} /></td>
                  <td className="py-4 px-4 text-center"><Check className="text-emerald-400 w-5 h-5 mx-auto" strokeWidth={3} /></td>
                </tr>
                <tr className="hover:bg-white/2 transition-colors duration-150">
                  <td className="py-4 px-4 text-gray-300">Access to <strong className="text-white font-extrabold">ALL</strong> Videos we have available in 1080p</td>
                  <td className="py-4 px-4 text-center"><X className="text-red-500/70 w-5 h-5 mx-auto" strokeWidth={3} /></td>
                  <td className="py-4 px-4 text-center"><Check className="text-emerald-400 w-5 h-5 mx-auto" strokeWidth={3} /></td>
                </tr>
                <tr className="hover:bg-white/2 transition-colors duration-150">
                  <td className="py-4 px-4 text-gray-300">
                    Download Videos <span className="text-yellow-400/80 text-[10px] align-super font-black cursor-help" title="Check device compatibility below">[*1]</span>
                  </td>
                  <td className="py-4 px-4 text-center"><X className="text-red-500/70 w-5 h-5 mx-auto" strokeWidth={3} /></td>
                  <td className="py-4 px-4 text-center"><Check className="text-emerald-400 w-5 h-5 mx-auto" strokeWidth={3} /></td>
                </tr>
                <tr className="hover:bg-white/2 transition-colors duration-150">
                  <td className="py-4 px-4 text-gray-300">
                    Use Google Chromecast and Apple Airplay <span className="text-yellow-400/80 text-[10px] align-super font-black cursor-help" title="Check casting requirements below">[*2]</span>
                  </td>
                  <td className="py-4 px-4 text-center"><X className="text-red-500/70 w-5 h-5 mx-auto" strokeWidth={3} /></td>
                  <td className="py-4 px-4 text-center"><Check className="text-emerald-400 w-5 h-5 mx-auto" strokeWidth={3} /></td>
                </tr>
                <tr className="hover:bg-white/2 transition-colors duration-150">
                  <td className="py-4 px-4 text-gray-300">No waiting when servers are full</td>
                  <td className="py-4 px-4 text-center"><X className="text-red-500/70 w-5 h-5 mx-auto" strokeWidth={3} /></td>
                  <td className="py-4 px-4 text-center"><Check className="text-emerald-400 w-5 h-5 mx-auto" strokeWidth={3} /></td>
                </tr>
                <tr className="hover:bg-white/2 transition-colors duration-150">
                  <td className="py-4 px-4 text-gray-300 font-medium">Will never see any advertisements</td>
                  <td className="py-4 px-4 text-center"><X className="text-red-500/70 w-5 h-5 mx-auto" strokeWidth={3} /></td>
                  <td className="py-4 px-4 text-center"><Check className="text-emerald-400 w-5 h-5 mx-auto" strokeWidth={3} /></td>
                </tr>
                <tr className="hover:bg-white/2 transition-colors duration-150">
                  <td className="py-4 px-4 text-gray-300 font-medium">Priority Support from <span className="text-white font-semibold">support@jfilms.net</span></td>
                  <td className="py-4 px-4 text-center"><X className="text-red-500/70 w-5 h-5 mx-auto" strokeWidth={3} /></td>
                  <td className="py-4 px-4 text-center"><Check className="text-emerald-400 w-5 h-5 mx-auto" strokeWidth={3} /></td>
                </tr>
                <tr className="hover:bg-white/2 transition-colors duration-150">
                  <td className="py-4 px-4 text-gray-300 font-extrabold">Feel good because they are supporting our site</td>
                  <td className="py-4 px-4 text-center"><X className="text-red-500/70 w-5 h-5 mx-auto" strokeWidth={3} /></td>
                  <td className="py-4 px-4 text-center"><Check className="text-emerald-400 w-5 h-5 mx-auto" strokeWidth={3} /></td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Footnotes */}
          <div className="mt-8 border-t border-white/5 pt-6 text-[11px] text-gray-400 space-y-3 font-medium text-left leading-relaxed">
            <p>
              <strong className="text-yellow-400/80 font-black">[*1]</strong> Make sure that your device supports the downloading of regular .mp4 video files (like most Android devices, Windows laptops/desktops, Macs etc.). It will not work on most Smart TV's, Apple iOS etc. because those devices don't allow you to download video files from websites. Subtitles are currently not included when downloading.
            </p>
            <p>
              <strong className="text-yellow-400/80 font-black">[*2]</strong> If you want to use Google Chromecast, you need to use the Google Chrome (or any Chromium-) Browser on Android, Windows or macOS devices. For Apple Airplay you need to use the Safari Browser on iOS or macOS devices. Subtitles are currently not supported when casting.
            </p>
            <p className="flex items-center gap-1.5 text-xs text-gray-500 font-bold border-t border-white/5 pt-4 mt-4 select-none">
              <Info className="w-3.5 h-3.5 text-yellow-400" />
              <span>Please contact <a href="mailto:support@jfilms.net" className="text-white hover:underline">support@jfilms.net</a> if there are any issues.</span>
            </p>
          </div>
        </div>

        <p className="text-center text-gray-600 text-xs mt-8">
          VIP status is automatically added to your account immediately after payment succeeds.
        </p>
      </div>

      {/* Email Input Modal for Guests */}
      {showEmailModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[9999] p-4 animate-in fade-in duration-200">
          <div className="bg-[#121212] border border-white/10 rounded-3xl w-full max-w-md p-6 md:p-8 shadow-2xl relative text-white animate-in zoom-in duration-300">
            {/* Close Button */}
            <button 
              onClick={() => setShowEmailModal(false)}
              className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-yellow-400/10 rounded-xl border border-yellow-400/20">
                <Mail className="text-yellow-400 w-5 h-5" />
              </div>
              <h2 className="text-lg md:text-xl font-extrabold tracking-tight">
                Please enter your Email Address
              </h2>
            </div>

            {/* Sub-header / instructions */}
            <div className="text-center mb-6">
              <p className="text-cyan-400 font-extrabold text-sm md:text-base mb-1">
                Please enter your email address below.
              </p>
              <p className="text-gray-400 text-xs font-semibold">
                Your email address will also be your login name.
              </p>
            </div>

            {/* Warnings Container */}
            <div className="bg-[#1a1a1a] border border-white/5 rounded-2xl p-4 mb-6 text-xs text-gray-300 space-y-3 shadow-inner">
              <p className="text-yellow-400 font-black uppercase tracking-wider text-center border-b border-white/5 pb-2 mb-2">
                Make sure that the email address you fill in below is correct. Please double-check!
              </p>
              <p className="leading-relaxed">
                If you have multiple email addresses, please try not to use <strong className="text-red-400 font-extrabold">hotmail.com</strong>. <br />
                <span className="text-gray-500 font-semibold">Hotmail.com is very unreliable.</span>
              </p>
              <p className="leading-relaxed">
                Do not use <strong className="text-red-400 font-extrabold">charter.net</strong> addresses. <br />
                <span className="text-gray-500 font-semibold">Charter.net is blocking our emails for some reason.</span>
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleModalSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-black text-gray-400 mb-1.5 block uppercase tracking-wider">
                  Your email address:
                </label>
                <input 
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 focus:border-yellow-400/40 rounded-xl px-4 py-3 text-sm text-white focus:outline-none transition-all duration-300 font-medium font-sans"
                  placeholder="name@example.com"
                  required
                />
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-400 mb-1.5 block uppercase tracking-wider">
                  Confirm email address:
                </label>
                <input 
                  type="email"
                  value={confirmEmailInput}
                  onChange={(e) => setConfirmEmailInput(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 focus:border-yellow-400/40 rounded-xl px-4 py-3 text-sm text-white focus:outline-none transition-all duration-300 font-medium font-sans"
                  placeholder="name@example.com"
                  required
                />
              </div>

              {modalError && (
                <p className="text-red-500 text-xs font-bold text-center mt-2">
                  ⚠️ {modalError}
                </p>
              )}

              <button
                type="submit"
                className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-black py-3 px-6 rounded-xl transition-all duration-300 uppercase tracking-widest text-xs mt-4 hover:shadow-[0_0_20px_rgba(8,145,178,0.3)] border border-cyan-500/20 active:scale-95"
              >
                Continue
              </button>
            </form>

            {/* Footer */}
            <p className="text-center text-gray-500 text-[10px] font-bold mt-6 flex items-center justify-center gap-1">
              <span>ℹ Please contact support@jfilms.net if there are any issues.</span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default VIPPage;
