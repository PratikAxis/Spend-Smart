import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ArrowRight, Loader2, KeyRound, Mail } from 'lucide-react';

const Login = () => {
  const { user, login, skipLogin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // If already logged in, redirect to dashboard
  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    const result = await login(email, password);
    setLoading(false);

    if (result.success) {
      navigate('/');
    } else {
      setError(result.error || 'Invalid credentials');
    }
  };

  const handleSkip = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const result = await skipLogin();
    setLoading(false);

    if (result.success) {
      navigate('/');
    } else {
      setError(result.error || 'Failed to initialize guest session.');
    }
  };

  return (
    <div className="min-h-screen bg-darkbg text-white flex items-center justify-center p-6 font-sans relative overflow-hidden">
      {/* Background glowing gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full bg-accent/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] rounded-full bg-infoBlue/10 blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md bg-cardbg border border-bordergrey/80 rounded-3xl p-8 shadow-2xl relative z-10">
        
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-accent to-infoBlue flex items-center justify-center mx-auto shadow-lg shadow-accent/25 mb-4">
            <span className="font-extrabold text-2xl text-white">S</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">Welcome to SpendSmart AI</h2>
          <p className="text-sm text-textgrey mt-2">AI-driven financial advisor built for Indian students</p>
        </div>

        {error && (
          <div className="p-3 mb-4 bg-dangerRed/15 border border-dangerRed/30 text-dangerRed rounded-xl text-sm font-semibold text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Email input */}
          <div>
            <label className="block text-xs font-semibold text-textgrey uppercase tracking-wider mb-2">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-textgrey/80" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="college_id@student.edu"
                className="w-full bg-darkbg border border-bordergrey/80 focus:border-accent rounded-xl py-3 pl-12 pr-4 text-sm text-white placeholder-bordergrey focus:outline-none focus:ring-1 focus:ring-accent"
                required
              />
            </div>
          </div>

          {/* Password input */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-semibold text-textgrey uppercase tracking-wider">Password</label>
            </div>
            <div className="relative">
              <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-textgrey/80" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-darkbg border border-bordergrey/80 focus:border-accent rounded-xl py-3 pl-12 pr-4 text-sm text-white placeholder-bordergrey focus:outline-none focus:ring-1 focus:ring-accent"
                required
              />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-gradient-to-r from-accent to-infoBlue hover:opacity-95 text-white font-bold rounded-xl text-sm shadow-lg shadow-accent/20 flex items-center justify-center gap-2 mt-6 transition-all duration-200"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing In...
              </>
            ) : (
              <>
                Sign In
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

          {/* Explore as Guest / Skip Login */}
          <button
            type="button"
            onClick={handleSkip}
            disabled={loading}
            className="w-full py-3 bg-darkbg border border-bordergrey hover:bg-bordergrey/10 hover:border-textgrey text-textgrey hover:text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-2 mt-3 transition-all duration-200"
          >
            Explore as Guest (Skip Login)
          </button>
        </form>

        <div className="mt-8 text-center border-t border-bordergrey/40 pt-4">
          <p className="text-sm text-textgrey">
            Don't have an account?{' '}
            <Link to="/register" className="text-accent font-semibold hover:underline">
              Sign Up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
