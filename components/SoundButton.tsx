import React from 'react';
import * as Icons from 'lucide-react';
import { SoundOption, SoundType } from '../types';
import { useLanguage } from '../services/LanguageContext';

interface SoundButtonProps {
  sound: SoundOption;
  isActive: boolean;
  onClick: () => void;
  size?: 'lg' | 'md' | 'sm';
}

const ShushIcon = ({ className, size }: { className?: string, size?: number }) => (
  <div
    className={`flex items-center justify-center ${className}`}
    style={{ width: size, height: size }}
  >
    <span className="text-[10px] font-bold leading-none">shh</span>
    <Icons.Music2 size={8} className="ml-0.5 -mt-1" strokeWidth={2} />
  </div>
);

export const SoundButton: React.FC<SoundButtonProps> = ({ sound, isActive, onClick, size = 'lg' }) => {
  const { t } = useLanguage();
  const IconComponent = sound.Icon || Icons.HelpCircle;

  // Size-based classes mapping for responsive grid layouts
  const sizeClasses = {
    lg: {
      btn: 'p-4 sm:p-5 rounded-[2.2rem]',
      glow: '-top-12 -left-12 w-24 h-24 blur-2xl',
      ring: 'rounded-[2.2rem]',
      iconWrap: 'mb-2 sm:mb-3 p-3.5 sm:p-4 rounded-[1.4rem] sm:rounded-[1.6rem]',
      icon: 'w-7 h-7 sm:w-8 sm:h-8',
      text: 'text-[11px] sm:text-xs tracking-wider',
      eq: 'h-3.5 mt-2 pb-0.5'
    },
    md: {
      btn: 'p-2.5 sm:p-3.5 rounded-[1.8rem]',
      glow: '-top-8 -left-8 w-20 h-20 blur-xl',
      ring: 'rounded-[1.8rem]',
      iconWrap: 'mb-1.5 sm:mb-2 p-2.5 sm:p-3 rounded-[1.1rem] sm:rounded-[1.3rem]',
      icon: 'w-5.5 h-5.5 sm:w-6.5 sm:h-6.5',
      text: 'text-[9.5px] sm:text-[11px] tracking-wide',
      eq: 'h-3 mt-1.5 pb-0.5'
    },
    sm: {
      btn: 'p-1.5 sm:p-2 rounded-[1.4rem]',
      glow: '-top-6 -left-6 w-16 h-16 blur-lg',
      ring: 'rounded-[1.4rem]',
      iconWrap: 'mb-1 sm:mb-1.5 p-1.5 sm:p-2 rounded-[0.8rem] sm:rounded-[1.0rem]',
      icon: 'w-4 h-4 sm:w-5 sm:h-5',
      text: 'text-[8px] sm:text-[9.5px] tracking-normal',
      eq: 'h-2.5 mt-1 pb-0.5'
    }
  }[size];

  return (
    <button
      aria-pressed={isActive}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`group relative flex flex-col items-center justify-center w-full h-full min-h-0 transition-all duration-500 overflow-hidden
        ${sizeClasses.btn}
        ${isActive
          ? 'bg-gradient-to-b from-slate-900 to-slate-950 border-orange-500/35 shadow-[0_12px_24px_-8px_rgba(253,186,116,0.25)] scale-[0.98]'
          : 'bg-slate-900/30 backdrop-blur-md border-white/5 hover:bg-slate-900/50 hover:border-white/10 active:scale-95'
        }`}
    >
      {/* Background Soft Glow Spot */}
      <div className={`absolute rounded-full transition-all duration-500 ${sizeClasses.glow} ${
        isActive ? 'bg-orange-500/10' : 'bg-transparent group-hover:bg-white/3'
      }`} />

      {/* Background Pulsing Ring for Active State */}
      {isActive && (
        <div className={`absolute inset-0 border-2 border-orange-500/15 animate-[ping_2s_infinite] ${sizeClasses.ring}`} />
      )}

      {/* Icon Wrapper */}
      <div className={`relative z-10 transition-all duration-500 ${sizeClasses.iconWrap} ${
        isActive 
          ? 'bg-orange-500 text-slate-950 scale-105 shadow-[0_0_20px_rgba(253,186,116,0.45)]' 
          : 'bg-slate-800/40 text-slate-400 group-hover:text-orange-200 group-hover:bg-slate-800/80 group-hover:scale-105'
      }`}>
        <IconComponent
          className={sizeClasses.icon}
          strokeWidth={isActive ? 2.5 : 1.5}
        />
      </div>

      {/* Label and Equalizer */}
      <div className="relative z-10 flex flex-col items-center max-w-full">
        <span className={`font-black uppercase text-center block truncate max-w-full transition-colors duration-300 ${sizeClasses.text} ${isActive ? 'text-orange-200' : 'text-slate-400 group-hover:text-slate-200'}`}>
          {t(sound.id as any)}
        </span>
        
        {/* Spotify-style Mini Equalizer Wave */}
        {isActive && (
          <div className={`flex items-end gap-[2px] ${sizeClasses.eq}`}>
            <div className="w-[2px] bg-orange-400 rounded-full animate-[sound-bar_0.8s_ease-in-out_infinite_alternate]" style={{ height: '35%', animationDelay: '0.1s' }} />
            <div className="w-[2px] bg-orange-400 rounded-full animate-[sound-bar_0.5s_ease-in-out_infinite_alternate]" style={{ height: '80%', animationDelay: '0.3s' }} />
            <div className="w-[2px] bg-orange-400 rounded-full animate-[sound-bar_0.7s_ease-in-out_infinite_alternate]" style={{ height: '50%', animationDelay: '0.5s' }} />
            <div className="w-[2px] bg-orange-400 rounded-full animate-[sound-bar_0.6s_ease-in-out_infinite_alternate]" style={{ height: '95%', animationDelay: '0.2s' }} />
          </div>
        )}
      </div>

      {/* Premium Glass reflection */}
      <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-white/3 to-transparent pointer-events-none" />
    </button>
  );
};
