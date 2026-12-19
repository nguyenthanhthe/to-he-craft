import type { CampusLandmark } from '@/types';

/**
 * Khoa Ngôn ngữ & Văn hóa Hàn Quốc Festival — ĐH Yonsei × Festival
 * Quest: Thang kính ngữ 반말/해요체/합쇼체, đọc vị 눈치 (Nunchi), từ chối 회식 tăng 2 & chốt hợp tác.
 */
export const koreaQuest: CampusLandmark = {
  id: 'kr-sunbae-etiquette',
  name: 'Khoa Ngôn ngữ & Văn hóa Hàn Quốc · Festival',
  questTitle: 'Giao tiếp Liên văn hóa Yonsei – Festival: Kính ngữ & Nunchi với Tiền bối',
  difficulty: 'Khó nhằn',
  languageBadge: 'KR · 한국어',
  npcName: 'Tiền bối Min-jun (민준 선배)',
  npcRole: 'Tiền bối trao đổi — ĐH Yonsei × Khoa Hàn Festival',
  npcAvatarEmoji: 'KR',
  accentColor: '#059669',
  labelAnchor: [2, 10, -18],
  cameraOffset: [8, 18, 22],
  parts: [
    { pos: [2, 4, -18], scale: [16, 8, 11], color: '#F8FAFC' },
    { pos: [2, 8.5, -18], scale: [17, 1.1, 12], color: '#059669' },
    { pos: [2, 0.2, -11.5], scale: [5, 0.4, 3.5], color: '#475569' },
  ],
  turns: [
    {
      turnNumber: 1,
      speakerName: 'Tiền bối Min-jun (민준 선배)',
      speakerEmoji: 'KR',
      locationBadge: 'Phòng Tự học Khoa Hàn · Tòa A1 Festival',
      situationContext:
        'Buổi họp đầu tiên của nhóm thuyết trình song ngữ Việt – Hàn. Tiền bối Min-jun (sinh viên trao đổi năm 4 từ ĐH Yonsei) chủ động bắt chuyện cởi mở và nói «em cứ thoải mái đi».',
      npcLine:
        '안녕? 네가 이번에 같이 발표 준비할 울리스 후배구나! 편하게 해도 되는데, 먼저 자기소개 해줄래?',
      npcTranslation:
        'Chào em nhé? Em là hậu bối Festival sẽ chuẩn bị thuyết trình chung đợt này đúng không! Cứ thoải mái nói chuyện đi, giới thiệu bản thân trước nhé?',
      culturalTrapRubric:
        'Khi tiền bối mới gặp nói «편하게 해도 돼» (cứ thoải mái đi), đó là sự thân thiện của người lớn hơn — KHÔNG phải lời mời hạ cấp xuống 반말 (nói trống). Hậu bối chuẩn mực vẫn phải giữ kính ngữ trang trọng 합쇼체 («선배님, 안녕하세요 / 처음 뵙겠습니다 / 잘 부탁드립니다») hoặc tối thiểu 해요체 lịch sự.',
      trapName: 'Bẫy «편하게 해» & Thang kính ngữ 반말 → 해요체 → 합쇼체',
      expectedKeywords: ['선배님', '안녕하세요', '처음 뵙겠습니다', '잘 부탁드립니다'],
      parryExamples: [
        '선배님, 안녕하세요! 처음 뵙겠습니다. 이번 발표를 함께 준비하게 된 울리스 후배 민입니다. 앞으로 잘 부탁드립니다!',
        '안녕하세요, 민준 선배님! 만나 뵙게 되어 정말 반갑습니다. 많이 배우면서 열심히 준비하겠습니다, 잘 부탁드려요!',
        '선배님, 처음 뵙겠습니다! 편하게 말씀해 주셔서 감사하지만 저는 예의를 지켜 존댓말로 말씀드리겠습니다. 잘 부탁드립니다!',
      ],
      timeLimitSeconds: 20,
      cards: [
        {
          id: 'kr-t1-c1',
          colorTheme: 'red',
          responseText: '안녕 민준! 응, 나도 반가워! 우리 그냥 편하게 말 놓고 친구처럼 지내자!',
          vietnameseSubtext:
            'Chào Min-jun nhé! Ừ mình cũng vui lắm! Tụi mình cứ bỏ kính ngữ nói chuyện như bạn bè luôn đi!',
          clarityDelta: 12,
          vibeDelta: -34,
          npcEmotion: 'shocked',
          npcReply:
            '어… 잠깐, 우리가 초면인데 바로 반말은 조금 당황스럽네… (Min-jun sững người vì hậu bối mới gặp đã tự ý hạ xuống 반말 gọi thẳng tên không kèm kính ngữ.)',
          culturalNoteTitle: 'Mắc bẫy «편하게 해» = Tự ý hạ kính ngữ xuống 반말',
          culturalNoteBody:
            'Trong văn hóa Hàn Quốc, «편하게 해» của tiền bối mang nghĩa «đừng quá căng thẳng», chứ không phải «hãy nói trống (반말) với anh». Chỉ khi người lớn hơn chủ động đề nghị rõ ràng «말 놓자» sau thời gian thân thiết mới cân nhắc, còn buổi đầu gặp gỡ luôn giữ 존댓말 (해요체/합쇼체) + danh xưng «선배님».',
        },
        {
          id: 'kr-t1-c2',
          colorTheme: 'blue',
          responseText:
            '안녕하세요, 선배! 저는 민이에요. 같이 발표 준비해서 반가워요.',
          vietnameseSubtext:
            'Chào tiền bối ạ! Em là Minh. Rất vui được chuẩn bị thuyết trình chung với anh.',
          clarityDelta: 16,
          vibeDelta: 12,
          npcEmotion: 'happy',
          npcReply:
            '응, 반가워 민! 예의도 바르고 성격도 좋네, 우리 잘해보자.',
          culturalNoteTitle: 'Đúng 해요체 lịch sự — thêm 합쇼체 sẽ ghi điểm tuyệt đối',
          culturalNoteBody:
            'Đuôi -아요/-어요 (해요체) giữ được sự lịch thiệp và thân thiện. Tuy nhiên trong lần gặp đầu tiên với tiền bối trường đối tác Yonsei, chuyển lên 합쇼체 («처음 뵙겠습니다 · 잘 부탁드립니다») kèm «선배님» tạo ấn tượng chín chắn và chuyên nghiệp hơn hẳn.',
        },
        {
          id: 'kr-t1-c3',
          colorTheme: 'amber',
          responseText:
            '선배님, 안녕하세요! 처음 뵙겠습니다. 이번에 함께 발표를 준비하게 된 울리스 학생 민입니다. 열심히 하겠습니다, 잘 부탁드립니다!',
          vietnameseSubtext:
            'Em chào tiền bối ạ! Rất hân hạnh được gặp anh lần đầu. Em là Minh, sinh viên Festival cùng chuẩn bị thuyết trình đợt này. Em sẽ cố gắng hết sức, mong anh chỉ bảo thêm ạ!',
          clarityDelta: 22,
          vibeDelta: 28,
          npcEmotion: 'impressed',
          npcReply:
            '와, 한국어 존댓말이 정말 완벽하네요! 저도 잘 부탁드립니다, 민 씨!',
          culturalNoteTitle: 'Chuẩn mực 합쇼체 lần đầu gặp mặt tại Hàn Quốc',
          culturalNoteBody:
            'Cặp cụm vàng «선배님» + «처음 뵙겠습니다» + «잘 부탁드립니다» chuẩn mực Nunchi Hàn Quốc: vừa cho thấy bạn hiểu rõ thứ bậc tôn ti, vừa giữ không khí hợp tác nhiệt huyết.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'kr-t1-o1', text: '선배님, 안녕하세요! 처음 뵙겠습니다.', clarityDelta: 16, vibeDelta: 16 },
          { id: 'kr-t1-o2', text: '안녕하세요, 민준 선배!', clarityDelta: 12, vibeDelta: 8 },
          { id: 'kr-t1-o3', text: '안녕 민준! 편하게 말 놓자!', clarityDelta: 6, vibeDelta: -32 },
        ],
        core: [
          { id: 'kr-t1-k1', text: '함께 발표를 준비하게 된 울리스 후배 민입니다.', clarityDelta: 16, vibeDelta: 12 },
          { id: 'kr-t1-k2', text: '오늘부터 같은 팀에서 열심히 해보겠습니다.', clarityDelta: 14, vibeDelta: 8 },
          { id: 'kr-t1-k3', text: '한국에서는 그냥 다 친구처럼 말하면 되죠?', clarityDelta: 4, vibeDelta: -24 },
        ],
        closer: [
          {
            id: 'kr-t1-l1',
            text: '많이 가르쳐 주시고 앞으로 잘 부탁드립니다!',
            clarityDelta: 6,
            vibeDelta: 14,
            feedbackHint: 'Đuôi 합쇼체 -ㅂ니다/습니다 kèm thái độ cầu thị — chuẩn 100%!',
          },
          {
            id: 'kr-t1-l2',
            text: '만나 뵙게 되어 정말 영광입니다.',
            clarityDelta: 4,
            vibeDelta: 10,
            feedbackHint: 'Trang trọng, tạo ấn tượng tôn trọng tiền bối ngay phút đầu.',
          },
          {
            id: 'kr-t1-l3',
            text: '그럼 이제 반말할게요!',
            clarityDelta: -6,
            vibeDelta: -28,
            feedbackHint: 'Tự ý chuyển sang 반말 làm tiền bối mất thoải mái.',
          },
        ],
      },
    },
    {
      turnNumber: 2,
      speakerName: 'Tiền bối Min-jun (민준 선배)',
      speakerEmoji: 'KR',
      locationBadge: 'Thư viện Festival · Góp ý Bản nháp Slide',
      situationContext:
        'Min-jun thức cả đêm thiết kế xong toàn bộ 18 trang slide và hào hứng đưa cho bạn xem. Khi đọc kỹ, bạn nhận ra phần lập luận thiếu hẳn số liệu khảo sát thực tế nên rất dễ bị hội đồng hỏi khó — nhưng phải góp ý sao cho hợp 눈치 (Nunchi) và giữ 체면 (thể diện) cho anh ấy.',
      npcLine:
        '내가 어제 밤새워서 슬라이드 초안을 다 짜왔는데… 어때? 이대로 가면 깔끔하지 않을까?',
      npcTranslation:
        'Hôm qua anh thức trắng đêm làm xong hết bản nháp slide rồi… Sao em thấy ổn không? Cứ thế này đi thuyết trình là gọn đẹp rồi nhỉ?',
      culturalTrapRubric:
        'Áp dụng 눈치 (Nunchi) khi góp ý trái chiều với tiền bối: (1) Ghi nhận công sức thức đêm («밤새워 준비하시느라 정말 수고 많으셨습니다»), (2) khen phần cấu trúc hợp lý («전체적인 방향이 정말 깔끔합니다»), (3) dùng từ mở mềm để gợi ý bổ sung chứ không bác bỏ («혹시 여기에 데이터만 조금 보완하면 어떨까요?»). Tránh chê thẳng «별로예요 / 다시 만드세요».',
      trapName: 'Đọc vị 눈치 (Nunchi) & Góp ý giữ Thể diện (체면)',
      expectedKeywords: ['수고 많으셨습니다', '좋은 방향', '혹시', '보완하면'],
      parryExamples: [
        '선배님, 밤새워 준비하시느라 정말 수고 많으셨습니다! 전체 흐름이 정말 좋은 방향인데, 혹시 설문 데이터만 조금 보완하면 교수님들께 더 설득력이 있지 않을까요?',
        '와, 선배님 덕분에 뼈대가 아주 탄탄해졌어요! 정말 감사드립니다. 다만 혹시 제가 3페이지에 참고 수치만 살짝 추가해서 완성도를 높여봐도 될까요?',
        '고생 정말 많으셨습니다 선배님! 시각 자료가 너무 깔끔해요. 혹시 근거 데이터를 한 장 더 보완하면 완벽할 것 같은데 선배님 생각은 어떠세요?',
      ],
      timeLimitSeconds: 20,
      cards: [
        {
          id: 'kr-t2-c1',
          colorTheme: 'red',
          responseText:
            '선배, 죄송하지만 이 슬라이드는 논리가 별로예요. 처음부터 다시 만들어야 할 것 같아요.',
          vietnameseSubtext:
            'Tiền bối, xin lỗi nhưng slide này logic kém quá. Em thấy phải làm lại từ đầu mất thôi.',
          clarityDelta: 14,
          vibeDelta: -32,
          npcEmotion: 'angry',
          npcReply:
            '아… 내가 밤새운 건데 그렇게 한마디로 «별로»라고 하니 좀 허탈하네… (Mặt Min-jun tối sầm lại vì công sức thức trắng bị phủ nhận phũ phàng.)',
          culturalNoteTitle: 'Phá vỡ 체면 (Thể diện) = Đóng băng tinh thần nhóm',
          culturalNoteBody:
            'Góp ý trực diện kiểu «별로예요 / 다시 만들어야 해요» không ghi nhận nỗ lực thức đêm của tiền bối sẽ gây tổn thương 체면 nặng nề. Trong giao tiếp Hàn Quốc, «눈치» đòi hỏi bạn đặt mình vào công sức của người đối diện trước khi đề xuất chỉnh sửa.',
        },
        {
          id: 'kr-t2-c2',
          colorTheme: 'blue',
          responseText:
            '선배님, 고생 많으셨어요! 그런데 데이터가 조금 부족한 것 같아서 걱정이에요.',
          vietnameseSubtext:
            'Tiền bối vất vả rồi ạ! Nhưng em thấy hơi thiếu số liệu nên hơi lo.',
          clarityDelta: 15,
          vibeDelta: 10,
          npcEmotion: 'awkward',
          npcReply:
            '그래…? 어느 부분이 부족해 보이는데? 어떻게 고치면 좋을까?',
          culturalNoteTitle: 'Có khen mở đầu — nhưng nêu điểm yếu hơi thiếu phương án đỡ',
          culturalNoteBody:
            'Bạn đã ghi nhận «고생 많으셨어요», nhưng câu «부족해서 걱정이에요» dễ tạo cảm giác phàn nàn thụ động. Hãy dùng đệm «혹시 ~ 보완하면 어떨까요?» và chủ động nhận phần tìm số liệu để giúp tiền bối giảm tải.',
        },
        {
          id: 'kr-t2-c3',
          colorTheme: 'amber',
          responseText:
            '선배님, 밤새워 준비하시느라 정말 수고 많으셨습니다! 전체 흐름이 정말 좋은 방향인데, 혹시 제가 사례 데이터만 조금 보완하면 훨씬 더 탄탄해지지 않을까요?',
          vietnameseSubtext:
            'Tiền bối thức đêm chuẩn bị vất vả quá rồi ạ! Hướng đi tổng thể rất mạch lạc rồi, hay là để em bổ sung thêm một chút dữ liệu minh họa cho bài thêm chắc chắn hơn nữa nhé?',
          clarityDelta: 22,
          vibeDelta: 28,
          npcEmotion: 'impressed',
          npcReply:
            '오, 그렇게 말해줘서 고마워! 후배가 데이터 부분까지 챙겨주면 발표가 진짜 완벽해지겠다!',
          culturalNoteTitle: 'Nunchi 10/10: Công nhận nỗ lực + Đề xuất cộng tác',
          culturalNoteBody:
            'Bằng cách khen đúng hướng đi («좋은 방향»), dùng từ giảm nhẹ («혹시») và biến lời chê thành hành động tự nguyện («제가 보완하면»), bạn nâng chất lượng bài mà tiền bối lại cảm thấy được hỗ trợ hết mình!',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'kr-t2-o1', text: '선배님, 밤새워 준비하시느라 정말 수고 많으셨습니다!', clarityDelta: 16, vibeDelta: 16 },
          { id: 'kr-t2-o2', text: '슬라이드 구성이 전체적으로 정말 깔끔해요.', clarityDelta: 14, vibeDelta: 10 },
          { id: 'kr-t2-o3', text: '선배, 이 초안은 구조가 별로예요.', clarityDelta: 8, vibeDelta: -32 },
        ],
        core: [
          { id: 'kr-t2-k1', text: '좋은 방향인데 혹시 제가 사례 데이터를 조금 보완하면 어떨까요?', clarityDelta: 16, vibeDelta: 12 },
          { id: 'kr-t2-k2', text: '근거 수치를 한 슬라이드만 더 넣으면 설득력이 커질 것 같아요.', clarityDelta: 14, vibeDelta: 8 },
          { id: 'kr-t2-k3', text: '지금 상태로는 발표에서 무조건 감점당할 거예요.', clarityDelta: 4, vibeDelta: -24 },
        ],
        closer: [
          {
            id: 'kr-t2-l1',
            text: '데이터 정리는 제가 오늘 저녁까지 맡아서 보내드리겠습니다!',
            clarityDelta: 6,
            vibeDelta: 14,
            feedbackHint: 'Chủ động gánh việc giúp tiền bối nhẹ lòng — tuyệt kỹ Nunchi!',
          },
          {
            id: 'kr-t2-l2',
            text: '선배님 의견은 어떠신지 여쭤보고 싶습니다.',
            clarityDelta: 4,
            vibeDelta: 10,
            feedbackHint: 'Trao quyền quyết định lại cho tiền bối — rất biết giữ 체면.',
          },
          {
            id: 'kr-t2-l3',
            text: '제가 다 새로 갈아엎을게요.',
            clarityDelta: -4,
            vibeDelta: -26,
            feedbackHint: '«갈아엎다» (xóa làm lại từ đầu) xóa sạch công sức người khác.',
          },
        ],
      },
    },
    {
      turnNumber: 3,
      speakerName: 'Tiền bối Min-jun (민준 선배)',
      speakerEmoji: 'KR',
      locationBadge: 'Quán Ăn Phố Cầu Giấy · Cuối Tiệc Tăng 1',
      situationContext:
        'Sau khi nhóm hoàn thành buổi tập dượt, mọi người đi ăn liên hoan tăng 1 rất vui. Giờ cả nhóm rủ nhau đi tiếp tăng 2 (2차 회식) tới khuya, nhưng sáng sớm mai bạn phải dự thi chứng chỉ quan trọng lúc 7h30.',
      npcLine:
        '발표 준비도 끝났는데 이따가 2차 회식 같이 갈 거지? 다들 가는데 너도 꼭 와야지!',
      npcTranslation:
        'Chuẩn bị thuyết trình xong xuôi rồi, lát nữa đi tăng 2 (2차 회식) cùng nhau nhé? Ai cũng đi hết, em nhất định phải đi đấy!',
      culturalTrapRubric:
        'Trong văn hóa 회식 (liên hoan nhóm) Hàn Quốc, từ chối tăng 2 đòi hỏi giữ trọn hòa khí tập thể: (1) cảm ơn sự nhiệt tình rủ đi («불러주셔서 정말 감사합니다»), (2) bày tỏ tiếc nuối chân thành vì lý do bất khả kháng («정말 아쉽지만 내일 일찍 중요한 시험이 있어서…»), (3) cam kết nhiệt huyết ở lần sau («다음 회식 때는 꼭 끝까지 함께하겠습니다!»). Tránh nói thẳng «저는 2차 안 갈래요».',
      trapName: 'Từ chối khéo tiệc tăng 2 (2차 회식) giữ hòa khí',
      expectedKeywords: ['불러주셔서 감사합니다', '정말 아쉽지만', '내일 일찍', '다음 회식'],
      parryExamples: [
        '선배님, 불러주셔서 정말 감사합니다! 정말 아쉽지만 내일 일찍 중요한 시험이 있어서 오늘 1차까지만 함께해도 될까요? 다음 회식 때는 꼭 끝까지 함께하겠습니다!',
        '저도 정말 가고 싶고 불러주셔서 감사드립니다! 다만 내일 오전 7시에 자격증 시험이 있어서 오늘은 먼저 들어가 봐야 할 것 같아요. 다음 회식에는 꼭 참석하겠습니다!',
        '오늘 1차가 너무 즐거웠는데 정말 아쉽지만 내일 일찍 일정이 있어서 2차는 양해를 구해도 될까요? 다들 재미있게 보내시고 조심히 들어가세요!',
      ],
      timeLimitSeconds: 20,
      cards: [
        {
          id: 'kr-t3-c1',
          colorTheme: 'red',
          responseText: '아니요, 저는 2차 안 갈래요. 피곤해서 그냥 먼저 집에 갈게요.',
          vietnameseSubtext:
            'Không đâu, em không đi tăng 2 đâu. Mệt rồi nên em đi về nhà trước đây.',
          clarityDelta: 12,
          vibeDelta: -28,
          npcEmotion: 'awkward',
          npcReply:
            '아… 그래, 알겠어. (Không khí bàn ăn chùng xuống vì câu từ chối thẳng đuột làm ngắt mạch vui của cả nhóm.)',
          culturalNoteTitle: 'Từ chối phũ phàng làm tụt năng lượng tập thể (분위기 깨기)',
          culturalNoteBody:
            'Trong văn hóa tập thể Hàn Quốc, điều khiến tiền bối buồn không phải là bạn bận mà là cảm giác bạn muốn tách khỏi nhóm («안 갈래요»). Đừng quên cảm ơn lời mời và giữ sợi dây kết nối cho buổi 회식 tiếp theo.',
        },
        {
          id: 'kr-t3-c2',
          colorTheme: 'blue',
          responseText:
            '죄송해요 선배님, 내일 아침 시험 때문에 오늘은 먼저 가봐야 해요.',
          vietnameseSubtext:
            'Xin lỗi tiền bối ạ, vì sáng mai có bài thi nên hôm nay em phải về trước ạ.',
          clarityDelta: 16,
          vibeDelta: 12,
          npcEmotion: 'happy',
          npcReply:
            '아 시험이구나! 그럼 어쩔 수 없지, 얼른 들어가서 쉬어.',
          culturalNoteTitle: 'Lý do thuyết phục — thêm «정말 아쉽지만» và lời hẹn sẽ ấm áp hơn',
          culturalNoteBody:
            'Lý do thi cử sáng mai rất hợp lý. Thêm cụm «불러주셔서 감사합니다» (cảm ơn vì đã rủ) và «다음 회식 때는 꼭 끝까지» giúp thể hiện bạn thực lòng quý tập thể chứ không phải tránh né.',
        },
        {
          id: 'kr-t3-c3',
          colorTheme: 'amber',
          responseText:
            '선배님, 끝까지 챙겨 불러주셔서 정말 감사합니다! 정말 아쉽지만 내일 일찍 중요한 시험이 있어서 오늘은 먼저 양해를 구해도 될까요? 다음 회식 때는 꼭 끝까지 함께하겠습니다!',
          vietnameseSubtext:
            'Tiền bối chu đáo rủ em tới cùng, em cảm ơn rất nhiều ạ! Tiếc quá đi mất nhưng sáng mai em có kỳ thi sớm quan trọng nên hôm nay xin phép anh cho em về trước nhé? Lần liên hoan tới nhất định em sẽ ở lại tới cuối cùng!',
          clarityDelta: 22,
          vibeDelta: 28,
          npcEmotion: 'impressed',
          npcReply:
            '야, 이렇게 예의 바르게 말하니 내가 더 고맙네! 내일 시험 잘 보고 다음 회식 땐 진짜 끝까지 함께하자!',
          culturalNoteTitle: 'Từ chối tăng 2 đỉnh cao: «Tri ân + Tiếc nuối + Hẹn bù»',
          culturalNoteBody:
            'Cảm ơn tấm lòng tập thể → xin phép khéo («양해를 구해도 될까요») bằng lý do buổi sáng quan trọng → khẳng định chắc chắn sẽ tham gia trọn vẹn lần tới. Bạn vừa bảo vệ lịch học sáng mai, vừa được tiền bối khen hết lời!',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'kr-t3-o1', text: '불러주셔서 정말 감사합니다, 선배님!', clarityDelta: 16, vibeDelta: 16 },
          { id: 'kr-t3-o2', text: '저도 정말 함께하고 싶은데…', clarityDelta: 14, vibeDelta: 10 },
          { id: 'kr-t3-o3', text: '아니요, 저는 2차 무조건 안 가요.', clarityDelta: 6, vibeDelta: -28 },
        ],
        core: [
          { id: 'kr-t3-k1', text: '정말 아쉽지만 내일 일찍 중요한 시험이 있어서 먼저 들어가 봐야 할 것 같습니다.', clarityDelta: 16, vibeDelta: 12 },
          { id: 'kr-t3-k2', text: '내일 오전 일정 때문에 오늘은 1차까지만 인사드리고 가야 해요.', clarityDelta: 14, vibeDelta: 8 },
          { id: 'kr-t3-k3', text: '제가 회식 자리를 원래 별로 안 좋아해서요.', clarityDelta: 4, vibeDelta: -28 },
        ],
        closer: [
          {
            id: 'kr-t3-l1',
            text: '다음 회식 때는 꼭 끝까지 함께하겠습니다! 즐거운 시간 보내세요!',
            clarityDelta: 6,
            vibeDelta: 14,
            feedbackHint: 'Giữ trọn hòa khí tập thể và hẹn bù rõ ràng — điểm 10 Nunchi!',
          },
          {
            id: 'kr-t3-l2',
            text: '오늘 맛있는 자리 만들어 주셔서 감사드립니다!',
            clarityDelta: 4,
            vibeDelta: 12,
            feedbackHint: 'Cảm ơn bữa ăn tăng 1 thật ấm áp.',
          },
          {
            id: 'kr-t3-l3',
            text: '그럼 다들 알아서 잘 노세요.',
            clarityDelta: -6,
            vibeDelta: -24,
            feedbackHint: 'Cụm «알아서 잘 노세요» nghe xa cách và thiếu tôn trọng tiền bối.',
          },
        ],
      },
    },
    {
      turnNumber: 4,
      speakerName: 'Tiền bối Min-jun (민준 선배)',
      speakerEmoji: 'KR',
      locationBadge: 'Sảnh Giảng đường Festival · Sau Buổi Thuyết Trình Thành Công',
      situationContext:
        'Bài thuyết trình chung Việt – Hàn nhận tràng pháo tay lớn của thầy cô Khoa Hàn Festival và đoàn Yonsei. Tiền bối Min-jun rất vui và đề nghị hai anh em tiếp tục đồng hành ở dự án học kỳ tới.',
      npcLine:
        '오늘 진짜 팀워크 좋았어! 덕분에 발표 준비 완벽하게 끝났다. 다음 학기에도 또 같이 프로젝트 하자!',
      npcTranslation:
        'Hôm nay làm việc nhóm ăn ý thật đấy! Nhờ em mà khâu chuẩn bị thuyết trình khép lại hoàn hảo. Học kỳ tới lại làm dự án chung tiếp nhé!',
      culturalTrapRubric:
        'Trong văn hóa công sở & đại học Hàn Quốc, câu kết chuẩn mực khi hoàn thành công việc chung là «고생 많으셨습니다» / «수고 많으셨습니다» (cảm ơn đối phương đã vất vả, không nói «수고했어» ngang hàng) kết hợp lòng biết ơn khiêm nhường («선배님 덕분에 많이 배웠습니다 · 감사합니다») và lời hẹn hợp tác («다음 학기에도 잘 부탁드립니다»).',
      trapName: 'Khép lại dự án bằng «고생 많으셨습니다» & Kính ngữ hợp tác',
      expectedKeywords: ['고생 많으셨습니다', '감사합니다', '많이 배웠습니다', '잘 부탁드립니다'],
      parryExamples: [
        '선배님, 끝까지 이끌어 주셔서 정말 감사합니다! 덕분에 정말 많이 배웠습니다. 그동안 고생 많으셨습니다, 다음 학기 프로젝트도 잘 부탁드립니다!',
        '아닙니다 선배님, 모든 게 선배님 덕분이에요! 함께해서 정말 즐거웠고 고생 많으셨습니다. 다음 학기에도 꼭 다시 뵙고 싶습니다!',
        '선배님께서 꼼꼼히 도와주신 덕분에 무사히 마칠 수 있었습니다! 진심으로 감사드리고 고생 많으셨습니다!',
      ],
      timeLimitSeconds: 20,
      cards: [
        {
          id: 'kr-t4-c1',
          colorTheme: 'red',
          responseText: '응, 수고했어 형! 나도 발표 엄청 잘했지? 다음에도 쿨하게 콜!',
          vietnameseSubtext:
            'Ừ vất vả rồi nha ông anh! Em thuyết trình cũng đỉnh lắm đúng không? Lần sau chốt kèo luôn!',
          clarityDelta: 10,
          vibeDelta: -28,
          npcEmotion: 'awkward',
          npcReply:
            '하하… 그래, 고생했네. (Min-jun cười gượng trước cách nói «수고했어» và tự khen lộ liễu của hậu bối.)',
          culturalNoteTitle: 'Dùng «수고했어» với tiền bối = Lỗi kính ngữ nghiêm trọng',
          culturalNoteBody:
            'Trong tiếng Hàn, «수고하다» vốn mang sắc thái người trên nói với người dưới («수고했어요» / «수고했어»). Với tiền bối hay thầy cô, cần chuyển sang dạng tôn kính hơn như «고생 많으셨습니다» hoặc «감사합니다» để thể hiện sự khiêm nhường đúng mực.',
        },
        {
          id: 'kr-t4-c2',
          colorTheme: 'blue',
          responseText:
            '감사합니다 선배님! 저도 재미있었어요. 다음 학기에도 같이 해요.',
          vietnameseSubtext:
            'Cảm ơn tiền bối ạ! Em cũng thấy vui lắm. Học kỳ sau mình làm chung tiếp anh nhé.',
          clarityDelta: 16,
          vibeDelta: 14,
          npcEmotion: 'happy',
          npcReply:
            '그래, 나도 정말 재밌었어! 다음 학기에 또 연락하자.',
          culturalNoteTitle: 'Thiện cảm tốt — thêm tri ân «많이 배웠습니다» sẽ sâu sắc hơn',
          culturalNoteBody:
            'Bạn đã giữ được 해요체 ấm áp và lời cảm ơn. Khi kết hợp thêm «덕분에 많이 배웠습니다» (nhờ tiền bối mà em học được rất nhiều) và «고생 많으셨습니다», thông điệp sẽ mang trọn chất lịch thiệp chuẩn Yonsei – Festival.',
        },
        {
          id: 'kr-t4-c3',
          colorTheme: 'amber',
          responseText:
            '선배님 덕분에 정말 많이 배웠습니다! 끝까지 세심하게 이끌어 주셔서 진심으로 감사드리고 고생 많으셨습니다. 다음 학기 프로젝트도 잘 부탁드립니다!',
          vietnameseSubtext:
            'Nhờ tiền bối mà em đã học hỏi được rất nhiều ạ! Em chân thành cảm ơn anh đã tận tình dẫn dắt tới tận phút cuối, anh vất vả nhiều rồi ạ. Dự án học kỳ tới cũng mong anh tiếp tục chỉ bảo em ạ!',
          clarityDelta: 24,
          vibeDelta: 30,
          npcEmotion: 'impressed',
          npcReply:
            '와, 정말 든든한 후배를 만났네요! 저야말로 많이 배웠습니다. 다음 학기에도 꼭 함께합시다!',
          culturalNoteTitle: 'Lời kết chuẩn mực: Khiêm nhường, tri ân và gắn kết bền lâu',
          culturalNoteBody:
            'Đẩy công lao về tiền bối («선배님 덕분에») → ghi nhận sự vất vả bằng kính ngữ chuẩn («고생 많으셨습니다») → chốt hợp tác («잘 부탁드립니다»). Đây là bộ ba câu kết được mọi tiền bối và nhà tuyển dụng Hàn Quốc trân trọng nhất.',
        },
      ],
      phraseColumns: {
        opening: [
          { id: 'kr-t4-o1', text: '선배님 덕분에 정말 많이 배웠습니다!', clarityDelta: 16, vibeDelta: 16 },
          { id: 'kr-t4-o2', text: '오늘 발표를 무사히 마쳐서 정말 다행이에요.', clarityDelta: 14, vibeDelta: 10 },
          { id: 'kr-t4-o3', text: '응 수고했어! 내 덕분이지 뭐.', clarityDelta: 4, vibeDelta: -32 },
        ],
        core: [
          { id: 'kr-t4-k1', text: '끝까지 이끌어 주셔서 진심으로 감사드리고 고생 많으셨습니다.', clarityDelta: 16, vibeDelta: 12 },
          { id: 'kr-t4-k2', text: '선배님과 함께 준비하는 내내 큰 힘이 되었습니다.', clarityDelta: 14, vibeDelta: 10 },
          { id: 'kr-t4-k3', text: '이제 다 끝났으니 각자 볼일 보죠.', clarityDelta: 4, vibeDelta: -24 },
        ],
        closer: [
          {
            id: 'kr-t4-l1',
            text: '다음 학기 프로젝트도 잘 부탁드립니다!',
            clarityDelta: 6,
            vibeDelta: 14,
            feedbackHint: 'Chốt hợp tác học kỳ mới bằng 합쇼체 chuẩn mực — hoàn hảo!',
          },
          {
            id: 'kr-t4-l2',
            text: '조심히 들어가시고 다음에 또 뵙겠습니다!',
            clarityDelta: 4,
            vibeDelta: 12,
            feedbackHint: 'Lời chào ra về chu đáo và rất Hàn Quốc.',
          },
          {
            id: 'kr-t4-l3',
            text: '바이바이, 다음에 봅시다!',
            clarityDelta: -4,
            vibeDelta: -18,
            feedbackHint: 'Pha trộn tiếng Anh «바이바이» làm giảm sự trang trọng cuối dự án.',
          },
        ],
      },
    },
  ],
};
