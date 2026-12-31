import React, { useState } from 'react';
import {
  ArrowRight,
  Download,
  Lock,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { DIFFICULTY_LABELS_AR, MODE_LABELS_AR, UNIFIED_WORLD_ID } from '../data/worldsAndLevels';
import type {
  Difficulty,
  GameConfigOverrides,
  GameLevel,
  PlayerProgress,
  PuzzleMode,
  SocotraLocation,
  ThemeMode,
} from '../types/game';
import { computeWordDifficulty } from '../utils/puzzleEngine';
import {
  createPinSalt,
  getDefaultConfig,
  getTotalStars,
  hashAdminPin,
  isPinCryptoAvailable,
  sanitizeImportedConfig,
  sanitizePlainText,
  stripCredentialsForExport,
  verifyAdminPin,
} from '../utils/storage';

interface AdminDashboardProps {
  config: GameConfigOverrides;
  progress: PlayerProgress;
  onSaveConfig: (next: GameConfigOverrides) => void;
  onExit: () => void;
}

type AdminTab = 'locations' | 'levels' | 'daily_stats';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  config,
  progress,
  onSaveConfig,
  onExit,
}) => {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [tab, setTab] = useState<AdminTab>('locations');
  const [notice, setNotice] = useState('');

  // Location editor state
  const [searchLoc, setSearchLoc] = useState('');
  const [editingLoc, setEditingLoc] = useState<SocotraLocation | null>(null);

  // New level form state
  const [newLevelLoc, setNewLevelLoc] = useState<string>(config.locations[0]?.id ?? 'hadibo');
  const [newLevelMode, setNewLevelMode] = useState<PuzzleMode>('unscramble');
  const [newLevelDiff, setNewLevelDiff] = useState<Difficulty>('medium');
  const [newLevelEnv, setNewLevelEnv] = useState<ThemeMode>('day');

  const hasPinConfigured = Boolean(config.adminPinHash && config.adminPinSalt);

  // PIN change state (always empty; requires current PIN verification)
  const [currentPinForChange, setCurrentPinForChange] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockUntilMs, setLockUntilMs] = useState(0);
  const [pinBusy, setPinBusy] = useState(false);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 2800);
  };

  if (!unlocked) {
    const isLockedOut = Date.now() < lockUntilMs;
    const lockSecondsLeft = Math.max(1, Math.ceil((lockUntilMs - Date.now()) / 1000));

    return (
      <div className="max-w-md mx-auto py-12 animate-fade-up space-y-5">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>عودة</span>
        </button>

        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-7 space-y-5 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[var(--accent-forest)]/12 text-[var(--accent-forest)] dark:text-[#7ed4ab] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
              لوحة إدارة ساقطري
            </h1>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {hasPinConfigured
                ? 'تُحفظ التعديلات محلياً على هذا المتصفح. أدخل رمز المالك الذي قمت بإعداده مسبقاً.'
                : 'لأول استخدام محلي: أنشئ رمز دخول خاص بالمالك (4 أحرف أو أرقام على الأقل). يُحفظ الرمز مُشفّراً محلياً.'}
            </p>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (pinBusy) return;
              if (!isPinCryptoAvailable()) {
                setPinError('يلزم فتح اللعبة عبر رابط HTTPS أو localhost لتأمين رمز المالك.');
                return;
              }
              if (hasPinConfigured) {
                if (Date.now() < lockUntilMs) {
                  setPinError(`محاولات كثيرة. انتظر ${Math.ceil((lockUntilMs - Date.now()) / 1000)} ثانية ثم حاول مجدداً.`);
                  return;
                }
                setPinBusy(true);
                const ok = await verifyAdminPin(pinInput, config);
                setPinBusy(false);
                if (ok) {
                  setUnlocked(true);
                  setPinInput('');
                  setPinError('');
                  setFailedAttempts(0);
                  setLockUntilMs(0);
                } else {
                  const nextFails = failedAttempts + 1;
                  setFailedAttempts(nextFails);
                  setPinInput('');
                  if (nextFails >= 5) {
                    setLockUntilMs(Date.now() + 30_000);
                    setFailedAttempts(0);
                    setPinError('تم إيقاف المحاولات مؤقتاً لمدة 30 ثانية بعد عدة محاولات غير صحيحة.');
                  } else {
                    setPinError('رمز الدخول غير صحيح');
                  }
                }
              } else {
                const candidate = pinInput.trim();
                const confirmed = confirmPin.trim();
                if (candidate.length < 4) {
                  setPinError('يجب أن يتكون رمز المالك من 4 أحرف أو أرقام على الأقل.');
                  return;
                }
                if (candidate !== confirmed) {
                  setPinError('الرمزان غير متطابقين.');
                  return;
                }
                setPinBusy(true);
                try {
                  const salt = createPinSalt();
                  const hash = await hashAdminPin(candidate, salt);
                  onSaveConfig({
                    ...config,
                    adminPin: undefined,
                    adminPinHash: hash,
                    adminPinSalt: salt,
                  });
                  setPinInput('');
                  setConfirmPin('');
                  setPinError('');
                  setUnlocked(true);
                } catch {
                  setPinError('تعذر تأمين رمز المالك على هذا المتصفح.');
                } finally {
                  setPinBusy(false);
                }
              }
            }}
            className="space-y-3"
          >
            <input
              type="password"
              autoComplete="off"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder={hasPinConfigured ? 'أدخل رمز المالك' : 'أنشئ رمز المالك الجديد'}
              maxLength={64}
              disabled={pinBusy || isLockedOut}
              className="w-full min-h-[48px] text-center font-mono-num text-lg rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] disabled:opacity-60"
              aria-label="رمز المالك"
            />
            {!hasPinConfigured && (
              <input
                type="password"
                autoComplete="off"
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value)}
                placeholder="تأكيد رمز المالك"
                maxLength={64}
                disabled={pinBusy}
                className="w-full min-h-[48px] text-center font-mono-num text-lg rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] disabled:opacity-60"
                aria-label="تأكيد رمز المالك"
              />
            )}
            {pinError && <p className="text-xs text-[var(--accent-crimson)] font-semibold">{pinError}</p>}
            <button
              type="submit"
              disabled={pinBusy || isLockedOut}
              className="w-full min-h-[48px] rounded-xl bg-[var(--accent-forest)] hover:bg-[var(--accent-forest-hover)] text-white font-bold transition cursor-pointer disabled:opacity-60"
            >
              {isLockedOut
                ? `انتظر (${lockSecondsLeft}ث)`
                : hasPinConfigured
                  ? 'دخول لوحة الإدارة'
                  : 'حفظ الرمز والدخول'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const filteredLocations = config.locations.filter((l) =>
    l.name.includes(searchLoc.trim())
  );

  const handleSaveLocation = () => {
    if (!editingLoc) return;
    const cleanName = sanitizePlainText(editingLoc.name, 80);
    if (!cleanName) return;
    const normalized: SocotraLocation = {
      id: editingLoc.id,
      name: cleanName,
      worldId: UNIFIED_WORLD_ID,
      difficulty: computeWordDifficulty(cleanName),
      photoKey: editingLoc.photoKey || 'hero_day',
      clue: sanitizePlainText(editingLoc.clue ?? '', 140) || undefined,
    };
    const exists = config.locations.some((l) => l.id === normalized.id);
    const updatedLocs = exists
      ? config.locations.map((l) => (l.id === normalized.id ? normalized : l))
      : [normalized, ...config.locations];
    onSaveConfig({ ...config, locations: updatedLocs });
    setEditingLoc(null);
    flashNotice('تم حفظ الاسم وتحديث المسار الموحّد فوراً');
  };

  const handleDeleteLocation = (id: string) => {
    if (config.locations.length <= 4) return;
    const updatedLocs = config.locations.filter((l) => l.id !== id);
    const updatedLevels = config.levels.filter((lv) => lv.locationId !== id);
    onSaveConfig({ ...config, locations: updatedLocs, levels: updatedLevels });
    flashNotice('تم حذف الاسم من القائمة');
  };

  const handleAddLevel = () => {
    const nextOrder = config.levels.reduce((max, l) => Math.max(max, l.order), 0) + 1;
    const newLevel: GameLevel = {
      id: `lvl-custom-${Date.now()}`,
      order: nextOrder,
      worldId: UNIFIED_WORLD_ID,
      locationId: newLevelLoc,
      mode: newLevelMode,
      difficulty: newLevelDiff,
      environment: newLevelEnv,
      timeLimitSec: newLevelMode === 'time_attack' ? 65 : newLevelDiff === 'expert' ? 90 : undefined,
      targetCount: newLevelMode === 'time_attack' ? 4 : undefined,
      rewardCoins: newLevelDiff === 'expert' ? 125 : newLevelDiff === 'hard' ? 90 : newLevelDiff === 'medium' ? 65 : 45,
      rewardXp: newLevelDiff === 'expert' ? 160 : newLevelDiff === 'hard' ? 115 : newLevelDiff === 'medium' ? 80 : 55,
    };
    onSaveConfig({ ...config, levels: [...config.levels, newLevel] });
    flashNotice(`تمت إضافة المستوى رقم ${nextOrder}`);
  };

  const handleExportJson = () => {
    const safePayload = stripCredentialsForExport(config);
    const blob = new Blob([JSON.stringify(safePayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'saqatri-database-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    flashNotice('تم تصدير نسخة احتياطية JSON بدون بيانات الدخول');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      flashNotice('حجم ملف JSON يتجاوز الحد المسموح (2 ميجابايت)');
      inputEl.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed: unknown = JSON.parse(String(reader.result));
        const sanitized = sanitizeImportedConfig(parsed, config);
        if (!sanitized) {
          flashNotice('بنية ملف JSON غير صالحة أو تحتوي على بيانات مرفوضة');
          return;
        }
        onSaveConfig(sanitized);
        flashNotice('تم استيراد قاعدة البيانات الموحّدة بعد التحقق بنجاح');
      } catch {
        flashNotice('تعذر قراءة ملف JSON');
      } finally {
        inputEl.value = '';
      }
    };
    reader.onerror = () => {
      flashNotice('تعذر قراءة الملف المحدد');
      inputEl.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-5 animate-fade-up max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
            لوحة إدارة ساقطري
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            قاعدة الأسماء الموحّدة ({config.locations.length}) · المستويات ({config.levels.length}) — بدون تصنيفات جغرافية
          </p>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm font-medium text-[var(--text-primary)] cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة للعبة</span>
        </button>
      </div>

      {notice && (
        <div role="status" className="rounded-xl bg-[var(--accent-forest)] text-white text-sm font-medium px-4 py-2.5">
          {notice}
        </div>
      )}

      {/* Segmented Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {[
          { id: 'locations' as AdminTab, label: 'الأسماء الموحّدة' },
          { id: 'levels' as AdminTab, label: 'المستويات' },
          { id: 'daily_stats' as AdminTab, label: 'التحدي اليومي والإحصائيات' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 min-h-[42px] transition cursor-pointer ${
              tab === t.id
                ? 'bg-[var(--accent-forest)] text-white'
                : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* LOCATIONS TAB */}
      {tab === 'locations' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={searchLoc}
              onChange={(e) => setSearchLoc(e.target.value)}
              placeholder="ابحث باسم الموقع..."
              className="flex-1 min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-sm text-[var(--text-primary)]"
            />
            <button
              type="button"
              onClick={() =>
                setEditingLoc({
                  id: `loc_${Date.now()}`,
                  name: '',
                  worldId: UNIFIED_WORLD_ID,
                  difficulty: 'medium',
                  photoKey: 'hero_day',
                })
              }
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 rounded-xl bg-[var(--accent-crimson)] text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة اسم جديد</span>
            </button>
          </div>

          {editingLoc && (
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
              <h2 className="font-display font-bold text-lg text-[var(--text-primary)]">
                {config.locations.some((l) => l.id === editingLoc.id) ? 'تعديل الاسم' : 'إضافة اسم جديد'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
                  <span>الاسم الأصلي (تُحسب الصعوبة تلقائياً من طول الكلمة)</span>
                  <input
                    type="text"
                    value={editingLoc.name}
                    onChange={(e) => setEditingLoc({ ...editingLoc, name: e.target.value })}
                    className="w-full min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
                  />
                </label>

                <div className="space-y-1 text-xs font-medium text-[var(--text-secondary)]">
                  <span>الصعوبة المحسوبة حسب الكلمة</span>
                  <div className="min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 px-3 flex items-center text-sm font-semibold text-[var(--text-primary)]">
                    {editingLoc.name.trim()
                      ? DIFFICULTY_LABELS_AR[computeWordDifficulty(editingLoc.name)]
                      : '—'}
                  </div>
                </div>

                <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)] sm:col-span-2">
                  <span>تلميح لغوي اختياري (غير جغرافي، مثل عدد الكلمات)</span>
                  <input
                    type="text"
                    value={editingLoc.clue ?? ''}
                    onChange={(e) => setEditingLoc({ ...editingLoc, clue: e.target.value })}
                    className="w-full min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
                  />
                </label>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveLocation}
                  className="min-h-[44px] px-6 rounded-xl bg-[var(--accent-forest)] text-white text-sm font-bold cursor-pointer"
                >
                  حفظ الاسم
                </button>
                <button
                  type="button"
                  onClick={() => setEditingLoc(null)}
                  className="min-h-[44px] px-4 rounded-xl text-sm text-[var(--text-secondary)] cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </div>
          )}

          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
            <div className="max-h-[460px] overflow-y-auto divide-y divide-[var(--border-subtle)]">
              {filteredLocations.map((loc) => (
                <div key={loc.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm text-[var(--text-primary)]">{loc.name}</div>
                    <div className="text-xs text-[var(--text-muted)]">
                      صعوبة الكلمة: {DIFFICULTY_LABELS_AR[computeWordDifficulty(loc.name)]}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingLoc({ ...loc })}
                      className="min-h-[36px] px-3 rounded-lg bg-[var(--bg-surface-muted)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                    >
                      تعديل
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteLocation(loc.id)}
                      aria-label={`حذف ${loc.name}`}
                      className="min-h-[36px] min-w-[36px] rounded-lg text-[var(--accent-crimson)] hover:bg-[var(--accent-crimson)]/10 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* LEVELS TAB */}
      {tab === 'levels' && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
            <h2 className="font-display font-bold text-base text-[var(--text-primary)]">إضافة مستوى إلى المسار الموحّد</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <select
                value={newLevelLoc}
                onChange={(e) => setNewLevelLoc(e.target.value)}
                className="min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
                aria-label="الاسم"
              >
                {config.locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
              <select
                value={newLevelMode}
                onChange={(e) => setNewLevelMode(e.target.value as PuzzleMode)}
                className="min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
                aria-label="نمط اللغز"
              >
                {Object.entries(MODE_LABELS_AR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <select
                value={newLevelDiff}
                onChange={(e) => setNewLevelDiff(e.target.value as Difficulty)}
                className="min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
                aria-label="الصعوبة"
              >
                {Object.entries(DIFFICULTY_LABELS_AR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <select
                value={newLevelEnv}
                onChange={(e) => setNewLevelEnv(e.target.value as ThemeMode)}
                className="min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
                aria-label="البيئة"
              >
                <option value="day">نهار</option>
                <option value="night">ليل</option>
              </select>
            </div>
            <button
              type="button"
              onClick={handleAddLevel}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-xl bg-[var(--accent-forest)] text-white text-sm font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة المستوى</span>
            </button>
          </div>

          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] divide-y divide-[var(--border-subtle)] max-h-[420px] overflow-y-auto">
            {config.levels.map((lv) => {
              const loc = config.locations.find((l) => l.id === lv.locationId);
              return (
                <div key={lv.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div>
                    <div className="font-bold text-[var(--text-primary)]">
                      #{lv.order} · {loc?.name ?? lv.locationId}
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {MODE_LABELS_AR[lv.mode]} · {DIFFICULTY_LABELS_AR[lv.difficulty]} · {lv.environment === 'night' ? 'ليلي' : 'نهاري'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (config.levels.length <= 1) return;
                      onSaveConfig({ ...config, levels: config.levels.filter((x) => x.id !== lv.id) });
                      flashNotice('تم حذف المستوى');
                    }}
                    className="min-h-[36px] min-w-[36px] rounded-lg text-[var(--accent-crimson)] hover:bg-[var(--accent-crimson)]/10 flex items-center justify-center cursor-pointer"
                    aria-label="حذف المستوى"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* DAILY, STATS, BACKUP TAB */}
      {tab === 'daily_stats' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
            <h2 className="font-display font-bold text-base text-[var(--text-primary)]">التحدي اليومي والمتصدرون</h2>
            <label className="space-y-1 text-xs font-medium text-[var(--text-secondary)] block">
              <span>تحديد اسم تحدي اليوم يدوياً</span>
              <select
                value={config.dailyOverrideLocationId ?? ''}
                onChange={(e) => {
                  onSaveConfig({
                    ...config,
                    dailyOverrideLocationId: e.target.value || null,
                  });
                  flashNotice('تم تحديث تحدي اليوم');
                }}
                className="w-full min-h-[42px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
              >
                <option value="">تلقائي حسب التاريخ</option>
                {config.locations.map((l) => (
                  <option key={l.id} value={l.id}>{l.name}</option>
                ))}
              </select>
            </label>

            <label className="flex items-center justify-between gap-3 text-sm text-[var(--text-primary)] cursor-pointer">
              <span>تفعيل لوحة المتصدرين</span>
              <input
                type="checkbox"
                checked={config.leaderboardEnabled}
                onChange={(e) => {
                  onSaveConfig({ ...config, leaderboardEnabled: e.target.checked });
                  flashNotice('تم تحديث إعدادات لوحة المتصدرين');
                }}
                className="w-5 h-5 accent-[var(--accent-forest)]"
              />
            </label>

            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
              <label className="text-xs font-medium text-[var(--text-secondary)] block">تغيير رمز المالك</label>
              <div className="space-y-2">
                <input
                  type="password"
                  autoComplete="off"
                  value={currentPinForChange}
                  onChange={(e) => setCurrentPinForChange(e.target.value)}
                  placeholder="الرمز الحالي"
                  maxLength={64}
                  className="w-full min-h-[40px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm font-mono-num text-[var(--text-primary)]"
                  aria-label="الرمز الحالي"
                />
                <div className="flex gap-2">
                  <input
                    type="password"
                    autoComplete="off"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    placeholder="الرمز الجديد (4+ أحرف أو أرقام)"
                    maxLength={64}
                    className="flex-1 min-h-[40px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm font-mono-num text-[var(--text-primary)]"
                    aria-label="الرمز الجديد"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const next = newPin.trim();
                      if (next.length < 4) {
                        flashNotice('يجب أن يتكون الرمز الجديد من 4 أحرف أو أرقام على الأقل');
                        return;
                      }
                      if (!isPinCryptoAvailable()) {
                        flashNotice('يلزم رابط HTTPS أو localhost لتغيير رمز المالك');
                        return;
                      }
                      const verified = await verifyAdminPin(currentPinForChange, config);
                      if (!verified) {
                        flashNotice('الرمز الحالي غير صحيح');
                        return;
                      }
                      try {
                        const salt = createPinSalt();
                        const hash = await hashAdminPin(next, salt);
                        onSaveConfig({
                          ...config,
                          adminPin: undefined,
                          adminPinHash: hash,
                          adminPinSalt: salt,
                        });
                        setCurrentPinForChange('');
                        setNewPin('');
                        flashNotice('تم تحديث رمز المالك وتشفيره محلياً');
                      } catch {
                        flashNotice('تعذر تحديث رمز المالك');
                      }
                    }}
                    className="min-h-[40px] px-4 rounded-xl bg-[var(--accent-forest)] text-white text-xs font-semibold cursor-pointer"
                  >
                    حفظ
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
            <h2 className="font-display font-bold text-base text-[var(--text-primary)]">إحصائيات اللاعب والنسخ الاحتياطي</h2>
            <div className="space-y-1.5 text-sm text-[var(--text-secondary)] font-mono-num">
              <div className="flex justify-between"><span>النقاط الإجمالية</span><strong>{progress.totalScore}</strong></div>
              <div className="flex justify-between"><span>النجوم المكتسبة</span><strong>{getTotalStars(progress)}</strong></div>
              <div className="flex justify-between"><span>الأسماء المكتشفة</span><strong>{progress.discoveredLocationIds.length} / {config.locations.length}</strong></div>
              <div className="flex justify-between"><span>التلميحات المستخدمة</span><strong>{progress.hintsUsedTotal}</strong></div>
            </div>

            <div className="flex flex-wrap gap-2 pt-3 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-[var(--bg-surface-muted)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>تصدير JSON</span>
              </button>
              <label className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-[var(--bg-surface-muted)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>استيراد JSON</span>
                <input type="file" accept="application/json" onChange={handleImportJson} className="hidden" />
              </label>
              <button
                type="button"
                onClick={() => {
                  const defaults = getDefaultConfig();
                  onSaveConfig({
                    ...defaults,
                    ...(config.adminPinHash && config.adminPinSalt
                      ? { adminPinHash: config.adminPinHash, adminPinSalt: config.adminPinSalt }
                      : {}),
                  });
                  flashNotice('تمت استعادة قاعدة البيانات الموحّدة الأصلية');
                }}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl text-xs font-semibold text-[var(--accent-crimson)] hover:bg-[var(--accent-crimson)]/10 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>استعادة الافتراضي</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
