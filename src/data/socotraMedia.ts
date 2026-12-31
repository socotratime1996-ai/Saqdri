import heroDayImg from '../assets/images/socotra_hero_day_1798582201580.jpg';
import heroNightImg from '../assets/images/socotra_hero_night_1798582201459.jpg';
import hadiboImg from '../assets/images/socotra_hadibo_aerial_1798582202177.jpg';
import coastImg from '../assets/images/socotra_coast_detwah_1798582201570.jpg';
import mountainsImg from '../assets/images/socotra_mountains_haghier_1798582202778.jpg';
import beachImg from '../assets/images/socotra_beach_sunset_1798582203126.jpg';

export interface MediaAsset {
  key: string;
  src: string;
  labelAr: string;
  alt: string;
  gradientFallback: string;
}

export const SOCOTRA_MEDIA: Record<string, MediaAsset> = {
  hero_day: {
    key: 'hero_day',
    src: heroDayImg,
    labelAr: 'أشجار دم الأخوين',
    alt: 'أشجار دم الأخوين في هضبة دكسم بسقطرى نهاراً',
    gradientFallback: 'linear-gradient(135deg, #1b4d3e 0%, #3d6b4f 52%, #b59461 100%)',
  },
  hero_night: {
    key: 'hero_night',
    src: heroNightImg,
    labelAr: 'ليالي سقطرى المرصعة بالنجوم',
    alt: 'أشجار دم الأخوين تحت سماء سقطرى المرصعة بالنجوم ليلاً',
    gradientFallback: 'linear-gradient(135deg, #0b1420 0%, #192b3a 55%, #16332a 100%)',
  },
  hadibo: {
    key: 'hadibo',
    src: hadiboImg,
    labelAr: 'مشهد ساحلي وجبلي عام',
    alt: 'مشهد زخرفي عام لساحل وجبال جزيرة سقطرى',
    gradientFallback: 'linear-gradient(135deg, #1d5c75 0%, #4b7862 55%, #c7ab79 100%)',
  },
  coast: {
    key: 'coast',
    src: coastImg,
    labelAr: 'البحيرات والسواحل',
    alt: 'مشهد زخرفي لساحل وكثبان رملية بيضاء في سقطرى',
    gradientFallback: 'linear-gradient(135deg, #0e5874 0%, #2a919e 58%, #ddd1b6 100%)',
  },
  mountains: {
    key: 'mountains',
    src: mountainsImg,
    labelAr: 'الجبال والأودية',
    alt: 'مشهد زخرفي لقمم جبلية يكسوها الضباب وأودية خضراء في سقطرى',
    gradientFallback: 'linear-gradient(135deg, #273832 0%, #4d6253 55%, #b49d79 100%)',
  },
  beach: {
    key: 'beach',
    src: beachImg,
    labelAr: 'الشواطئ والكثبان عند الغروب',
    alt: 'مشهد زخرفي لكثبان رملية وشاطئ وقت الغروب في سقطرى',
    gradientFallback: 'linear-gradient(135deg, #8b2e26 0%, #c87b45 50%, #1c4e64 100%)',
  },
};

function isSafeLocalAssetPath(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 260) return false;
  if (/[\u0000-\u001F\u007F\\]/.test(trimmed)) return false;
  if (!trimmed.startsWith('./')) return false;
  if (trimmed.includes('..')) return false;
  if (trimmed.includes(':')) return false;
  if (trimmed.startsWith('//')) return false;
  return /^\.\/[a-zA-Z0-9._\-/]+$/.test(trimmed);
}

export function resolveMediaSrc(photoKey: string, customUrl?: string): string {
  if (customUrl && isSafeLocalAssetPath(customUrl)) {
    return customUrl.trim();
  }
  return SOCOTRA_MEDIA[photoKey]?.src ?? SOCOTRA_MEDIA.hero_day.src;
}

export function resolveMediaFallback(photoKey: string): string {
  return SOCOTRA_MEDIA[photoKey]?.gradientFallback ?? SOCOTRA_MEDIA.hero_day.gradientFallback;
}
