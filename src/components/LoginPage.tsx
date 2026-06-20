import React, { useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured, saveSupabaseCredentials, clearSupabaseCredentials } from '../lib/supabase';
import { Mail, Lock, AlertCircle, Database, Key, HelpCircle, Eye, EyeOff, CheckCircle, Chrome, Sparkles } from 'lucide-react';

interface LoginPageProps {
  onConfigured?: () => void;
  onLogin?: () => void;
  isSetupOnly?: boolean;
}

export const LoginPage = ({ onConfigured, onLogin, isSetupOnly = false }: LoginPageProps) => {
  // Config States
  const [supabaseUrl, setSupabaseUrl] = useState((import.meta as any).env.VITE_SUPABASE_URL || localStorage.getItem('supabase_url') || '');
  const [supabaseAnonKey, setSupabaseAnonKey] = useState((import.meta as any).env.VITE_SUPABASE_ANON_KEY || localStorage.getItem('supabase_anon_key') || '');
  const [showConfig, setShowConfig] = useState(!isSupabaseConfigured());
  
  // Auth Form States: 'signin' | 'signup' | 'magiclink'
  const [authType, setAuthType] = useState<'signin' | 'signup' | 'magiclink'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Toggle config view
  const handleToggleConfig = () => {
    setShowConfig(!showConfig);
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!supabaseUrl.trim() || !supabaseAnonKey.trim()) {
      setError('Both Supabase URL and Anon Key are required.');
      return;
    }
    
    // Quick URL validation
    if (!supabaseUrl.startsWith('http://') && !supabaseUrl.startsWith('https://')) {
      setError('Please enter a valid URL starting with https:// or http://');
      return;
    }

    saveSupabaseCredentials(supabaseUrl, supabaseAnonKey);
    setError(null);
    if (onConfigured) {
      onConfigured();
    }
    setShowConfig(false);
  };

  const handleResetConfig = () => {
    clearSupabaseCredentials();
    setSupabaseUrl('');
    setSupabaseAnonKey('');
    setShowConfig(true);
    if (onConfigured) {
      onConfigured();
    }
  };

  const REDIRECT_URL = 'https://ai.studio/apps/66ca64dd-1c0b-492b-ab5f-a0249c7d812a';

  const [sessionTokenInput, setSessionTokenInput] = useState('');
  const [showSyncInput, setShowSyncInput] = useState(false);

  const handleSyncSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionTokenInput.trim()) return;

    try {
      setLoading(true);
      setError(null);
      setSuccessMessage(null);
      
      const parts = sessionTokenInput.trim().split('|');
      if (parts.length < 2) {
        throw new Error('Invalid sync token format. Please make sure to copy the entire string from the "Dev Checkpoint" button inside the signed-in page.');
      }

      const [access_token, refresh_token] = parts;
      if (!supabase) throw new Error('Supabase client is not initialized.');

      const { error: syncError } = await supabase.auth.setSession({
        access_token,
        refresh_token,
      });

      if (syncError) throw syncError;

      setSuccessMessage('Session sync successful! You are logged in.');
      setSessionTokenInput('');
      setShowSyncInput(false);
      if (onLogin) onLogin();
    } catch (err: any) {
      setError(err.message || 'Failed to sync session.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setSuccessMessage(null);

    if (!supabase) {
      setError('Supabase client is not initialized. Please configure it first.');
      return;
    }

    setLoading(true);
    try {
      const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: REDIRECT_URL,
          skipBrowserRedirect: true,
        },
      });

      if (oauthError) throw oauthError;

      if (data?.url) {
        // Open authorization URL directly in popup
        const width = 600;
        const height = 700;
        const left = window.screen.width / 2 - width / 2;
        const top = window.screen.height / 2 - height / 2;

        const authWindow = window.open(
          data.url,
          'supabase_google_oauth',
          `width=${width},height=${height},left=${left},top=${top},status=no,resizable=yes,scrollbars=yes`
        );

        if (!authWindow) {
          setError('Google authorization popup was blocked. Please enable popups in your browser and try again.');
          setLoading(false);
          return;
        }

        setSuccessMessage('Google Sign-In open! Complete the authenticating popup. We will log you in here automatically on completion.');

        // Simple poll interval verifying if the local applet session updates
        const checkInterval = setInterval(async () => {
          if (!supabase) return;
          const { data: { session: currentSession } } = await supabase.auth.getSession();
          if (currentSession) {
            clearInterval(checkInterval);
            if (onLogin) onLogin();
          }
        }, 1500);

        // Cancel polling after 3 minutes to avoid cpu drain
        setTimeout(() => clearInterval(checkInterval), 180000);
      } else {
        throw new Error('Supabase did not return an authorization URL.');
      }
    } catch (err: any) {
      setError(err.message || 'Google Auth flow failed to initiate. Note that the Google OAuth provider must be enabled in your Supabase Auth dashboard.');
    } finally {
      setLoading(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (!supabase) {
      setError('Supabase client is not initialized. Please configure it first.');
      return;
    }

    if (!email.trim()) {
      setError('Email address is required.');
      return;
    }

    if (authType !== 'magiclink' && !password) {
      setError('Password is required.');
      return;
    }

    setLoading(true);
    try {
      if (authType === 'magiclink') {
        const { error: otpError } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: {
            emailRedirectTo: REDIRECT_URL,
          },
        });

        if (otpError) throw otpError;

        setSuccessMessage('Magic Link sent successfully! Please check your email inbox to sign in instantly.');
        setEmail('');
      } else if (authType === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password: password,
          options: {
            emailRedirectTo: REDIRECT_URL,
          },
        });

        if (signUpError) throw signUpError;

        if (data.user && data.session === null) {
          setSuccessMessage('Registration successful! Please check your email inbox to confirm your registration.');
          // Clear inputs on success
          setEmail('');
          setPassword('');
        } else if (data.session) {
          setSuccessMessage('Account created and signed in successfully!');
          if (onLogin) onLogin();
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: password,
        });

        if (signInError) throw signInError;
        if (onLogin) onLogin();
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred during authentication.');
    } finally {
      setLoading(false);
    }
  };

  // If we only wanted core config and aren't configured yet
  const needsConfig = showConfig || !isSupabaseConfigured();

  if (needsConfig) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 px-4 py-8">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-100 shadow-xl overflow-hidden p-8 relative">
          <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-orange-400 to-amber-500"></div>
          
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-orange-50 p-3 rounded-2xl">
              <Database className="w-6 h-6 text-orange-500" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Supabase Setup</h2>
              <p className="text-xs text-slate-500">Provide your Supabase project credentials</p>
            </div>
          </div>

          <p className="text-slate-600 text-sm mb-6 leading-relaxed">
            Specify your Supabase endpoint and public client key. These are used strictly client-side to manage authentication queries securely.
          </p>

          <form onSubmit={handleSaveConfig} className="space-y-5" id="supabase-config-form">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                <Database className="w-3.5 h-3.5 text-slate-400" />
                Supabase Project URL
              </label>
              <input
                id="supabase-url-input"
                type="text"
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors bg-slate-50"
                placeholder="https://your-project.supabase.co"
                value={supabaseUrl}
                onChange={(e) => setSupabaseUrl(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                <Key className="w-3.5 h-3.5 text-slate-400" />
                Public Anon Key
              </label>
              <textarea
                id="supabase-key-input"
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-colors bg-slate-50 h-24 font-mono select-all resize-none"
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                value={supabaseAnonKey}
                onChange={(e) => setSupabaseAnonKey(e.target.value)}
              />
            </div>

            {error && (
              <div id="setup-error-card" className="flex items-start gap-2.5 bg-red-50 text-red-700 p-3.5 rounded-xl text-xs border border-red-100">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-500" />
                <span>{error}</span>
              </div>
            )}

            <button
              id="save-config-btn"
              type="submit"
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3.5 px-4 rounded-xl text-sm transition-colors shadow-sm cursor-pointer"
            >
              Connect to Supabase Database
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-100 flex items-start gap-3">
            <HelpCircle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-500 leading-relaxed">
              <span className="font-semibold text-slate-700 block mb-1">Where are these values located?</span>
              Go to <a href="https://supabase.com" target="_blank" rel="noreferrer" className="text-orange-500 hover:underline">Supabase Console</a> &rarr; Select your project &rarr; <span className="font-semibold text-slate-700">Project Settings</span> &rarr; <span className="font-semibold text-slate-700">API</span>. Find the URL under Project URL, and the public key under Project API keys.
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Regular Auth Screen
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 px-4 py-8 relative">
      {/* Top action to modify configuration */}
      <div className="absolute top-4 right-4">
        <button
          id="configure-db-btn"
          onClick={handleToggleConfig}
          className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 bg-white border border-slate-200 rounded-full px-3 py-1.5 shadow-sm transition hover:shadow-md cursor-pointer"
        >
          <Database className="w-3.5 h-3.5 text-slate-400" />
          <span>Configured Connection</span>
        </button>
      </div>

      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-100 shadow-xl overflow-hidden p-8 relative">
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-orange-500 to-amber-500"></div>
        
        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold text-orange-500 tracking-tight mb-2">
            Food<span className="text-slate-800">Fix</span>
          </h1>
          <p className="text-slate-500 text-sm">
            {authType === 'signup' 
              ? 'Create a secure account with Supabase' 
              : authType === 'magiclink' 
                ? 'Sign in passwordless with an email link' 
                : 'Sign in to access your culinary favorites'}
          </p>
        </div>

        <div className="flex bg-slate-100 p-1.5 rounded-2xl mb-6">
          <button
            id="tab-signin-btn"
            type="button"
            className={`w-1/3 text-center py-2.5 rounded-xl text-xs font-bold transition duration-200 cursor-pointer ${
              authType === 'signin' ? 'bg-white shadow text-slate-900' : 'text-slate-500 hover:text-slate-800'
            }`}
            onClick={() => {
              setAuthType('signin');
              setError(null);
              setSuccessMessage(null);
            }}
          >
            Sign In
          </button>
          <button
            id="tab-signup-btn"
            type="button"
            className={`w-1/3 text-center py-2.5 rounded-xl text-xs font-bold transition duration-200 cursor-pointer ${
              authType === 'signup' ? 'bg-white shadow text-slate-900' : 'text-slate-500 hover:text-slate-800'
            }`}
            onClick={() => {
              setAuthType('signup');
              setError(null);
              setSuccessMessage(null);
            }}
          >
            Sign Up
          </button>
          <button
            id="tab-magiclink-btn"
            type="button"
            className={`w-1/3 text-center py-2.5 rounded-xl text-xs font-bold transition duration-200 cursor-pointer ${
              authType === 'magiclink' ? 'bg-white shadow text-slate-900' : 'text-slate-500 hover:text-slate-800'
            }`}
            onClick={() => {
              setAuthType('magiclink');
              setError(null);
              setSuccessMessage(null);
            }}
          >
            Magic Link
          </button>
        </div>

        <form onSubmit={handleAuth} className="space-y-4" id="supabase-auth-form">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600 flex items-center gap-1">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              Email Address
            </label>
            <input
              id="auth-email-input"
              type="email"
              className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition bg-slate-50"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {authType !== 'magiclink' && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 flex items-center gap-1">
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password-input"
                  type={showPassword ? 'text' : 'password'}
                  className="w-full border border-slate-200 rounded-xl pl-4 pr-11 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition bg-slate-50"
                  placeholder={authType === 'signup' ? 'Choose a secure password' : 'Enter your password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required={authType !== 'magiclink'}
                />
                <button
                  id="toggle-password-visibility-btn"
                  type="button"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

           {error && (
            <div id="auth-error-card" className="flex items-start gap-2.5 bg-red-50 text-red-700 p-3.5 rounded-xl text-xs border border-red-100">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-500" />
              <span>{error}</span>
            </div>
          )}

          {successMessage && (
            <div id="auth-success-card" className="flex items-start gap-2.5 bg-green-50 text-green-700 p-3.5 rounded-xl text-xs border border-green-100">
              <CheckCircle className="w-4 h-4 mt-0.5 shrink-0 text-green-500" />
              <span>{successMessage}</span>
            </div>
          )}

          <button
            id="auth-submit-btn"
            type="submit"
            disabled={loading}
            className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-orange-400 text-white font-semibold py-3.5 px-4 rounded-xl text-sm transition-colors shadow-sm hover:shadow flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <div className="w-4.5 h-4.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Please wait...</span>
              </>
            ) : (
              <span>
                {authType === 'signup' 
                  ? 'Sign Up' 
                  : authType === 'magiclink' 
                    ? 'Send Magic Link' 
                    : 'Continue'}
              </span>
            )}
          </button>
        </form>

        <div className="my-6 flex items-center gap-3">
          <div className="h-px bg-slate-100 flex-1"></div>
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Or connect with</span>
          <div className="h-px bg-slate-100 flex-1"></div>
        </div>

        <button
          id="google-signin-btn"
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold py-3 px-4 rounded-xl text-xs transition shadow-sm hover:shadow flex items-center justify-center gap-2 cursor-pointer"
        >
          <Chrome className="w-4.5 h-4.5 text-red-500 shrink-0" />
          <span>Sign In with Google</span>
        </button>

        <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col gap-4 text-center">
          <div>
            <button
              id="toggle-sync-input-btn"
              type="button"
              onClick={() => setShowSyncInput(!showSyncInput)}
              className="text-xs text-slate-500 hover:text-orange-500 transition font-medium flex items-center justify-center gap-1 mx-auto cursor-pointer"
            >
              <Sparkles className="w-3 h-3 text-orange-400" />
              <span>{showSyncInput ? 'Hide Sandbox Session Sync' : 'Sandbox Session Token Sync'}</span>
            </button>
            
            {showSyncInput && (
              <form onSubmit={handleSyncSession} className="mt-3 text-left space-y-2 p-3 bg-slate-50 rounded-xl border border-slate-100" id="session-sync-form">
                <span className="text-[10px] text-slate-500 block leading-relaxed font-medium">
                  If redirect domains are restricted, sign in to the Shared App URL to copy your <strong>Checkpoint Sync Token</strong>, then paste it here:
                </span>
                <input
                  id="session-sync-token-input"
                  type="text"
                  placeholder="Paste sync token here: eyJhbG..."
                  value={sessionTokenInput}
                  onChange={(e) => setSessionTokenInput(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500"
                  required
                />
                <button
                  id="submit-sync-token-btn"
                  type="submit"
                  disabled={loading}
                  className="w-full bg-slate-800 hover:bg-slate-900 border border-transparent text-white font-bold py-1.5 px-3 rounded-lg text-xs transition cursor-pointer"
                >
                  Sync & Log In
                </button>
              </form>
            )}
          </div>

          <button
            id="setup-reset-btn"
            onClick={handleResetConfig}
            className="text-xs text-slate-400 hover:text-slate-600 transition"
          >
            Change Supabase Credentials
          </button>
        </div>
      </div>
    </div>
  );
};
