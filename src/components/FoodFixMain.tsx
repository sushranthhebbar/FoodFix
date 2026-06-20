import { useState } from 'react';
import { categories, foodItems } from '../data';
import { SearchBar } from './SearchBar';
import { FoodGrid } from './FoodGrid';
import { SupportChat } from './SupportChat';
import { supabase } from '../lib/supabase';
import { LogOut, User, MapPin, Check, Sparkles } from 'lucide-react';

interface FoodFixMainProps {
  user: any;
  session?: any;
}

export const FoodFixMain = ({ user, session }: FoodFixMainProps) => {
  const [copied, setCopied] = useState(false);

  const handleSignOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
  };

  const handleCopySyncToken = () => {
    if (!session) return;
    const syncToken = `${session.access_token}|${session.refresh_token}`;
    navigator.clipboard.writeText(syncToken);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  // Use email prefix as nickname
  const displayName = user?.email ? user.email.split('@')[0] : 'Gastronomer';
  const displayEmail = user?.email || '';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      <nav className="bg-white border-b border-slate-100 py-4 px-8 flex justify-between items-center sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-6">
          <h1 className="text-2xl font-bold text-orange-500 tracking-tight">Food<span className="text-slate-800">Fix</span></h1>
          
          <div className="hidden md:flex items-center gap-1 text-slate-500 text-xs font-semibold bg-slate-100 px-3 py-1.5 rounded-full">
            <MapPin className="w-3.5 h-3.5 text-orange-500" />
            <span>Delivering to Home</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="w-7 h-7 rounded-xl bg-orange-500 text-white flex items-center justify-center font-bold text-xs select-none">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-bold text-slate-800 capitalize leading-none mb-0.5">{displayName}</span>
              <span className="text-[10px] text-slate-400 font-medium leading-none max-w-[120px] truncate">{displayEmail}</span>
            </div>
          </div>

          <button
            id="nav-logout-btn"
            onClick={handleSignOut}
            className="flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 px-4 py-2.5 rounded-xl font-bold text-xs transition cursor-pointer"
            title="Log Out"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </nav>

      <header className="py-12 bg-orange-50 text-center px-4 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-32 h-32 bg-orange-100/40 rounded-full blur-2xl -translate-x-12 -translate-y-12"></div>
        <div className="absolute bottom-0 right-0 w-48 h-48 bg-orange-100/40 rounded-full blur-3xl translate-x-12 translate-y-12"></div>
        
        <div className="max-w-2xl mx-auto relative">
          <span className="text-xs font-bold text-orange-600 bg-orange-100 px-3 py-1 rounded-full uppercase tracking-wider mb-3 inline-block">
            Premium Food Concierge
          </span>
          <h2 className="text-4xl font-extrabold text-slate-900 mb-6 tracking-tight">
            Hungry, <span className="capitalize text-orange-500">{displayName}</span>? We've got you.
          </h2>
          <SearchBar />
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-8 py-8">
        <section className="mb-12">
          <div className="flex gap-6 overflow-x-auto pb-4 justify-between select-none scrollbar-none">
            {categories.map(c => (
              <button key={c.id} className="flex flex-col items-center gap-2 min-w-[96px] bg-white p-4 rounded-2xl border border-slate-100 hover:border-orange-200 transition shadow-sm hover:shadow-md cursor-pointer">
                <span className="text-3xl">{c.icon}</span>
                <span className="font-semibold text-xs text-slate-600">{c.name}</span>
              </button>
            ))}
          </div>
        </section>

        <section>
          <h3 className="text-2xl font-bold text-slate-900 mb-6">Popular near you</h3>
          <FoodGrid items={foodItems} />
        </section>
      </main>

      {/* Dev Session Sync Banner */}
      {session && (
        <div className="max-w-7xl mx-auto px-8 mb-4">
          <div className="bg-slate-100 border border-slate-200/60 rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div className="flex gap-2.5 items-start">
              <span className="bg-orange-100 text-orange-600 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider mt-0.5 animate-pulse shrink-0">
                Sandbox Dev Checkpoint
              </span>
              <div>
                <p className="text-xs font-bold text-slate-800">Local Sandbox Session Synchronization</p>
                <p className="text-[10px] text-slate-500 max-w-xl leading-relaxed mt-0.5">
                  Since the sandboxed preview environment has partitioned cross-domain security restrictions, you can copy this sync token and paste it into other frames/environments to log in instantly.
                </p>
              </div>
            </div>
            
            <button
              id="copy-sync-token-btn"
              onClick={handleCopySyncToken}
              className={`text-xs font-bold px-4 py-2 rounded-xl transition duration-200 flex items-center gap-1.5 shrink-0 cursor-pointer ${
                copied 
                  ? 'bg-emerald-500 text-white shadow-sm' 
                  : 'bg-white border border-slate-200 hover:border-orange-300 text-slate-700 hover:text-orange-500'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Token Copied!</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-orange-500" />
                  <span>Copy Sync Token</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
      
      <SupportChat />
    </div>
  );
};
