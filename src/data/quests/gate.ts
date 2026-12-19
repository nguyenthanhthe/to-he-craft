import type { CampusLandmark } from '@/types';

/**
 * Landmark 1 — Cổng Chính Festival (2 Phạm Văn Đồng)
 * Quest: English / Intercultural Onboarding — EN + 中文 + 한국어 turns.
 */
export const gateQuest: CampusLandmark = {
  id: 'ulis-gate',
  name: 'Cổng Chính Festival',
  questTitle: 'Đón Đoàn Sinh Viên Quốc Tế',
  difficulty: 'Dễ thở',
  languageBadge: 'EN · 中文 · 한국어',
  npcName: 'Nhóm Sinh viên Quốc tế',
  npcRole: 'Emma (Leeds) · Trần Vĩ (Bắc Kinh) · Kim Min-jun (Yonsei)',
  npcAvatarEmoji: '🧳',
  accentColor: '#2563eb',
  labelAnchor: [42, 9.5, -10],
  cameraOffset: [24, 18, 20],
  parts: [
    { pos: [42, 3, -10], scale: [4, 6, 14], color: '#f8fafc' },
    { pos: [42, 6.4, -10], scale: [4.6, 0.9, 14.6], color: '#2563eb' },
    { pos: [40.6, 2.1, -10], scale: [1.4, 4.2, 6], color: '#0f172a' },
    { pos: [44.5, 1.6, -18.5], scale: [3, 3.2, 3], color: '#e2e8f0' },
    { pos: [44.5, 3.4, -18.5], scale: [3.4, 0.5, 3.4], color: '#2563eb' },
  ],
  turns: [
    {
      turnNumber: 1,
      speakerName: 'Emma Wilson',
      speakerEmoji: '🇬🇧',
      locationBadge: 'Cổng chính Festival · 2 Phạm Văn Đồng',
      situationContext:
        'Bạn là tình nguyện viên đón đoàn tại cổng chính. Emma Wilson — sinh viên trao đổi từ ĐH Leeds — vừa kéo vali tới, chủ động bắt tay và mỉm cười.',
      npcLine: 'Hi there! You must be my campus guide? I’m Emma — please, just call me Emma!',
      npcTranslation:
        'Xin chào! Bạn là người dẫn mình tham quan trường phải không? Mình là Emma — cứ gọi mình là Emma nhé!',
      culturalTrapRubric:
        'Đáp lại ấm áp: xưng tên, chấp nhận cách gọi tên riêng thoải mái của người Anh, và kết thúc bằng một câu hỏi thăm chân thành. Tránh tông trang trọng cứng nhắc (Ms. Wilson) sẽ tạo khoảng cách.',
      trapName: 'Cách xưng hô Anh: quá trang trọng vs. quá xuề xòa',
      expectedKeywords: ['nice to meet you', 'call me', 'how was your flight'],
      cards: [
        {
          id: 'gate-t1-c1',
          colorTheme: 'red',
          responseText:
            'Hello, Ms. Wilson. It is my great honour to meet you. Please allow me to address you formally.',
          vietnameseSubtext:
            'Xin chào bà Wilson. Thật vinh hạnh được gặp bà. Xin cho phép tôi xưng hô trang trọng.',
          clarityDelta: 12,
          vibeDelta: -22,
          npcEmotion: 'awkward',
          npcReply: 'Oh… Ms. Wilson? That’s my grandmother’s name. 😅 (cô ấy khẽ lùi một bước)',
          culturalNoteTitle: 'Gọi tên riêng quá trang trọng = tạo khoảng cách',
          culturalNoteBody:
            'Người Anh (và hầu hết Tây Âu) thoải mái với cách gọi tên riêng trong giao tiếp bạn bè, đồng nghiệp. “Ms. Wilson” với người cùng tuổi nghe như bạn đang phục vụ khách sạn, không phải đón bạn. Khi họ nói “just call me Emma”, đó là tín hiệu hạ rào cản — hãy đáp lại tương xứng.',
        },
        {
          id: 'gate-t1-c2',
          colorTheme: 'blue',
          responseText: 'Hi Emma, nice to meet you! I’m Minh from Festival. Welcome to Hanoi!',
          vietnameseSubtext: 'Chào Emma, rất vui được gặp bạn! Mình là Minh từ Festival. Chào mừng tới Hà Nội!',
          clarityDelta: 16,
          vibeDelta: 10,
          npcEmotion: 'happy',
          npcReply: 'Minh! Nice to meet you too — I already love this place.',
          culturalNoteTitle: 'Đúng chuẩn, nhưng chưa có “social glue”',
          culturalNoteBody:
            'Bạn đã chấp nhận cách gọi tên và giới thiệu mình — đạt. Nhưng cuộc hội thoại thật sự bắt đầu ở lớp thứ ba: một câu hỏi thăm cụ thể (“How was your flight?”) chứng tỏ bạn muốn trò chuyện thật, không chỉ hoàn thành nghi thức chào.',
        },
        {
          id: 'gate-t1-c3',
          colorTheme: 'amber',
          responseText: 'Hi Emma! I’m Minh — please do call me Minh. How was your flight?',
          vietnameseSubtext:
            'Chào Emma! Mình là Minh — cứ gọi mình Minh nhé. Chuyến bay thế nào?',
          clarityDelta: 20,
          vibeDelta: 22,
          npcEmotion: 'impressed',
          npcReply: 'Minh! Lovely — and the flight was long but worth it. Is that the gate behind you?',
          culturalNoteTitle: 'Mô hình chào hỏi 3 lớp của người Anh',
          culturalNoteBody:
            'Giao tiếp low-context Anh quốc thường đi theo 3 lớp: (1) chào + xưng tên, (2) chấp nhận cách gọi tên của nhau, (3) một câu hỏi thăm cụ thể. Lớp thứ ba là “social glue” — nó biến nghi thức chào thành kết nối.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'gate-t1-o1', text: 'Hello! I’m Minh — please, call me Minh.', clarityDelta: 14, vibeDelta: 12 },
          { id: 'gate-t1-o2', text: 'Good morning. I am Minh, your guide from Festival.', clarityDelta: 12, vibeDelta: 2 },
          { id: 'gate-t1-o3', text: 'Ms. Wilson? I am Minh. It is an honour.', clarityDelta: 8, vibeDelta: -18 },
        ],
        core: [
          { id: 'gate-t1-k1', text: 'Nice to meet you, Emma!', clarityDelta: 10, vibeDelta: 8 },
          { id: 'gate-t1-k2', text: 'Welcome to Hanoi — I’ll show you around.', clarityDelta: 14, vibeDelta: 10 },
          { id: 'gate-t1-k3', text: 'You must be tired after the journey.', clarityDelta: 6, vibeDelta: 6 },
        ],
        closer: [
          {
            id: 'gate-t1-l1',
            text: 'How was your flight?',
            clarityDelta: 4,
            vibeDelta: 10,
            feedbackHint: 'Câu hỏi thăm cụ thể = kết nối thật. Tuyệt vời!',
          },
          {
            id: 'gate-t1-l2',
            text: 'Please, come this way.',
            clarityDelta: 4,
            vibeDelta: 2,
            feedbackHint: 'Đúng vai trò người dẫn đường, nhưng chưa tạo nhịp trò chuyện.',
          },
          {
            id: 'gate-t1-l3',
            text: 'I trust you had a pleasant journey.',
            clarityDelta: -2,
            vibeDelta: -8,
            feedbackHint: 'Nghe như lời chào của lễ tân khách sạn — quá trang trọng với bạn cùng trang lứa.',
          },
        ],
      },
    },
    {
      turnNumber: 2,
      speakerName: 'Trần Vĩ (陈伟)',
      speakerEmoji: '🇨🇳',
      locationBadge: 'Sảnh cổng · Bàn đón đoàn',
      situationContext:
        'Nam sinh người Trung Quốc bước tới, cúi đầu nhẹ. Đó là Trần Vĩ — sinh viên trao đổi từ ĐH Bắc Kinh. Cậu ấy tưởng bạn là cán bộ nhà trường.',
      npcLine: '你好！我是陈伟。请问……您是辅导员老师吗？',
      npcTranslation:
        'Xin chào! Mình là Trần Vĩ. Xin hỏi… bạn là thầy/cô quản sinh ạ?',
      culturalTrapRubric:
        'Trả lời bằng tiếng Trung, phủ nhận nhẹ nhàng vai trò “thầy/cô” (bạn là sinh viên tình nguyện), xưng tên và dùng 您/幸会 để thể hiện kính trọng — không lạnh lùng “不是”, không tự nhận vai trò cao hơn.',
      trapName: 'Xưng hô Trung: phân biệt thầy-cô vs. đồng trang lứa',
      expectedKeywords: ['您好', '幸会', '学生志愿者'],
      cards: [
        {
          id: 'gate-t2-c1',
          colorTheme: 'red',
          responseText: '不是，我只是学生。',
          vietnameseSubtext: 'Không phải, tôi chỉ là sinh viên.',
          clarityDelta: 12,
          vibeDelta: -20,
          npcEmotion: 'awkward',
          npcReply: '啊……抱歉抱歉！(Cậu ấy đỏ mặt, cúi đầu xin lỗi rối rít)',
          culturalNoteTitle: 'Phủ nhận thẳng = khiến đối phương mất thể diện',
          culturalNoteBody:
            'Tiếng Trung coi trọng 面子 (miànzi — thể diện). Một câu phủ nhận trần trụi “不是” trước mặt người khác khiến họ xấu hổ vì đã hỏi sai. Hãy bọc phủ nhận bằng “您太客气了” + thông tin mới: vừa giữ thể diện cho đối phương, vừa sửa thông tin.',
        },
        {
          id: 'gate-t2-c2',
          colorTheme: 'blue',
          responseText: '你好，陈伟！我不是老师，我是大三学生，来接你的。',
          vietnameseSubtext:
            'Chào Trần Vĩ! Mình không phải thầy/cô, mình là sinh viên năm ba, tới đón cậu.',
          clarityDelta: 16,
          vibeDelta: 10,
          npcEmotion: 'happy',
          npcReply: '哈哈，太好了！那我该怎么称呼你？(Ha ha, tốt quá! Vậy mình gọi bạn là gì?)',
          culturalNoteTitle: 'Đúng rồi — nhưng thiếu nghi thức mở lời',
          culturalNoteBody:
            'Bạn đã sửa thông tin rõ ràng — tốt. Thêm một từ kính ngữ (“您好 / 幸会”) và một câu xã giao (“请多关照”) sẽ biến câu trả lời đúng thành câu trả lời được nhớ: người Trung đánh giá bạn qua mức độ 懂事 (biết ý, lanh lẽ).',
        },
        {
          id: 'gate-t2-c3',
          colorTheme: 'amber',
          responseText:
            '您好，陈伟！幸会幸会——我不是老师哦，我是英语系的学生志愿者，特意来接你的。',
          vietnameseSubtext:
            'Xin chào Trần Vĩ! Rất vui được gặp — mình không phải thầy/cô đâu, mình là sinh viên tình nguyện khoa Anh,特意 tới đón cậu.',
          clarityDelta: 20,
          vibeDelta: 24,
          npcEmotion: 'impressed',
          npcReply: '您好您好！幸会！麻烦你了，接下来请多关照！(Xin chào! Rất vui được gặp bạn! Làm phiền bạn rồi, mong được chỉ giáo!)',
          culturalNoteTitle: 'Công thức mở lời: 幸会 + sửa roles + cho lý do',
          culturalNoteBody:
            'Bạn đã dùng 幸会 (rất vui được gặp), sửa nhầm lẫn bằng giọng nhẹ (“不是老师哦”), và cho đối phương biết bạn ở đây vì lý do gì. Đây chính là 给面子 (giữ thể diện) + 办事周到 (chu đáo) — hai trụ cột của ngoại giao Trung ở cấp sinh viên.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'gate-t2-o1', text: '您好！幸会幸会。', clarityDelta: 12, vibeDelta: 14 },
          { id: 'gate-t2-o2', text: '你好，我是……', clarityDelta: 10, vibeDelta: 4 },
          { id: 'gate-t2-o3', text: '不是。', clarityDelta: 8, vibeDelta: -20 },
        ],
        core: [
          { id: 'gate-t2-k1', text: '我不是老师，我是学生。', clarityDelta: 14, vibeDelta: 2 },
          { id: 'gate-t2-k2', text: '我是英语系的学生志愿者。', clarityDelta: 16, vibeDelta: 8 },
          { id: 'gate-t2-k3', text: '我是来接你的。', clarityDelta: 8, vibeDelta: 6 },
        ],
        closer: [
          {
            id: 'gate-t2-l1',
            text: '请多关照！',
            clarityDelta: 4,
            vibeDelta: 12,
            feedbackHint: 'Nghi thức 请多关照 đúng chuẩn — tạo thiện cảm ngay lập tức.',
          },
          {
            id: 'gate-t2-l2',
            text: '欢迎来到河内！',
            clarityDelta: 4,
            vibeDelta: 8,
            feedbackHint: 'Ấm áp, nhưng chưa khép lại nghi thức chào hỏi.',
          },
          {
            id: 'gate-t2-l3',
            text: '你搞错了。',
            clarityDelta: -4,
            vibeDelta: -18,
            feedbackHint: '“你搞错了” = bạn đã sai — đổ thẳng lỗi, khiến đối phương mất thể diện.',
          },
        ],
      },
    },
    {
      turnNumber: 3,
      speakerName: 'Kim Min-jun',
      speakerEmoji: '🇰🇷',
      locationBadge: 'Sảnh cổng · Góc chụp ảnh kỷ niệm',
      situationContext:
        'Sinh viên Yonsei Kim Min-jun đội mũ lưỡi trai, cúi đầu khoảng 30° khi chào bạn. Cậu ấy nói tiếng Hàn trang trọng chuẩn hình.',
      npcLine: '안녕하세요? 처음 뵙겠습니다. 저는 연세대 교환학생 김민준입니다.',
      npcTranslation:
        'Xin chào? Rất vui được gặp lần đầu. Mình là Kim Min-jun, sinh viên trao đổi từ Yonsei.',
      culturalTrapRubric:
        'Đáp lại bằng kính ngữ lần gặp đầu: “처음 뵙겠습니다” + xưng tên trang trọng, kèm câu xã giao “먼길 오시느라 고생 많으세요”. Tránh 반말 (야, 안녕) và tránh xưng hô xa lạ.',
      trapName: 'Kính ngữ Hàn: 반말 vs. 합니다체 lần gặp đầu',
      expectedKeywords: ['처음 뵙겠습니다', '고생 많으셨어요', '씨'],
      cards: [
        {
          id: 'gate-t3-c1',
          colorTheme: 'red',
          responseText: '야, 안녕! 김민준?',
          vietnameseSubtext: 'Nè, chào! Kim Min-jun? (ngôn ngữ thân mật, xưng hô bạn bè)',
          clarityDelta: 8,
          vibeDelta: -28,
          npcEmotion: 'angry',
          npcReply: '……네? (Cậu ấy khựng lại, mắt mở to — bạn vừa dùng 반말 với người lần đầu gặp.)',
          culturalNoteTitle: '반말 với người mới = sỉ nhục trong mắt người Hàn',
          culturalNoteBody:
            'Xã hội Hàn Quốc xếp người nói theo tuổi tác + địa vị (선배/후배). 반말 (ngôn ngữ thân mật) chỉ dành cho bạn bè cùng trang lứa đã quen. Lần đầu gặp, luôn bắt đầu bằng 합니다체 + gọi đối phương bằng “씨”. Đây là lỗi ngoại giao bị nhớ lâu nhất.',
        },
        {
          id: 'gate-t3-c2',
          colorTheme: 'blue',
          responseText: '안녕하세요. 처음 뵙겠습니다. 저는 지은입니다.',
          vietnameseSubtext: 'Xin chào. Rất vui được gặp lần đầu. Mình là Ji-eun.',
          clarityDelta: 15,
          vibeDelta: 12,
          npcEmotion: 'happy',
          npcReply: '네, 반갑습니다! 지은 씨, 잘 부탁드립니다.',
          culturalNoteTitle: 'Chuẩn mực — nhưng thiếu sự ấm áp',
          culturalNoteBody:
            'Bạn đã dùng đúng “처음 뵙겠습니다” — đạt. Một câu xã giao thêm vào (“먼 길 오시느라 고생 많으셨어요” — vất vả đường xa) cho thấy bạn để ý đến hoàn cảnh của họ: đó là 눈치 (nhanh nhạy tinh tế) mà người Hàn đánh giá rất cao.',
        },
        {
          id: 'gate-t3-c3',
          colorTheme: 'amber',
          responseText:
            '안녕하세요, 민준 씨! 처음 뵙겠습니다. 저는 ULIS에서 온 지은입니다. 먼길 오시느라 고생 많으셨어요!',
          vietnameseSubtext:
            'Xin chào anh Min-jun! Rất vui được gặp. Mình là Ji-eun từ Festival. Đường xa vất vả lắm ạ!',
          clarityDelta: 20,
          vibeDelta: 26,
          npcEmotion: 'impressed',
          npcReply: '아, 감사합니다! 정말 고생했어요…(미소 지으며) 잘 부탁드려요!',
          culturalNoteTitle: 'Công thức 4 lớp chào hỏi kiểu Hàn',
          culturalNoteBody:
            'Kính ngữ mở đầu → xưng tên → gọi đối phương bằng “씨” → câu xã giao thể hiện quan tâm. Đây là 인사치레 (nghi thức chào đúng chuẩn) — mọi mối quan hệ Hàn Quốc bắt đầu từ nghi thức đúng.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'gate-t3-o1', text: '안녕하세요, 민준 씨!', clarityDelta: 14, vibeDelta: 14 },
          { id: 'gate-t3-o2', text: '안녕하세요.', clarityDelta: 10, vibeDelta: 4 },
          { id: 'gate-t3-o3', text: '야, 안녕!', clarityDelta: 6, vibeDelta: -30 },
        ],
        core: [
          { id: 'gate-t3-k1', text: '처음 뵙겠습니다.', clarityDelta: 14, vibeDelta: 10 },
          { id: 'gate-t3-k2', text: '지은입니다. ULIS에서 왔어요.', clarityDelta: 14, vibeDelta: 8 },
          { id: 'gate-t3-k3', text: '나 지은이야. 반가워.', clarityDelta: 8, vibeDelta: -26 },
        ],
        closer: [
          {
            id: 'gate-t3-l1',
            text: '먼 길 오시느라 고생 많으셨어요.',
            clarityDelta: 4,
            vibeDelta: 14,
            feedbackHint: 'Câu xã giao hoàn hảo — thể hiện 눈치 tinh tế!',
          },
          {
            id: 'gate-t3-l2',
            text: '잘 부탁드립니다.',
            clarityDelta: 4,
            vibeDelta: 10,
            feedbackHint: 'Nghi thức chuẩn “nhờ bạn chỉ giáo” — rất đúng mực.',
          },
          {
            id: 'gate-t3-l3',
            text: '같이 놀자!',
            clarityDelta: -2,
            vibeDelta: -24,
            feedbackHint: '“놀자” (cùng chơi) = 반말 thuần túy — quá thân mật cho lần gặp đầu.',
          },
        ],
      },
    },
    {
      turnNumber: 4,
      speakerName: 'David Clark',
      speakerEmoji: '🧭',
      locationBadge: 'Bàn đón đoàn · 17:30',
      situationContext:
        'Cuối ngày, ông David Clark (điều phối viên visiting từ Leeds) kéo bạn lại. Tối nay đoàn cần người dẫn đi ăn, nhưng bạn có buổi học thêm buổi tối.',
      npcLine:
        'Minh, we’re short on guides tonight — could you take the group to dinner? Or do you have plans?',
      npcTranslation:
        'Minh, tối nay mình thiếu người dẫn — em có thể đưa nhóm đi ăn được không? Hay em có kế hoạch rồi?',
      culturalTrapRubric:
        'Từ chối rõ ràng (không hứa hẹn xuề xòa) + lý do ngắn gọn + đề xuất thay thế cụ thể. Tránh “No.” lạnh lùng, tránh nhận rồi hủy, tránh xin lỗi dài dòng.',
      trapName: 'Từ chối low-context: rõ ràng nhưng vẫn ấm',
      expectedKeywords: ["I'd love to", 'but', 'how about', 'tomorrow'],
      cards: [
        {
          id: 'gate-t4-c1',
          colorTheme: 'red',
          responseText: 'Sorry, no. I have class.',
          vietnameseSubtext: 'Xin lỗi, không được. Mình có lớp.',
          clarityDelta: 12,
          vibeDelta: -18,
          npcEmotion: 'awkward',
          npcReply: 'Oh… okay. I’ll find someone else. (Ông ấy cụp mắt, quay đi tìm người khác.)',
          culturalNoteTitle: 'Từ chối đúng nhưng tạo cảm giác hắt hủi',
          culturalNoteBody:
            'Low-context không có nghĩa là tối giản cảm xúc. “Sorry, no” đóng cửa ngay lập tức. Mô hình 3 bước — Mở (tôi muốn) → Lý do → Cánh cửa khác — cho thấy bạn tôn trọng đề nghị dù không thể nhận: “từ chối có cánh cửa mở”.',
        },
        {
          id: 'gate-t4-c2',
          colorTheme: 'blue',
          responseText:
            'I’m really sorry, I can’t tonight — I have an evening class. But I can join tomorrow!',
          vietnameseSubtext:
            'Mình rất tiếc, tối nay không được — mình có lớp buổi tối. Nhưng ngày mai mình tham gia được!',
          clarityDelta: 16,
          vibeDelta: 12,
          npcEmotion: 'happy',
          npcReply: 'Tomorrow works, thanks Minh!',
          culturalNoteTitle: 'Đủ 3 bước — thiếu đề xuất cụ thể',
          culturalNoteBody:
            'Bạn đã từ chối + giải thích + mở cửa — đạt. Chi tiết nâng cấp: thêm một mốc hành động cụ thể (“I’ll message you the plan”) biến lời hứa chung chung thành cam kết — người low-context đánh giá cao tính actionable.',
        },
        {
          id: 'gate-t4-c3',
          colorTheme: 'amber',
          responseText:
            'I’d love to, but I’ve got an evening class tonight — how about I take them out tomorrow instead? I’ll message you the plan!',
          vietnameseSubtext:
            'Mình rất muốn, nhưng tối nay mình có lớp — hay để mình dẫn họ ngày mai? Mình sẽ gửi kế hoạch cho ông!',
          clarityDelta: 20,
          vibeDelta: 24,
          npcEmotion: 'impressed',
          npcReply: 'That’s brilliant — tomorrow it is! I’ll count on you.',
          culturalNoteTitle: '“Yes, and…” thay vì “No, but…”',
          culturalNoteBody:
            'Mở đầu bằng sự sẵn sàng (“I’d love to”), từ chối + lý do gọn, rồi thay thế bằng đề xuất có cam kết hành động. Đây là mẫu giao tiếp dự án quốc tế: “and” giữ mối quan hệ, “but” chỉ giữ thông tin.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'gate-t4-o1', text: 'I’d love to, but…', clarityDelta: 14, vibeDelta: 14 },
          { id: 'gate-t4-o2', text: 'I’m sorry, I can’t tonight.', clarityDelta: 12, vibeDelta: 2 },
          { id: 'gate-t4-o3', text: 'No, I have plans.', clarityDelta: 10, vibeDelta: -16 },
        ],
        core: [
          { id: 'gate-t4-k1', text: 'I have an evening class tonight.', clarityDelta: 14, vibeDelta: 6 },
          { id: 'gate-t4-k2', text: 'My English class starts at 7.', clarityDelta: 14, vibeDelta: 6 },
          { id: 'gate-t4-k3', text: 'I’m too busy, sorry.', clarityDelta: 6, vibeDelta: -14 },
        ],
        closer: [
          {
            id: 'gate-t4-l1',
            text: 'How about I take them out tomorrow instead?',
            clarityDelta: 4,
            vibeDelta: 14,
            feedbackHint: 'Đề xuất thay thế cụ thể — mở cửa, giữ quan hệ. Xuất sắc!',
          },
          {
            id: 'gate-t4-l2',
            text: 'I’ll message you the plan!',
            clarityDelta: 4,
            vibeDelta: 12,
            feedbackHint: 'Cam kết hành động — biến lời hứa thành lịch hẹn.',
          },
          {
            id: 'gate-t4-l3',
            text: 'Maybe another time.',
            clarityDelta: -2,
            vibeDelta: -4,
            feedbackHint: 'Cửa mở nhưng mơ hồ — người low-context thích mốc thời gian rõ ràng.',
          },
        ],
      },
    },
  ],
};
