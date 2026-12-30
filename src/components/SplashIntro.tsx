import React, { useEffect, useState } from 'react';
import { Play, ChevronLeft } from 'lucide-react';
import { INITIAL_LOCATIONS } from '../data/locations';
import { SOCOTRA_MEDIA } from '../data/socotraMedia';
import { SaqdriLogo } from './SaqdriLogo';

interface SplashIntroProps {
  onStart: () => void;
  isFirstTime: boolean;
}

const SLIDES = [
  {
    key: 'hadibo',
    titleAr: 'سواحل جزيرة سقطرى',
    subtitleAr: 'طبيعة فريدة وتاريخ عريق في قلب المحيط الهندي',
  },
  {
    key: 'hero_day',
    titleAr: 'أشجار دم الأخوين',
    subtitleAr: 'أشجار نادرة لا تنمو في أي مكان آخر على الأرض',
  },
  {
    key: 'mountains',
    titleAr: 'الجبال والأودية الشاهقة',
    subtitleAr: 'حيث يعانق الضباب القمم الصخرية والوديان الخضراء',
  },
  {
    key: 'coast',
    titleAr: 'سواحل وشواطئ فيروزية',
    subtitleAr: 'كثبان بيضاء ومياه صافية تمتد حتى الأفق',
  },
];

export const SplashIntro: React.FC<SplashIntroProps> = ({ onStart, isFirstTime }) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const [showLogoStage, setShowLogoStage] = useState(!isFirstTime);

  useEffect(() => {
    if (!isFirstTime || showLogoStage) return;
    const timer = window.setTimeout(() => {
      if (slideIdx >= SLIDES.length - 1) {
        setShowLogoStage(true);
      } else {
        setSlideIdx((prev) => prev + 1);
      }
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [isFirstTime, showLogoStage, slideIdx]);

  const activeSlide = SLIDES[slideIdx];
  const bgSrc = showLogoStage ? SOCOTRA_MEDIA.hero_day.src : SOCOTRA_MEDIA[activeSlide.key].src;

  return (
    <div className="relative min-h-[100svh] w-full overflow-hidden bg-[#0c1a15] text-[#f5ede0] flex flex-col justify-between">
      {/* Cinematic full-bleed background */}
      <img
        key={bgSrc}
        src={bgSrc}
        alt={activeSlide.titleAr}
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover animate-cin-zoom opacity-90 transition-opacity duration-700"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#091410]/95 via-[#091410]/45 to-[#091410]/40" />

      {/* Top Skip bar */}
      <div className="relative z-10 flex items-center justify-between px-5 pt-6 max-w-6xl w-full mx-auto">
        <span className="text-xs font-medium text-[#e4d5bc]/90 tracking-wide">
          {showLogoStage ? 'جزيرة سقطرى · اليمن' : `${slideIdx + 1} / ${SLIDES.length}`}
        </span>
        {!showLogoStage && (
          <button
            type="button"
            onClick={() => setShowLogoStage(true)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium text-[#f5ede0] bg-black/35 hover:bg-black/55 backdrop-blur-sm transition min-h-[40px] cursor-pointer"
          >
            <span>تخطي</span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center max-w-2xl mx-auto">
        {!showLogoStage ? (
          <div key={activeSlide.key} className="animate-fade-up space-y-3">
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-[#f8f2e7] leading-tight text-balance">
              {activeSlide.titleAr}
            </h1>
            <p className="text-base sm:text-lg text-[#e0d4be] max-w-lg mx-auto">
              {activeSlide.subtitleAr}
            </p>
          </div>
        ) : (
          <div className="animate-scale-pop flex flex-col items-center gap-7">
            <SaqdriLogo size="xl" showSlogan inverted />
            <div className="space-y-1.5 max-w-md">
              <p className="font-display text-xl sm:text-2xl font-bold text-[#f8f2e7] text-balance">
                هل أنت مستعد لاكتشاف أسرار سقطرى؟
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={onStart}
                className="w-full sm:w-auto min-w-[210px] min-h-[52px] px-8 py-3 rounded-2xl bg-[#b4382f] hover:bg-[#c94338] text-white font-display font-bold text-lg shadow-xl shadow-black/40 inline-flex items-center justify-center gap-2.5 transition active:scale-[0.98] cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>العب الآن</span>
              </button>
            </div>
            <p className="text-xs text-[#d0c1a8]/85">
              {INITIAL_LOCATIONS.length} اسماً أصلياً من سقطرى في مسار لعب موحّد
            </p>
          </div>
        )}
      </div>

      {/* Bottom progress dots for intro slides */}
      <div className="relative z-10 pb-8 flex items-center justify-center gap-2">
        {!showLogoStage ? (
          SLIDES.map((s, idx) => (
            <button
              key={s.key}
              type="button"
              onClick={() => {
                setSlideIdx(idx);
                if (idx === SLIDES.length - 1) setShowLogoStage(true);
              }}
              aria-label={`الشريحة ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                idx === slideIdx ? 'w-8 bg-[#d94e43]' : 'w-2 bg-white/40 hover:bg-white/60'
              }`}
            />
          ))
        ) : (
          <span className="text-xs text-[#d0c1a8]/75">
            ساقطري · {INITIAL_LOCATIONS.length} موقعاً حقيقياً في جزيرة سقطرى
          </span>
        )}
      </div>
    </div>
  );
};
