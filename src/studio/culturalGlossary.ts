export interface CulturalGlossaryEntry {
  id: string;
  termVi: string;
  termEn: string;
  pronunciation: string;
  meaningVi: string;
  meaningEn: string;
}

/**
 * Bilingual VI–EN cultural glossary explaining craft meaning rather than
 * literal word-by-word translations, tailored for international students at ULIS.
 */
export const CULTURAL_GLOSSARY: readonly CulturalGlossaryEntry[] = [
  {
    id: 'to-he',
    termVi: 'Tò he',
    termEn: 'Tò he (rice-dough figurine)',
    pronunciation: 'taw heh',
    meaningVi: 'Đồ chơi dân gian Việt Nam nặn hoàn toàn bằng tay từ bột gạo luộc trên que tre.',
    meaningEn: 'Vietnamese folk figurines hand-sculpted from boiled rice dough onto a thin bamboo stick.',
  },
  {
    id: 'bot-gao',
    termVi: 'Bột gạo',
    termEn: 'Boiled rice dough',
    pronunciation: 'boht gow',
    meaningVi: 'Hỗn hợp gạo tẻ và gạo nếp ngâm, xay, nhào kỹ rồi luộc chín; thợ chỉnh độ dẻo theo thời tiết.',
    meaningEn: 'A kneaded, boiled blend of plain and glutinous rice; makers tune its softness for humidity and season.',
  },
  {
    id: 'qua-gac',
    termVi: 'Quả gấc',
    termEn: 'Gấc fruit (crimson dye)',
    pronunciation: 'kwah gahk',
    meaningVi: 'Quả màu đỏ cam đặc trưng miền Bắc, dùng tạo sắc đỏ truyền thống cho bột và xôi lễ hội.',
    meaningEn: 'A spiny bright-orange tropical fruit treasured in Vietnam for its natural festive crimson pigment.',
  },
  {
    id: 'hoa-hoe',
    termVi: 'Hoa hòe',
    termEn: 'Pagoda tree buds (gold dye)',
    pronunciation: 'hwah hweh',
    meaningVi: 'Nụ hoa hòe hãm nước cho sắc vàng dịu tự nhiên, thường thấy trong thực hành nhuộm truyền thống.',
    meaningEn: 'Dried flower buds of the pagoda tree steeped to tint rice dough a warm golden yellow.',
  },
  {
    id: 'la-cham',
    termVi: 'Lá chàm',
    termEn: 'Indigo leaves (deep green/blue dye)',
    pronunciation: 'lah chahm',
    meaningVi: 'Lá chàm giã lọc lấy nước nhuộm sắc xanh trầm; một số nghệ nhân cũng dùng lá riềng hoặc lá trầu không.',
    meaningEn: 'Crushed indigo leaves strained for deep botanical green-blue; makers may also use galangal or betel leaf.',
  },
  {
    id: 'nho-noi',
    termVi: 'Nhọ nồi',
    termEn: 'False daisy leaves (ink-black dye)',
    pronunciation: 'nyoh noy',
    meaningVi: 'Còn gọi là cỏ mực, nhựa lá sẫm màu dùng tạo sắc đen tự nhiên cho mắt, râu và nét nhấn.',
    meaningEn: 'Also known as ink plant (Eclipta prostrata); its dark leaf sap dyes dough black for eyes and outlines.',
  },
  {
    id: 'met-tre',
    termVi: 'Mẹt tre',
    termEn: 'Woven bamboo tray',
    pronunciation: 'meht treh',
    meaningVi: 'Chiếc mẹt tròn đan bằng nan tre, nơi bày các nắm bột màu và dụng cụ của người nặn tò he.',
    meaningEn: 'A shallow flat-woven bamboo basket used as the portable workbench for colorful dough balls.',
  },
  {
    id: 'que-tre',
    termVi: 'Que tre',
    termEn: 'Slender bamboo skewer',
    pronunciation: 'kweh treh',
    meaningVi: 'Khung nâng đỡ để nghệ nhân đắp từng mảnh bột trực tiếp lên trên, giúp cầm chơi và trưng bày dễ dàng.',
    meaningEn: 'A thin stick onto which each pinch of dough is shaped freehand so children can hold and display the toy.',
  },
  {
    id: 'luoc-nho',
    termVi: 'Lược nhỏ',
    termEn: 'Repurposed small comb',
    pronunciation: 'loo-uhk nyoh',
    meaningVi: 'Chiếc lược nhỏ (một đầu có răng, một đầu vót nhọn) để khắc vảy, râu, nếp áo thay cho khuôn đúc.',
    meaningEn: 'A tiny pocket comb—toothed on one edge and pointed on the other—used to carve scales, whiskers, and folds.',
  },
  {
    id: 'to-te',
    termVi: 'Tiếng "tò te"',
    termEn: 'The "tò te" reed whistle',
    pronunciation: 'taw teh (approx.)',
    meaningVi: 'Xưa kia dưới chân con giống gắn kèn ống nhỏ thổi kêu "tò te", dần đọc trại thành tên gọi "tò he".',
    meaningEn: 'Historically a tiny pipe whistle sat below the figurine and chirped "tò te," gradually inspiring the name "tò he."',
  },
  {
    id: 'diem-nhan',
    termVi: 'Điểm nhãn',
    termEn: 'Dotting the eyes (điểm nhãn)',
    pronunciation: 'dyem nyahn (approx.)',
    meaningVi: 'Nét chấm đôi mắt sau cùng — hình ảnh ẩn dụ trong nghệ thuật dân gian khi tác phẩm trở nên có hồn và sống động.',
    meaningEn: 'The final touch of placing the eyes—a poetic folk-art metaphor for bringing a sculpted figure to life.',
  },
] as const;
