import type { ClayFaceMeta } from '@/atelier/data/atelierCatalog';
import type { FaceId } from '@/atelier/engine/figurineDna';
import type { PigmentId, PigmentMeta } from '@/atelier/engine/pigmentRecipes';
import type { StudioLang } from './copy';
import type { StudioFinishId, StudioFinishMeta } from './studioEconomy';
import type { CatalogEntry, CatalogExtLang } from './worldCatalogI18n';

/**
 * Full 14-language localization for Studio Special Finishes, Clay Faces,
 * and Botanical Pigments (eliminating English fallbacks across all 12 extended locales).
 */
export const FINISH_I18N: Record<CatalogExtLang, Record<StudioFinishId, CatalogEntry>> = {
  ja: {
    lotus_glaze: ['蓮の陶磁釉', 'バッチャン・ベトナム', '光をやわらかく映す透明感のある陶磁器風のつや仕上げ。'],
    festival_gold: ['祭りの黄金光沢', '民間祭典・ベトナム', '夕暮れの金色光と祝祭の艶やかな光沢を組み合わせた仕上げ。'],
    celadon_porcelain: ['リー・チャン青磁釉', '青磁・ベトナム', 'リー・チャン朝の青磁に倣った澄んだ翡翠色の光沢。'],
    lacquer_vermilion: ['朱金漆塗り', 'ハタイ漆芸・ベトナム', '深みのある朱色と金の反射が映える美術館品質の漆仕上げ。'],
  },
  ko: {
    lotus_glaze: ['연꽃 도자기 유약', '밧짱 · 베트남', '은은한 조명 아래 반짝이는 맑은 도자기 광택 마감.'],
    festival_gold: ['축제 황금 광채', '민속 축제 · 베트남', '따뜻한 노을빛과 축제의 윤기 있는 광택을 담은 마감.'],
    celadon_porcelain: ['리–쩐 청자 유약', '청자 · 베트남', '리–쩐 왕조 청자에서 영감을 받은 투명한 옥빛 광택.'],
    lacquer_vermilion: ['주홍 옻칠 광택', '하타이 칠기 · 베트남', '깊은 거울 같은 주홍빛과 금빛 반사를 담은 전통 칠기 마감.'],
  },
  zh: {
    lotus_glaze: ['莲花陶瓷釉', '钵场 · 越南', '通透温润的陶瓷光泽，在灯光下柔和提亮作品。'],
    festival_gold: ['节庆鎏金光', '民俗节庆 · 越南', '融合金色黄昏光影与传统节庆润泽涂层的光泽。'],
    celadon_porcelain: ['李陈青瓷釉', '青瓷 · 越南', '灵感源自李陈时期青瓷的清透玉质釉面。'],
    lacquer_vermilion: ['朱金磨漆釉', '下泰漆艺 · 越南', '深邃镜面朱红与暖金反光，呈现博物馆级质感。'],
  },
  'zh-TW': {
    lotus_glaze: ['蓮花陶瓷釉', '缽場 · 越南', '通透溫潤的陶瓷光澤，在燈光下柔和提亮作品。'],
    festival_gold: ['節慶鎏金光', '民俗節慶 · 越南', '融合金色黃昏光影與傳統節慶潤澤塗層的光澤。'],
    celadon_porcelain: ['李陳青瓷釉', '青瓷 · 越南', '靈感源自李陳時期青瓷的清透玉質釉面。'],
    lacquer_vermilion: ['朱金磨漆釉', '下泰漆藝 · 越南', '深邃鏡面朱紅與暖金反光，呈現博物館級質感。'],
  },
  fr: {
    lotus_glaze: ['Émail céramique lotus', 'Bát Tràng · Vietnam', 'Éclat céramique translucide qui capte délicatement la lumière.'],
    festival_gold: ['Reflet doré de fête', 'Fête populaire · Vietnam', 'Allie lumière dorée chaleureuse et vernis festif lumineux.'],
    celadon_porcelain: ['Céladon Lý–Trần', 'Céladon · Vietnam', 'Glaçure jade translucide inspirée des céramiques Lý–Trần.'],
    lacquer_vermilion: ['Laque vermillon dorée', 'Laque Hạ Thái · Vietnam', 'Brillance miroir vermillon aux reflets dorés digne d’un musée.'],
  },
  ru: {
    lotus_glaze: ['Лотосовая керамическая глазурь', 'Батчанг · Вьетнам', 'Прозрачный керамический блеск, мягко отражающий студийный свет.'],
    festival_gold: ['Золотое сияние праздника', 'Народный праздник · Вьетнам', 'Тёплый золотой свет заката и праздничный глянцевый блеск.'],
    celadon_porcelain: ['Селадон Ли–Чан', 'Селадон · Вьетнам', 'Полупрозрачная нефритовая глазурь в стиле керамики Ли–Чан.'],
    lacquer_vermilion: ['Киноварный лак с золотом', 'Лак Ха Тхай · Вьетнам', 'Глубокий зеркальный блеск киноварного лака с золотыми бликами.'],
  },
  de: {
    lotus_glaze: ['Lotus-Keramikglasur', 'Bát Tràng · Vietnam', 'Durchscheinender Keramikglanz, der Studiolicht sanft einfängt.'],
    festival_gold: ['Festlicher Goldglanz', 'Volksfest · Vietnam', 'Vereint warmes Abendgold mit festlichem Hochglanz.'],
    celadon_porcelain: ['Lý–Trần-Seladon', 'Seladon · Vietnam', 'Klare jadegrüne Porzellanglasur nach Lý–Trần-Vorbild.'],
    lacquer_vermilion: ['Zinnober-Lackglanz', 'Hạ-Thái-Lack · Vietnam', 'Tiefer Spiegelglanz mit warmen Goldreflexen in Museumsqualität.'],
  },
  ar: {
    lotus_glaze: ['طلاء خزف اللوتس', 'بات ترانغ · فيتنام', 'لمعان خزفي شفاف يعكس إضاءة الاستوديو بنعومة.'],
    festival_gold: ['بريق المهرجان الذهبي', 'مهرجان شعبي · فيتنام', 'يمزج إضاءة الغروب الذهبية بلمعة احتفالية دافئة.'],
    celadon_porcelain: ['خزف السيلادون اليشمي', 'سيلادون · فيتنام', 'طلاء يشمي شفاف مستوحى من خزف عصر لي–تران.'],
    lacquer_vermilion: ['ورنيش اللك القرمزي', 'لك ها تاي · فيتنام', 'لمعان مرآتي قرمزي عميق بانعكاسات ذهبية فاخرة.'],
  },
  es: {
    lotus_glaze: ['Esmalte cerámico de loto', 'Bát Tràng · Vietnam', 'Brillo cerámico translúcido que realza suavemente la luz.'],
    festival_gold: ['Brillo dorado festivo', 'Feria popular · Vietnam', 'Combina cálida luz dorada con un esmalte brillante de fiesta.'],
    celadon_porcelain: ['Porcelana celadón Lý–Trần', 'Celadón · Vietnam', 'Esmalte jade translúcido inspirado en la cerámica Lý–Trần.'],
    lacquer_vermilion: ['Laca bermellón dorada', 'Laca Hạ Thái · Vietnam', 'Brillo espejo bermellón con cálidos reflejos dorados de museo.'],
  },
  th: {
    lotus_glaze: ['เคลือบเซรามิกดอกบัว', 'บ๊าตจ่าง · เวียดนาม', 'ผิวเคลือบเซรามิกโปร่งแสงรับแสงไฟได้อย่างละมุน'],
    festival_gold: ['ประกายทองคืนเทศกาล', 'งานเทศกาล · เวียดนาม', 'ผสานแสงยามเย็นสีทองกับผิวเคลือบเงาแห่งงานรื่นเริง'],
    celadon_porcelain: ['เคลือบศิลาดล ลี้–เจิ่น', 'ศิลาดล · เวียดนาม', 'ผิวเคลือบสีหยกใสได้แรงบันดาลใจจากเครื่องถ้วยสมัยลี้–เจิ่น'],
    lacquer_vermilion: ['ลงรักปิดทองสีชาด', 'เครื่องเขินหะทาย · เวียดนาม', 'เงาฉ่ำดุจกระจกสีแดงชาดสะท้อนแสงทองระดับพิพิธภัณฑ์'],
  },
  id: {
    lotus_glaze: ['Glasir Keramik Teratai', 'Bát Tràng · Vietnam', 'Kilau keramik bening yang memantulkan cahaya studio dengan lembut.'],
    festival_gold: ['Kilau Emas Festival', 'Festival Rakyat · Vietnam', 'Memadukan cahaya senja keemasan dengan kilap meriah tradisional.'],
    celadon_porcelain: ['Porselen Seladon Lý–Trần', 'Seladon · Vietnam', 'Lapisan giok bening terinspirasi keramik klasik Lý–Trần.'],
    lacquer_vermilion: ['Pernis Lak Merah Tua', 'Lak Hạ Thái · Vietnam', 'Kilap cermin merah tua berbias emas hangat berkualitas museum.'],
  },
  pt: {
    lotus_glaze: ['Esmalte Cerâmico Lótus', 'Bát Tràng · Vietnã', 'Brilho cerâmico translúcido que destaca suavemente a luz.'],
    festival_gold: ['Brilho Dourado Festivo', 'Festival Popular · Vietnã', 'Combina luz dourada acolhedora com verniz festivo brilhante.'],
    celadon_porcelain: ['Porcelana Celadon Lý–Trần', 'Celadon · Vietnã', 'Esmalte jade translúcido inspirado na cerâmica Lý–Trần.'],
    lacquer_vermilion: ['Laca Vermelhão Dourada', 'Laca Hạ Thái · Vietnã', 'Brilho espelhado vermelhão com reflexos dourados de museu.'],
  },
};

export const FACE_I18N: Record<CatalogExtLang, Record<FaceId, string>> = {
  ja: { smile: 'にっこり笑顔', wink: 'ウインク', proud: '得意げな笑顔', awe: 'きらきら目' },
  ko: { smile: '환한 미소', wink: '윙크', proud: '뿌듯한 표정', awe: '별빛 눈망울' },
  zh: { smile: '灿烂微笑', wink: '俏皮眨眼', proud: '自豪大笑', awe: '星星眼' },
  'zh-TW': { smile: '燦爛微笑', wink: '俏皮眨眼', proud: '自豪大笑', awe: '星星眼' },
  fr: { smile: 'Sourire radieux', wink: 'Clin d’œil', proud: 'Sourire fier', awe: 'Yeux étoilés' },
  ru: { smile: 'Светлая улыбка', wink: 'Подмигивание', proud: 'Гордая улыбка', awe: 'Звёздный восторг' },
  de: { smile: 'Sonniges Lächeln', wink: 'Zwinkern', proud: 'Stolzes Grinsen', awe: 'Sternenaugen' },
  ar: { smile: 'ابتسامة مشرقة', wink: 'غمزة مرحة', proud: 'ابتسامة فخورة', awe: 'عيون متلألئة' },
  es: { smile: 'Sonrisa radiante', wink: 'Guiño alegre', proud: 'Sonrisa orgullosa', awe: 'Ojos estrellados' },
  th: { smile: 'ยิ้มสดใส', wink: 'ขยิบตาขี้เล่น', proud: 'ยิ้มภูมิใจ', awe: 'ตาเป็นประกาย' },
  id: { smile: 'Senyum Cerah', wink: 'Kedipan Ceria', proud: 'Senyum Bangga', awe: 'Mata Berbinar' },
  pt: { smile: 'Sorriso Radiante', wink: 'Piscadinha', proud: 'Sorriso Orgulhoso', awe: 'Olhos Brilhantes' },
};

export const PIGMENT_SHORT_I18N: Record<CatalogExtLang, Record<PigmentId, string>> = {
  ja: { rice: '米粉白', gac: 'ガック赤', hoe: '槐花金', cham: '藍の葉', nhonoi: '墨草黒' },
  ko: { rice: '쌀반죽', gac: '걱 레드', hoe: '회화 골드', cham: '쪽잎 그린', nhonoi: '한련초 블랙' },
  zh: { rice: '米粉白', gac: '木鳖果红', hoe: '槐花金', cham: '靛青绿', nhonoi: '墨旱莲黑' },
  'zh-TW': { rice: '米粉白', gac: '木鱉果紅', hoe: '槐花金', cham: '靛青綠', nhonoi: '墨旱蓮黑' },
  fr: { rice: 'Pâte de riz', gac: 'Rouge gấc', hoe: 'Or hoa hòe', cham: 'Vert indigo', nhonoi: 'Noir nhọ nồi' },
  ru: { rice: 'Рисовое тесто', gac: 'Красный гак', hoe: 'Золото софоры', cham: 'Зелёный индиго', nhonoi: 'Чёрная эклипта' },
  de: { rice: 'Reisteig', gac: 'Gấc-Rot', hoe: 'Pagoden-Gold', cham: 'Indigo-Grün', nhonoi: 'Eclipta-Schwarz' },
  ar: { rice: 'عجين الأرز', gac: 'أحمر غاك', hoe: 'ذهبي الباغودا', cham: 'أخضر النيلة', nhonoi: 'أسود الإكليبتا' },
  es: { rice: 'Masa de arroz', gac: 'Rojo gấc', hoe: 'Oro pagoda', cham: 'Verde índigo', nhonoi: 'Negro eclipta' },
  th: { rice: 'แป้งข้าว', gac: 'แดงฟักข้าว', hoe: 'ทองดอกโซโฟรา', cham: 'เขียวคราม', nhonoi: 'ดำกะเม็ง' },
  id: { rice: 'Adonan Beras', gac: 'Merah Gấc', hoe: 'Emas Pagoda', cham: 'Hijau Nila', nhonoi: 'Hitam Urang-aring' },
  pt: { rice: 'Massa de arroz', gac: 'Vermelho gấc', hoe: 'Ouro pagode', cham: 'Verde índigo', nhonoi: 'Preto eclipta' },
};

export function getLocalizedFinish(
  item: StudioFinishMeta,
  lang: StudioLang,
): { name: string; culture: string; desc: string } {
  if (lang === 'vi') return { name: item.nameVi, culture: item.cultureVi, desc: item.descVi };
  if (lang === 'en') return { name: item.nameEn, culture: item.cultureEn, desc: item.descEn };
  const entry = FINISH_I18N[lang]?.[item.id];
  if (entry) return { name: entry[0], culture: entry[1], desc: entry[2] };
  return { name: item.nameEn, culture: item.cultureEn, desc: item.descEn };
}

export function getLocalizedFaceName(face: ClayFaceMeta, lang: StudioLang): string {
  if (lang === 'vi') return face.nameVi;
  if (lang === 'en') return face.nameEn;
  return FACE_I18N[lang]?.[face.id] ?? face.nameEn;
}

export function getLocalizedPigmentShort(pigment: PigmentMeta, lang: StudioLang): string {
  if (lang === 'vi') return pigment.shortVi;
  if (lang === 'en') return pigment.shortEn;
  return PIGMENT_SHORT_I18N[lang]?.[pigment.id] ?? pigment.shortEn;
}
