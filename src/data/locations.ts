import type { SocotraLocation } from '../types/game';
import { computeWordDifficulty } from '../utils/puzzleEngine';

/**
 * Complete unified ساقطري Socotra Location Database (76 exact names).
 *
 * IMPORTANT:
 * - Every existing name and all newly added names preserve the EXACT original Arabic spelling.
 * - "سريهين" and "سريهن" are intentionally kept as two separate entries.
 * - "اكتوبر" is kept as a single unique entry without duplication.
 * - "حولف" is preserved unchanged (distinct from removed "حولاف").
 * - Zero names are translated, corrected, merged, renamed, or removed.
 * - All locations belong to one unified category ('socotra') with NO geographical classifications.
 * - Difficulty is derived strictly from word length and complexity.
 */
const RAW_LOCATION_ENTRIES: Array<{ id: string; name: string }> = [
  // Original 67 locations (verbatim)
  { id: 'hadibo', name: 'حديبو' },
  { id: 'shaq', name: 'شق' },
  { id: 'sarihin', name: 'سريهن' },
  { id: 'masaqibihin', name: 'مصاقبيهن' },
  { id: 'kadhah', name: 'كدحة' },
  { id: 'kawdah', name: 'كودة' },
  { id: 'sumud', name: 'صمود' },
  { id: 'shabahn', name: 'شبهن' },
  { id: 'dahmis', name: 'دحميس' },
  { id: 'dihamri', name: 'ديحمري' },
  { id: 'adiho', name: 'عدهو' },
  { id: 'rosh', name: 'روش' },
  { id: 'arar', name: 'عرعر' },
  { id: 'reedah', name: 'ريده' },
  { id: 'maabidh', name: 'معابض' },
  { id: 'danajihan', name: 'دنجهن' },
  { id: 'hashrah', name: 'حشرة' },
  { id: 'halah', name: 'حالة' },
  { id: 'ersel', name: 'إرسل' },
  { id: 'firmhin', name: 'فرمهين' },
  { id: 'hay_alsalam', name: 'حي السلام' },
  { id: 'madhbouh', name: 'مذهبوه' },
  { id: 'hawalf', name: 'حولف' },
  { id: 'momi', name: 'مومي' },
  { id: 'klisihan', name: 'كليسهن' },
  { id: 'hoq', name: 'حوق' },
  { id: 'shalihin', name: 'شلهين' },
  { id: 'homhil', name: 'حومهل' },
  { id: 'qudama', name: 'قدامة' },
  { id: 'ghubbah', name: 'غبة' },
  { id: 'alama', name: 'علامه' },
  { id: 'dasnafroh', name: 'دسنافروه' },
  { id: 'salamho', name: 'سلمهو' },
  { id: 'detwah', name: 'ديطوح' },
  { id: 'qalansiya', name: 'قلنسية' },
  { id: 'qaysoh', name: 'قيسو' },
  { id: 'daghiidho', name: 'دغيدهو' },
  { id: 'shoab', name: 'شوعب' },
  { id: 'qadib', name: 'قاضب' },
  { id: 'ayhaft', name: 'عيهفت' },
  { id: 'mori', name: 'موري' },
  { id: 'noojahr', name: 'نوجهر' },
  { id: 'omq', name: 'عومق' },
  { id: 'stiro', name: 'ستيرو' },
  { id: 'maharef', name: 'محارف' },
  { id: 'badholah', name: 'بدهوله' },
  { id: 'mahfirhin', name: 'محفيرهن' },
  { id: 'zahiq', name: 'زاحق' },
  { id: 'matif', name: 'مطيف' },
  { id: 'nit', name: 'نيت' },
  { id: 'dasbarho', name: 'دسبرهو' },
  { id: 'haghier', name: 'حجهر' },
  { id: 'falanj', name: 'فالنج' },
  { id: 'diksam', name: 'دكسم' },
  { id: 'tar_datarer', name: 'تار داترر' },
  { id: 'dafaarho', name: 'دفعرهو' },
  { id: 'asmahin', name: 'عسمهن' },
  { id: 'qarah', name: 'قعره' },
  { id: 'skand', name: 'سكند' },
  { id: 'abdalkuri', name: 'عبدالكوري' },
  { id: 'samhah', name: 'سمحة' },
  { id: 'darsah', name: 'درسة' },
  { id: 'arrahan', name: 'عررهن' },
  { id: 'dajasfo', name: 'دجسفو' },
  { id: 'maanfoh', name: 'معنفوه' },
  { id: 'dihamadh', name: 'ديحمض' },

  // 7 newly added locations (exact spelling preserved; سريهين kept separate from سريهن)
  { id: 'tarobah', name: 'تروبة' },
  { id: 'muzaffar', name: 'مظفر' },
  { id: 'sarihiin', name: 'سريهين' },
  { id: 'october', name: 'اكتوبر' },
  { id: 'saqasiq', name: 'سقاسق' },
  { id: 'dilshah', name: 'ديلشة' },
  { id: 'shayzab', name: 'شيزاب' },
  { id: 'lahis', name: 'لاحص' },
  { id: 'qaryah', name: 'قرية' },
  { id: 'alaha', name: 'علها' },
];

export const INITIAL_LOCATIONS: SocotraLocation[] = RAW_LOCATION_ENTRIES.map((entry) => ({
  id: entry.id,
  name: entry.name,
  worldId: 'socotra',
  difficulty: computeWordDifficulty(entry.name),
  photoKey: 'hero_day',
  clue: entry.name.includes(' ') ? 'اسم يتكون من كلمتين' : undefined,
}));
