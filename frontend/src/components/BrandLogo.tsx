import React from 'react';

interface BrandLogoProps {
  variant?: 'emblem' | 'horizontal' | 'icon';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showSubtitle?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'horizontal',
  size = 'md',
  showSubtitle = false,
  className = ''
}) => {
  // Emblem variant (Authentic Circular Logo Badge matching IT Prep BD design)
  if (variant === 'emblem') {
    const sizeClasses = {
      sm: 'w-10 h-10 sm:w-11 sm:h-11',
      md: 'w-14 h-14 sm:w-16 sm:h-16',
      lg: 'w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28',
      xl: 'w-28 h-28 sm:w-36 sm:h-36 md:w-40 md:h-40'
    }[size];

    return (
      <svg
        viewBox="0 0 200 200"
        className={`${sizeClasses} ${className} shrink-0 select-none drop-shadow-md`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="IT Prep BD Logo"
      >
        <defs>
          {/* Circular Ring Gradient (Cyan to Emerald) */}
          <linearGradient id="emblemRingGrad" x1="15" y1="20" x2="185" y2="185" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00C0F0" />
            <stop offset="50%" stopColor="#00B4D8" />
            <stop offset="100%" stopColor="#00A86B" />
          </linearGradient>

          {/* Glow filter */}
          <filter id="bracketGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Outer Circular Navy Background Container */}
        <circle cx="100" cy="100" r="95" fill="#0A2540" />

        {/* Glowing Gradient Border Ring */}
        <circle
          cx="100"
          cy="100"
          r="90"
          stroke="url(#emblemRingGrad)"
          strokeWidth="6"
          fill="none"
        />

        {/* Code Brackets < and > */}
        <path
          d="M60 62 L40 78 L60 94"
          stroke="#00C0F0"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#bracketGlow)"
        />
        <path
          d="M140 62 L160 78 L140 94"
          stroke="#00A86B"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#bracketGlow)"
        />

        {/* Center "IT" */}
        <text
          x="100"
          y="90"
          textAnchor="middle"
          fill="#FFFFFF"
          style={{
            fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
            fontSize: '44px',
            fontWeight: 900,
            letterSpacing: '1.5px'
          }}
        >
          IT
        </text>

        {/* Wordmark "PrepBD" */}
        <g transform="translate(100, 120)">
          <text
            x="-5"
            y="0"
            textAnchor="end"
            fill="#FFFFFF"
            style={{
              fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
              fontSize: '25px',
              fontWeight: 800,
              letterSpacing: '-0.5px'
            }}
          >
            Prep
          </text>
          <text
            x="-3"
            y="0"
            textAnchor="start"
            fill="#00A86B"
            style={{
              fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
              fontSize: '25px',
              fontWeight: 800,
              letterSpacing: '-0.5px'
            }}
          >
            BD
          </text>
        </g>

        {/* Left Circuit Branch */}
        <path
          d="M48 132 H65 L76 139 H86"
          stroke="#00C0F0"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="48" cy="132" r="3" fill="#00C0F0" />
        <path
          d="M58 146 H72 L82 146"
          stroke="#00C0F0"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="72" cy="146" r="2.5" fill="#00C0F0" />

        {/* Green Checkmark Bubble Left */}
        <circle cx="56" cy="144" r="6.5" fill="#00A86B" />
        <path d="M53.5 144 L55.5 146 L58.5 142" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />

        {/* Center Target Rings & Arrow */}
        <circle cx="100" cy="140" r="14" stroke="#00C0F0" strokeWidth="2.2" fill="none" />
        <circle cx="100" cy="140" r="8" stroke="#00C0F0" strokeWidth="1.8" fill="none" />
        <circle cx="100" cy="140" r="2.5" fill="#00C0F0" />
        {/* Target Crosshairs */}
        <line x1="100" y1="123" x2="100" y2="126" stroke="#00C0F0" strokeWidth="1.8" />
        <line x1="100" y1="154" x2="100" y2="157" stroke="#00C0F0" strokeWidth="1.8" />
        {/* Arrow dart */}
        <path d="M104 136 L118 124" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M114 122 L120 122 L120 128" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

        {/* Right Circuit Branch */}
        <path
          d="M152 132 H135 L124 139 H114"
          stroke="#00A86B"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="152" cy="132" r="3" fill="#00A86B" />
        <path
          d="M142 146 H128 L118 146"
          stroke="#00A86B"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="128" cy="146" r="2.5" fill="#00A86B" />

        {/* Green Checkmark Bubble Right */}
        <circle cx="144" cy="144" r="6.5" fill="#00A86B" />
        <path d="M141.5 144 L143.5 146 L146.5 142" stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  // Icon Variant (Square/Circle App Icon)
  if (variant === 'icon') {
    const sizeClasses = {
      sm: 'w-9 h-9 sm:w-10 sm:h-10',
      md: 'w-12 h-12 sm:w-14 sm:h-14',
      lg: 'w-16 h-16 sm:w-18 sm:h-18',
      xl: 'w-22 h-22 sm:w-26 sm:h-26'
    }[size];

    return (
      <div
        className={`${sizeClasses} ${className} relative rounded-2xl bg-gradient-to-br from-[#00C0F0] via-[#00B4D8] to-[#00A86B] p-0.5 shadow-md shrink-0 flex items-center justify-center`}
      >
        <div className="w-full h-full bg-[#0A2540] rounded-[14px] flex items-center justify-center">
          <span className="font-extrabold text-white text-xs sm:text-sm tracking-tight flex items-center">
            <span className="text-[#00C0F0] font-black mr-0.5">&lt;</span>
            <span className="font-black text-white">IT</span>
            <span className="text-[#00A86B] font-black ml-0.5">&gt;</span>
          </span>
        </div>
      </div>
    );
  }

  // Horizontal Wordmark Variant
  const fontSizes = {
    sm: { bracket: 'text-base sm:text-lg', title: 'text-base sm:text-lg', sub: 'text-[11px] sm:text-xs' },
    md: { bracket: 'text-lg sm:text-xl', title: 'text-lg sm:text-xl md:text-2xl', sub: 'text-xs sm:text-sm' },
    lg: { bracket: 'text-2xl sm:text-3xl', title: 'text-2xl sm:text-3xl md:text-4xl', sub: 'text-sm sm:text-base' },
    xl: { bracket: 'text-3xl sm:text-4xl', title: 'text-4xl sm:text-5xl md:text-6xl', sub: 'text-base sm:text-lg' }
  }[size];

  return (
    <div className={`flex flex-col ${className} select-none`}>
      <div className="flex items-center gap-2">
        {/* Code brackets <IT> visual mark */}
        <div className={`flex items-center font-black tracking-tight ${fontSizes.bracket}`}>
          <span className="text-[#00C0F0] font-black">&lt;</span>
          <span className="text-[#0A2540] dark:text-white font-black px-0.5">IT</span>
          <span className="text-[#00A86B] font-black">&gt;</span>
        </div>

        {/* Wordmark PrepBD */}
        <div className={`flex items-baseline font-black tracking-tight ${fontSizes.title}`}>
          <span className="text-[#0A2540] dark:text-white font-extrabold">Prep</span>
          <span className="text-[#00A86B] font-extrabold ml-0.5">BD</span>
        </div>
      </div>

      {showSubtitle && (
        <div className="mt-1 flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
          <span className="h-0.5 w-3 bg-[#00A86B]" />
          <span className="w-1.5 h-1.5 rounded-full bg-[#00C0F0]" />
          <span className="h-0.5 w-3 bg-[#00A86B]" />
          <span className={`${fontSizes.sub} font-semibold text-slate-700 dark:text-slate-300 ml-1`}>
            IT Job Preparation &amp; Customized Exam App
          </span>
        </div>
      )}
    </div>
  );
};
