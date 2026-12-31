import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  ChevronLeft,
  Compass,
  Flame,
  Gift,
  Map,
  Moon,
  Play,
  RotateCcw,
  Search,
  Shield,
  Shuffle,
  Star,
  Sun,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ACHIEVEMENTS } from '../data/worldsAndLevels';
import type {
  AchievementDef,
  Difficulty,
  GameLevel,
  GameScreen,
  LeaderboardEntry,
  PlayerProgress,
  PlayerSettings,
  SocotraLocation,
  ThemeMode,
} from '../types/game';
import { getPlayerRank, getTodayKey, getTotalStars, isWeekendDay } from '../utils/storage';
import { PWAInstallButton } from './PWAInstallButton';
import { SafeImage } from './SafeImage';
import { SaqdriLogo } from './SaqdriLogo';

const DIFFICULTY_TIERS: Array<{
  id: Difficulty;
  titleAr: string;
  subtitleAr: string;
  ruleAr: string;
  imageKey: string;
}> = [
  {
    id: 'easy',
    titleAr: 'سهل',
    subtitleAr: 'أسماء قصيرة ومباشرة للمبتدئين.',
    ruleAr: 'حتى 4 أحرف',
    imageKey: 'hero_day',
  },
  {
    id: 'medium',
    titleAr: 'متوسط',
    subtitleAr: 'أسماء متوسطة الطول وتحديات متنوعة.',
    ruleAr: '5 أحرف',
    imageKey: 'hadibo',
  },
  {
    id: 'hard',
    titleAr: 'صعب',
    subtitleAr: 'أسماء أطول أو مكونة من كلمتين.',
    ruleAr: '6 أحرف أو مركبة',
    imageKey: 'mountains',
  },
  {
    id: 'expert',
    titleAr: 'خبير',
    subtitleAr: 'تركيبات طويلة مع تحديات زمنية.',
    ruleAr: '7 أحرف فأكثر',
    imageKey: 'hero_night',
  },
];

/* ================================================================
 * MAIN MENU SCREEN
 * ================================================================ */
interface MainMenuProps {
  progress: PlayerProgress;
  settings: PlayerSettings;
  levels: GameLevel[];
  locations: SocotraLocation[];
  dailyLocation: SocotraLocation;
  canClaimDailyLogin: boolean;
  onClaimDailyLogin: () => void;
  onPlayNext: () => void;
  onPlayRandom: () => void;
  onNavigate: (screen: GameScreen, difficultyFilter?: Difficulty | 'all') => void;
  onToggleTheme: (mode: ThemeMode) => void;
}

export const MainMenuScreen: React.FC<MainMenuProps> = ({
  progress,
  settings,
  levels,
  locations,
  dailyLocation,
  canClaimDailyLogin,
  onClaimDailyLogin,
  onPlayNext,
  onPlayRandom,
  onNavigate,
  onToggleTheme,
}) => {
  const totalStars = getTotalStars(progress);
  const completedCount = Object.keys(progress.completedLevels).length;
  const rank = getPlayerRank(progress.xp);
  const heroKey = settings.theme === 'night' ? 'hero_night' : 'hero_day';
  const todayDone = progress.dailyChallengeCompletedDate === getTodayKey();

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Hero Focal Card */}
      <section className="relative rounded-3xl overflow-hidden border border-[var(--border-subtle)] min-h-[300px] sm:min-h-[360px] flex flex-col justify-end">
        <SafeImage
          photoKey={heroKey}
          alt="مشهد زخرفي عام لأشجار دم الأخوين في سقطرى"
          className="absolute inset-0 w-full h-full"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#091410]/92 via-[#091410]/45 to-[#091410]/20" />

        <div className="relative z-10 flex items-start justify-between p-5 sm:p-7 flex-1">
          <div className="text-white/90 text-xs font-medium">
            {rank.titleAr} · المستوى {rank.level}
          </div>
          <button
            type="button"
            onClick={() => onToggleTheme(settings.theme === 'day' ? 'night' : 'day')}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-black/40 hover:bg-black/60 backdrop-blur-sm text-white text-xs font-medium transition cursor-pointer"
          >
            {settings.theme === 'day' ? (
              <>
                <Moon className="w-4 h-4" />
                <span>الوضع الليلي</span>
              </>
            ) : (
              <>
                <Sun className="w-4 h-4" />
                <span>الوضع النهاري</span>
              </>
            )}
          </button>
        </div>

        <div className="relative z-10 p-5 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="space-y-2 text-white max-w-xl">
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold leading-tight text-balance">
              اكتشف سقطرى، كلمةً تلو الأخرى
            </h1>
            <p className="text-sm sm:text-base text-[#e6dac3]">
              رحلة عبر جزيرة سقطرى: حديبو ← قلنسية ← إرسل · {completedCount} من {levels.length} مستوى · {totalStars}★
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onPlayNext}
              className="min-h-[54px] px-7 py-3 rounded-2xl bg-[#b4382f] hover:bg-[#c94338] text-white font-display font-bold text-lg shadow-xl shadow-black/30 inline-flex items-center justify-center gap-2.5 transition active:scale-[0.98] cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>{completedCount === 0 ? 'ابدأ الرحلة من حديبو' : completedCount >= levels.length ? 'مراجعة الرحلة' : 'متابعة الرحلة'}</span>
            </button>
            <button
              type="button"
              onClick={onPlayRandom}
              className="min-h-[54px] px-5 py-3 rounded-2xl bg-black/45 hover:bg-black/65 backdrop-blur-sm border border-white/25 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer"
            >
              <Shuffle className="w-4 h-4" />
              <span>لغز عشوائي</span>
            </button>
          </div>
        </div>
      </section>

      {/* Daily Login Reward strip */}
      {canClaimDailyLogin && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#d9a441]/20 text-[#b88625] dark:text-[#f0c766] flex items-center justify-center shrink-0">
              <Gift className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-[var(--text-primary)]">
                مكافأة الدخول اليومي جاهزة
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                احصل على +50 عملة ذهبية وحافظ على سلسلة أيامك المتتالية ({progress.streak} يوم).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClaimDailyLogin}
            className="w-full sm:w-auto min-h-[44px] px-5 rounded-xl bg-[var(--accent-forest)] hover:bg-[var(--accent-forest-hover)] text-white font-semibold text-sm transition cursor-pointer"
          >
            استلام +50 عملة
          </button>
        </section>
      )}

      {/* Primary Navigation Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigate('worlds')}
          className="text-right rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-forest)] p-5 space-y-2 transition active:scale-[0.99] cursor-pointer"
        >
          <Compass className="w-6 h-6 text-[var(--accent-forest)] dark:text-[#7ed4ab]" />
          <div className="font-display font-bold text-base text-[var(--text-primary)]">درجات الصعوبة</div>
          <div className="text-xs text-[var(--text-muted)]">حسب تعقيد الكلمة</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('map', 'all')}
          className="text-right rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-forest)] p-5 space-y-2 transition active:scale-[0.99] cursor-pointer"
        >
          <Map className="w-6 h-6 text-[var(--accent-ocean)]" />
          <div className="font-display font-bold text-base text-[var(--text-primary)]">خريطة الرحلة</div>
          <div className="text-xs text-[var(--text-muted)]">{locations.length} مرحلة · {locations.length * 7} قسماً · {levels.length} لغز</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('daily')}
          className="text-right rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-crimson)] p-5 space-y-2 transition active:scale-[0.99] cursor-pointer"
        >
          <Calendar className="w-6 h-6 text-[var(--accent-crimson)]" />
          <div className="font-display font-bold text-base text-[var(--text-primary)]">التحدي اليومي</div>
          <div className="text-xs text-[var(--text-muted)]">
            {todayDone ? 'مكتمل اليوم' : `لغز اليوم · ${dailyLocation.name.length} أحرف`}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('achievements')}
          className="text-right rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-forest)] p-5 space-y-2 transition active:scale-[0.99] cursor-pointer"
        >
          <Award className="w-6 h-6 text-[#c69f63]" />
          <div className="font-display font-bold text-base text-[var(--text-primary)]">الإنجازات</div>
          <div className="text-xs text-[var(--text-muted)]">
            {progress.unlockedAchievementIds.length} / {ACHIEVEMENTS.length} شارة
          </div>
        </button>
      </section>

      {/* Word Complexity Tiers Preview (zero geographical classification) */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            العب حسب صعوبة الكلمة
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('map', 'all')}
            className="text-xs font-semibold text-[var(--accent-forest)] dark:text-[#7ed4ab] hover:underline cursor-pointer"
          >
            عرض جميع المستويات
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {DIFFICULTY_TIERS.map((tier) => {
            const tierLevels = levels.filter((l) => l.difficulty === tier.id);
            const done = tierLevels.filter((l) => progress.completedLevels[l.id]).length;
            const pct = tierLevels.length ? Math.round((done / tierLevels.length) * 100) : 0;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => onNavigate('map', tier.id)}
                className="text-right rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-forest)] p-5 space-y-3 transition cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span>{tier.ruleAr}</span>
                  <span className="font-mono-num">{done}/{tierLevels.length}</span>
                </div>
                <div className="font-display font-extrabold text-xl text-[var(--text-primary)]">
                  {tier.titleAr}
                </div>
                <div className="h-1.5 rounded-full bg-[var(--bg-surface-muted)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent-forest)] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <footer
        dir="rtl"
        className="pt-2 pb-1 text-center text-xs font-medium text-[var(--text-muted)] tracking-normal select-none"
      >
        المنشئ: سالم الفليتي
      </footer>
    </div>
  );
};

/* ================================================================
 * UNIFIED DIFFICULTY TIERS SCREEN (replaces terrain-based Worlds)
 * ================================================================ */
interface WorldsScreenProps {
  levels: GameLevel[];
  progress: PlayerProgress;
  onOpenDifficulty: (difficulty: Difficulty | 'all') => void;
  onPlayRandom: () => void;
}

export const WorldsScreen: React.FC<WorldsScreenProps> = ({
  levels,
  progress,
  onOpenDifficulty,
  onPlayRandom,
}) => {
  const totalStars = getTotalStars(progress);

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
            درجات الصعوبة الموحّدة
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            تُعامل جميع أسماء مواقع سقطرى بالتساوي؛ يعتمد التدرج على طول الكلمة وتعقيد الحروف فقط.
          </p>
        </div>
        <button
          type="button"
          onClick={onPlayRandom}
          className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-[var(--accent-forest)] text-white text-sm font-semibold cursor-pointer"
        >
          <Shuffle className="w-4 h-4" />
          <span>تشغيل لغز عشوائي</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {DIFFICULTY_TIERS.map((tier) => {
          const tierLevels = levels.filter((l) => l.difficulty === tier.id);
          const done = tierLevels.filter((l) => progress.completedLevels[l.id]).length;
          const starsEarned = tierLevels.reduce((s, l) => s + (progress.completedLevels[l.id]?.stars ?? 0), 0);
          const maxStars = tierLevels.length * 3;
          const pct = tierLevels.length ? Math.round((done / tierLevels.length) * 100) : 0;

          return (
            <div
              key={tier.id}
              className="rounded-3xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col justify-between"
            >
              <div className="relative h-36 w-full">
                <SafeImage
                  photoKey={tier.imageKey}
                  alt="خلفية زخرفية من سقطرى"
                  className="w-full h-full"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/40 to-transparent" />
                <div className="absolute bottom-3 right-5 left-5 text-white">
                  <div className="text-xs text-white/80">{tier.ruleAr}</div>
                  <h2 className="font-display text-2xl font-extrabold">{tier.titleAr}</h2>
                </div>
              </div>

              <div className="p-5 flex flex-col gap-4 flex-1 justify-between">
                <div className="space-y-2.5">
                  <p className="text-sm text-[var(--text-secondary)]">{tier.subtitleAr}</p>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-[var(--text-muted)] font-mono-num">
                      <span>التقدم: {done}/{tierLevels.length} مستوى</span>
                      <span>{starsEarned}/{maxStars}★</span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--bg-surface-muted)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--accent-forest)] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenDifficulty(tier.id)}
                  className="w-full min-h-[46px] rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 transition cursor-pointer bg-[var(--accent-forest)] hover:bg-[var(--accent-forest-hover)] text-white"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>عرض مستويات {tier.titleAr}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="text-center text-xs text-[var(--text-muted)] font-mono-num">
        إجمالي النجوم المكتسبة: {totalStars}★
      </div>
    </div>
  );
};

/* ================================================================
 * DAILY & WEEKEND CHALLENGE + LEADERBOARD SCREEN
 * ================================================================ */
interface DailyScreenProps {
  dailyLocation: SocotraLocation;
  progress: PlayerProgress;
  leaderboard: LeaderboardEntry[];
  leaderboardEnabled: boolean;
  onStartDaily: () => void;
  onStartWeekend: () => void;
}

export const DailyChallengeScreen: React.FC<DailyScreenProps> = ({
  dailyLocation,
  progress,
  leaderboard,
  leaderboardEnabled,
  onStartDaily,
  onStartWeekend,
}) => {
  const today = getTodayKey();
  const dailyDone = progress.dailyChallengeCompletedDate === today;
  const weekendActive = isWeekendDay();
  const weekendDone = progress.weekendChallengeCompletedKey === today;

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
          التحدي اليومي ولوحة المتصدرين
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-0.5">
          لغز متجدد يومياً، وسلسلة أيام متواصلة، ومنافسة أسبوعية.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Calendar className="w-4 h-4 text-[var(--accent-crimson)]" />
              تحدي اليوم · {today}
            </span>
            <span className="inline-flex items-center gap-1 font-mono-num">
              <Flame className="w-4 h-4 text-[#d97724]" />
              سلسلة {progress.streak} يوم
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            {dailyDone ? `أنجزت لغز اليوم: ${dailyLocation.name}` : 'لغز الاسم اليومي'}
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {dailyDone
              ? 'عد غداً لاكتشاف اسم جديد والحفاظ على سلسلتك اليومية.'
              : 'مكافأة مضاعفة: +100 عملة ذهبية و+120 نقطة خبرة عند إتمام التحدي اليوم.'}
          </p>
          <button
            type="button"
            disabled={dailyDone}
            onClick={onStartDaily}
            className="w-full min-h-[48px] rounded-2xl bg-[var(--accent-crimson)] hover:bg-[var(--accent-crimson-hover)] disabled:opacity-45 disabled:cursor-not-allowed text-white font-display font-bold transition cursor-pointer"
          >
            {dailyDone ? 'مكتمل لهذا اليوم' : 'ابدأ تحدي اليوم'}
          </button>
        </div>

        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Trophy className="w-4 h-4 text-[#c69f63]" />
              تحدي نهاية الأسبوع
            </span>
            <span>{weekendActive ? 'نشط الآن' : 'سباق الوقت'}</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            تحدي السرعة الموحّد
          </h2>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            اكتشف أكبر عدد ممكن من أسماء سقطرى قبل انتهاء المؤقت (75 ثانية) لكسب +140 عملة إضافية.
          </p>
          <button
            type="button"
            onClick={onStartWeekend}
            className="w-full min-h-[48px] rounded-2xl bg-[var(--accent-forest)] hover:bg-[var(--accent-forest-hover)] text-white font-display font-bold transition cursor-pointer"
          >
            {weekendDone ? 'العب مجدداً لتحطيم رقمك' : 'ابدأ تحدي السرعة'}
          </button>
        </div>
      </div>

      {leaderboardEnabled && (
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-lg text-[var(--text-primary)]">
                لوحة المتصدرين الأسبوعية
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                تُحفظ النتائج محلياً على هذا الجهاز.
              </p>
            </div>
            <span className="text-xs font-mono-num text-[var(--text-muted)]">
              أعلى نتيجة لك: {progress.totalScore}
            </span>
          </div>

          {leaderboard.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--text-muted)]">
              أكمل أول مستوى لتظهر نتيجتك في لوحة المتصدرين.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {leaderboard.map((entry, idx) => (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between gap-4 px-5 py-3.5 ${
                    entry.isCurrentPlayer ? 'bg-[var(--accent-forest)]/8' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 text-center font-mono-num font-bold text-sm text-[var(--text-muted)]">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[var(--text-primary)] truncate">
                        {entry.playerName}
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {entry.levelCount} مستويات · {entry.stars}★ · سلسلة {entry.streak} يوم
                      </div>
                    </div>
                  </div>
                  <div className="font-mono-num font-bold text-base text-[var(--text-primary)] shrink-0">
                    {entry.score}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

/* ================================================================
 * PROFILE & STATS SCREEN
 * ================================================================ */
interface ProfileScreenProps {
  progress: PlayerProgress;
  locations: SocotraLocation[];
  levels: GameLevel[];
  onRename: (name: string) => void;
  onNavigateAdmin: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  progress,
  locations,
  levels,
  onRename,
  onNavigateAdmin,
}) => {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(progress.playerName);
  const rank = getPlayerRank(progress.xp);
  const totalStars = getTotalStars(progress);
  const pct = Math.min(100, Math.round((rank.currentProgress / rank.nextLevelXp) * 100));

  return (
    <div className="space-y-6 animate-fade-up max-w-4xl mx-auto">
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[var(--accent-forest)] text-white flex items-center justify-center shrink-0">
              <User className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              {editing ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (draftName.trim()) onRename(draftName.trim());
                    setEditing(false);
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={draftName}
                    maxLength={28}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
                    aria-label="اسم اللاعب"
                  />
                  <button
                    type="submit"
                    className="min-h-[40px] px-4 rounded-xl bg-[var(--accent-forest)] text-white text-xs font-semibold cursor-pointer"
                  >
                    حفظ
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
                    {progress.playerName}
                  </h1>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(progress.playerName);
                      setEditing(true);
                    }}
                    className="text-xs text-[var(--accent-ocean)] hover:underline cursor-pointer"
                  >
                    تعديل
                  </button>
                </div>
              )}
              <p className="text-sm text-[var(--text-secondary)]">
                {rank.titleAr} · المستوى {rank.level} · <span className="font-mono-num">{progress.xp}</span> نقطة خبرة
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onNavigateAdmin}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl border border-[var(--border-subtle)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition cursor-pointer"
          >
            <Shield className="w-4 h-4" />
            <span>لوحة الإدارة</span>
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-[var(--text-muted)] font-mono-num">
            <span>التقدم نحو المستوى {rank.level + 1}</span>
            <span>{rank.currentProgress} / {rank.nextLevelXp} خبرة</span>
          </div>
          <div className="h-2.5 rounded-full bg-[var(--bg-surface-muted)] overflow-hidden">
            <div className="h-full rounded-full bg-[var(--accent-crimson)] transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        {[
          { label: 'إجمالي النقاط', value: progress.totalScore },
          { label: 'النجوم المكتسبة', value: `${totalStars} / ${levels.length * 3}` },
          { label: 'العملات الذهبية', value: progress.coins },
          { label: 'الأسماء المكتشفة', value: `${progress.discoveredLocationIds.length} / ${locations.length}` },
          { label: 'سلسلة الأيام', value: `${progress.streak} يوم` },
          { label: 'أفضل تحدي وقت', value: progress.bestTimeAttackScore },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
            <div className="text-xs text-[var(--text-muted)]">{stat.label}</div>
            <div className="font-mono-num text-2xl font-bold text-[var(--text-primary)] mt-1">{stat.value}</div>
          </div>
        ))}
      </div>

      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-3">
        <h2 className="font-display font-bold text-lg text-[var(--text-primary)]">
          سجل الأسماء المكتشفة ({progress.discoveredLocationIds.length})
        </h2>
        {progress.discoveredLocationIds.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">ابدأ اللعب لتسجيل أول اسم موقع مكتشف.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {progress.discoveredLocationIds.map((id) => {
              const loc = locations.find((l) => l.id === id);
              if (!loc) return null;
              return (
                <span
                  key={id}
                  className="text-sm font-medium text-[var(--text-primary)] bg-[var(--bg-surface-muted)] px-3 py-1.5 rounded-xl"
                >
                  {loc.name}
                </span>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

/* ================================================================
 * ACHIEVEMENTS SCREEN
 * ================================================================ */
interface AchievementsScreenProps {
  progress: PlayerProgress;
}

export function computeAchievementValue(ach: AchievementDef, progress: PlayerProgress, _levels: GameLevel[]): number {
  switch (ach.id) {
    case 'first_step':
    case 'world_clear_1':
    case 'master_20':
      return Object.keys(progress.completedLevels).length;
    case 'explorer_5':
    case 'explorer_15':
      return progress.discoveredLocationIds.length;
    case 'perfect_3':
    case 'perfect_10':
      return Object.values(progress.completedLevels).filter((l) => l.stars === 3).length;
    case 'streak_3':
      return progress.streak;
    case 'picture_master':
      return progress.pictureWins;
    case 'speed_runner':
      return progress.timeAttackWins;
    default:
      return 0;
  }
}

export const AchievementsScreen: React.FC<AchievementsScreenProps & { levels: GameLevel[] }> = ({
  progress,
  levels,
}) => {
  return (
    <div className="space-y-5 animate-fade-up max-w-4xl mx-auto">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
          الإنجازات والأوسمة
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-0.5">
          حصلت على {progress.unlockedAchievementIds.length} من أصل {ACHIEVEMENTS.length} شارة
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {ACHIEVEMENTS.map((ach) => {
          const unlocked = progress.unlockedAchievementIds.includes(ach.id);
          const current = Math.min(ach.target, computeAchievementValue(ach, progress, levels));
          const pct = Math.round((current / ach.target) * 100);
          return (
            <div
              key={ach.id}
              className={`rounded-2xl border p-5 space-y-3 ${
                unlocked
                  ? 'border-[#d9a441]/55 bg-[var(--bg-surface)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 opacity-85'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                      unlocked
                        ? 'bg-[#d9a441]/20 text-[#b88625] dark:text-[#f0c766]'
                        : 'bg-[var(--bg-surface-muted)] text-[var(--text-muted)]'
                    }`}
                  >
                    <Star className={`w-5 h-5 ${unlocked ? 'fill-current' : ''}`} />
                  </div>
                  <div>
                    <h2 className="font-display font-bold text-base text-[var(--text-primary)]">{ach.titleAr}</h2>
                    <p className="text-xs text-[var(--text-secondary)]">{ach.descriptionAr}</p>
                  </div>
                </div>
                <span className="text-xs font-mono-num text-[#c69f63] font-semibold shrink-0">
                  +{ach.rewardCoins}
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs text-[var(--text-muted)] font-mono-num">
                  <span>{unlocked ? 'مكتمل' : 'قيد التقدم'}</span>
                  <span>{current} / {ach.target}</span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--bg-surface-muted)] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${unlocked ? 'bg-[#d9a441]' : 'bg-[var(--accent-forest)]'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ================================================================
 * SETTINGS SCREEN
 * ================================================================ */
interface SettingsScreenProps {
  settings: PlayerSettings;
  locations: SocotraLocation[];
  onChange: (next: PlayerSettings) => void;
  onReplayIntro: () => void;
  onOpenAdmin: () => void;
  onResetProgress: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  locations,
  onChange,
  onReplayIntro,
  onOpenAdmin,
  onResetProgress,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [guideQuery, setGuideQuery] = useState('');

  if (showGuide) {
    const trimmed = guideQuery.trim();
    const sortedNames = [...locations].sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    const filtered = trimmed
      ? sortedNames.filter((loc) => loc.name.includes(trimmed))
      : sortedNames;

    return (
      <div className="space-y-5 animate-fade-up max-w-2xl mx-auto">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setShowGuide(false);
              setGuideQuery('');
            }}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة إلى الإعدادات</span>
          </button>

          <span className="inline-flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs sm:text-sm font-semibold text-[var(--text-primary)] font-mono-num">
            <span>إجمالي المناطق:</span>
            <strong className="text-[var(--accent-forest)] dark:text-[#7ed4ab]">{locations.length}</strong>
          </span>
        </div>

        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] inline-flex items-center gap-2.5">
            <BookOpen className="w-6 h-6 text-[var(--accent-forest)] dark:text-[#7ed4ab]" />
            <span>دليل مناطق سقطرى</span>
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            مرجع للقراءة فقط يضم جميع أسماء مناطق سقطرى المعتمدة في اللعبة كما تُكتب بالضبط.
          </p>
        </div>

        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none w-4 h-4 text-[var(--text-muted)] absolute right-3.5 top-1/2 -translate-y-1/2"
            />
            <input
              type="search"
              value={guideQuery}
              onChange={(e) => setGuideQuery(e.target.value)}
              placeholder="ابحث عن اسم المنطقة..."
              aria-label="ابحث عن اسم المنطقة"
              dir="rtl"
              className="w-full min-h-[48px] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 pr-10 pl-10 text-sm sm:text-base font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-forest)] transition"
            />
            {guideQuery && (
              <button
                type="button"
                onClick={() => setGuideQuery('')}
                aria-label="مسح البحث"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 min-w-[32px] min-h-[32px] rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {trimmed && (
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              نتائج البحث: <strong className="font-mono-num text-[var(--text-primary)]">{filtered.length}</strong> من{' '}
              <span className="font-mono-num">{locations.length}</span>
            </p>
          )}

          {filtered.length === 0 ? (
            <div className="py-10 text-center space-y-1.5">
              <p className="font-display font-bold text-base text-[var(--text-primary)]">
                لا توجد منطقة مطابقة لهذا البحث
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                تحقق من الإملاء العربي الدقيق وحاول مرة أخرى.
              </p>
            </div>
          ) : (
            <ul
              dir="rtl"
              aria-label="قائمة أسماء مناطق سقطرى"
              className="grid grid-cols-2 sm:grid-cols-3 gap-2.5"
            >
              {filtered.map((loc, idx) => (
                <li
                  key={loc.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/45 px-3.5 py-3 min-h-[48px]"
                >
                  <span className="font-display font-bold text-base text-[var(--text-primary)] leading-snug">
                    {loc.name}
                  </span>
                  <span className="text-[11px] font-mono-num text-[var(--text-muted)] shrink-0">
                    {idx + 1}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-up max-w-2xl mx-auto">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
          الإعدادات
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-0.5">
          خصص المظهر النهاري والليلي، والصوتيات، وخيارات التطبيق.
        </p>
      </div>

      {/* Read-only Reference Guide Entry */}
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="w-full text-right rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-muted)]/60 p-5 flex items-center justify-between gap-3 transition cursor-pointer"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[var(--accent-forest)]/14 text-[var(--accent-forest)] dark:text-[#7ed4ab] flex items-center justify-center shrink-0">
            <BookOpen className="w-6 h-6" />
          </div>
          <div className="space-y-0.5">
            <h2 className="font-display font-bold text-base sm:text-lg text-[var(--text-primary)]">
              دليل مناطق سقطرى
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              تصفح وابحث في جميع الأسماء المعتمدة ({locations.length} منطقة) — للقراءة فقط
            </p>
          </div>
        </div>
        <ChevronLeft className="w-5 h-5 text-[var(--text-muted)] shrink-0" />
      </button>

      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
        <h2 className="font-display font-bold text-base text-[var(--text-primary)]">البيئة البصرية (نهار / ليل)</h2>
        <div className="grid grid-cols-2 gap-3">
          {(['day', 'night'] as ThemeMode[]).map((mode) => {
            const active = settings.theme === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => onChange({ ...settings, theme: mode })}
                className={`flex items-center justify-center gap-2 min-h-[48px] rounded-2xl border-2 font-semibold text-sm transition cursor-pointer ${
                  active
                    ? 'border-[var(--accent-forest)] bg-[var(--accent-forest)]/12 text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]'
                }`}
              >
                {mode === 'day' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                <span>{mode === 'day' ? 'وضع النهار' : 'وضع الليل'}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-5">
        <h2 className="font-display font-bold text-base text-[var(--text-primary)]">الموسيقى والمؤثرات الصوتية</h2>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[var(--text-primary)]">الموسيقى التصويرية الهادئة</span>
            <button
              type="button"
              onClick={() => onChange({ ...settings, musicEnabled: !settings.musicEnabled })}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] min-h-[36px] px-2 cursor-pointer"
            >
              {settings.musicEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span>{settings.musicEnabled ? 'مفعّلة' : 'مكتومة'}</span>
            </button>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={settings.musicVolume}
            disabled={!settings.musicEnabled}
            onChange={(e) => onChange({ ...settings, musicVolume: parseFloat(e.target.value) })}
            className="w-full accent-[var(--accent-forest)] cursor-pointer"
            aria-label="مستوى الموسيقى"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[var(--text-primary)]">المؤثرات الصوتية</span>
            <button
              type="button"
              onClick={() => onChange({ ...settings, sfxEnabled: !settings.sfxEnabled })}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] min-h-[36px] px-2 cursor-pointer"
            >
              {settings.sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span>{settings.sfxEnabled ? 'مفعّلة' : 'مكتومة'}</span>
            </button>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={settings.sfxVolume}
            disabled={!settings.sfxEnabled}
            onChange={(e) => onChange({ ...settings, sfxVolume: parseFloat(e.target.value) })}
            className="w-full accent-[var(--accent-crimson)] cursor-pointer"
            aria-label="مستوى المؤثرات الصوتية"
          />
        </div>
      </section>

      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onReplayIntro}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-[var(--border-subtle)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>إعادة العرض السينمائي</span>
          </button>
        </div>

        <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[var(--bg-surface-muted)] text-sm font-semibold text-[var(--text-primary)] hover:opacity-90 transition cursor-pointer"
          >
            <Shield className="w-4 h-4" />
            <span>لوحة إدارة اللعبة (للمالك)</span>
          </button>

          {confirmReset ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="min-h-[40px] px-3 rounded-xl bg-[#9e2d25] text-white text-xs font-semibold cursor-pointer"
              >
                تأكيد المسح
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] px-3 rounded-xl text-xs text-[var(--text-secondary)] cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-xs font-medium text-[var(--accent-crimson)] hover:underline min-h-[40px] cursor-pointer"
            >
              إعادة ضبط تقدم اللاعب
            </button>
          )}
        </div>
      </section>

      <div className="text-center py-2">
        <SaqdriLogo size="sm" showSlogan />
      </div>
    </div>
  );
};
