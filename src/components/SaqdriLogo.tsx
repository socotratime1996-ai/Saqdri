import React from 'react';

interface SaqdriLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showSlogan?: boolean;
  inverted?: boolean;
  className?: string;
}

export const SaqdriLogo: React.FC<SaqdriLogoProps> = ({
  size = 'md',
  showSlogan = false,
  inverted = false,
  className = '',
}) => {
  const dims =
    size === 'xl'
      ? { icon: 92, title: 'text-5xl sm:text-6xl', sub: 'text-sm sm:text-base' }
      : size === 'lg'
      ? { icon: 64, title: 'text-3xl', sub: 'text-sm' }
      : size === 'sm'
      ? { icon: 32, title: 'text-lg', sub: 'text-xs' }
      : { icon: 44, title: 'text-2xl', sub: 'text-xs' };

  const textColor = inverted ? 'text-[#f5ede0]' : 'text-[var(--text-primary)]';
  const subColor = inverted ? 'text-[#d9cbb3]' : 'text-[var(--text-muted)]';

  return (
    <div className={`inline-flex flex-col items-center gap-2 select-none ${className}`}>
      <div className={`inline-flex items-center gap-3 ${size === 'xl' ? 'flex-col gap-4' : ''}`}>
        <svg
          width={dims.icon}
          height={dims.icon}
          viewBox="0 0 120 120"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="shrink-0"
        >
          <circle
            cx="60"
            cy="60"
            r="54"
            fill={inverted ? '#143227' : 'var(--accent-forest)'}
            fillOpacity={inverted ? '0.88' : '0.95'}
            stroke="#c94338"
            strokeWidth="2.5"
            strokeOpacity="0.85"
          />
          <circle cx="60" cy="24" r="4.5" fill="#d94e43" />
          {/* Dragon Blood Tree umbrella canopy */}
          <path
            d="M22 57 C25 32, 95 32, 98 57 C83 50, 37 50, 22 57 Z"
            fill="#2d7a5b"
            stroke="#e5d5b3"
            strokeWidth="1.6"
            strokeOpacity="0.85"
          />
          {/* Branching trunk structure */}
          <path
            d="M60 92 L60 66 M60 72 L45 55 M60 72 L75 55 M52 63 L36 53 M68 63 L84 53 M55 67 L50 54 M65 67 L70 54"
            stroke="#e5d5b3"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path d="M40 93 Q60 85 80 93" stroke="#e5d5b3" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
        </svg>

        <div className={`flex flex-col ${size === 'xl' ? 'items-center text-center' : 'items-start'}`}>
          <span className={`font-display font-extrabold leading-none whitespace-nowrap ${dims.title} ${textColor}`}>
            ساقطري
          </span>
          {size !== 'sm' && (
            <span className={`text-xs font-medium tracking-wide whitespace-nowrap mt-1.5 ${subColor}`}>
              ألغاز أسماء جزيرة سقطرى
            </span>
          )}
        </div>
      </div>
      {showSlogan && (
        <p className={`text-center font-medium ${dims.sub} ${subColor}`}>
          اكتشف سقطرى، كلمةً تلو الأخرى
        </p>
      )}
    </div>
  );
};
