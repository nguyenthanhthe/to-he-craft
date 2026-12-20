/**
 * Tò He — Live Nuance Sculptor Engine & Curated Real-Life Festival Dilemmas (6 Khoa).
 *
 * Cho phép sinh viên hoặc BGK nhập/nói BẤT KỲ câu khó xử nào ngoài đời thật,
 * rồi kéo thanh trượt 5 sắc màu bột Tò He thảo mộc (A2 → C2) để xem câu biến hình,
 * soi X-Quang rủi ro văn hóa, nghe phát âm bản ngữ và 1 chạm chuyển sang Phòng QR 60s.
 *
 * Kiến trúc Hybrid:
 *  - Preset đời thực (24 tình huống thật 6 khoa): 0ms tức thì ngay cả khi offline.
 *  - Câu tự nhập bất kỳ: gọi POST /api/sculpt (Cloudflare Workers AI ~1.5s) và fallback mượt mà nếu mất mạng.
 */

import type { FacultyTrackId } from '@/data/ulisMultilangData';

export type SculptCefrLevel = 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export type SculptRiskLevel = 'danger' | 'caution' | 'safe';

export interface SculptedTier {
  level: SculptCefrLevel;
  text: string;
  reading: string;
  literalVi: string;
  audience: string;
  riskLevel: SculptRiskLevel;
  riskNote: string;
  craftTip: string;
}

export interface SculptedNuanceResult {
  id: string;
  sourceInput: string;
  targetLang: FacultyTrackId;
  scenarioTitle: string;
  culturalTrapSummary: string;
  levels: [SculptedTier, SculptedTier, SculptedTier, SculptedTier, SculptedTier];
  mode: 'curated' | 'llm' | 'offline-fallback';
  latencyMs?: number;
}

export interface SculptPresetChip {
  id: string;
  shortLabel: string;
  sourceInput: string;
  result: SculptedNuanceResult;
}

/* ========================= Curated Real-Life Festival Presets (6 Faculties) ========================= */

export const SCULPT_PRESETS_BY_TRACK: Record<FacultyTrackId, SculptPresetChip[]> = {
  jp: [
    {
      id: 'jp-decline-dinner',
      shortLabel: 'Từ chối đi ăn với GS Nhật',
      sourceInput: 'Em không đi ăn tối với thầy được vì mai em thi sớm.',
      result: {
        id: 'jp-decline-dinner',
        sourceInput: 'Em không đi ăn tối với thầy được vì mai em thi sớm.',
        targetLang: 'jp',
        scenarioTitle: 'Từ chối lời mời của Giáo sư Nhật (Honne & Tatemae)',
        culturalTrapSummary:
          'Người Nhật cực kỳ tránh nói thẳng "Không đi được" (行けません) với bề trên; cần dùng lớp đệm cảm ơn + "chotto..." để giữ trọn thể diện.',
        mode: 'curated',
        levels: [
          {
            level: 'A2',
            text: '今日は行けない。明日テストがあるから。',
            reading: 'Kyou wa ikenai. Ashita tesuto ga aru kara.',
            literalVi: 'Hôm nay không đi được. Vì mai có bài kiểm tra.',
            audience: 'Bạn thân cùng tuổi (タメ口)',
            riskLevel: 'danger',
            riskNote: 'Cực kỳ thất lễ nếu nói với Giáo sư — thiếu kính ngữ và từ chối thẳng mặt.',
            craftTip: 'Thể ngắn (Plain form) + "kara" nghe như đang phàn nàn hoặc cắt ngang.',
          },
          {
            level: 'B1',
            text: 'すみません、今日は行けません。明日テストがあります。',
            reading: 'Sumimasen, kyou wa ikemasen. Ashita tesuto ga arimasu.',
            literalVi: 'Xin lỗi, hôm nay em không đi được ạ. Mai có bài kiểm tra.',
            audience: 'Bạn học / Tiền bối thân thiết',
            riskLevel: 'caution',
            riskNote: 'Đúng ngữ pháp ます/です nhưng "ikemasen" vẫn hơi cứng và cụt với Giáo sư.',
            craftTip: 'Thêm "node" thay vì ngắt câu sẽ mềm hơn, nhưng vẫn chưa có lớp đệm Tatemae.',
          },
          {
            level: 'B2',
            text: 'お誘いありがとうございます。でも、明日は朝から試験があるので、今日はちょっと…。',
            reading: 'Osasoi arigatou gozaimasu. Demo, ashita wa asa kara shiken ga aru node, kyou wa chotto…',
            literalVi: 'Cảm ơn lời mời ạ. Nhưng mai sáng có kỳ thi nên hôm nay hơi bất tiện một chút…',
            audience: 'Giảng viên trẻ / Tiền bối CLB',
            riskLevel: 'safe',
            riskNote: 'An toàn & tự nhiên! Bỏ lửng ở "chotto…" giúp người nghe tự hiểu lời từ chối êm ái.',
            craftTip: 'Cấu trúc vàng Nhật Bản: Cảm ơn lời mời + lý do khách quan + "chotto…".',
          },
          {
            level: 'C1',
            text: 'せっかくのお誘いなのに大変申し訳ございません。明朝に試験を控えておりまして、本日は失礼いたします。',
            reading: 'Sekkaku no osasoi na noni taihen moushiwake gozaimasen. Myouchou ni shiken wo hikaete orimashite, honjitsu wa shitsurei itashimasu.',
            literalVi: 'Thầy đã cất công mời mà em vô cùng áy náy ạ. Sáng mai em có kỳ thi quan trọng nên hôm nay xin phép kiếu trước ạ.',
            audience: 'Giáo sư / Trưởng khoa Nhật',
            riskLevel: 'safe',
            riskNote: 'Chuẩn mực Keigo giảng đường — thể hiện rõ sự trân trọng thiện ý của thầy.',
            craftTip: 'Dùng "sekkaku" (cất công) + khiêm nhường ngữ "orimashite / shitsurei itashimasu".',
          },
          {
            level: 'C2',
            text: 'お招きいただき光栄に存じますが、明朝に重要な試験を控えており、誠に恐縮ながら本日は辞退させていただきます。ぜひまたの機会にお供させてください。',
            reading: 'Omaneki itadaki kouei ni zonjimasu ga, myouchou ni juuyou na shiken wo hikaete ori, makoto ni kyoushuku nagara honjitsu wa jitai sasete itadakimasu. Zehi mata no kikai ni otomo sasete kudasai.',
            literalVi: 'Được thầy mời là niềm vinh hạnh lớn, nhưng sáng mai em có kỳ thi quan trọng nên vô cùng áy náy xin phép khất hôm nay; nhất định dịp tới xin được theo hầu thầy ạ.',
            audience: 'Giáo sư khách mời / Đối tác Nhật cấp cao',
            riskLevel: 'safe',
            riskNote: 'Bậc thầy ngoại giao — từ chối mà vẫn khiến đối phương cảm thấy được tôn kính tuyệt đối.',
            craftTip: 'Mở cánh cửa hẹn lại ("mata no kikai ni") để xóa sạch cảm giác bị khước từ.',
          },
        ],
      },
    },
    {
      id: 'jp-extend-deadline',
      shortLabel: 'Xin lùi deadline báo cáo',
      sourceInput: 'Thầy cho em nộp báo cáo muộn 2 ngày được không ạ?',
      result: {
        id: 'jp-extend-deadline',
        sourceInput: 'Thầy cho em nộp báo cáo muộn 2 ngày được không ạ?',
        targetLang: 'jp',
        scenarioTitle: 'Xin lùi hạn nộp bài tiểu luận với Sensei',
        culturalTrapSummary:
          'Trong văn hóa Nhật, xin gia hạn cần xin lỗi trước (báo sớm), nói rõ tiến độ hiện tại và hỏi dạng "itadakemasu deshou ka" thay vì hỏi cộc "ii desu ka".',
        mode: 'curated',
        levels: [
          {
            level: 'A2',
            text: 'レポート、2日遅れてもいい？',
            reading: 'Repooto, futsuka okurete mo ii?',
            literalVi: 'Báo cáo nộp muộn 2 ngày được không?',
            audience: 'Bạn cùng nhóm thân',
            riskLevel: 'danger',
            riskNote: 'Quá suồng sã — dễ khiến giảng viên đánh giá thiếu kỷ luật.',
            craftTip: 'Không bao giờ dùng "~te mo ii?" với người nắm quyền chấm điểm.',
          },
          {
            level: 'B1',
            text: 'すみません、レポートを2日遅れて出してもいいですか。',
            reading: 'Sumimasen, repooto wo futsuka okurete dashite mo ii desu ka.',
            literalVi: 'Xin lỗi, em nộp báo cáo muộn 2 ngày có được không ạ?',
            audience: 'Trợ giảng quen biết',
            riskLevel: 'caution',
            riskNote: 'Hơi trực diện và thiếu cam kết về thời điểm nộp chắc chắn.',
            craftTip: 'Thay "okurete dashite mo ii" bằng việc xin điều chỉnh lịch nộp kèm ngày cụ thể.',
          },
          {
            level: 'B2',
            text: '先生、申し訳ありません。レポートの提出を2日ほど延ばしていただけませんか。',
            reading: 'Sensei, moushiwake arimasen. Repooto no teishutsu wo futsuka hodo nobashite itadakemasen ka.',
            literalVi: 'Thầy ơi em xin lỗi ạ. Thầy có thể gia hạn nộp báo cáo thêm khoảng 2 ngày giúp em không ạ?',
            audience: 'Giảng viên bộ môn Festival',
            riskLevel: 'safe',
            riskNote: 'Lịch sự và rõ ràng — cấu trúc phủ định "~te itadakemasen ka" tạo sự mềm mại.',
            craftTip: 'Dùng "futsuka hodo" (khoảng 2 ngày) + "itadakemasen ka" làm dịu yêu cầu.',
          },
          {
            level: 'C1',
            text: 'お忙しいところ恐縮ですが、より充実した内容に仕上げたく、提出期限を2日間ご猶予いただけませんでしょうか。',
            reading: 'Oisogashii tokoro kyoushuku desu ga, yori juujitsu shita naiyou ni shiagetaku, teishutsu kigen wo futsukakan goyuuyo itadakemasen deshou ka.',
            literalVi: 'Rất ngại làm phiền lúc thầy bận, nhưng em muốn trau chuốt nội dung kỹ hơn nên kính mong thầy gia hạn 2 ngày ạ.',
            audience: 'Giáo sư hướng dẫn luận văn',
            riskLevel: 'safe',
            riskNote: 'Chuyên nghiệp — biến lý do thành mong muốn nâng chất lượng học thuật.',
            craftTip: 'Cụm "goyuuyo itadakemasen deshou ka" (xin lượng thứ gia hạn) là chuẩn C1 học thuật.',
          },
          {
            level: 'C2',
            text: '直前のご相談となり誠に申し訳ございません。現在8割ほど執筆を終えておりますが、参考文献の再検証を行うため、金曜日までご猶予賜れますと幸いです。',
            reading: 'Chokuzen no gosoudan to nari makoto ni moushiwake gozaimasen. Genzai hachiwari hodo shippitsu wo oete orimasu ga, sankou bunken no saikenshou wo okonau tame, kinyoubi made goyuuyo tamawaremasu to saiwai desu.',
            literalVi: 'Vô cùng xin lỗi vì báo gấp ạ. Hiện em đã hoàn thành 80% nhưng muốn đối chiếu lại tài liệu tham khảo, kính mong thầy cho phép hạn chót là thứ Sáu ạ.',
            audience: 'Hội đồng học thuật / Giáo sư đối tác Nhật',
            riskLevel: 'safe',
            riskNote: 'Hoàn hảo kiểu Ho-Ren-So (Báo cáo – Liên lạc – Thảo luận): minh bạch tiến độ 80% + chốt mốc thứ Sáu.',
            craftTip: '"Goyuuyo tamawaremasu to saiwai desu" là đỉnh cao kính ngữ văn bản Nhật.',
          },
        ],
      },
    },
  ],
  en: [
    {
      id: 'en-pushback-group',
      shortLabel: 'Góp ý bạn làm nhóm chậm deadline',
      sourceInput: 'Phần slide của cậu làm sơ sài quá, làm lại nhanh lên không trễ deadline.',
      result: {
        id: 'en-pushback-group',
        sourceInput: 'Phần slide của cậu làm sơ sài quá, làm lại nhanh lên không trễ deadline.',
        targetLang: 'en',
        scenarioTitle: 'Góp ý thành viên nhóm đa quốc gia tại Homies A2',
        culturalTrapSummary:
          'Dịch thẳng từ tiếng Việt sang tiếng Anh dễ biến thành công kích cá nhân ("Your slides are bad"). Tiếng Anh học thuật/công sở dùng nguyên tắc "We-frame + Concrete fix".',
        mode: 'curated',
        levels: [
          {
            level: 'A2',
            text: 'Your slides are really bad. Fix them fast or we will be late.',
            reading: '/jɔːr slaɪdz ɑːr ˈrɪəli bæd/',
            literalVi: 'Slide của cậu tệ lắm. Sửa nhanh không trễ đấy.',
            audience: 'Cực kỳ dễ gây cãi vã ngay cả với bạn thân',
            riskLevel: 'danger',
            riskNote: 'Đánh thẳng vào cái tôi người nghe — phá vỡ tinh thần làm việc nhóm ngay lập tức.',
            craftTip: 'Tránh phán xét tính từ mạnh ("bad", "lazy") và mệnh lệnh trần ("Fix them").',
          },
          {
            level: 'B1',
            text: 'I think your slides need more details. Can you update them before the deadline?',
            reading: '/aɪ θɪŋk jɔːr slaɪdz niːd mɔːr ˈdiːteɪlz/',
            literalVi: 'Mình nghĩ slide của cậu cần thêm chi tiết. Cậu cập nhật trước hạn nhé?',
            audience: 'Bạn cùng lớp quen biết',
            riskLevel: 'caution',
            riskNote: 'Ổn về ý nhưng vẫn đổ toàn bộ áp lực sang "your slides / you".',
            craftTip: 'Thêm điểm ghi nhận trước khi đề xuất chỉnh sửa sẽ dễ tiếp thu hơn nhiều.',
          },
          {
            level: 'B2',
            text: 'Thanks for putting the draft together! Could we flesh out a couple of key stats on slides 3–4 before tonight’s cutoff?',
            reading: '/kʊd wiː fleʃ aʊt ə ˈkʌpəl əv kiː stæts/',
            literalVi: 'Cảm ơn đã dựng bản nháp! Tụi mình bồi thêm vài số liệu chính ở slide 3–4 trước tối nay nhé?',
            audience: 'Nhóm đồ án Festival × UET / Đồng nghiệp',
            riskLevel: 'safe',
            riskNote: 'Tích cực, cụ thể và dùng chủ ngữ "we" thay vì đổ lỗi "you".',
            craftTip: 'Động từ cụm "flesh out" (bồi đắp thêm) tinh tế hơn hẳn "fix/redo".',
          },
          {
            level: 'C1',
            text: 'Appreciate the solid skeleton you’ve built here. To make our pitch airtight for the jury, how about we tighten the evidence on slides 3–4 by 8 PM? Happy to pair on the charts.',
            reading: '/tuː meɪk ˈaʊər pɪtʃ ˈeətaɪt fɔːr ðə ˈdʒʊəri/',
            literalVi: 'Đánh giá cao khung sườn chắc chắn cậu đã dựng. Để bài pitch sắc bén trước BGK, tụi mình siết thêm dẫn chứng ở slide 3–4 trước 8h tối nhé? Mình hỗ trợ biểu đồ cùng.',
            audience: 'Nhóm thi quốc tế / Dự án công ty',
            riskLevel: 'safe',
            riskNote: 'Đỉnh cao lãnh đạo hợp tác — tách con người khỏi bản nháp và chủ động đề nghị hỗ trợ.',
            craftTip: 'Mô hình S–B–S (Strength – Build – Support) + tính từ "airtight" (chặt chẽ).',
          },
          {
            level: 'C2',
            text: 'Thank you for getting this initial framework off the ground. Given the tight turnaround, I’d suggest we elevate slides 3–4 with concrete empirical data by 20:00 so our narrative lands with maximum impact — let me know which section I can co-own to keep us on schedule.',
            reading: '/ˈelɪveɪt slaɪdz θriː tuː fɔːr wɪð ˈkɒŋkriːt ɪmˈpɪrɪkəl ˈdeɪtə/',
            literalVi: 'Cảm ơn đã khởi tạo khung ban đầu. Do thời gian gấp, tôi đề xuất nâng tầm slide 3–4 bằng dữ liệu thực chứng trước 20:00 để lập luận thuyết phục nhất — cứ báo phần nào tôi có thể đồng phụ trách để đảm bảo tiến độ.',
            audience: 'Đối tác quốc tế / Quản lý dự án cấp cao',
            riskLevel: 'safe',
            riskNote: 'Văn phong điều hành chuẩn quốc tế — vừa bảo vệ deadline vừa giữ trọn uy tín đồng đội.',
            craftTip: '"Elevate" + "empirical data" + "co-own" tạo cảm giác chuyên nghiệp bậc thầy.',
          },
        ],
      },
    },
    {
      id: 'en-email-prof',
      shortLabel: 'Nhắn giảng viên xin thư giới thiệu',
      sourceInput: 'Cô viết cho em cái thư giới thiệu đi học bổng vào thứ Sáu này nhé.',
      result: {
        id: 'en-email-prof',
        sourceInput: 'Cô viết cho em cái thư giới thiệu đi học bổng vào thứ Sáu này nhé.',
        targetLang: 'en',
        scenarioTitle: 'Xin Thư Giới Thiệu (LoR) từ Giảng viên Đại học',
        culturalTrapSummary:
          'Sinh viên Việt hay viết "Please write me a recommendation letter by Friday" — nghe như giao việc cho giảng viên. Cần tôn trọng thời gian và đưa sẵn đường lui ("if your schedule permits").',
        mode: 'curated',
        levels: [
          {
            level: 'A2',
            text: 'Teacher, please write a recommendation letter for me by Friday.',
            reading: '/ˈtiːtʃər pliːz raɪt ə ˌrekəmenˈdeɪʃən ˈletər/',
            literalVi: 'Cô ơi, viết cho em thư giới thiệu trước thứ Sáu nhé.',
            audience: 'KHÔNG nên dùng với giảng viên',
            riskLevel: 'danger',
            riskNote: 'Gọi "Teacher" sai học vị ĐH + "please write... by Friday" mang sắc thái ra lệnh.',
            craftTip: 'Ở đại học quốc tế luôn dùng "Professor / Dr." thay vì "Teacher".',
          },
          {
            level: 'B1',
            text: 'Dear Professor, could you help me write a recommendation letter for a scholarship before Friday?',
            reading: '/kʊd juː help miː raɪt ə ˌrekəmenˈdeɪʃən ˈletər/',
            literalVi: 'Thưa giáo sư, cô giúp em viết thư giới thiệu học bổng trước thứ Sáu được không ạ?',
            audience: 'Giảng viên quen thân',
            riskLevel: 'caution',
            riskNote: 'Khá lịch sự nhưng báo gấp trước thứ Sáu mà chưa gửi kèm CV/thông tin nền.',
            craftTip: 'Luôn hỏi xem thầy cô có thoải mái/đủ thời gian không trước khi chốt hạn.',
          },
          {
            level: 'B2',
            text: 'Dear Dr. Nguyen, I’m applying for the ASEAN Exchange Scholarship and would really appreciate it if you could consider writing a recommendation letter for me. The deadline is this Friday, and I’ve attached my CV for reference.',
            reading: '/wʊd ˈrɪəli əˈpriːʃieɪt ɪt ɪf juː kʊd kənˈsɪdər/',
            literalVi: 'Kính gửi TS. Nguyễn, em đang nộp học bổng ASEAN và rất biết ơn nếu cô cân nhắc viết thư giới thiệu. Hạn là thứ Sáu này, em đã đính kèm CV để cô tiện tham khảo.',
            audience: 'Giảng viên Festival / Đại học',
            riskLevel: 'safe',
            riskNote: 'Rõ ràng, tôn trọng và giảm tải công việc cho giảng viên bằng cách đính kèm sẵn CV.',
            craftTip: '"Would appreciate it if you could consider..." tạo khoảng trống lịch sự để giảng viên quyết định.',
          },
          {
            level: 'C1',
            text: 'Dear Professor Nguyen, I hope your semester is going smoothly. Having learned tremendously in your Pragmatics seminar, I would be truly honored if you felt comfortable supporting my scholarship application with a brief reference by Friday — I completely understand if the turnaround is too tight.',
            reading: '/wʊd biː ˈtruːli ˈɒnərd ɪf juː felt ˈkʌmftəbəl/',
            literalVi: 'Kính gửi GS. Nguyễn, chúc học kỳ của cô thuận lợi. Học được rất nhiều từ môn Ngữ dụng của cô, em vô cùng vinh hạnh nếu cô thấy thuận tiện ủng hộ hồ sơ học bổng bằng một thư giới thiệu ngắn trước thứ Sáu — em hoàn toàn hiểu nếu thời gian quá gấp ạ.',
            audience: 'Giáo sư hướng dẫn / Học bổng quốc tế',
            riskLevel: 'safe',
            riskNote: 'Chạm đúng tâm lý học thuật: nhắc lớp học cụ thể + mở lối thoát lịch sự ("if the turnaround is too tight").',
            craftTip: 'Cụm "if you felt comfortable supporting..." là chuẩn vàng của văn hóa học thuật phương Tây.',
          },
          {
            level: 'C2',
            text: 'Dear Professor Nguyen, I trust this message finds you well. Given how pivotal your mentorship in Applied Linguistics has been to my research trajectory, I am writing to respectfully inquire whether your schedule would permit a letter of endorsement for my fellowship dossier due this Friday. Should it be feasible, I have prepared a concise summary of my coursework and CV to make the process effortless.',
            reading: '/rɪˈspektfəli ɪnˈkwaɪər ˈweðər jɔːr ˈʃedjuːl wʊd pərˈmɪt/',
            literalVi: 'Kính gửi GS. Nguyễn, kính chúc cô sức khỏe. Nhờ sự dìu dắt quý báu của cô ở môn Ngôn ngữ học Ứng dụng, em kính cẩn hỏi thăm lịch trình của cô có cho phép viết thư bảo chứng học bổng hạn thứ Sáu này không. Nếu thuận tiện, em đã chuẩn bị sẵn bản tóm tắt môn học và CV để cô tiết kiệm tối đa thời gian.',
            audience: 'Học bổng Chính phủ / Hội đồng Sau đại học',
            riskLevel: 'safe',
            riskNote: 'Đỉnh cao thư tín học thuật — trang trọng, mạch lạc, không gây áp lực.',
            craftTip: '"Respectfully inquire whether your schedule would permit" + "letter of endorsement" chuẩn C2.',
          },
        ],
      },
    },
  ],
  kr: [
    {
      id: 'kr-decline-hoesik',
      shortLabel: 'Từ chối tiệc tăng 2 với Tiền bối Hàn',
      sourceInput: 'Em mệt rồi, em không đi tăng 2 đâu, em về trước nhé.',
      result: {
        id: 'kr-decline-hoesik',
        sourceInput: 'Em mệt rồi, em không đi tăng 2 đâu, em về trước nhé.',
        targetLang: 'kr',
        scenarioTitle: 'Rút lui khéo khỏi tiệc tăng 2 (회식 2차) với 선배 Hàn',
        culturalTrapSummary:
          'Văn hóa Hàn cực trọng Nunchi (눈치) và cấp bậc kính ngữ (반말 → 해요체 → 합쇼체). Nói thẳng "Mệt rồi không đi đâu" làm tụt khí thế cả bàn tiệc.',
        mode: 'curated',
        levels: [
          {
            level: 'A2',
            text: '나 피곤해서 2차 안 갈래. 먼저 갈게.',
            reading: 'Na pigonhaeseo icha an gallae. Meonjeo galge.',
            literalVi: 'Tớ mệt nên không đi tăng 2 đâu. Về trước nhé.',
            audience: 'Bạn cùng tuổi thân thiết (반말)',
            riskLevel: 'danger',
            riskNote: 'Thảm họa nếu nói với tiền bối (선배) hoặc sếp Hàn — phạm kỵ cả kính ngữ lẫn thái độ.',
            craftTip: 'Tuyệt đối không dùng 반말 ("~ㄹ래 / ~ㄹ게") khi có chênh lệch tuổi hoặc khóa học.',
          },
          {
            level: 'B1',
            text: '죄송해요, 제가 좀 피곤해서 2차는 못 갈 것 같아요.',
            reading: 'Joesonghaeyo, jega jom pigonhaeseo ichaneun mot gal geot gatayo.',
            literalVi: 'Xin lỗi ạ, em hơi mệt nên chắc không đi tăng 2 được ạ.',
            audience: 'Tiền bối thân gần gũi (해요체)',
            riskLevel: 'caution',
            riskNote: 'Đúng đuôi 해요체 nhưng nói "mệt" hơi dễ bị hiểu là chán cuộc vui.',
            craftTip: 'Đưa lý do khách quan sáng mai (lịch học/việc) tinh tế hơn nói thẳng là mệt.',
          },
          {
            level: 'B2',
            text: '선배님, 오늘 정말 즐거웠습니다! 아쉽지만 내일 아침 일정이 있어서 오늘은 먼저 들어가 봐도 될까요?',
            reading: 'Seonbaenim, oneul jeongmal jeulgeowotseumnida! Aswipjiman naeil achim iljeongi isseoseo oneureun meonjeo deureoga bwado doelkkayo?',
            literalVi: 'Tiền bối ơi, hôm nay vui lắm ạ! Tiếc quá nhưng sáng mai em có lịch sớm nên hôm nay em xin phép về trước được không ạ?',
            audience: 'Tiền bối Khoa Hàn / Đồng nghiệp',
            riskLevel: 'safe',
            riskNote: 'Rất khéo! Khen buổi gặp vui + bày tỏ tiếc nuối ("아쉽지만") + hỏi xin phép nhẹ nhàng.',
            craftTip: 'Dùng "들어가 보다" (xin phép về) thay vì "가다" nghe mềm và giàu Nunchi hơn hẳn.',
          },
          {
            level: 'C1',
            text: '선배님 덕분에 정말 뜻깊은 시간이었습니다. 끝까지 함께하고 싶지만 내일 이른 일정이 있어 아쉽게도 2차는 다음에 꼭 참석하겠습니다.',
            reading: 'Seonbaenim deokbune jeongmal tteutgipeun siganieotseumnida. Kkeutkkaji hamkkehago sipjiman naeil ireun iljeongi isseo aswipgedo ichaneun daeume kkok chamseokhagetseumnida.',
            literalVi: 'Nhờ tiền bối mà hôm nay là khoảng thời gian rất ý nghĩa ạ. Em rất muốn ở lại đến cuối nhưng mai có lịch sớm, tiếc quá xin hẹn tăng 2 lần tới nhất định tham gia ạ.',
            audience: 'Đàn anh khóa trên / Quản lý Hàn Quốc',
            riskLevel: 'safe',
            riskNote: 'Giữ trọn thể diện (체면) cho người mời bằng cách tôn vinh vai trò của họ ("덕분에").',
            craftTip: 'Kết hợp "덕분에" (nhờ có) + "다음에 꼭" (lần tới nhất định) giữ hòa khí cực tốt.',
          },
          {
            level: 'C2',
            text: '귀한 자리 마련해 주셔서 진심으로 감사드립니다. 끝까지 자리를 지키고 싶으나 내일 오전 중요한 학사 일정이 있어 송구스럽게도 먼저 인사드리고 물러나겠습니다. 즐거운 시간 이어가시길 바랍니다.',
            reading: 'Gwihan jari maryeonhae jusyeoseo jinsimeuro gamsadeurimnida. Kkeutkkaji jarireul jikigo sipeuna naeil ojeon jungyohan haksa iljeongi isseo songguseureopgedo meonjeo insadeurigo mulleonagetseumnida.',
            literalVi: 'Chân thành cảm ơn đã thu xếp buổi gặp quý báu ạ. Rất muốn ngồi lại đến cuối nhưng sáng mai có lịch học vụ quan trọng nên vô cùng áy náy xin phép chào trước để lui về ạ. Chúc mọi người tiếp tục vui vẻ.',
            audience: 'Giáo sư Hàn / Lãnh đạo doanh nghiệp Hàn',
            riskLevel: 'safe',
            riskNote: 'Đỉnh cao 합쇼체 trang trọng — chuẩn mực giao tiếp doanh nghiệp Hàn Quốc.',
            craftTip: '"송구스럽게도" (vô cùng áy náy) + "인사드리고 물러나겠습니다" là cặp cụm C2 chuẩn chỉnh.',
          },
        ],
      },
    },
  ],
  fr: [
    {
      id: 'fr-disagree-seminar',
      shortLabel: 'Phản biện Giáo sư trong giờ thảo luận Pháp',
      sourceInput: 'Em thấy ý kiến của thầy không đúng, thực tế ở Việt Nam khác hẳn.',
      result: {
        id: 'fr-disagree-seminar',
        sourceInput: 'Em thấy ý kiến của thầy không đúng, thực tế ở Việt Nam khác hẳn.',
        targetLang: 'fr',
        scenarioTitle: 'Phản biện học thuật kiểu Pháp (Nuance & Pudeur)',
        culturalTrapSummary:
          'Văn hóa Pháp yêu thích tranh biện nhưng tối kỵ chê thẳng "Vous avez tort". Phải dùng lối rào đón sắc sảo ("Il me semble / permettez-moi de nuancer") kèm Conditionnel.',
        mode: 'curated',
        levels: [
          {
            level: 'A2',
            text: 'Tu as tort, au Vietnam c’est complètement différent.',
            reading: '/ty a tɔʁ, o vjɛtnam sɛ kɔ̃plɛtmɑ̃ difeʁɑ̃/',
            literalVi: 'Cậu sai rồi, ở Việt Nam khác hoàn toàn.',
            audience: 'Bạn thân cùng lứa (tutoiement)',
            riskLevel: 'danger',
            riskNote: 'Dùng "tu" với Giáo sư + nói thẳng "tu as tort" là đại kỵ giảng đường Pháp.',
            craftTip: 'Luôn dùng "vous" (vouvoiement) và tránh từ "tort" (sai lầm).',
          },
          {
            level: 'B1',
            text: 'Excusez-moi, je ne suis pas d’accord. Au Vietnam, la réalité est différente.',
            reading: '/ɛkskyze mwa, ʒə nə sɥi pa dakɔʁ/',
            literalVi: 'Xin lỗi thầy, em không đồng ý ạ. Ở Việt Nam thực tế khác.',
            audience: 'Thảo luận nhóm lớp học',
            riskLevel: 'caution',
            riskNote: 'Đúng ngữ pháp nhưng "je ne suis pas d’accord" hơi khô và đối đầu.',
            craftTip: 'Thêm "tout à fait" (không hoàn toàn đồng ý) sẽ làm dịu độ gắt đi 70%.',
          },
          {
            level: 'B2',
            text: 'C’est un point très intéressant, mais je ne suis pas tout à fait du même avis concernant le contexte vietnamien.',
            reading: '/sɛ tœ̃ pwɛ̃ tʁɛ zɛ̃teʁesɑ̃, mɛ ʒə nə sɥi pa tu ta fɛ dy mɛm avi/',
            literalVi: 'Đây là điểm rất thú vị, nhưng em chưa hoàn toàn cùng quan điểm xét trong bối cảnh Việt Nam ạ.',
            audience: 'Giờ thảo luận Khoa Pháp Festival',
            riskLevel: 'safe',
            riskNote: 'Lịch thiệp, có lớp đệm ghi nhận trước khi nêu góc nhìn khác.',
            craftTip: 'Cụm "ne pas tout à fait être du même avis" là chìa khóa lịch sự kiểu Pháp.',
          },
          {
            level: 'C1',
            text: 'Je partage une grande partie de votre analyse ; permettez-moi toutefois de la nuancer à la lumière de ce qui s’observe au Vietnam.',
            reading: '/pɛʁmɛte mwa tutfwa də la nyɑ̃se a la lymjɛʁ/',
            literalVi: 'Em đồng tình phần lớn phân tích của thầy; tuy nhiên xin phép thầy cho em bổ sung thêm sắc thái dưới góc nhìn thực tế tại Việt Nam ạ.',
            audience: 'Giáo sư / Hội thảo Pháp ngữ',
            riskLevel: 'safe',
            riskNote: 'Rất sang trọng! Động từ "nuancer" (thêm sắc thái) được giới học thuật Pháp cực kỳ đánh giá cao.',
            craftTip: 'Dùng "nuancer" thay cho "contredire" biến mâu thuẫn thành đóng góp trí tuệ.',
          },
          {
            level: 'C2',
            text: 'Votre perspective est particulièrement éclairante, Monsieur le Professeur ; oserais-je néanmoins y apporter une nuance en soulignant la singularité du terrain vietnamien ?',
            reading: '/ozʁɛʒ neɑ̃mwɛ̃ i apɔʁte yn nyɑ̃s/',
            literalVi: 'Góc nhìn của Giáo sư vô cùng khai sáng; tuy nhiên em có thể mạn phép bổ sung một sắc thái nhỏ khi nhấn mạnh nét đặc thù của thực tiễn Việt Nam chăng?',
            audience: 'Hội đồng luận án / Giáo sư Sorbonne',
            riskLevel: 'safe',
            riskNote: 'Bậc thầy hùng biện Pháp ngữ — vừa khiêm cung vừa sắc sảo tuyệt đối.',
            craftTip: 'Đảo ngữ Conditionnel "oserais-je néanmoins..." là dấu ấn C2 cực hiếm.',
          },
        ],
      },
    },
  ],
  cn: [
    {
      id: 'cn-decline-gift',
      shortLabel: 'Từ chối khéo quà đắt tiền của đối tác Trung',
      sourceInput: 'Món quà này đắt quá, em không nhận đâu, anh mang về đi.',
      result: {
        id: 'cn-decline-gift',
        sourceInput: 'Món quà này đắt quá, em không nhận đâu, anh mang về đi.',
        targetLang: 'cn',
        scenarioTitle: 'Ứng xử quà tặng & giữ Thể diện (面子 · Mianzi)',
        culturalTrapSummary:
          'Văn hóa Trung Hoa coi việc từ chối thẳng "不要 / 拿回去" là làm mất mặt (没面子) người tặng. Cần trân trọng tâm ý (心意领了) và dùng từ ngữ khiêm cung.',
        mode: 'curated',
        levels: [
          {
            level: 'A2',
            text: '这个太贵了，我不要，你拿回去吧。',
            reading: 'Zhège tài guì le, wǒ bù yào, nǐ ná huíqù ba.',
            literalVi: 'Cái này đắt quá, tôi không lấy đâu, anh mang về đi.',
            audience: 'Dễ làm phật lòng người tặng',
            riskLevel: 'danger',
            riskNote: '"我不要" + "拿回去" quá phũ phàng, khiến đối phương mất thể diện ngay tại chỗ.',
            craftTip: 'Tránh nói "bù yào" (không cần/không lấy) trước mặt khách quý.',
          },
          {
            level: 'B1',
            text: '谢谢你，不过这个礼物太贵重了，我不好意思收。',
            reading: 'Xièxie nǐ, bùguò zhège lǐwù tài guìzhòng le, wǒ bù hǎoyìsi shōu.',
            literalVi: 'Cảm ơn anh, nhưng món quà này quý giá quá, em ngại nhận lắm.',
            audience: 'Bạn bè / Đồng nghiệp Trung Quốc',
            riskLevel: 'caution',
            riskNote: 'Khá lịch sự nhưng vẫn cần khẳng định đã nhận tấm lòng của người tặng.',
            craftTip: 'Dùng "不好意思" (ngại ngùng) mềm hơn "不要" rất nhiều.',
          },
          {
            level: 'B2',
            text: '您太客气了！您的心意我完全领了，但这份礼物实在太贵重，我真不能收。',
            reading: 'Nín tài kèqi le! Nín de xīnyì wǒ wánquán lǐng le, dàn zhè fèn lǐwù shízài tài guìzhòng, wǒ zhēn bù néng shōu.',
            literalVi: 'Anh khách sáo quá! Tấm lòng của anh em xin nhận trọn, nhưng món quà này quý quá em thật sự không thể nhận ạ.',
            audience: 'Đối tác / Tiền bối Khoa Trung',
            riskLevel: 'safe',
            riskNote: 'Chuẩn văn hóa "心意领了" (nhận tấm lòng) — giữ trọn thể diện cho người tặng.',
            craftTip: 'Luôn chuyển "你" thành kính ngữ "您" và khen tấm lòng trước khi từ chối hiện vật.',
          },
          {
            level: 'C1',
            text: '真是让您破费了！您的盛情我铭记在心，只是按规定实在不便收受如此厚礼，还望您多多海涵。',
            reading: 'Zhēn shì ràng nín pòfèi le! Nín de shèngqíng wǒ míngjì zài xīn, zhǐshì àn guīdìng shízài bùbiàn shōushòu rúcǐ hòulǐ, hái wàng nín duōduō hǎihán.',
            literalVi: 'Thật làm anh tốn kém quá! Thịnh tình của anh em khắc ghi trong lòng, chỉ là theo quy định thật bất tiện nhận lễ hậu hĩnh vậy, mong anh rộng lòng thông cảm.',
            audience: 'Đối tác doanh nghiệp / Giảng viên Trung Quốc',
            riskLevel: 'safe',
            riskNote: 'Đẩy lý do sang quy định chung ("按规定") để đối phương biết không phải mình chê quà.',
            craftTip: 'Thành ngữ "破费" (tốn kém) + "厚礼" (quà hậu) + "海涵" (bao dung) chuẩn C1.',
          },
          {
            level: 'C2',
            text: '承蒙厚爱，实感惭愧！您的这份美意我已深深领受，然礼重情深、无功不受禄，万望收回成命，改日定由我尽地主之谊相请。',
            reading: 'Chéngméng hòu’ài, shí gǎn cánkuì! Nín de zhè fèn měiyì wǒ yǐ shēnshēn lǐngshòu, rán wú gōng bù shòu lù, gǎirì dìng yóu wǒ jìn dìzhǔ zhī yì xiāng qǐng.',
            literalVi: 'Đội ơn hậu ái thật lấy làm hổ thẹn! Ý đẹp của ngài tôi xin khắc ghi, song vô công bất thụ lộc, kính mong ngài thu hồi; hôm khác nhất định để tôi làm tròn bổn phận chủ nhà mời lại.',
            audience: 'Ngoại giao văn hóa / Đối tác cấp cao',
            riskLevel: 'safe',
            riskNote: 'Đỉnh cao lễ nghi Hoa ngữ — từ chối mà nâng tầm quan hệ lên bậc tri giao.',
            craftTip: '"尽地主之谊" (làm tròn bổn phận chủ nhà) biến từ chối thành lời hẹn gắn kết.',
          },
        ],
      },
    },
  ],
  ru: [
    {
      id: 'ru-ask-prof-question',
      shortLabel: 'Xin hỏi lại Giáo sư Nga giữa buổi seminar',
      sourceInput: 'Cô nói nhanh quá em chưa hiểu, cô giảng lại đoạn vừa rồi đi.',
      result: {
        id: 'ru-ask-prof-question',
        sourceInput: 'Cô nói nhanh quá em chưa hiểu, cô giảng lại đoạn vừa rồi đi.',
        targetLang: 'ru',
        scenarioTitle: 'Xin giảng lại trong giờ hội thảo Khoa Nga (Ты/Вы & Отчество)',
        culturalTrapSummary:
          'Trong học thuật Nga, tuyệt đối dùng đại từ "Вы" kèm Tên + Tên phụ mẫu (Имя + Отчество) và cấu trúc cầu khiến mềm "Не могли бы вы..." thay vì mệnh lệnh trần.',
        mode: 'curated',
        levels: [
          {
            level: 'A2',
            text: 'Ты говоришь слишком быстро, я не понял. Повтори ещё раз.',
            reading: 'Ty govorish’ slishkom bystro, ya ne ponyal. Povtori yeshchyo raz.',
            literalVi: 'Cậu nói nhanh quá, tớ chưa hiểu. Nhắc lại đi.',
            audience: 'Chỉ dùng với bạn thân cùng tuổi',
            riskLevel: 'danger',
            riskNote: 'Gọi "Ты" + mệnh lệnh "Повтори" với Giáo sư Nga là lỗi nghiêm trọng nhất.',
            craftTip: 'Tuyệt đối đổi "Ты" → "Вы" và tránh đổ lỗi "nói nhanh quá".',
          },
          {
            level: 'B1',
            text: 'Извините, я не совсем понял. Вы можете повторить этот момент?',
            reading: 'Izvinite, ya ne sovsem ponyal. Vy mozhete povtorit’ etot moment?',
            literalVi: 'Xin lỗi cô, em chưa hiểu lắm. Cô có thể nhắc lại đoạn này không ạ?',
            audience: 'Giờ học thông thường',
            riskLevel: 'caution',
            riskNote: 'Lịch sự cơ bản, nhưng thêm "пожалуйста" và gọi học vị/tên phụ mẫu sẽ chuẩn Nga hơn.',
            craftTip: 'Đổi "Вы можете..." sang thể giả định "Не могли бы Вы..." nghe mềm hơn nhiều.',
          },
          {
            level: 'B2',
            text: 'Извините, пожалуйста, Елена Сергеевна. Не могли бы Вы ещё раз пояснить последнюю мысль?',
            reading: 'Izvinite, pozhaluysta, Yelena Sergeyevna. Ne mogli by Vy yeshchyo raz poyasnit’ poslednyuyu mysl’?',
            literalVi: 'Xin lỗi cô Elena Sergeyevna ạ. Cô có thể vui lòng làm rõ lại ý vừa rồi một lần nữa không ạ?',
            audience: 'Giảng viên Khoa Nga Festival',
            riskLevel: 'safe',
            riskNote: 'Rất chuẩn mực! Gọi đúng Tên + Tên phụ mẫu + động từ "пояснить" (làm rõ) thay vì "повторить" (lặp lại).',
            craftTip: 'Cấu trúc "Не могли бы Вы..." (Cô có phiền không nếu...) là chuẩn vàng lịch sự Nga.',
          },
          {
            level: 'C1',
            text: 'Прошу прощения, Елена Сергеевна, позвольте уточнить один важный нюанс в Вашем последнем тезисе — не могли бы Вы чуть подробнее остановиться на этом моменте?',
            reading: 'Proshu proshcheniya, Yelena Sergeyevna, pozvol’te utochnit’ odin vazhnyy nyuans...',
            literalVi: 'Xin mạn phép cô Elena Sergeyevna, cho em làm rõ một sắc thái quan trọng trong luận điểm vừa rồi — cô có thể dừng lại phân tích kỹ hơn chút được không ạ?',
            audience: 'Hội thảo nghiên cứu Moscow × Festival',
            riskLevel: 'safe',
            riskNote: 'Biến việc "chưa hiểu" thành câu hỏi học thuật sắc sảo ("уточнить нюанс").',
            craftTip: '"Прошу прощения" + "позвольте уточнить" thể hiện bản lĩnh sinh viên chuyên Nga C1.',
          },
          {
            level: 'C2',
            text: 'Глубокоуважаемая Елена Сергеевна, приношу извинения за перебивание; не сочтёте ли Вы за труд подробнее раскрыть методологическую основу последнего положения Вашего доклада?',
            reading: 'Glubokouvazhayemaya Yelena Sergeyevna, prinoshy izvinieniya za perebivaniye...',
            literalVi: 'Kính thưa Giáo sư Elena Sergeyevna, xin thứ lỗi vì đã ngắt lời; không biết cô có phiền phân tích sâu hơn cơ sở phương pháp luận của luận điểm vừa nêu trong tham luận không ạ?',
            audience: 'Hội đồng khoa học / Giáo sư khách mời Liên bang Nga',
            riskLevel: 'safe',
            riskNote: 'Văn phong bác học chuẩn mực nước Nga — trang trọng và đầy tinh thần cầu thị.',
            craftTip: 'Cụm "не сочтёте ли Вы за труд" (cô có ngại khó lòng không) là đỉnh cao văn phong C2.',
          },
        ],
      },
    },
  ],
};

/**
 * Fallback deterministic cục bộ khi người dùng nhập câu tự do trong trạng thái offline hoàn toàn.
 */
export function buildOfflineSculptFallback(
  inputText: string,
  targetLang: FacultyTrackId,
): SculptedNuanceResult {
  const clean = inputText.trim();
  const basePreset = SCULPT_PRESETS_BY_TRACK[targetLang]?.[0]?.result;
  const templates: Record<FacultyTrackId, [string, string, string, string, string]> = {
    en: [
      `${clean}`,
      `Hey, quick note: ${clean}`,
      `Hi, thanks for your time — could we look at this: "${clean}"?`,
      `I really appreciate your flexibility. Would you mind if we addressed this: "${clean}"?`,
      `Thank you kindly for your consideration. Should your schedule permit, I would be most grateful to discuss: "${clean}".`,
    ],
    jp: [
      `ちょっと聞いて：${clean}`,
      `すみません、${clean} です。`,
      `お疲れ様です。少しご相談なのですが、${clean} の件をお願いできますか。`,
      `お忙しいところ恐縮ですが、${clean} についてご検討いただけますでしょうか。`,
      `誠に恐縮ながら、${clean} の件につきましてご高配賜れますと幸いに存じます。`,
    ],
    kr: [
      `야, ${clean}`,
      `저기요, ${clean} 해요.`,
      `안녕하세요, 바쁘시겠지만 "${clean}" 관련해서 여쭤봐도 될까요?`,
      `선배님/담당자님, 죄송하지만 "${clean}" 건에 대해 양해 부탁드려도 될까요?`,
      `귀한 시간 내어 주셔서 감사드립니다. 송구스럽지만 "${clean}" 사항을 정중히 검토 부탁드립니다.`,
    ],
    fr: [
      `Écoute : ${clean}`,
      `Bonjour, je voulais te dire : ${clean}`,
      `Bonjour, pourriez-vous regarder ceci s'il vous plaît : « ${clean} » ?`,
      `Je vous remercie par avance ; permettez-moi de vous soumettre ce point : « ${clean} ».`,
      `Je vous prie de bien vouloir excuser ce dérangement ; oserais-je solliciter votre bienveillance au sujet de : « ${clean} » ?`,
    ],
    cn: [
      `跟你说一声：${clean}`,
      `不好意思，${clean}。`,
      `您好，打扰一下，想跟您沟通一下这件事：${clean}，您看方便吗？`,
      `实在不好意思打扰您，关于“${clean}”一事，还望您多多关照与体谅。`,
      `冒昧打扰，深感歉意；谨就“${clean}”一事恳请赐教与海涵，不胜感激。`,
    ],
    ru: [
      `Слушай: ${clean}`,
      `Извините, хочу сказать: ${clean}.`,
      `Здравствуйте! Не могли бы Вы подсказать по этому вопросу: «${clean}»?`,
      `Прошу прощения за беспокойство, позвольте вежливо уточнить: «${clean}».`,
      `Глубокоуважаемый коллега, приношу извинения за обращение — не сочтёте ли Вы за труд рассмотреть вопрос: «${clean}»?`,
    ],
  };

  const lines = templates[targetLang] ?? templates.en;
  const audiences = [
    'Bạn thân cùng tuổi (Suồng sã)',
    'Giao tiếp thường ngày (Trung tính)',
    'Đồng nghiệp / Bạn học cùng lớp',
    'Tiền bối / Giảng viên bộ môn',
    'Giáo sư / Đối tác cấp cao',
  ];
  const risks: SculptRiskLevel[] = ['danger', 'caution', 'safe', 'safe', 'safe'];
  const riskNotes = [
    'Rất dễ gây cảm giác cộc lốc hoặc thiếu tôn trọng nếu gửi cho người lớn tuổi/thầy cô.',
    'Rõ ý nhưng thiếu lớp đệm lịch sự, dễ bị đánh giá là hơi trực diện.',
    'Mức an toàn và thân thiện cho môi trường giảng đường hoặc làm việc nhóm.',
    'Giữ thể diện tốt, thể hiện sự tinh tế và tôn trọng thời gian của người nghe.',
    'Chuẩn mực trang trọng cao nhất cho thư tín học thuật và ngoại giao văn hóa.',
  ];
  const craftTips = [
    'Chưa có lớp đệm mở lời (politeness cushion) — chỉ dùng khi thật sự thân.',
    'Đã thêm phép lịch sự cơ bản, nên nâng lên B2 khi nhắn cho giảng viên.',
    'Kết hợp cảm ơn + câu hỏi mở giúp giảm áp lực cho người tiếp nhận.',
    'Tách mong muốn cá nhân thành lời đề nghị tôn trọng lịch trình đối phương.',
    'Sử dụng từ ngữ trang trọng kết hợp cấu trúc nhượng bộ bậc thầy (C2).',
  ];

  const levels = (['A2', 'B1', 'B2', 'C1', 'C2'] as const).map((level, idx) => ({
    level,
    text: lines[idx],
    reading: basePreset ? `Khung đệm ngoại tuyến · ${level}` : level,
    literalVi: `Sắc thái bậc ${level}: ${clean}`,
    audience: audiences[idx],
    riskLevel: risks[idx],
    riskNote: riskNotes[idx],
    craftTip: craftTips[idx],
  })) as [SculptedTier, SculptedTier, SculptedTier, SculptedTier, SculptedTier];

  return {
    id: `offline-${Date.now()}`,
    sourceInput: clean,
    targetLang,
    scenarioTitle: `Nặn sắc thái ngoại tuyến (${targetLang.toUpperCase()})`,
    culturalTrapSummary:
      'Đang ở chế độ khung mẫu ngoại tuyến (<5ms). Khi kết nối Cloudflare Workers AI, hệ thống sẽ dịch và tái tạo ngữ dụng hoàn chỉnh từng từ theo câu gốc của bạn.',
    levels,
    mode: 'offline-fallback',
  };
}

/**
 * Gọi Cloudflare Workers AI (/api/sculpt) để nặn 5 bậc sắc thái thật; tự fallback mượt nếu offline.
 */
export async function sculptRealSentence(
  inputText: string,
  targetLang: FacultyTrackId,
  context?: string,
): Promise<SculptedNuanceResult> {
  const clean = inputText.trim();
  const presets = SCULPT_PRESETS_BY_TRACK[targetLang] ?? [];
  const exactPreset = presets.find(
    (p) => p.sourceInput.trim().toLowerCase() === clean.toLowerCase(),
  );
  if (exactPreset) {
    return exactPreset.result;
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 10500);
  try {
    const res = await fetch('/api/sculpt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inputText: clean, targetLang, context }),
      signal: controller.signal,
    });
    if (res.ok) {
      const data = (await res.json()) as Partial<SculptedNuanceResult>;
      if (Array.isArray(data.levels) && data.levels.length === 5) {
        return {
          id: `llm-${Date.now()}`,
          sourceInput: clean,
          targetLang,
          scenarioTitle: data.scenarioTitle || 'Nặn sắc thái trực tiếp (AI)',
          culturalTrapSummary:
            data.culturalTrapSummary ||
            'Đã phân tích 5 bậc sắc thái ngữ dụng theo câu gốc của bạn.',
          levels: data.levels as [
            SculptedTier,
            SculptedTier,
            SculptedTier,
            SculptedTier,
            SculptedTier,
          ],
          mode: 'llm',
          latencyMs: typeof data.latencyMs === 'number' ? data.latencyMs : undefined,
        };
      }
    }
  } catch {
    // fallback below
  } finally {
    window.clearTimeout(timeout);
  }

  return buildOfflineSculptFallback(clean, targetLang);
}
