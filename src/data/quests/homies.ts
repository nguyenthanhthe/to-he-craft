import type { CampusLandmark } from '@/types';

/**
 * Landmark 4 — Tòa A1–A2 & Không Gian Tự Học Homies
 * Quest: multinational group project — English feedback culture.
 */
export const homiesQuest: CampusLandmark = {
  id: 'homies-a2',
  name: 'Tòa A1–A2 & Homies Hub',
  questTitle: 'Homies Hub: Giải Cứu Deadline Nhóm Đa Quốc Gia',
  difficulty: 'Khó nhằn',
  languageBadge: 'EN',
  npcName: 'Alex Mercer',
  npcRole: 'Sinh viên trao đổi — đồng đội đồ án tại Homies Festival',
  npcAvatarEmoji: '💻',
  accentColor: '#0ea5e9',
  labelAnchor: [20, 22.5, 12],
  cameraOffset: [24, 22, 26],
  parts: [
    { pos: [20, 9, 12], scale: [16, 18, 12], color: '#f8fafc' },
    { pos: [20, 5, 12], scale: [16.4, 1.4, 12.4], color: '#0ea5e9' },
    { pos: [20, 11, 12], scale: [16.4, 1.4, 12.4], color: '#0ea5e9' },
    { pos: [20, 17, 12], scale: [16.4, 1.4, 12.4], color: '#0ea5e9' },
    { pos: [20, 18.7, 12], scale: [10, 1.2, 8], color: '#06b6d4' },
    { pos: [11.8, 2, 12], scale: [0.6, 4, 3], color: '#0f172a' },
    { pos: [12, 0.9, 16], scale: [1.8, 1.8, 1.8], color: '#06b6d4' },
    { pos: [9.5, 0.9, 12], scale: [1.8, 1.8, 1.8], color: '#06b6d4' },
    { pos: [12.5, 0.9, 8.5], scale: [1.8, 1.8, 1.8], color: '#06b6d4' },
  ],
  turns: [
    {
      turnNumber: 1,
      speakerName: 'Alex Mercer',
      speakerEmoji: '🇺🇸',
      locationBadge: 'Bàn Homies ngoài trời · 15:00',
      situationContext:
        'Nhóm đồ án 4 người (Việt – Mỹ – Thái – Nhật) đang bàn phương pháp nghiên cứu. Alex hưng phấn ném ý tưởng lên bàn, nhìn bạn chằm chằm — chờ phản ứng.',
      npcLine: 'I think we should scrap the survey and just do interviews — surveys are pointless, honestly.',
      npcTranslation:
        'Mình nghĩ nên bỏ khảo sát đi, làm phỏng vấn thôi — khảo sát vô nghĩa thật sự ấy.',
      culturalTrapRubric:
        'Phản hồi kiểu Mỹ: đồng ý phần hợp lý → nêu lý do cân bằng (surveys cho breadth) → đề xuất phương án kết hợp cụ thể. Tránh “That’s a terrible idea” (cực đoan) và tránh gật đầu giả để giữ hòa khí (khó chịu hơn cả bất đồng).',
      trapName: 'Bất đồng trong nhóm Mỹ: “Yes, and…” vs. gật đầu giả',
      expectedKeywords: ['I see', 'but', 'what if', 'both'],
      cards: [
        {
          id: 'hm-t1-c1',
          colorTheme: 'red',
          responseText: 'That’s a terrible idea. Surveys are the only real data.',
          vietnameseSubtext:
            'Ý tưởng tệ lắm. Khảo sát mới là dữ liệu thật duy nhất.',
          clarityDelta: 16,
          vibeDelta: -28,
          npcEmotion: 'angry',
          npcReply: 'Wow, okay… way to kill the vibe, Minh.',
          culturalNoteTitle: 'Tấn công ý tưởng = tấn công con người (trong mắt họ)',
          culturalNoteBody:
            'Phản hồi Mỹ thẳng nhưng không có nghĩa là hung hăng. “Terrible idea” gắn nhãn con người thay vì vấn đề. Mô hình “Critique the idea, not the person” là luật bất thành văn của mọi nhóm dự án phương Tây — và nó bắt đầu bằng cách thừa nhận phần hợp lý trước.',
        },
        {
          id: 'hm-t1-c2',
          colorTheme: 'blue',
          responseText:
            'Hmm, I see your point, but maybe surveys could still give us some data?',
          vietnameseSubtext:
            'Hmm, mình hiểu ý cậu, nhưng biết đâu khảo sát vẫn cho mình chút dữ liệu?',
          clarityDelta: 14,
          vibeDelta: 10,
          npcEmotion: 'happy',
          npcReply: 'Some data, sure — but at what cost, you know?',
          culturalNoteTitle: 'Đã “Yes, and” — nhưng thiếu phương án cụ thể',
          culturalNoteBody:
            'Bạn đã thừa nhận + giữ quan điểm — tốt. Nhóm đa quốc gia cần “actionable compromise”: một con số/ phương pháp rõ ràng (“small survey + 5 interviews”) thay vì “maybe”. Người Mỹ tôn trọng người đưa RA LỐI THOÁI có thể thực thi ngay.',
        },
        {
          id: 'hm-t1-c3',
          colorTheme: 'amber',
          responseText:
            'I get why interviews feel richer — but dropping surveys costs us breadth. What if we run a small survey AND five interviews?',
          vietnameseSubtext:
            'Mình hiểu vì sao phỏng vấn hấp dẫn hơn — nhưng bỏ khảo sát là mất bức tranh toàn cảnh. Hay làm một khảo sát nhỏ VÀ 5 cuộc phỏng vấn?',
          clarityDelta: 20,
          vibeDelta: 26,
          npcEmotion: 'impressed',
          npcReply: 'Okay, that’s actually a solid compromise — small survey, five interviews. Deal.',
          culturalNoteTitle: 'Công thức “Build on their idea” kiểu nhóm Mỹ',
          culturalNoteBody:
            '(1) Legitimize cảm nhận của họ (“I get why…”), (2) nêu trade-off bằng dữ liệu (“costs us breadth”), (3) đề xuất phương án lai có con số. Đây là “yes, and…” thật sự — ý tưởng của bạn lớn lên từ ý tưởng của họ, không phải đè bẹp nó.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'hm-t1-o1', text: 'I get why interviews feel richer —', clarityDelta: 14, vibeDelta: 14 },
          { id: 'hm-t1-o2', text: 'Hmm, I see your point, but…', clarityDelta: 12, vibeDelta: 6 },
          { id: 'hm-t1-o3', text: 'That’s a terrible idea.', clarityDelta: 12, vibeDelta: -30 },
        ],
        core: [
          { id: 'hm-t1-k1', text: 'dropping surveys costs us breadth.', clarityDelta: 16, vibeDelta: 10 },
          { id: 'hm-t1-k2', text: 'we still need some quantitative data.', clarityDelta: 14, vibeDelta: 8 },
          { id: 'hm-t1-k3', text: 'surveys are pointless anyway.', clarityDelta: 6, vibeDelta: -22 },
        ],
        closer: [
          {
            id: 'hm-t1-l1',
            text: 'What if we run a small survey AND five interviews?',
            clarityDelta: 4,
            vibeDelta: 14,
            feedbackHint: 'Phương án lai có con số — “actionable compromise” hoàn hảo!',
          },
          {
            id: 'hm-t1-l2',
            text: 'Could we test both on a small sample?',
            clarityDelta: 4,
            vibeDelta: 10,
            feedbackHint: 'Đề xuất thử nghiệm — tinh thần scientific, rất ổn.',
          },
          {
            id: 'hm-t1-l3',
            text: 'Whatever you say, I guess.',
            clarityDelta: -4,
            vibeDelta: -18,
            feedbackHint: 'Nhường hết — bị coi là passive-aggressive trong nhóm Mỹ.',
          },
        ],
      },
    },
    {
      turnNumber: 2,
      speakerName: 'Alex Mercer',
      speakerEmoji: '🇺🇸',
      locationBadge: 'Homies Hub · Trong nhà · 22:40',
      situationContext:
        'Alex nhắn tin gấp lúc gần 11 giờ tối: bạn đang gánh2 môn + CLB. Deadline nộp phần phân tích của bạn là sáng thứ Sáu 9:00.',
      npcLine: 'Hey — can you have your section by Thursday 9am? We present Friday and I’m stressing.',
      npcTranslation:
        'Này — cậu gửi phần của mình trước9 giờ sáng thứ Năm được không? Thứ Sáu mình thuyết trình rồi, mình đang stress đây.',
      culturalTrapRubric:
        'Renegotiate deadline một cách professional: (1) cam kết phần CÓ THỂ làm, (2) nêu giới hạn cụ thể với lý do, (3) đề xuất phương án chia việc/điều chỉnh phạm vi. Tránh “No, impossible” và tránh “Okay, sure…” rồi trễ (mất uy tín gấp đôi).',
      trapName: 'Renegotiate deadline: cam kết thật vs. hứa suông',
      expectedKeywords: ['I can commit', 'but', 'what if', 'swap'],
      cards: [
        {
          id: 'hm-t2-c1',
          colorTheme: 'red',
          responseText: 'No, impossible. I have two midterms and CLB. Find someone else.',
          vietnameseSubtext:
            'Không, không thể. Mình có2 kỳ thi giữa kỳ và CLB. Cậu tìm người khác đi.',
          clarityDelta: 14,
          vibeDelta: -24,
          npcEmotion: 'shocked',
          npcReply: 'Jesus, okay… I just asked. No need to bite my head off.',
          culturalNoteTitle: 'Từ chối đóng cửa = phá vỡ “team contract”',
          culturalNoteBody:
            'Trong nhóm Mỹ, “No, impossible” không giải quyết vấn đề — nó chuyển vấn đề sang đối phương. Renegotiation professional = “here’s what I CAN do”. Bạn không phải nói “không”, bạn nói “không với X, nhưng có Y”.',
        },
        {
          id: 'hm-t2-c2',
          colorTheme: 'blue',
          responseText:
            'Thursday is tight — can I send it by Thursday noon with the charts done?',
          vietnameseSubtext:
            'Thứ Năm hơi gấp — mình gửi thứ Năm trưa, phần biểu đồ hoàn thiện, được không?',
          clarityDelta: 16,
          vibeDelta: 12,
          npcEmotion: 'happy',
          npcReply: 'Noon… risky but doable. Can we lock that in?',
          culturalNoteTitle: 'Đã đàm phán — nhưng chưa có phương án dự phòng',
          culturalNoteBody:
            'Bạn đã đổi deadline chứ không từ chối — đúng hướng. Bước nâng cấp: kèm phương án chia việc (“what if I take the charts, you take the intro?”) để rủi ro được chia — đây là ngôn ngữ của người “owner” thay vì “người làm thuê”.',
        },
        {
          id: 'hm-t2-c3',
          colorTheme: 'amber',
          responseText:
            'I can commit to Thursday 9am for the analysis, but the charts need until Thursday noon — want to swap sections so we’re both safe?',
          vietnameseSubtext:
            'Mình cam kết phân tích trước9 giờ sáng thứ Năm, nhưng biểu đồ cần tới trưa thứ Năm — cậu muốn đổi phần cho nhau để cả hai an toàn không?',
          clarityDelta: 20,
          vibeDelta: 26,
          npcEmotion: 'impressed',
          npcReply: 'Wait — you’d swap? Yeah, actually, that works. You’re a lifesaver.',
          culturalNoteTitle: 'Công thức “Commit → Constraint → Trade”',
          culturalNoteBody:
            '(1) Cam kết điều bạn kiểm soát được (analysis, 9am), (2) constraint cụ thể với lý do (charts → noon), (3) đề xuất trade win-win (swap sections). Đây là mẫu “stakeholder communication” mà nhà tuyển dụng đào tạo cả tháng — bạn làm nó trong20 giây.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'hm-t2-o1', text: 'I can commit to Thursday 9am for the analysis —', clarityDelta: 16, vibeDelta: 14 },
          { id: 'hm-t2-o2', text: 'Thursday is tight for me —', clarityDelta: 12, vibeDelta: 6 },
          { id: 'hm-t2-o3', text: 'No, impossible. I’m swamped.', clarityDelta: 10, vibeDelta: -26 },
        ],
        core: [
          { id: 'hm-t2-k1', text: 'the charts need until Thursday noon.', clarityDelta: 16, vibeDelta: 8 },
          { id: 'hm-t2-k2', text: 'I have two midterms this week.', clarityDelta: 10, vibeDelta: 2 },
          { id: 'hm-t2-k3', text: 'I can’t do any of it, sorry.', clarityDelta: 6, vibeDelta: -22 },
        ],
        closer: [
          {
            id: 'hm-t2-l1',
            text: 'Want to swap sections so we’re both safe?',
            clarityDelta: 4,
            vibeDelta: 14,
            feedbackHint: 'Đề xuất trade win-win — owner mindset, tuyệt vời!',
          },
          {
            id: 'hm-t2-l2',
            text: 'What if I send a rough version first?',
            clarityDelta: 4,
            vibeDelta: 10,
            feedbackHint: 'Đàm phán bằng phương án “draft-first” — rất chuyên nghiệp.',
          },
          {
            id: 'hm-t2-l3',
            text: 'I guess I’ll try… no promises though.',
            clarityDelta: -4,
            vibeDelta: -16,
            feedbackHint: 'Hứa lưng chừng — worst of both worlds: vừa mập mờ vừa bất hợp tác.',
          },
        ],
      },
    },
    {
      turnNumber: 3,
      speakerName: 'Alex Mercer',
      speakerEmoji: '🇺🇸',
      locationBadge: 'Homies Hub · Bàn số 7',
      situationContext:
        'Alex đẩy laptop về phía bạn, phần mở đầu bài đồ án hiện trên màn hình. Cậu ấy hào hứng: “Be honest, what do you think?” — nhưng ánh mắt lo lắng.',
      npcLine: 'Here’s my draft of section 2 — be honest, what do you think?',
      npcTranslation:
        'Đây là bản nháp phần 2 của mình — nói thật đi, cậu nghĩ sao?',
      culturalTrapRubric:
        'Feedback model “Situation → Behavior → Suggestion” của người Mỹ: khen cụ thể phần tốt → chỉ ra đúng1–2 điểm cần sửa kèm lý do → đề nghị hỗ trợ sửa. Tránh “It’s fine” (vague, vô dụng) và tránh liệt kê toàn bộ lỗi (như thầy chấm bài).',
      trapName: 'Đưa feedback: cụ thể – cân bằng – có hỗ trợ',
      expectedKeywords: ['strong', 'but', 'two more sources', 'want me to'],
      cards: [
        {
          id: 'hm-t3-c1',
          colorTheme: 'red',
          responseText: 'It’s fine, I guess. Maybe work on it a bit more?',
          vietnameseSubtext:
            'Cũng được vậy. Hay cậu làm lại thêm chút nữa đi?',
          clarityDelta: 6,
          vibeDelta: -14,
          npcEmotion: 'awkward',
          npcReply: '"Fine"? What does that mean — do I fix it or not?',
          culturalNoteTitle: '“It’s fine” là feedback tệ nhất trong văn hóa Mỹ',
          culturalNoteBody:
            'Vague feedback buộc đối phương phải ĐOÁN — và họ sẽ đoán tệ nhất. Người Mỹ coi “it’s fine” là thiếu trung thực (passive). Một feedback tốt luôn trả lời được3 câu: cái gì tốt, cái gì chưa, làm gì tiếp theo.',
        },
        {
          id: 'hm-t3-c2',
          colorTheme: 'blue',
          responseText:
            'The intro is good, but section 2 needs more data.',
          vietnameseSubtext:
            'Phần mở đầu tốt, nhưng phần 2 cần nhiều dữ liệu hơn.',
          clarityDelta: 15,
          vibeDelta: 10,
          npcEmotion: 'happy',
          npcReply: 'More data… okay, like what though?',
          culturalNoteTitle: 'Cân bằng đúng — thiếu “điều kiện thành công”',
          culturalNoteBody:
            'Bạn đã khen + chỉ ra điểm — đạt chuẩn. Người Mỹ cần “what good looks like”: “hai nguồn nữa cho claim này” biến “cần dữ liệu” (ám ảnh) thành “cần2 nguồn” (làm được ngay).',
        },
        {
          id: 'hm-t3-c3',
          colorTheme: 'amber',
          responseText:
            'The framing in section 1 is strong. Section 2 would land harder with two more sources — want me to pull them tonight?',
          vietnameseSubtext:
            'Cách đặt vấn đề phần 1 rất mạnh. Phần 2 sẽ thuyết phục hơn với hai nguồn nữa — tối nay mình tìm giúp cậu không?',
          clarityDelta: 20,
          vibeDelta: 26,
          npcEmotion: 'impressed',
          npcReply: 'Wait, you’d do that? Okay — section 1 carries, section 2 gets its sources. Team of the year.',
          culturalNoteTitle: 'Feedback model S–B–S của người Mỹ',
          culturalNoteBody:
            'Specific khen (framing in section 1) → Suggestion có điều kiện đo được (two more sources) → Offer help (want me to…). Bạn không chỉ chê (phê bình) — bạn đầu tư vào việc sửa. Đó là “teammate capital” trong mắt người Mỹ.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'hm-t3-o1', text: 'The framing in section 1 is strong —', clarityDelta: 16, vibeDelta: 14 },
          { id: 'hm-t3-o2', text: 'It’s fine, I guess.', clarityDelta: 6, vibeDelta: -16 },
          { id: 'hm-t3-o3', text: 'Honestly, it’s not great.', clarityDelta: 10, vibeDelta: -22 },
        ],
        core: [
          { id: 'hm-t3-k1', text: 'section 2 would land harder with two more sources.', clarityDelta: 16, vibeDelta: 10 },
          { id: 'hm-t3-k2', text: 'section 2 needs a clearer claim.', clarityDelta: 14, vibeDelta: 8 },
          { id: 'hm-t3-k3', text: 'there’s just not enough data.', clarityDelta: 8, vibeDelta: -6 },
        ],
        closer: [
          {
            id: 'hm-t3-l1',
            text: 'Want me to pull them tonight?',
            clarityDelta: 4,
            vibeDelta: 14,
            feedbackHint: 'Offer help sau khi feedback — đầu tư vào việc sửa. Xuất sắc!',
          },
          {
            id: 'hm-t3-l2',
            text: 'Want to fix it together tomorrow?',
            clarityDelta: 4,
            vibeDelta: 10,
            feedbackHint: 'Đề xuất session sửa chung — tinh thần đồng đội tốt.',
          },
          {
            id: 'hm-t3-l3',
            text: 'You should probably start over.',
            clarityDelta: -4,
            vibeDelta: -24,
            feedbackHint: '“Bắt đầu lại” không có hướng dẫn — feedback phá hủy niềm tin.',
          },
        ],
      },
    },
    {
      turnNumber: 4,
      speakerName: 'Alex Mercer',
      speakerEmoji: '🇺🇸',
      locationBadge: 'Homies Hub · 1 giờ trước review',
      situationContext:
        'Alex kéo bạn ra hành lang, giọng căng thẳng: slide của bạn chưa gửi, buổi review nội bộ bắt đầu sau một tiếng. Đây là lúc bạn phải xử lý khủng hoảng uy tín.',
      npcLine: 'Hey… you didn’t send the slides. The review is in an hour. What happened?',
      npcTranslation:
        'Này… cậu chưa gửi slide. Review bắt đầu sau một tiếng rồi. Có chuyện gì vậy?',
      culturalTrapRubric:
        'Accountability kiểu Mỹ: (1) thừa nhận ngắn gọn không bào chữa, (2) nêu tình trạng thật, (3) plan khắc phục có thời gian cụ thể + chia việc. Tránh excuse (“bận môn khác”), tránh đổ lỗi, tránh xin lỗi dài dòng không kèm hành động.',
      trapName: 'Khủng hoảng uy tín: accountability vs. excuse',
      expectedKeywords: ["I dropped the ball", '30 minutes', 'I’ll send', 'speaker notes'],
      cards: [
        {
          id: 'hm-t4-c1',
          colorTheme: 'red',
          responseText: 'Sorry! I was busy with another class — it wasn’t my fault, the deadline moved.',
          vietnameseSubtext:
            'Xin lỗi! Mình bận môn khác — không phải lỗi mình, deadline tự nhiên đổi mà.',
          clarityDelta: 10,
          vibeDelta: -26,
          npcEmotion: 'angry',
          npcReply: 'The deadline didn’t move, Minh. It’s been Friday for two weeks.',
          culturalNoteTitle: 'Excuse = đổ lỗi, phá vỡ “ownership”',
          culturalNoteBody:
            'Văn hóa accountability Mỹ: ownership trước, explanation sau — và chỉ khi explanation tồn tại. Đổ lỗi cho deadline/ hoàn cảnh bị coi là “deflection”: bạn bảo vệ bản thân trong khi vấn đề vẫn chưa được giải quyết.',
        },
        {
          id: 'hm-t4-c2',
          colorTheme: 'blue',
          responseText:
            'I’m sorry — slides aren’t done. I can send a rough version in 30 minutes.',
          vietnameseSubtext:
            'Mình xin lỗi — slide chưa xong. Mình gửi bản nháp sau30 phút được không?',
          clarityDelta: 16,
          vibeDelta: 12,
          npcEmotion: 'happy',
          npcReply: 'Okay… rough is better than nothing. Send it.',
          culturalNoteTitle: 'Nhận lỗi + phương án — đạt, thiếu “chia gánh nặng”',
          culturalNoteBody:
            'Bạn đã admit + fix —80% chuẩn. Bước cuối: offer chia việc (“I’ll do speaker notes, you take Q&A prep”) chứng tỏ bạn không chỉ sửa lỗi của mình mà còn bảo vệ TEAM trước review — đó là “leadership moment”.',
        },
        {
          id: 'hm-t4-c3',
          colorTheme: 'amber',
          responseText:
            'You’re right, I dropped the ball. Give me 30 minutes — I’ll send the draft slides plus speaker notes so we can divide and conquer.',
          vietnameseSubtext:
            'Cậu nói đúng, mình đã làm hỏng việc. Cho mình30 phút — mình gửi slide nháp kèm cả lời thoại để mình chia việc làm cho nhanh.',
          clarityDelta: 22,
          vibeDelta: 28,
          npcEmotion: 'impressed',
          npcReply: '“Dropped the ball” — okay, I respect that. Divide and conquer, then. Clock’s ticking.',
          culturalNoteTitle: 'Công thức Crisis Accountability 4 bước',
          culturalNoteBody:
            '(1) Nhận lỗi bằng cụm từ tự trách (“I dropped the ball” — bạn dùng đúng idiom!), (2) không bào chữa, (3) fix có thời hạn (30 minutes), (4) chia việc chủ động. Bạn biến một lỗi nghiêm trọng thành khoảnh khắc xây dựng niềm tin.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'hm-t4-o1', text: 'You’re right — I dropped the ball.', clarityDelta: 16, vibeDelta: 16 },
          { id: 'hm-t4-o2', text: 'I’m sorry, the slides aren’t done.', clarityDelta: 12, vibeDelta: 4 },
          { id: 'hm-t4-o3', text: 'Sorry! I was busy with another class.', clarityDelta: 8, vibeDelta: -28 },
        ],
        core: [
          { id: 'hm-t4-k1', text: 'Give me 30 minutes — I’ll send the draft slides.', clarityDelta: 16, vibeDelta: 12 },
          { id: 'hm-t4-k2', text: 'I’ll send a rough version ASAP.', clarityDelta: 12, vibeDelta: 8 },
          { id: 'hm-t4-k3', text: 'The deadline moved, not me.', clarityDelta: 4, vibeDelta: -24 },
        ],
        closer: [
          {
            id: 'hm-t4-l1',
            text: 'Plus speaker notes so we can divide and conquer.',
            clarityDelta: 4,
            vibeDelta: 14,
            feedbackHint: 'Chủ động chia gánh nặng — biến khủng hoảng thành leadership moment!',
          },
          {
            id: 'hm-t4-l2',
            text: 'I’ll stay up to make it right.',
            clarityDelta: 4,
            vibeDelta: 10,
            feedbackHint: 'Cam kết khắc phục — trách nhiệm rõ ràng, rất ổn.',
          },
          {
            id: 'hm-t4-l3',
            text: 'Can you just cover for me this once?',
            clarityDelta: -4,
            vibeDelta: -26,
            feedbackHint: 'Nhờ đồng đội nói dối giúp — phá vỡ niềm tin ngay lập tức.',
          },
        ],
      },
    },
  ],
};
