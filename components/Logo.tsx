
import React from 'react';

const Logo: React.FC<{ className?: string }> = ({ className = "w-10 h-10" }) => {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="relative group">
        <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-pink-500 rounded-xl blur opacity-25 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
        <svg viewBox="0 0 100 100" className="relative w-12 h-12 drop-shadow-sm">
          <rect x="20" y="20" width="60" height="60" rx="16" fill="#4F46E5" />
          <path d="M40 40 Q50 30 60 40 Q70 50 60 60 Q50 70 40 60 Q30 50 40 40" fill="none" stroke="white" strokeWidth="6" strokeLinecap="round" />
          <circle cx="50" cy="50" r="6" fill="#FACC15" />
          <path d="M75 25 L85 15" stroke="#F472B6" strokeWidth="4" strokeLinecap="round" />
          <circle cx="85" cy="15" r="3" fill="#F472B6" />
        </svg>
      </div>
      <span className="font-fredoka text-3xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-indigo-900">
        Doodle<span className="text-indigo-400">Box</span>
      </span>
    </div>
  );
};

export default Logo;
