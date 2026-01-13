
import React from 'react';
import { Key, Sparkles } from 'lucide-react';
import Logo from './Logo';

interface HeaderProps {
  onSelectKey: () => void;
  hasKey: boolean;
}

const Header: React.FC<HeaderProps> = ({ onSelectKey, hasKey }) => {
  return (
    <header className="sticky top-0 z-50 px-6 py-4">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4 bg-white/70 backdrop-blur-xl border border-white/40 shadow-[0_8px_32px_0_rgba(31,38,135,0.07)] rounded-[2rem] p-4 md:px-8">
        <Logo />
        
        <div className="flex items-center gap-4">
          <div className="hidden lg:flex items-center gap-2 text-indigo-500/60 font-medium text-sm">
            <Sparkles className="w-4 h-4" />
            <span>AI-Powered Coloring Pages</span>
          </div>
          
          <button
            onClick={onSelectKey}
            className={`group relative flex items-center gap-2 px-6 py-2.5 rounded-full font-bold transition-all overflow-hidden ${
              hasKey 
                ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' 
                : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200'
            }`}
          >
            <div className={`absolute inset-0 bg-gradient-to-r from-indigo-400 to-blue-400 transition-transform duration-500 ${hasKey ? 'translate-y-full' : 'translate-y-full group-hover:translate-y-0 opacity-20'}`}></div>
            <Key className={`w-4 h-4 transition-transform ${!hasKey && 'group-hover:rotate-12'}`} />
            <span className="relative z-10 text-sm">
              {hasKey ? 'Magic Active' : 'Activate Magic Key'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
