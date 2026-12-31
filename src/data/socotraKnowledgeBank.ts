import type {
  Difficulty,
  SectionThemeId,
  SocotraLocation,
} from '../types/game';
import { normalizeWordChars } from '../utils/puzzleEngine';

export interface SectionThemeMeta {
  id: SectionThemeId;
  labelAr: string;
  titleTemplates: string[];
  accentHex: string;
}

export const SECTION_THEMES: SectionThemeMeta[] = [
  {
    id: 'villages',
    labelAr: 'القرى والتجمعات السكنية',
    titleTemplates: ['أحياء وتجمعات {loc}', 'في محيط {loc}', 'استكشاف اسم {loc}', 'ربوع {loc}'],
    accentHex: '#144232',
  },
  {
    id: 'beaches',
    labelAr: 'الشواطئ والسواحل',
    titleTemplates: ['آفاق {loc} الساحلية', 'نسيم البحر نحو {loc}', 'مسار الساحل و{loc}', 'إطلالة {loc}'],
    accentHex: '#1b6585',
  },
  {
    id: 'mountains_caves',
    labelAr: 'الجبال والأودية والكهوف',
    titleTemplates: ['تضاريس وهضاب نحو {loc}', 'دروب الجبال و{loc}', 'مسالك المرتفعات و{loc}', 'كهوف وأودية · {loc}'],
    accentHex: '#5a4636',
  },
  {
    id: 'flora',
    labelAr: 'النباتات وأشجار دم الأخوين',
    titleTemplates: ['نباتات الجزيرة · {loc}', 'ظلال دم الأخوين و{loc}', 'غطاء سقطرى النباتي · {loc}', 'أسرار النباتات · {loc}'],
    accentHex: '#2d7a5b',
  },
  {
    id: 'wildlife',
    labelAr: 'الطيور والزواحف والحياة الفطرية',
    titleTemplates: ['الحياة الفطرية · {loc}', 'طيور وزواحف الجزيرة · {loc}', 'كائنات سقطرى النادرة · {loc}', 'رحلة التنوع الفطري · {loc}'],
    accentHex: '#7d5b2d',
  },
  {
    id: 'marine',
    labelAr: 'الحياة البحرية والشعاب المرجانية',
    titleTemplates: ['عالم البحار · {loc}', 'الشعاب والأحياء البحرية · {loc}', 'أمواج سقطرى · {loc}', 'سواحل الكائنات البحرية · {loc}'],
    accentHex: '#0e5874',
  },
  {
    id: 'reserves',
    labelAr: 'المحميات الطبيعية والتنوع الحيوي',
    titleTemplates: ['المحميات والتراث الطبيعي · {loc}', 'حماية التنوع الحيوي · {loc}', 'كنوز المحميات · {loc}', 'صون الطبيعة · {loc}'],
    accentHex: '#1e6b4f',
  },
  {
    id: 'culture',
    labelAr: 'الثقافة والتراث السقطري',
    titleTemplates: ['التراث السقطري · {loc}', 'تقاليد وأصالة · {loc}', 'ذاكرة الجزيرة · {loc}', 'ثقافة سقطرى · {loc}'],
    accentHex: '#8b3a2e',
  },
  {
    id: 'geography_history',
    labelAr: 'الجغرافيا والتاريخ',
    titleTemplates: ['جغرافيا الأرخبيل · {loc}', 'ملامح وتاريخ · {loc}', 'أبعاد الجزيرة · {loc}', 'معرفة الأرخبيل · {loc}'],
    accentHex: '#4b4560',
  },
  {
    id: 'landmarks',
    labelAr: 'المعالم الشهيرة والمناظر الطبيعية',
    titleTemplates: ['معالم سقطرى · {loc}', 'روائع الطبيعة · {loc}', 'مشاهد خالدة · {loc}', 'محطات بارزة · {loc}'],
    accentHex: '#9e2d25',
  },
];

export const THEME_BY_ID = new Map<SectionThemeId, SectionThemeMeta>(
  SECTION_THEMES.map((t) => [t.id, t])
);

export interface VerifiedMcqItem {
  id: string;
  theme: SectionThemeId;
  difficulty: Difficulty;
  questionAr: string;
  optionsAr: [string, string, string, string];
  correctIndex: number;
  explanationAr: string;
  answerLabelAr: string;
}

export interface VerifiedFillBlankItem {
  id: string;
  theme: SectionThemeId;
  difficulty: Difficulty;
  sentenceBeforeAr: string;
  sentenceAfterAr: string;
  answerWordAr: string;
  distractorsAr: [string, string, string];
  explanationAr: string;
}

export interface VerifiedClueItem {
  id: string;
  theme: SectionThemeId;
  difficulty: Difficulty;
  promptAr: string;
  cluesAr: [string, string, string];
  optionsAr: [string, string, string, string];
  correctIndex: number;
  explanationAr: string;
  answerLabelAr: string;
}

export interface VerifiedMatchItem {
  id: string;
  theme: SectionThemeId;
  difficulty: Difficulty;
  promptAr: string;
  pairs: [
    { left: string; right: string },
    { left: string; right: string },
    { left: string; right: string },
    { left: string; right: string },
  ];
  explanationAr: string;
}

export interface VerifiedSceneItem {
  id: string;
  theme: SectionThemeId;
  difficulty: Difficulty;
  imageKey: string;
  questionAr: string;
  optionsAr: [string, string, string, string];
  correctIndex: number;
  explanationAr: string;
  answerLabelAr: string;
}

/**
 * 100% factually verified, well-documented educational questions about Socotra.
 * Does NOT invent uncertain village claims or reference any removed locations.
 */
export const VERIFIED_MCQ_BANK: VerifiedMcqItem[] = [
  // --- GEOGRAPHY & HISTORY ---
  {
    id: 'mcq-geo-1',
    theme: 'geography_history',
    difficulty: 'easy',
    questionAr: 'في أي مسطح مائي يقع أرخبيل سقطرى؟',
    optionsAr: ['المحيط الهندي', 'البحر المتوسط', 'المحيط الأطلسي', 'البحر الأسود'],
    correctIndex: 0,
    explanationAr: 'يقع أرخبيل سقطرى في شمال غرب المحيط الهندي عند مدخل خليج عدن.',
    answerLabelAr: 'المحيط الهندي',
  },
  {
    id: 'mcq-geo-2',
    theme: 'geography_history',
    difficulty: 'easy',
    questionAr: 'ما اسم أكبر مدينة وعاصمة محافظة أرخبيل سقطرى؟',
    optionsAr: ['حديبو', 'قلنسية', 'سمحة', 'درسة'],
    correctIndex: 0,
    explanationAr: 'حديبو هي العاصمة الإدارية وأكبر مدينة في جزيرة سقطرى وتقع على الساحل الشمالي.',
    answerLabelAr: 'حديبو',
  },
  {
    id: 'mcq-geo-3',
    theme: 'geography_history',
    difficulty: 'easy',
    questionAr: 'في أي عام أُدرج أرخبيل سقطرى ضمن قائمة التراث العالمي لليونسكو؟',
    optionsAr: ['2008', '1995', '2018', '1980'],
    correctIndex: 0,
    explanationAr: 'أدرجت منظمة اليونسكو أرخبيل سقطرى موقعاً للتراث العالمي الطبيعي عام 2008.',
    answerLabelAr: 'عام 2008',
  },
  {
    id: 'mcq-geo-4',
    theme: 'geography_history',
    difficulty: 'medium',
    questionAr: 'ما اسم ثاني أكبر جزيرة مأهولة في أرخبيل سقطرى؟',
    optionsAr: ['عبدالكوري', 'سمحة', 'درسة', 'فرمهين'],
    correctIndex: 0,
    explanationAr: 'جزيرة عبدالكوري هي ثاني أكبر جزر الأرخبيل بعد جزيرة سقطرى الأم.',
    answerLabelAr: 'عبدالكوري',
  },
  {
    id: 'mcq-geo-5',
    theme: 'geography_history',
    difficulty: 'medium',
    questionAr: 'أي جزيرة في الأرخبيل غير مأهولة بالسكان وتُعد موطناً مهماً للطيور البحرية؟',
    optionsAr: ['درسة', 'حديبو', 'قلنسية', 'عبدالكوري'],
    correctIndex: 0,
    explanationAr: 'جزيرة درسة جزيرة صغيرة غير مأهولة وتشكّل مع سمحة ما يُعرف تاريخياً بالأخوين.',
    answerLabelAr: 'درسة',
  },
  {
    id: 'mcq-geo-6',
    theme: 'geography_history',
    difficulty: 'hard',
    questionAr: 'ما اللقب التاريخي الذي يُطلق أحياناً على جزيرتي سمحة ودرسة معاً؟',
    optionsAr: ['الأخوين', 'البوابتين', 'القمتين', 'الشرقيتين'],
    correctIndex: 0,
    explanationAr: 'تُعرف جزيرتا سمحة ودرسة في المراجع الجغرافية باسم «الأخوين».',
    answerLabelAr: 'الأخوين',
  },
  {
    id: 'mcq-geo-7',
    theme: 'geography_history',
    difficulty: 'medium',
    questionAr: 'في أي طرف من جزيرة سقطرى تقع منطقة إرسل الشهيرة؟',
    optionsAr: ['أقصى الشرق', 'أقصى الغرب', 'الشمال الغربي', 'منتصف الجنوب'],
    correctIndex: 0,
    explanationAr: 'تقع منطقة إرسل في أقصى الطرف الشرقي لجزيرة سقطرى حيث يلتقي المحيط بالبحر.',
    answerLabelAr: 'أقصى الشرق',
  },
  {
    id: 'mcq-geo-8',
    theme: 'geography_history',
    difficulty: 'hard',
    questionAr: 'إلى أي دولة ينتمي أرخبيل سقطرى؟',
    optionsAr: ['اليمن', 'عُمان', 'الصومال', 'إثيوبيا'],
    correctIndex: 0,
    explanationAr: 'أرخبيل سقطرى محافظة يمنية تضم جزيرة سقطرى الكبرى وثلاث جزر أخرى وجزيرتين صخريتين.',
    answerLabelAr: 'اليمن',
  },
  {
    id: 'mcq-geo-9',
    theme: 'geography_history',
    difficulty: 'expert',
    questionAr: 'كم جزيرة رئيسية يتكوّن منها أرخبيل سقطرى؟',
    optionsAr: ['4 جزر رئيسية', 'جزيرتان فقط', '9 جزر رئيسية', '12 جزيرة رئيسية'],
    correctIndex: 0,
    explanationAr: 'يتكون الأرخبيل من 4 جزر رئيسية: سقطرى، عبدالكوري، سمحة، ودرسة (مع صخور بحرية غير مأهولة).',
    answerLabelAr: '4 جزر رئيسية',
  },
  {
    id: 'mcq-geo-10',
    theme: 'geography_history',
    difficulty: 'expert',
    questionAr: 'ما السبب الجغرافي الرئيسي لارتفاع نسبة الكائنات المتوطنة في سقطرى؟',
    optionsAr: [
      'عزلتها الجغرافية الطويلة في المحيط الهندي',
      'كثرة الأمطار الثلجية طوال العام',
      'ارتباطها البري بقارة آسيا',
      'وجود أنهار جليدية في قممها',
    ],
    correctIndex: 0,
    explanationAr: 'انفصلت سقطرى جيولوجياً منذ ملايين السنين فسمحت عزلتها بتطور أنواع نباتية وحيوانية فريدة.',
    answerLabelAr: 'عزلتها الجغرافية الطويلة',
  },

  // --- VILLAGES & SETTLEMENTS ---
  {
    id: 'mcq-vil-1',
    theme: 'villages',
    difficulty: 'easy',
    questionAr: 'ما اسم المدينة الساحلية الواقعة في غرب سقطرى والمجاورة لبحيرة ديطوح؟',
    optionsAr: ['قلنسية', 'إرسل', 'حجهر', 'دكسم'],
    correctIndex: 0,
    explanationAr: 'قلنسية ثاني أكبر مدينة في الجزيرة وتشتهر بالصيد وبقربها من محمية وبحيرة ديطوح.',
    answerLabelAr: 'قلنسية',
  },
  {
    id: 'mcq-vil-2',
    theme: 'villages',
    difficulty: 'easy',
    questionAr: 'أي من هذه الأسماء يُعد من التجمعات السكنية الرئيسية على الساحل الشمالي لسقطرى؟',
    optionsAr: ['حديبو', 'درسة', 'حوق', 'سكند'],
    correctIndex: 0,
    explanationAr: 'حديبو مركز حضري رئيسي يقع على السهل الساحلي الشمالي أسفل سلسلة جبال حجهر.',
    answerLabelAr: 'حديبو',
  },
  {
    id: 'mcq-vil-3',
    theme: 'villages',
    difficulty: 'medium',
    questionAr: 'ما المرفق الحيوي القريب من منطقة موري في شمال غرب سقطرى؟',
    optionsAr: ['مطار سقطرى الدولي', 'أعلى قمة في الجزيرة', 'بحيرة ديطوح', 'كهف حوق'],
    correctIndex: 0,
    explanationAr: 'يقع مطار سقطرى في السهل الساحلي الشمالي قرب منطقة موري غرب حديبو.',
    answerLabelAr: 'مطار سقطرى الدولي',
  },
  {
    id: 'mcq-vil-4',
    theme: 'villages',
    difficulty: 'medium',
    questionAr: 'أي مهنة تُعد تقليدية وأساسية لسكان قلنسية الساحلية؟',
    optionsAr: ['صيد الأسماك', 'تعدين الفحم', 'صناعة الساعات', 'زراعة القمح بالثلج'],
    correctIndex: 0,
    explanationAr: 'يعتمد كثير من أهالي قلنسية على الصيد البحري التقليدي لموقعها المباشر على الساحل الغربي.',
    answerLabelAr: 'صيد الأسماك',
  },
  {
    id: 'mcq-vil-5',
    theme: 'villages',
    difficulty: 'hard',
    questionAr: 'أي جزيرة صغيرة مأهولة تقع غرب سقطرى وأقرب لجزيرة عبدالكوري؟',
    optionsAr: ['سمحة', 'حولف', 'مومي', 'دكسم'],
    correctIndex: 0,
    explanationAr: 'تقع سمحة بين سقطرى وعبدالكوري ويقطنها مجتمع صغير يعتمد على الصيد وتربية المواشي.',
    answerLabelAr: 'سمحة',
  },
  {
    id: 'mcq-vil-6',
    theme: 'villages',
    difficulty: 'medium',
    questionAr: 'ماذا يميّز موقع قلنسية عند السفر بحراً نحو شاطئ شوعب؟',
    optionsAr: [
      'تنطلق منها القوارب عادة نحو شوعب',
      'هي أبعد نقطة في الجزيرة عن شوعب',
      'يصلها طريق صحراوي ثلجي',
      'تقع وسط هضبة مومي',
    ],
    correctIndex: 0,
    explanationAr: 'يتخذ الصيادون والزوار قلنسية نقطة انطلاق رئيسية بالقوارب نحو شاطئ شوعب البكر.',
    answerLabelAr: 'نقطة انطلاق القوارب نحو شوعب',
  },

  // --- BEACHES & COASTAL LOCATIONS ---
  {
    id: 'mcq-bch-1',
    theme: 'beaches',
    difficulty: 'easy',
    questionAr: 'ما اسم البحيرة الشاطئية الشهيرة برمالها البيضاء ومياهها الفيروزية قرب قلنسية؟',
    optionsAr: ['ديطوح', 'حجهر', 'دكسم', 'سكند'],
    correctIndex: 0,
    explanationAr: 'بحيرة ديطوح من أشهر معالم سقطرى الساحلية وتتميز بتكوينها الرملي الأبيض ومياهها الصافية.',
    answerLabelAr: 'ديطوح',
  },
  {
    id: 'mcq-bch-2',
    theme: 'beaches',
    difficulty: 'easy',
    questionAr: 'ما اسم الشاطئ الشهير غرب سقطرى الذي يُقصد بالقارب من قلنسية؟',
    optionsAr: ['شوعب', 'حوق', 'فرمهين', 'سكند'],
    correctIndex: 0,
    explanationAr: 'شاطئ شوعب من أطول وأنقى الشواطئ في سقطرى وتُشاهد الدلافين أحياناً خلال الرحلة إليه.',
    answerLabelAr: 'شوعب',
  },
  {
    id: 'mcq-bch-3',
    theme: 'beaches',
    difficulty: 'medium',
    questionAr: 'ما الظاهرة الطبيعية اللافتة التي تميز ساحل عرعر شرق سقطرى؟',
    optionsAr: [
      'كثبان رملية بيضاء شاهقة وعيون مياه عذبة',
      'جبال بركانية نشطة',
      'غابات كثيفة من الصنوبر',
      'شلالات متجمدة',
    ],
    correctIndex: 0,
    explanationAr: 'يشتهر عرعر بكثبان الرمل البيضاء الضخمة المستندة للجرف الصخري مع نبع مياه عذبة قرب الساحل.',
    answerLabelAr: 'كثبان رملية بيضاء وعيون مياه عذبة',
  },
  {
    id: 'mcq-bch-4',
    theme: 'beaches',
    difficulty: 'medium',
    questionAr: 'أي منطقة جنوب سقطرى تشتهر بكثبانها الرملية البيضاء الواسعة مثل زاحق؟',
    optionsAr: ['الساحل الجنوبي', 'قمم حجهر', 'وسط حديبو', 'داخل كهف حوق'],
    correctIndex: 0,
    explanationAr: 'تمتد كثبان زاحق الرملية على الساحل الجنوبي لسقطرى بمواجهة المحيط الهندي.',
    answerLabelAr: 'الساحل الجنوبي',
  },
  {
    id: 'mcq-bch-5',
    theme: 'beaches',
    difficulty: 'hard',
    questionAr: 'كيف تتكوّن الكثبان الرملية الشاهقة على سواحل مثل عرعر وزاحق؟',
    optionsAr: [
      'بفعل الرياح الموسمية القوية التي تنقل الرمل البحري',
      'بفعل الذوبان الثلجي السنوي',
      'بفعل البراكين تحت الجبل',
      'بفعل الزلازل الشهرية',
    ],
    correctIndex: 0,
    explanationAr: 'تعمل الرياح الموسمية القوية على دفع وتكديس الرمال البيضاء الناعمة نحو المنحدرات الساحلية.',
    answerLabelAr: 'بفعل الرياح الموسمية القوية',
  },
  {
    id: 'mcq-bch-6',
    theme: 'beaches',
    difficulty: 'hard',
    questionAr: 'ماذا تعني ظاهرة التقاء المياه العذبة بالبحر في عرعر؟',
    optionsAr: [
      'خروج جداول عذبة من الجبل نحو الشاطئ الرملي',
      'تجمد المياه على حافة الشاطئ',
      'تحول البحر كله إلى بحيرة عذبة',
      'جفاف الشاطئ طوال السنة',
    ],
    correctIndex: 0,
    explanationAr: 'تنساب مياه عذبة نقية من ينابيع الجرف الصخري وتجري عبر رمال عرعر نحو البحر.',
    answerLabelAr: 'جداول عذبة من الجبل نحو الشاطئ',
  },

  // --- MOUNTAINS, VALLEYS & CAVES ---
  {
    id: 'mcq-mtn-1',
    theme: 'mountains_caves',
    difficulty: 'easy',
    questionAr: 'ما اسم السلسلة الجبلية الأعلى في وسط جزيرة سقطرى؟',
    optionsAr: ['حجهر', 'الألب', 'أطلس', 'الهيمالايا'],
    correctIndex: 0,
    explanationAr: 'سلسلة جبال حجهر هي القلب الجبلي الشاهق لسقطرى وتجمع الضباب والأمطار الموسمية.',
    answerLabelAr: 'حجهر',
  },
  {
    id: 'mcq-mtn-2',
    theme: 'mountains_caves',
    difficulty: 'medium',
    questionAr: 'ما اسم أعلى قمة جبلية في سلسلة حجهر بسقطرى؟',
    optionsAr: ['سكند', 'ديطوح', 'شوعب', 'إرسل'],
    correctIndex: 0,
    explanationAr: 'قمة سكند هي أعلى قمم جبال حجهر وأرخبيل سقطرى كله، وتعلو لأكثر من 1500 متر.',
    answerLabelAr: 'سكند',
  },
  {
    id: 'mcq-mtn-3',
    theme: 'mountains_caves',
    difficulty: 'easy',
    questionAr: 'ما اسم الكهف الجيري الشهير في شمال شرق سقطرى الغني بالصواعد والنوازل؟',
    optionsAr: ['كهف حوق', 'بحيرة ديطوح', 'شاطئ شوعب', 'هضبة فرمهين'],
    correctIndex: 0,
    explanationAr: 'يُعد كهف حوق من أكبر وأشهر الكهوف الجيرية في سقطرى ويحتوي على تشكيلات كلسية وآثار قديمة.',
    answerLabelAr: 'كهف حوق',
  },
  {
    id: 'mcq-mtn-4',
    theme: 'mountains_caves',
    difficulty: 'medium',
    questionAr: 'ما اسم الهضبة الشهيرة وسط سقطرى المعروفة بانتشار أشجار دم الأخوين؟',
    optionsAr: ['دكسم', 'ديطوح', 'ديحمري', 'درسة'],
    correctIndex: 0,
    explanationAr: 'هضبة دكسم في قلب الجزيرة تضم أوسع التجمعات الطبيعية لأشجار دم الأخوين النادرة.',
    answerLabelAr: 'دكسم',
  },
  {
    id: 'mcq-mtn-5',
    theme: 'mountains_caves',
    difficulty: 'hard',
    questionAr: 'أي غابة داخل محمية دكسم تُعد من أكثف غابات دم الأخوين في العالم؟',
    optionsAr: ['فرمهين', 'شوعب', 'عومق', 'ديلشة'],
    correctIndex: 0,
    explanationAr: 'تحتضن غابة فرمهين واحدة من أكبر الكثافات الطبيعية لأشجار دم الأخوين على مستوى العالم.',
    answerLabelAr: 'فرمهين',
  },
  {
    id: 'mcq-mtn-6',
    theme: 'mountains_caves',
    difficulty: 'medium',
    questionAr: 'بماذا يُعرف وادي عيهفت في سقطرى؟',
    optionsAr: [
      'بوفرة مياهه العذبة وخضرته الكثيفة',
      'بكونه صحراء بلا نباتات',
      'بأنه جزيرة منفصلة في الغرب',
      'بكونه بحيرة مالحة جافة',
    ],
    correctIndex: 0,
    explanationAr: 'وادي عيهفت وادٍ خصب غني بالمياه الجارية والأشجار المتوطنة والطيور.',
    answerLabelAr: 'وفرة مياهه العذبة وخضرته',
  },
  {
    id: 'mcq-mtn-7',
    theme: 'mountains_caves',
    difficulty: 'expert',
    questionAr: 'ما الصخور الأساسية التي شكّلت كهوف سقطرى مثل كهف حوق؟',
    optionsAr: ['الصخور الجيرية (الكلسية)', 'الصخور الجليدية', 'الحمم البركانية الحديثة', 'الفحم الحجري'],
    correctIndex: 0,
    explanationAr: 'تشكل كهف حوق عبر ملايين السنين من ذوبان المياه في الهضاب الجيرية الكلسية لسقطرى.',
    answerLabelAr: 'الصخور الجيرية (الكلسية)',
  },
  {
    id: 'mcq-mtn-8',
    theme: 'mountains_caves',
    difficulty: 'hard',
    questionAr: 'كيف تستفيد مرتفعات حجهر من الضباب في مواسم شحّ الأمطار؟',
    optionsAr: [
      'تكثّف أوراق النباتات والصخور قطرات الندى والضباب',
      'تستمد المياه من أنهار جليدية ذائبة',
      'تنقل المياه من المحيط عبر القنوات',
      'لا يتكون الضباب فوق حجهر إطلاقاً',
    ],
    correctIndex: 0,
    explanationAr: 'يؤدي الضباب الموسمي على قمم حجهر دوراً حيوياً في تغذية النباتات وتكوين الندى المتساقط للتربة.',
    answerLabelAr: 'تكثيف الضباب والندى',
  },

  // --- FLORA & DRAGON BLOOD TREES ---
  {
    id: 'mcq-flr-1',
    theme: 'flora',
    difficulty: 'easy',
    questionAr: 'ما أشهر شجرة نادرة ومتوطنة تشتهر بها جزيرة سقطرى؟',
    optionsAr: ['دم الأخوين', 'الأرز الكندي', 'البامبو الصيني', 'البلوط الأوروبي'],
    correctIndex: 0,
    explanationAr: 'تُعد شجرة دم الأخوين رمز سقطرى الأول وتتميز بمظلتها الكثيفة وعصارتها الحمراء.',
    answerLabelAr: 'دم الأخوين',
  },
  {
    id: 'mcq-flr-2',
    theme: 'flora',
    difficulty: 'easy',
    questionAr: 'ما لون العصارة (الراتنج) التي تخرج من شجرة دم الأخوين؟',
    optionsAr: ['أحمر قانٍ', 'أزرق سماوي', 'أصفر فاتح', 'شفاف كالماء'],
    correctIndex: 0,
    explanationAr: 'سُمّيت الشجرة «دم الأخوين» نسبةً إلى عصارتها الحمراء الراتنجية المستخدمة تقليدياً في الصباغة والطب الشعبي.',
    answerLabelAr: 'أحمر قانٍ',
  },
  {
    id: 'mcq-flr-3',
    theme: 'flora',
    difficulty: 'medium',
    questionAr: 'كيف يساعد شكل المظلة في شجرة دم الأخوين على بقائها في مناخ سقطرى؟',
    optionsAr: [
      'تلتقط الضباب وتظلّل جذورها لتقليل التبخر',
      'تطفو فوق سطح البحر',
      'تُخرج أزهاراً تحت الجليد',
      'تفقد جذورها صيفاً لتتنقل مع الرياح',
    ],
    correctIndex: 0,
    explanationAr: 'تصميم التاج المظلي يجمع الرطوبة من الضباب ويوفر ظلاً يحمي الجذور السطحية من الشمس الحارقة.',
    answerLabelAr: 'التقاط الضباب وتظليل الجذور',
  },
  {
    id: 'mcq-flr-4',
    theme: 'flora',
    difficulty: 'medium',
    questionAr: 'أي نسبة تقريبية من نباتات سقطرى متوطنة لا تنمو طبيعياً في أي مكان آخر بالعالم؟',
    optionsAr: ['نحو الثلث (37%)', 'أقل من 1%', '100% كاملة', '5% فقط'],
    correctIndex: 0,
    explanationAr: 'تُشير بيانات اليونسكو إلى أن نحو 37% من أنواع النباتات في سقطرى متوطنة ولا توجد في أي مكان آخر.',
    answerLabelAr: 'نحو 37%',
  },
  {
    id: 'mcq-flr-5',
    theme: 'flora',
    difficulty: 'medium',
    questionAr: 'ما اسم شجرة سقطرى ذات الجذع المنتفخ الشبيه بالزجاجة والأزهار الوردية؟',
    optionsAr: ['شجرة الزجاجة (الأدينيوم السقطري)', 'شجرة الصنوبر', 'شجرة الصفصاف', 'شجرة الكينا'],
    correctIndex: 0,
    explanationAr: 'شجرة الزجاجة (وردة الصحراء السقطرية) تخزن الماء في جذعها السميك لتحمل فترات الجفاف.',
    answerLabelAr: 'شجرة الزجاجة',
  },
  {
    id: 'mcq-flr-6',
    theme: 'flora',
    difficulty: 'hard',
    questionAr: 'بماذا تشتهر شجرة الصبر السقطري تاريخياً منذ العصور القديمة؟',
    optionsAr: [
      'بإنتاج عصارة طبية وتجارية ثمينة',
      'بصناعة السفن الفولاذية',
      'بإنتاج الحرير الأبيض',
      'بإنتاج الفحم النباتي فقط',
    ],
    correctIndex: 0,
    explanationAr: 'كان الصبر السقطري سلعة تجارية مطلوبة عالمياً منذ العصور الكلاسيكية لخصائصه الطبية.',
    answerLabelAr: 'عصارة طبية وتجارية ثمينة',
  },
  {
    id: 'mcq-flr-7',
    theme: 'flora',
    difficulty: 'hard',
    questionAr: 'ما اسم الشجرة السقطرية الفريدة التي تعد الوحيدة الشجرية ضمن فصيلة القرعيات؟',
    optionsAr: ['شجرة الخيار السقطرية', 'شجرة النخيل', 'شجرة الزيتون', 'شجرة الرمان'],
    correctIndex: 0,
    explanationAr: 'شجرة الخيار السقطرية (Dendrosicyos socotranus) نادرة جداً وهي الوحيدة التي تتخذ شكل شجرة في عائلتها النباتية.',
    answerLabelAr: 'شجرة الخيار السقطرية',
  },
  {
    id: 'mcq-flr-8',
    theme: 'flora',
    difficulty: 'expert',
    questionAr: 'ما الاسم العلمي لشجرة دم الأخوين السقطرية؟',
    optionsAr: [
      'Dracaena cinnabari',
      'Pinus halepensis',
      'Olea europaea',
      'Quercus robur',
    ],
    correctIndex: 0,
    explanationAr: 'الاسم العلمي لشجرة دم الأخوين في سقطرى هو Dracaena cinnabari.',
    answerLabelAr: 'Dracaena cinnabari',
  },

  // --- WILDLIFE (BIRDS, REPTILES, ENDEMIC) ---
  {
    id: 'mcq-wld-1',
    theme: 'wildlife',
    difficulty: 'easy',
    questionAr: 'أي فئة من الحيوانات تسجّل أعلى نسبة توطّن بين الفقاريات البرية في سقطرى؟',
    optionsAr: ['الزواحف', 'الدببة', 'الأسود', 'البطاريق'],
    correctIndex: 0,
    explanationAr: 'تشير تقارير اليونسكو إلى أن نحو 90% من زواحف سقطرى متوطنة وفريدة على مستوى العالم.',
    answerLabelAr: 'الزواحف',
  },
  {
    id: 'mcq-wld-2',
    theme: 'wildlife',
    difficulty: 'medium',
    questionAr: 'أي طائر جارح مألوف يلعب دوراً طبيعياً في تنظيف البيئة في سقطرى؟',
    optionsAr: ['الرخمة المصرية (النسر المصري)', 'البطريق الإمبراطوري', 'الطوقان الاستوائي', 'الإيمو الأسترالي'],
    correctIndex: 0,
    explanationAr: 'تضم سقطرى أحد أهم التجمعات العالمية للرخمة المصرية التي تساعد في حفظ نظافة البيئة.',
    answerLabelAr: 'الرخمة المصرية',
  },
  {
    id: 'mcq-wld-3',
    theme: 'wildlife',
    difficulty: 'hard',
    questionAr: 'كم نسبة تقريباً من زواحف سقطرى لا توجد طبيعياً خارج الأرخبيل؟',
    optionsAr: ['نحو 90%', 'أقل من 10%', 'نحو 25%', 'نحو 5%'],
    correctIndex: 0,
    explanationAr: 'يُعد التوطّن المرتفع للزواحف (قرابة 90%) من أبرز معايير إدراج سقطرى ضمن التراث العالمي.',
    answerLabelAr: 'نحو 90%',
  },
  {
    id: 'mcq-wld-4',
    theme: 'wildlife',
    difficulty: 'medium',
    questionAr: 'أي من هذه الكائنات البحرية والبرية يتواجد بكثرة في بيئات سقطرى؟',
    optionsAr: ['سلطعون الرمال والطيور الساحلية', 'الدب القطبي', 'الكوالا', 'الكيبابارا'],
    correctIndex: 0,
    explanationAr: 'تزخر شواطئ سقطرى بالسلطعونات الرملية ومختلف أنواع الطيور البحرية والمهاجرة.',
    answerLabelAr: 'سلطعون الرمال والطيور الساحلية',
  },
  {
    id: 'mcq-wld-5',
    theme: 'wildlife',
    difficulty: 'expert',
    questionAr: 'ما الاسم الذي يُعرف به أحد الطيور المغردة المتوطنة التي تعيش في أودية سقطرى؟',
    optionsAr: ['زرزور سقطرى', 'بطريق همبولت', 'طائر الكيوي', 'الكوندور'],
    correctIndex: 0,
    explanationAr: 'زرزور سقطرى (Onychognathus frater) من الطيور المتوطنة التي لا تعيش خارج الجزيرة.',
    answerLabelAr: 'زرزور سقطرى',
  },

  // --- MARINE LIFE ---
  {
    id: 'mcq-mar-1',
    theme: 'marine',
    difficulty: 'easy',
    questionAr: 'ما اسم المحمية البحرية الشهيرة بشعابها المرجانية والأسماك الملونة شرق حديبو؟',
    optionsAr: ['ديحمري', 'سكند', 'فرمهين', 'حجهر'],
    correctIndex: 0,
    explanationAr: 'تُعد محمية ديحمري البحرية من أغنى مواقع الغوص والغطس السطحي بالشعاب المرجانية في سقطرى.',
    answerLabelAr: 'ديحمري',
  },
  {
    id: 'mcq-mar-2',
    theme: 'marine',
    difficulty: 'easy',
    questionAr: 'أي كائنات بحرية ذكية تُشاهد أحياناً وهي تسبح بجانب القوارب المتجهة لشاطئ شوعب؟',
    optionsAr: ['الدلافين', 'التماسيح النهرية', 'البطاريق', 'الدببة البحرية'],
    correctIndex: 0,
    explanationAr: 'تكثر الدلافين في المياه الساحلية الغربية لجزيرة سقطرى وخاصة قرب مسار شوعب وقلنسية.',
    answerLabelAr: 'الدلافين',
  },
  {
    id: 'mcq-mar-3',
    theme: 'marine',
    difficulty: 'medium',
    questionAr: 'أي نوع من السلاحف البحرية يُعد معروفاً بوضع بيضه على شواطئ سقطرى الرملية؟',
    optionsAr: ['السلحفاة الخضراء', 'سلحفاة الغابات الجبلية', 'السلحفاة النهرية المتجمدة', 'لا توجد سلاحف بحرية'],
    correctIndex: 0,
    explanationAr: 'تستقبل بعض الشواطئ الهادئة في سقطرى السلاحف البحرية الخضراء للتعشيش ووضع البيض.',
    answerLabelAr: 'السلحفاة الخضراء',
  },
  {
    id: 'mcq-mar-4',
    theme: 'marine',
    difficulty: 'hard',
    questionAr: 'ما سبب غنى مياه سقطرى بالأحياء البحرية والشعاب المرجانية؟',
    optionsAr: [
      'التقاء تيارات المحيط الهندي الغنية بالعوالق والغذاء',
      'انعدام الرياح والأمواج طوال العام',
      'قربها من الأنهار القطبية',
      'شدة عكورة المياه الساحلية',
    ],
    correctIndex: 0,
    explanationAr: 'تُنشّط التيارات الموسمية صعود المياه الغنية بالمغذيات مما يدعم ثراءً بحرياً استثنائياً.',
    answerLabelAr: 'تيارات المحيط الهندي الغنية بالغذاء',
  },

  // --- RESERVES & BIODIVERSITY ---
  {
    id: 'mcq-res-1',
    theme: 'reserves',
    difficulty: 'easy',
    questionAr: 'ما اسم المحمية المعروفة ببركتها الطبيعية الصافية وإطلالتها على بحر العرب؟',
    optionsAr: ['حومهل', 'عبدالكوري', 'درسة', 'سمحة'],
    correctIndex: 0,
    explanationAr: 'تشتهر محمية حومهل بمساراتها الطبيعية وأشجارها النادرة وبركة المياه الصافية المطلّة على البحر.',
    answerLabelAr: 'حومهل',
  },
  {
    id: 'mcq-res-2',
    theme: 'reserves',
    difficulty: 'medium',
    questionAr: 'ما الهدف الرئيسي من إنشاء المحميات الطبيعية في سقطرى؟',
    optionsAr: [
      'حماية النباتات والحيوانات النادرة والشعاب المرجانية',
      'منع السكان من السفر داخل الجزيرة',
      'إزالة الأشجار القديمة بالكامل',
      'إقامة مصانع كيميائية ثقيلة',
    ],
    correctIndex: 0,
    explanationAr: 'تهدف المحميات مثل ديحمري وحومهل ودكسم وديطوح إلى صون التنوع الحيوي الفريد للأجيال القادمة.',
    answerLabelAr: 'حماية التنوع الحيوي والشعاب المرجانية',
  },
  {
    id: 'mcq-res-3',
    theme: 'reserves',
    difficulty: 'hard',
    questionAr: 'لماذا تُوصف سقطرى بأنها «جزيرة فريدة في التنوع الحيوي» عالمياً؟',
    optionsAr: [
      'لارتفاع نسبة الأنواع النباتية والحيوانية المتوطنة فيها',
      'لأنها أكبر قارة على وجه الأرض',
      'لأن مناخها متجمد طوال السنة',
      'لأنها خالية تماماً من النباتات',
    ],
    correctIndex: 0,
    explanationAr: 'الجمع بين نباتات وزواحف وحلزونات برية وطيور متوطنة جعل سقطرى من أهم بؤر التنوع الحيوي عالمياً.',
    answerLabelAr: 'ارتفاع نسبة الأنواع المتوطنة',
  },
  {
    id: 'mcq-res-4',
    theme: 'reserves',
    difficulty: 'expert',
    questionAr: 'ما السلوك الصحيح للزائر داخل محمية طبيعية مثل ديحمري أو دكسم؟',
    optionsAr: [
      'عدم كسر الشعاب المرجانية أو قطف النباتات النادرة',
      'جمع عينات من المرجان وترك المخلفات',
      'إشعال النيران قرب أشجار دم الأخوين',
      'مطاردة السلاحف البحرية والطيور',
    ],
    correctIndex: 0,
    explanationAr: 'يعتمد بقاء نظم سقطرى البيئية الحساسة على السياحة المسؤولة واحترام القواعد البيئية.',
    answerLabelAr: 'الحفاظ على الشعاب والنباتات النادرة',
  },

  // --- CULTURE & HERITAGE ---
  {
    id: 'mcq-cul-1',
    theme: 'culture',
    difficulty: 'easy',
    questionAr: 'ما اسم اللغة التراثية المحلية العريقة التي يتحدثها أهالي سقطرى بجانب العربية؟',
    optionsAr: ['اللغة السقطرية', 'اللغة اللاتينية', 'اللغة السنسكريتية', 'اللغة الفنلندية'],
    correctIndex: 0,
    explanationAr: 'اللغة السقطرية من اللغات العربية الجنوبية الحديثة وتنتقل شفهياً عبر الأجيال في الجزيرة.',
    answerLabelAr: 'اللغة السقطرية',
  },
  {
    id: 'mcq-cul-2',
    theme: 'culture',
    difficulty: 'medium',
    questionAr: 'كيف اشتهر العسل السقطري في التراث المحلي والأسواق التقليدية؟',
    optionsAr: [
      'بجودته وتنوعه لاستخلاصه من رحيق أزهار برية نادرة',
      'بإنتاجه داخل المصانع فقط',
      'بكونه مصنوعاً من مياه البحر',
      'باستيراده من الجليد القطبي',
    ],
    correctIndex: 0,
    explanationAr: 'يتميز عسل سقطرى بنقائه لاعتماد النحل على غطاء نباتي بري فريد في الوديان والجبال.',
    answerLabelAr: 'رحيق الأزهار البرية النادرة',
  },
  {
    id: 'mcq-cul-3',
    theme: 'culture',
    difficulty: 'medium',
    questionAr: 'أي ثمرة تقليدية ارتبطت طويلاً بحياة الواحات والأودية في سقطرى؟',
    optionsAr: ['التمور', 'التفاح الجليدي', 'الكرز القطبي', 'الأناناس البري'],
    correctIndex: 0,
    explanationAr: 'تنتشر بساتين النخيل في عدة أودية وقرى بسقطرى ويشكّل التمر جزءاً أصيلاً من التراث الغذائي.',
    answerLabelAr: 'التمور',
  },
  {
    id: 'mcq-cul-4',
    theme: 'culture',
    difficulty: 'hard',
    questionAr: 'ما الميزة الأساسية التي تحفظ الشعر والأمثال في اللغة السقطرية عبر القرون؟',
    optionsAr: [
      'الرواية الشفهية والذاكرة الشعبية للأجيال',
      'نقشها على صفائح الحديد',
      'نشرها في صحف يومية منذ الألف الأول قبل الميلاد',
      'عدم وجود أي شعر في سقطرى',
    ],
    correctIndex: 0,
    explanationAr: 'تحافظ العائلات والمجتمعات المحلية في سقطرى على الموروث اللغوي والشعري عبر التداول الشفهي جيلاً بعد جيل.',
    answerLabelAr: 'الرواية الشفهية المتوارثة',
  },

  // --- LANDMARKS & NATURAL ATTRACTIONS ---
  {
    id: 'mcq-lnd-1',
    theme: 'landmarks',
    difficulty: 'easy',
    questionAr: 'أي معلم من التالي يُصنّف كبحيرة ساحلية ومحمية طبيعية في سقطرى؟',
    optionsAr: ['ديطوح', 'سكند', 'حوق', 'فرمهين'],
    correctIndex: 0,
    explanationAr: 'تُعد ديطوح من أجمل البحيرات الساحلية في الجزيرة وتستقطب الطيور المائية والزوار.',
    answerLabelAr: 'ديطوح',
  },
  {
    id: 'mcq-lnd-2',
    theme: 'landmarks',
    difficulty: 'medium',
    questionAr: 'أي معلم يجمع بين الكهف الجيري الضخم والتشكيلات الكلسية الصاعدة والنازلة؟',
    optionsAr: ['حوق', 'شوعب', 'عرعر', 'قلنسية'],
    correctIndex: 0,
    explanationAr: 'يمتد كهف حوق لمسافة كبيرة داخل الهضبة الجيرية ويحتضن صواعد ونوازل مدهشة.',
    answerLabelAr: 'حوق',
  },
  {
    id: 'mcq-lnd-3',
    theme: 'landmarks',
    difficulty: 'medium',
    questionAr: 'في أي منطقة يمكن رؤية بركة طبيعية تعلو المنحدر وتطل على البحر مباشرة؟',
    optionsAr: ['حومهل', 'درسة', 'ديلشة', 'زاحق'],
    correctIndex: 0,
    explanationAr: 'تُعد بركة حومهل الطبيعية نقطة إطلالة بانورامية شهيرة على الساحل الشمالي لجزيرة سقطرى.',
    answerLabelAr: 'حومهل',
  },
  {
    id: 'mcq-lnd-4',
    theme: 'landmarks',
    difficulty: 'hard',
    questionAr: 'أي معلم شرق سقطرى يشتهر بموقعه عند أقصى الطرف الشرقي للجزيرة؟',
    optionsAr: ['إرسل', 'قلنسية', 'شوعب', 'عبدالكوري'],
    correctIndex: 0,
    explanationAr: 'إرسل رأس شرقي بارز في سقطرى يشرف على التقاء مياه المحيط الهندي ببحر العرب.',
    answerLabelAr: 'إرسل',
  },
  {
    id: 'mcq-lnd-5',
    theme: 'landmarks',
    difficulty: 'expert',
    questionAr: 'أي معلم من التالية يُعد من أبرز مواقع مشاهدة غروب الشمس فوق الرمال البيضاء؟',
    optionsAr: ['ديطوح وشاطئ شوعب', 'قاع كهف حوق', 'قمة سكند فقط ليلاً', 'جزيرة درسة المغمورة'],
    correctIndex: 0,
    explanationAr: 'يمتاز غرب سقطرى عند ديطوح وشوعب بإطلالات غروب خلابة على مياه صافية ورمال ناصعة.',
    answerLabelAr: 'ديطوح وشاطئ شوعب',
  },
];

export const VERIFIED_FILL_BLANK_BANK: VerifiedFillBlankItem[] = [
  {
    id: 'fb-1',
    theme: 'geography_history',
    difficulty: 'easy',
    sentenceBeforeAr: 'تُعد مدينة',
    sentenceAfterAr: 'العاصمة الإدارية وأكبر تجمع سكني في جزيرة سقطرى.',
    answerWordAr: 'حديبو',
    distractorsAr: ['قلنسية', 'إرسل', 'درسة'],
    explanationAr: 'حديبو عاصمة محافظة أرخبيل سقطرى وتقع على الساحل الشمالي.',
  },
  {
    id: 'fb-2',
    theme: 'flora',
    difficulty: 'easy',
    sentenceBeforeAr: 'تشتهر شجرة',
    sentenceAfterAr: 'بمظلتها الكثيفة وعصارتها الحمراء الفريدة في سقطرى.',
    answerWordAr: 'دم الأخوين',
    distractorsAr: ['التفاح', 'البلوط', 'الصفصاف'],
    explanationAr: 'شجرة دم الأخوين (Dracaena cinnabari) هي الرمز النباتي الأشهر لجزيرة سقطرى.',
  },
  {
    id: 'fb-3',
    theme: 'beaches',
    difficulty: 'easy',
    sentenceBeforeAr: 'تقع بحيرة',
    sentenceAfterAr: 'الشهيرة بمياهها الفيروزية ورمالها البيضاء قرب مدينة قلنسية.',
    answerWordAr: 'ديطوح',
    distractorsAr: ['حوق', 'فرمهين', 'سكند'],
    explanationAr: 'ديطوح محمية وبحيرة ساحلية خلابة في غرب جزيرة سقطرى.',
  },
  {
    id: 'fb-4',
    theme: 'mountains_caves',
    difficulty: 'easy',
    sentenceBeforeAr: 'تُعرف أعلى سلسلة جبلية في قلب جزيرة سقطرى بجبال',
    sentenceAfterAr: '.',
    answerWordAr: 'حجهر',
    distractorsAr: ['ديطوح', 'ديحمري', 'شوعب'],
    explanationAr: 'تعلو سلسلة جبال حجهر فوق وسط الجزيرة وتضم قمة سكند.',
  },
  {
    id: 'fb-5',
    theme: 'marine',
    difficulty: 'easy',
    sentenceBeforeAr: 'تُعد محمية',
    sentenceAfterAr: 'وجهة بحرية غنية بالشعاب المرجانية والأسماك الملونة.',
    answerWordAr: 'ديحمري',
    distractorsAr: ['دكسم', 'حوق', 'سكند'],
    explanationAr: 'ديحمري من أبرز المحميات البحرية في شمال سقطرى.',
  },
  {
    id: 'fb-6',
    theme: 'geography_history',
    difficulty: 'medium',
    sentenceBeforeAr: 'تقع جزيرة سقطرى في شمال غرب المحيط',
    sentenceAfterAr: 'عند مدخل خليج عدن.',
    answerWordAr: 'الهندي',
    distractorsAr: ['الأطلسي', 'الهادئ', 'المتجمد'],
    explanationAr: 'يمثل المحيط الهندي البيئة البحرية الكبرى المحيطة بأرخبيل سقطرى.',
  },
  {
    id: 'fb-7',
    theme: 'mountains_caves',
    difficulty: 'medium',
    sentenceBeforeAr: 'يُعد كهف',
    sentenceAfterAr: 'أكبر وأشهر كهف جيري في شمال شرق جزيرة سقطرى.',
    answerWordAr: 'حوق',
    distractorsAr: ['ديطوح', 'شوعب', 'قلنسية'],
    explanationAr: 'يضم كهف حوق تشكيلات كلسية رائعة وآثاراً قديمة.',
  },
  {
    id: 'fb-8',
    theme: 'flora',
    difficulty: 'medium',
    sentenceBeforeAr: 'تنتشر أوسع غابات أشجار دم الأخوين داخل محمية وهضبة',
    sentenceAfterAr: '.',
    answerWordAr: 'دكسم',
    distractorsAr: ['درسة', 'شوعب', 'قلنسية'],
    explanationAr: 'هضبة دكسم وغابة فرمهين موطن التجمعات الرئيسية لدم الأخوين.',
  },
  {
    id: 'fb-9',
    theme: 'culture',
    difficulty: 'medium',
    sentenceBeforeAr: 'يتحدث سكان الجزيرة بجانب العربية اللغة',
    sentenceAfterAr: 'الأصيلة المتوارثة شفهياً.',
    answerWordAr: 'السقطرية',
    distractorsAr: ['اللاتينية', 'الإغريقية', 'الكورية'],
    explanationAr: 'اللغة السقطرية من أقدم اللغات العربية الجنوبية الحية.',
  },
  {
    id: 'fb-10',
    theme: 'landmarks',
    difficulty: 'medium',
    sentenceBeforeAr: 'يصل الزوار عادة إلى شاطئ',
    sentenceAfterAr: 'بالقوارب انطلاقاً من مدينة قلنسية.',
    answerWordAr: 'شوعب',
    distractorsAr: ['حوق', 'فرمهين', 'سكند'],
    explanationAr: 'يقع شوعب في أقصى غرب سقطرى ويشتهر برماله البيضاء ومياهه الصافية.',
  },
  {
    id: 'fb-11',
    theme: 'reserves',
    difficulty: 'medium',
    sentenceBeforeAr: 'تتميز محمية',
    sentenceAfterAr: 'ببركتها الطبيعية الصافية وإطلالتها العلوية على البحر.',
    answerWordAr: 'حومهل',
    distractorsAr: ['عبدالكوري', 'درسة', 'زاحق'],
    explanationAr: 'حومهل محمية طبيعية تجمع النباتات النادرة والبركة الجبلية.',
  },
  {
    id: 'fb-12',
    theme: 'beaches',
    difficulty: 'medium',
    sentenceBeforeAr: 'يلتقي الجرف الرملي الأبيض مع ينابيع المياه العذبة على شاطئ',
    sentenceAfterAr: '.',
    answerWordAr: 'عرعر',
    distractorsAr: ['سمحة', 'حوق', 'دكسم'],
    explanationAr: 'تشتهر عرعر بكثبانها الرملية البيضاء العملاقة وتدفق المياه العذبة منها.',
  },
  {
    id: 'fb-13',
    theme: 'geography_history',
    difficulty: 'hard',
    sentenceBeforeAr: 'ثاني أكبر جزر أرخبيل سقطرى مساحةً هي جزيرة',
    sentenceAfterAr: '.',
    answerWordAr: 'عبدالكوري',
    distractorsAr: ['حولف', 'عيهفت', 'فرمهين'],
    explanationAr: 'تقع جزيرة عبدالكوري غرب سقطرى وهي ثاني أكبر جزيرة مأهولة في الأرخبيل.',
  },
  {
    id: 'fb-14',
    theme: 'mountains_caves',
    difficulty: 'hard',
    sentenceBeforeAr: 'تُعد قمة',
    sentenceAfterAr: 'أعلى نقطة جبلية في أرخبيل سقطرى بأكمله.',
    answerWordAr: 'سكند',
    distractorsAr: ['إرسل', 'ديطوح', 'موري'],
    explanationAr: 'ترتفع قمة سكند في جبال حجهر إلى أكثر من 1500 متر فوق سطح البحر.',
  },
  {
    id: 'fb-15',
    theme: 'geography_history',
    difficulty: 'hard',
    sentenceBeforeAr: 'أُدرجت سقطرى في قائمة التراث العالمي لمنظمة اليونسكو عام',
    sentenceAfterAr: '.',
    answerWordAr: '2008',
    distractorsAr: ['1990', '1975', '2022'],
    explanationAr: 'كان إدراج سقطرى عام 2008 اعترافاً عالمياً بتنوعها الحيوي النادر.',
  },
  {
    id: 'fb-16',
    theme: 'wildlife',
    difficulty: 'hard',
    sentenceBeforeAr: 'تمثّل',
    sentenceAfterAr: 'أعلى فئة فقارية برية في نسبة التوطّن بسقطرى (نحو 90%).',
    answerWordAr: 'الزواحف',
    distractorsAr: ['الغزلان', 'الأسماك', 'القطط'],
    explanationAr: 'تعيش عشرات الأنواع الفريدة من الزواحف في سقطرى وحدها.',
  },
  {
    id: 'fb-17',
    theme: 'flora',
    difficulty: 'expert',
    sentenceBeforeAr: 'تحتضن غابة',
    sentenceAfterAr: 'في هضبة دكسم أكثف تجمعات شجر دم الأخوين الطبيعية.',
    answerWordAr: 'فرمهين',
    distractorsAr: ['ديطوح', 'شوعب', 'درسة'],
    explanationAr: 'غابة فرمهين منطقة طبيعية أساسية لحفظ شجر دم الأخوين.',
  },
  {
    id: 'fb-18',
    theme: 'landmarks',
    difficulty: 'expert',
    sentenceBeforeAr: 'تقع محطة',
    sentenceAfterAr: 'في أقصى الطرف الشرقي لجزيرة سقطرى.',
    answerWordAr: 'إرسل',
    distractorsAr: ['قلنسية', 'شوعب', 'عبدالكوري'],
    explanationAr: 'إرسل نهاية المسار الجغرافي في شرق جزيرة سقطرى.',
  },
  {
    id: 'fb-19',
    theme: 'marine',
    difficulty: 'hard',
    sentenceBeforeAr: 'تساعد التيارات الموسمية في تغذية المياه المحيطة بسقطرى بمادة',
    sentenceAfterAr: 'البحرية.',
    answerWordAr: 'العوالق',
    distractorsAr: ['الثلوج', 'الحصى', 'الزجاج'],
    explanationAr: 'تزدهر الشعاب المرجانية والأسماك بوفرة العوالق والمغذيات التي ترفعها التيارات.',
  },
  {
    id: 'fb-20',
    theme: 'reserves',
    difficulty: 'expert',
    sentenceBeforeAr: 'تُعرف جزيرتا سمحة ودرسة معاً في الجغرافيا التاريخية باسم',
    sentenceAfterAr: '.',
    answerWordAr: 'الأخوين',
    distractorsAr: ['السهلين', 'النجمين', 'الواديين'],
    explanationAr: 'تُعد سمحة ودرسة جزءاً أساسياً من محمية أرخبيل سقطرى.',
  },
];

export const VERIFIED_CLUE_BANK: VerifiedClueItem[] = [
  {
    id: 'cl-1',
    theme: 'landmarks',
    difficulty: 'easy',
    promptAr: 'خمّن هذا المعلم السقطري الشهير من التلميحات:',
    cluesAr: [
      'أكبر مدينة وعاصمة إدارية للجزيرة.',
      'تقع على الساحل الشمالي.',
      'تحت سفوح جبال حجهر وتضم الأسواق والمرافق الرئيسية.',
    ],
    optionsAr: ['حديبو', 'قلنسية', 'إرسل', 'درسة'],
    correctIndex: 0,
    explanationAr: 'حديبو هي العاصمة الإدارية لجزيرة سقطرى على السهل الساحلي الشمالي.',
    answerLabelAr: 'حديبو',
  },
  {
    id: 'cl-2',
    theme: 'beaches',
    difficulty: 'easy',
    promptAr: 'أي معلم ساحلي تصفه هذه التلميحات؟',
    cluesAr: [
      'بحيرة شاطئية بمياه فيروزية ورمال بيضاء.',
      'تجاور مدينة قلنسية في الغرب.',
      'تُعد من أكثر صور سقطرى الطبيعية شهرةً.',
    ],
    optionsAr: ['ديطوح', 'حوق', 'دكسم', 'سكند'],
    correctIndex: 0,
    explanationAr: 'بحيرة ديطوح معلم ساحلي ومحمية طبيعية قرب قلنسية.',
    answerLabelAr: 'ديطوح',
  },
  {
    id: 'cl-3',
    theme: 'mountains_caves',
    difficulty: 'medium',
    promptAr: 'تعرّف على هذا الكهف السقطري:',
    cluesAr: [
      'معلم جوفي يتكون من صخور جيرية.',
      'يضم صواعد ونوازل كلسية ضخمة.',
      'يقع في الجزء الشمالي الشرقي من الجزيرة.',
    ],
    optionsAr: ['حوق', 'شوعب', 'عرعر', 'ديحمري'],
    correctIndex: 0,
    explanationAr: 'كهف حوق أشهر كهوف سقطرى الجيرية ويحتوي على تشكيلات طبيعية نادرة.',
    answerLabelAr: 'حوق',
  },
  {
    id: 'cl-4',
    theme: 'flora',
    difficulty: 'easy',
    promptAr: 'أي هضبة تصفها هذه التلميحات؟',
    cluesAr: [
      'تقع في قلب الجزيرة المرتفع.',
      'تُعد الموطن الأشهر لشجرة دم الأخوين.',
      'تضم غابة فرمهين النادرة.',
    ],
    optionsAr: ['دكسم', 'قلنسية', 'ديحمري', 'إرسل'],
    correctIndex: 0,
    explanationAr: 'هضبة دكسم القلب البيئي لغابات أشجار دم الأخوين في سقطرى.',
    answerLabelAr: 'دكسم',
  },
  {
    id: 'cl-5',
    theme: 'marine',
    difficulty: 'medium',
    promptAr: 'خمّن اسم هذه المحمية البحرية:',
    cluesAr: [
      'تقع على الساحل الشمالي شرق حديبو.',
      'تشتهر بالغطس ومشاهدة الشعاب المرجانية.',
      'تحتضن تنوعاً كبيراً من أسماك الزينة الطبيعية.',
    ],
    optionsAr: ['ديحمري', 'حجهر', 'دكسم', 'سمحة'],
    correctIndex: 0,
    explanationAr: 'محمية ديحمري البحرية من أغنى مواقع المرجان في الأرخبيل.',
    answerLabelAr: 'ديحمري',
  },
  {
    id: 'cl-6',
    theme: 'beaches',
    difficulty: 'medium',
    promptAr: 'أي شاطئ تصفه هذه التلميحات؟',
    cluesAr: [
      'شاطئ طويل وبكر في أقصى الغرب.',
      'ينطلق إليه الزوار عادة بالقوارب من قلنسية.',
      'تُشاهد الدلافين أحياناً خلال الإبحار نحوه.',
    ],
    optionsAr: ['شوعب', 'عرعر', 'ديحمري', 'إرسل'],
    correctIndex: 0,
    explanationAr: 'شاطئ شوعب من أبرز الشواطئ الهادئة والنقية غرب سقطرى.',
    answerLabelAr: 'شوعب',
  },
  {
    id: 'cl-7',
    theme: 'reserves',
    difficulty: 'medium',
    promptAr: 'خمّن هذه المحمية الطبيعية:',
    cluesAr: [
      'تضم أشجاراً متوطنة مثل شجرة الزجاجة واللبان.',
      'تشتهر ببركة مياه طبيعية عذبة.',
      'تطلّ بركتها من الأعلى على البحر العربي.',
    ],
    optionsAr: ['حومهل', 'زاحق', 'موري', 'درسة'],
    correctIndex: 0,
    explanationAr: 'محمية حومهل تجمع التنوع النباتي والبركة الطبيعية المطلّة على الساحل.',
    answerLabelAr: 'حومهل',
  },
  {
    id: 'cl-8',
    theme: 'beaches',
    difficulty: 'hard',
    promptAr: 'تعرّف على هذه المنطقة الساحلية:',
    cluesAr: [
      'تقع على الساحل الشمالي الشرقي لسقطرى.',
      'تتميز بكثبان رملية بيضاء ضخمة شاهقة.',
      'يجري فيها جدول مياه عذبة نحو الشاطئ.',
    ],
    optionsAr: ['عرعر', 'شوعب', 'دكسم', 'سكند'],
    correctIndex: 0,
    explanationAr: 'عرعر منطقة ساحلية شهيرة بتلاقي كثبان الرمل الأبيض مع المياه العذبة.',
    answerLabelAr: 'عرعر',
  },
  {
    id: 'cl-9',
    theme: 'mountains_caves',
    difficulty: 'hard',
    promptAr: 'أي قمة جبلية تصفها التلميحات التالية؟',
    cluesAr: [
      'جزء من سلسلة جبال حجهر.',
      'يتجاوز ارتفاعها 1500 متر فوق سطح البحر.',
      'هي أعلى نقطة جغرافية في كامل الأرخبيل.',
    ],
    optionsAr: ['سكند', 'حوق', 'ديطوح', 'إرسل'],
    correctIndex: 0,
    explanationAr: 'قمة سكند هي أعلى قمة في جبال حجهر وأرخبيل سقطرى كله.',
    answerLabelAr: 'سكند',
  },
  {
    id: 'cl-10',
    theme: 'geography_history',
    difficulty: 'hard',
    promptAr: 'خمّن هذه الجزيرة من أرخبيل سقطرى:',
    cluesAr: [
      'ثاني أكبر جزيرة في الأرخبيل.',
      'تقع غرب جزيرة سقطرى الكبرى.',
      'مأهولة بسكان يعتمدون تقليدياً على البحر.',
    ],
    optionsAr: ['عبدالكوري', 'درسة', 'فرمهين', 'عيهفت'],
    correctIndex: 0,
    explanationAr: 'عبدالكوري ثاني أكبر جزر أرخبيل سقطرى مساحةً.',
    answerLabelAr: 'عبدالكوري',
  },
  {
    id: 'cl-11',
    theme: 'landmarks',
    difficulty: 'expert',
    promptAr: 'أي محطة ختامية في سقطرى تصفها التلميحات؟',
    cluesAr: [
      'رأس ساحلي يقع في أقصى شرق الجزيرة.',
      'تلتقي عنده أمواج المحيط الهندي ببحر العرب.',
      'يمثّل نهاية رحلتنا من حديبو مروراً بقلنسية.',
    ],
    optionsAr: ['إرسل', 'قلنسية', 'شوعب', 'ديطوح'],
    correctIndex: 0,
    explanationAr: 'إرسل أقصى نقطة شرقية في جزيرة سقطرى والمحطة الختامية للرحلة.',
    answerLabelAr: 'إرسل',
  },
  {
    id: 'cl-12',
    theme: 'mountains_caves',
    difficulty: 'medium',
    promptAr: 'تعرّف على هذا الوادي الخصب:',
    cluesAr: [
      'وادٍ أخضر مشهور قرب المرتفعات الوسطى والشمالية.',
      'تكثُر فيه المياه العذبة الجارية.',
      'يُعد موئلاً مفضلاً للطيور والنباتات المتوطنة.',
    ],
    optionsAr: ['عيهفت', 'درسة', 'زاحق', 'قيسو'],
    correctIndex: 0,
    explanationAr: 'وادي عيهفت من أخصب أودية سقطرى وأغناها بالمياه والغطاء النباتي.',
    answerLabelAr: 'عيهفت',
  },
];

export const VERIFIED_MATCH_BANK: VerifiedMatchItem[] = [
  {
    id: 'mt-1',
    theme: 'landmarks',
    difficulty: 'easy',
    promptAr: 'وصّل كل معلم في سقطرى بوصفه الصحيح:',
    pairs: [
      { left: 'حديبو', right: 'العاصمة الإدارية للجزيرة' },
      { left: 'ديطوح', right: 'بحيرة ساحلية ومحمية طبيعية' },
      { left: 'حوق', right: 'كهف جيري ضخم' },
      { left: 'دكسم', right: 'هضبة أشجار دم الأخوين' },
    ],
    explanationAr: 'تمثّل هذه الأربعة أبرز المعالم الأساسية التي يُنصح بمعرفتها في سقطرى.',
  },
  {
    id: 'mt-2',
    theme: 'beaches',
    difficulty: 'easy',
    promptAr: 'طابق المناطق الساحلية والبحرية بخصائصها:',
    pairs: [
      { left: 'ديحمري', right: 'شعاب مرجانية وغوص' },
      { left: 'عرعر', right: 'كثبان رملية بيضاء ونبع عذب' },
      { left: 'شوعب', right: 'شاطئ بكر غرب الجزيرة' },
      { left: 'قلنسية', right: 'مدينة صيد قرب البحيرة' },
    ],
    explanationAr: 'تتنوع سواحل سقطرى بين الشعاب المرجانية والخلجان الهادئة والكثبان البيضاء.',
  },
  {
    id: 'mt-3',
    theme: 'geography_history',
    difficulty: 'medium',
    promptAr: 'وصّل الجزر والمواقع بصفاتها الجغرافية:',
    pairs: [
      { left: 'عبدالكوري', right: 'ثاني أكبر جزر الأرخبيل' },
      { left: 'درسة', right: 'جزيرة غير مأهولة للطيور' },
      { left: 'سكند', right: 'أعلى قمة جبلية بالأرخبيل' },
      { left: 'إرسل', right: 'أقصى الطرف الشرقي لسقطرى' },
    ],
    explanationAr: 'تساعدك هذه الخريطة الذهنية على تمييز أطراف الأرخبيل وجزره الرئيسية.',
  },
  {
    id: 'mt-4',
    theme: 'flora',
    difficulty: 'medium',
    promptAr: 'وصّل كل عنصر طبيعي بما يميزه في سقطرى:',
    pairs: [
      { left: 'دم الأخوين', right: 'عصارة حمراء وتاج مظلي' },
      { left: 'شجرة الزجاجة', right: 'جذع منتفخ يخزن الماء' },
      { left: 'الصبر السقطري', right: 'قيمة طبية وتجارية قديمة' },
      { left: 'شجرة الخيار', right: 'نوع شجري وحيد في فصيلته' },
    ],
    explanationAr: 'يعكس الغطاء النباتي في سقطرى تكيفات مذهلة مع الرياح الموسمية وشحّ الأمطار.',
  },
  {
    id: 'mt-5',
    theme: 'reserves',
    difficulty: 'medium',
    promptAr: 'وصّل كل محمية أو منطقة بالمشهد الذي تشتهر به:',
    pairs: [
      { left: 'حومهل', right: 'بركة طبيعية مطلّة على البحر' },
      { left: 'فرمهين', right: 'غابة كثيفة من دم الأخوين' },
      { left: 'عيهفت', right: 'وادٍ خصب غني بالمياه' },
      { left: 'موري', right: 'سهل ساحلي قرب المطار' },
    ],
    explanationAr: 'تجمع سقطرى بين الوديان الخضراء والهضاب النادرة والسهول الساحلية.',
  },
  {
    id: 'mt-6',
    theme: 'marine',
    difficulty: 'hard',
    promptAr: 'طابق الكائنات البيئية بموئلها الرئيسي في سقطرى:',
    pairs: [
      { left: 'الشعاب المرجانية', right: 'مياه محمية ديحمري' },
      { left: 'السلحفاة الخضراء', right: 'الشواطئ الرملية الهادئة' },
      { left: 'الدلافين', right: 'مسار البحر قرب شوعب' },
      { left: 'الزواحف المتوطنة', right: 'الهضاب والجبال والصخور' },
    ],
    explanationAr: 'يدعم تكامل اليابسة والبحر في سقطرى شبكة حياة فريدة ونادرة.',
  },
  {
    id: 'mt-7',
    theme: 'culture',
    difficulty: 'hard',
    promptAr: 'وصّل عناصر التراث السقطري بأدوارها:',
    pairs: [
      { left: 'اللغة السقطرية', right: 'موروث شفهي متوارث' },
      { left: 'صيد الأسماك', right: 'حرفة أساسية على السواحل' },
      { left: 'العسل السقطري', right: 'منتج من أزهار برية نادرة' },
      { left: 'النخيل والتمور', right: 'غذاء تقليدي في الأودية' },
    ],
    explanationAr: 'ارتبطت ثقافة سكان سقطرى بعمق بالبحر والأودية والغطاء النباتي الفريد.',
  },
  {
    id: 'mt-8',
    theme: 'mountains_caves',
    difficulty: 'expert',
    promptAr: 'وصّل كل تكوين طبيعي بالمصطلح الجيولوجي/الجغرافي الأدق:',
    pairs: [
      { left: 'حجهر', right: 'سلسلة جبال مرتفعة' },
      { left: 'حوق', right: 'كهف جيري ذو صواعد ونوازل' },
      { left: 'زاحق', right: 'كثبان رملية ساحلية جنوبية' },
      { left: 'دكسم', right: 'هضبة داخلية وسطى' },
    ],
    explanationAr: 'تنوّع الصخور والرياح الموسمية صنع هذه التضاريس المتباينة في جزيرة واحدة.',
  },
  {
    id: 'mt-9',
    theme: 'geography_history',
    difficulty: 'expert',
    promptAr: 'وصّل الحقيقة السقطرية بما يقابلها بدقة:',
    pairs: [
      { left: '2008', right: 'عام الإدراج باليونسكو' },
      { left: 'المحيط الهندي', right: 'موقع الأرخبيل الجغرافي' },
      { left: 'نحو 37%', right: 'نسبة النباتات المتوطنة' },
      { left: 'نحو 90%', right: 'نسبة الزواحف المتوطنة' },
    ],
    explanationAr: 'هذه الإحصاءات الأربع تُبرز مكانة سقطرى العالمية وفق تقارير التراث العالمي.',
  },
];

export const VERIFIED_SCENE_BANK: VerifiedSceneItem[] = [
  {
    id: 'sc-1',
    theme: 'flora',
    difficulty: 'easy',
    imageKey: 'hero_day',
    questionAr: 'ما النبات الفريد البارز في هذا المشهد السقطري؟',
    optionsAr: ['أشجار دم الأخوين', 'أشجار النخيل الساحلية', 'غابات الصنوبر الجليدية', 'حقول القصب'],
    correctIndex: 0,
    explanationAr: 'تظهر في المشهد أشجار دم الأخوين بتاجها المظلي المميز على الهضاب المرتفعة.',
    answerLabelAr: 'أشجار دم الأخوين',
  },
  {
    id: 'sc-2',
    theme: 'beaches',
    difficulty: 'easy',
    imageKey: 'coast',
    questionAr: 'أي بيئة طبيعية في سقطرى يعبّر عنها هذا المشهد؟',
    optionsAr: ['بحيرة ساحلية وكثبان رملية بيضاء', 'كهف جيري مظلم', 'قمة جبلية بركانية', 'غابة استوائية مطيرة'],
    correctIndex: 0,
    explanationAr: 'تُعرف سواحل سقطرى الغربية مثل ديطوح بتدرج مياهها الفيروزية ورمالها البيضاء الناصعة.',
    answerLabelAr: 'بحيرة ساحلية وكثبان رملية',
  },
  {
    id: 'sc-3',
    theme: 'mountains_caves',
    difficulty: 'medium',
    imageKey: 'mountains',
    questionAr: 'ما السمة المناخية الظاهرة فوق قمم جبال سقطرى في المشهد؟',
    optionsAr: ['الضباب الموسمي الكثيف حول القمم', 'العواصف الثلجية البيضاء', 'الأمطار الرملية الحمراء', 'البراكين النشطة'],
    correctIndex: 0,
    explanationAr: 'يلعب الضباب فوق قمم حجهر دوراً رئيسياً في تغذية النباتات وتكوين الندى الطبيعي.',
    answerLabelAr: 'الضباب الموسمي حول القمم',
  },
  {
    id: 'sc-4',
    theme: 'villages',
    difficulty: 'medium',
    imageKey: 'hadibo',
    questionAr: 'ما الميزة الجغرافية التي يجمعها هذا المشهد الساحلي العام؟',
    optionsAr: ['تلاقي الساحل والسهل مع الجبال الخلفية', 'صحراء داخلية بلا بحر', 'بحيرة متجمدة وسط الغابات', 'سهول ثلجية'],
    correctIndex: 0,
    explanationAr: 'تتميز عدة مناطق شمالية في سقطرى مثل محيط حديبو بتجاور السهل الساحلي والسلسلة الجبلية.',
    answerLabelAr: 'تلاقي الساحل مع الجبال',
  },
  {
    id: 'sc-5',
    theme: 'landmarks',
    difficulty: 'hard',
    imageKey: 'beach',
    questionAr: 'كيف يبدو المشهد عند التقاء الكثبان الرملية بالشاطئ وقت الغروب؟',
    optionsAr: ['ساحل رملي واسع بإضاءة دافئة ومياه صافية', 'منحدر جليدي يذوب في البحر', 'مدينة صناعية مزدحمة', 'وادٍ صخري مغلق'],
    correctIndex: 0,
    explanationAr: 'تُعد شواطئ سقطرى الرملية الممتدة من أبرز مشاهد الغروب الطبيعية على المحيط الهندي.',
    answerLabelAr: 'ساحل رملي واسع عند الغروب',
  },
  {
    id: 'sc-6',
    theme: 'reserves',
    difficulty: 'expert',
    imageKey: 'hero_night',
    questionAr: 'لماذا تُعد سماء الهضاب العالية في سقطرى مناسبة لرصد النجوم ليلاً؟',
    optionsAr: ['لانخفاض التلوث الضوئي وصفاء الأجواء فوق الهضاب', 'لكثرة أضواء ناطحات السحاب', 'بسبب استمرار النهار 24 ساعة', 'لأنها تقع تحت سطح البحر'],
    correctIndex: 0,
    explanationAr: 'يوفّر انخفاض التلوث الضوئي فوق هضاب دم الأخوين ليالي صافية غنية بالنجوم.',
    answerLabelAr: 'انخفاض التلوث الضوئي وصفاء السماء',
  },
];

/**
 * Generates an accurate, non-fabricated "identify the verified Socotra region"
 * puzzle for ANY of the 76 verified locations using exact spelling properties
 * and strictly verified famous-site notes (no invented village lore!).
 */
const VERIFIED_LOCATION_BRIEF: Record<string, string> = {
  hadibo: 'العاصمة الإدارية وأكبر تجمع حضري على الساحل الشمالي للجزيرة.',
  qalansiya: 'ثاني أكبر مدينة في الجزيرة وتشتهر بالصيد وقربها من ديطوح.',
  ersel: 'منطقة ساحلية تقع في أقصى الطرف الشرقي لجزيرة سقطرى.',
  detwah: 'محمية وبحيرة شاطئية شهيرة برمالها البيضاء قرب قلنسية.',
  shoab: 'شاطئ بكر في غرب الجزيرة يُقصد عادة بالقارب من قلنسية.',
  arar: 'منطقة ساحلية تشتهر بالكثبان الرملية البيضاء وتدفق المياه العذبة.',
  dihamri: 'محمية بحرية غنية بالشعاب المرجانية والأسماك الملونة.',
  homhil: 'محمية طبيعية مشهورة ببركتها المائية المطلة على البحر.',
  hoq: 'كهف جيري ضخم في شمال شرق الجزيرة غني بالصواعد والنوازل.',
  diksam: 'هضبة في وسط الجزيرة تضم أبرز تجمعات أشجار دم الأخوين.',
  firmhin: 'غابة كثيفة لأشجار دم الأخوين ضمن محمية دكسم.',
  haghier: 'أعلى سلسلة جبلية في وسط جزيرة سقطرى.',
  skand: 'أعلى قمة جبلية في أرخبيل سقطرى بأكمله.',
  ayhaft: 'وادٍ خصب معروف بالمياه الجارية والغطاء النباتي الكثيف.',
  abdalkuri: 'ثاني أكبر جزيرة في أرخبيل سقطرى مساحةً.',
  samhah: 'إحدى جزيرتي «الأخوين» الواقعة غرب سقطرى الكبرى.',
  darsah: 'جزيرة غير مأهولة تُعد مع سمحة من جزر «الأخوين».',
  zahiq: 'منطقة معروفة بكثبانها الرملية البيضاء على الساحل الجنوبي.',
  mori: 'منطقة ساحلية تقع في السهل الشمالي قرب مطار سقطرى.',
};

export function buildVerifiedIdentifyPlacePuzzle(
  target: SocotraLocation,
  allLocations: SocotraLocation[],
  seed: number
): {
  promptAr: string;
  cluesAr: string[];
  optionsAr: string[];
  correctIndex: number;
  explanationAr: string;
  answerLabelAr: string;
} {
  const chars = Array.from(normalizeWordChars(target.name));
  const firstCh = chars[0] ?? '';
  const lastCh = chars[chars.length - 1] ?? '';
  const wordCount = target.name.trim().split(/\s+/).length;
  const knownBrief = VERIFIED_LOCATION_BRIEF[target.id];

  const cluesAr: string[] = [];
  if (knownBrief) {
    cluesAr.push(knownBrief);
  } else {
    cluesAr.push('منطقة معتمدة ومسجّلة في دليل مناطق سقطرى الرسمي داخل اللعبة.');
  }
  cluesAr.push(
    wordCount > 1
      ? `يتكوّن اسم المنطقة من كلمتين وبمجموع ${chars.length} أحرف.`
      : `يتكوّن اسم المنطقة من كلمة واحدة بطول ${chars.length} أحرف.`
  );
  cluesAr.push(`يبدأ الاسم بحرف «${firstCh}» وينتهي بحرف «${lastCh}».`);

  // Pick 3 strictly distinct distractors preferring similar length (fair challenge!)
  const candidates = allLocations.filter((l) => l.id !== target.id && l.name !== target.name);
  const similarLen = candidates.filter(
    (l) => Math.abs(normalizeWordChars(l.name).length - chars.length) <= 1
  );
  const pool = similarLen.length >= 6 ? similarLen : candidates;
  const distractors: string[] = [];
  const step = Math.max(1, (seed % 7) + 3);
  let cursor = (seed * 5) % pool.length;
  let guard = 0;
  while (distractors.length < 3 && guard < pool.length * 2) {
    const pick = pool[cursor % pool.length].name;
    if (!distractors.includes(pick) && pick !== target.name) {
      distractors.push(pick);
    }
    cursor += step;
    guard++;
  }

  const optionsAr = [...distractors, target.name];
  // Deterministic shuffle using seed
  for (let i = optionsAr.length - 1; i > 0; i--) {
    const j = (seed * 13 + i * 7) % (i + 1);
    [optionsAr[i], optionsAr[j]] = [optionsAr[j], optionsAr[i]];
  }
  const correctIndex = optionsAr.indexOf(target.name);

  return {
    promptAr: knownBrief
      ? 'حدّد اسم منطقة سقطرى المطابقة للوصف والدلائل:'
      : 'حدّد اسم منطقة سقطرى المطابقة لخصائص الاسم:',
    cluesAr,
    optionsAr,
    correctIndex,
    explanationAr: knownBrief
      ? `${target.name}: ${knownBrief}`
      : `الإجابة الصحيحة هي «${target.name}» (${chars.length} أحرف، تبدأ بحرف «${firstCh}»).`,
    answerLabelAr: target.name,
  };
}
