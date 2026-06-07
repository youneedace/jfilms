import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Mail, Lock, AlertCircle, Crown, Info, Check } from 'lucide-react';

function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();

  // Form 1 State (Request Reset Link)
  const [email, setEmail] = useState('');
  const [requestSuccess, setRequestSuccess] = useState('');
  
  // Form 2 State (Reset Password with Token)
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');

  // Common State
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setError('');
    setRequestSuccess('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to request password reset.');
        return;
      }
      setRequestSuccess(data.message || 'Password reset link sent to your email.');
      setEmail('');
    } catch (err) {
      setError('Connection error — is the server running?');
    } finally {
      setLoading(false);
    }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    setError('');
    setResetSuccess('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to reset password.');
        return;
      }
      setResetSuccess(data.message || 'Your password has been reset successfully.');
      setPassword('');
      setConfirmPassword('');
      
      // Auto-redirect to login after 3 seconds
      setTimeout(() => {
        navigate('/login');
      }, 3000);
    } catch (err) {
      setError('Connection error — is the server running?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center py-16 px-4">
      <div className="w-full max-w-xl">
        <div className="text-center mb-6">
          <Link to="/home" className="inline-flex items-center mb-2 group">
            <img src="/logo.png?v=8" alt="JFilms Logo" className="h-24 lg:h-32 w-auto object-contain select-none transition-transform duration-300 group-hover:scale-105" />
          </Link>
        </div>

        <div className="bg-[#121212] border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-white/5 border-b border-white/5 px-6 py-4 flex items-center justify-center gap-2">
            <Crown className="text-cyan-400" size={20} />
            <h1 className="text-white text-lg font-bold uppercase tracking-wider">
              {token ? 'Set New Password' : 'Reset Password'}
            </h1>
          </div>

          <div className="p-6 md:p-8">
            {/* Error Message */}
            {error && (
              <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-lg mb-4 max-w-md mx-auto animate-pulse">
                <AlertCircle size={16} className="flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Success Message */}
            {(requestSuccess || resetSuccess) && (
              <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm px-4 py-3 rounded-lg mb-4 max-w-md mx-auto">
                <Check size={16} className="flex-shrink-0 text-emerald-400" />
                <span>{requestSuccess || resetSuccess}</span>
              </div>
            )}

            {token ? (
              /* State 2: Save New Password */
              <form onSubmit={handleSavePassword} className="space-y-4 max-w-md mx-auto">
                <div className="text-center mb-6 text-gray-300 text-sm md:text-base font-semibold leading-relaxed max-w-md mx-auto">
                  <p>Enter and confirm your new password below:</p>
                </div>

                <div>
                  <label className="block text-gray-400 text-xs font-semibold mb-1.5 uppercase tracking-wider">
                    New VIP Key (password):
                  </label>
                  <div className="relative">
                    <Lock size={14} className="absolute left-3 top-3.5 text-gray-500" />
                    <input 
                      type="password" 
                      value={password} 
                      onChange={e => setPassword(e.target.value)} 
                      required
                      placeholder="At least 8 characters"
                      className="w-full bg-white/5 border border-white/5 text-white pl-9 pr-4 py-2.5 rounded-xl text-xs focus:outline-none focus:border-cyan-500/40 transition-all font-medium" 
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-gray-400 text-xs font-semibold mb-1.5 uppercase tracking-wider">
                    Confirm new password:
                  </label>
                  <div className="relative">
                    <Lock size={14} className="absolute left-3 top-3.5 text-gray-500" />
                    <input 
                      type="password" 
                      value={confirmPassword} 
                      onChange={e => setConfirmPassword(e.target.value)} 
                      required
                      placeholder="Confirm your password"
                      className="w-full bg-white/5 border border-white/5 text-white pl-9 pr-4 py-2.5 rounded-xl text-xs focus:outline-none focus:border-cyan-500/40 transition-all font-medium" 
                    />
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={loading}
                  className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-extrabold py-3 px-6 rounded-xl transition-all duration-300 uppercase tracking-widest text-xs mt-4 hover:shadow-[0_0_20px_rgba(8,145,178,0.3)] border border-cyan-500/20 active:scale-95 disabled:opacity-50"
                >
                  {loading ? 'Saving password...' : 'Save new password'}
                </button>

                <div className="text-center pt-4 text-xs font-semibold uppercase tracking-wider">
                  <Link to="/login" className="text-cyan-400 hover:text-cyan-300 underline transition">
                    Back to Login
                  </Link>
                </div>
              </form>
            ) : (
              /* State 1: Request Password Reset Link */
              <form onSubmit={handleRequestReset} className="space-y-4 max-w-md mx-auto">
                <div className="text-center mb-6 text-gray-300 text-sm md:text-base font-semibold leading-relaxed max-w-md mx-auto">
                  <p>Enter your email address and we will send you a link to reset your password:</p>
                </div>

                <div>
                  <label className="block text-gray-400 text-xs font-semibold mb-1.5 uppercase tracking-wider">
                    Your email address:
                  </label>
                  <div className="relative">
                    <Mail size={14} className="absolute left-3 top-3.5 text-gray-500" />
                    <input 
                      type="email" 
                      value={email} 
                      onChange={e => setEmail(e.target.value)} 
                      required
                      placeholder="email@example.com"
                      className="w-full bg-white/5 border border-white/5 text-white pl-9 pr-4 py-2.5 rounded-xl text-xs focus:outline-none focus:border-cyan-500/40 transition-all font-medium" 
                    />
                  </div>
                </div>

                <button 
                  type="submit" 
                  disabled={loading}
                  className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-extrabold py-3 px-6 rounded-xl transition-all duration-300 uppercase tracking-widest text-xs mt-4 hover:shadow-[0_0_20px_rgba(8,145,178,0.3)] border border-cyan-500/20 active:scale-95 disabled:opacity-50"
                >
                  {loading ? 'Sending link...' : 'Send password reset email'}
                </button>

                <p className="text-center text-gray-500 text-xs font-semibold mt-4 flex items-center justify-center gap-1.5">
                  <Info size={14} className="text-gray-500" />
                  <span>Password Resets are for VIP Users only.</span>
                </p>

                <div className="text-center pt-4 text-xs font-semibold uppercase tracking-wider">
                  <Link to="/login" className="text-cyan-400 hover:text-cyan-300 underline transition">
                    Back to Login
                  </Link>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ResetPassword;
