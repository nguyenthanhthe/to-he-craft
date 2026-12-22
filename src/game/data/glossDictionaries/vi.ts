import type { GlossDictionary } from './types';

const viGlossDictionary: GlossDictionary = {
  lang: 'vi',
  entries: {
    greet_order: 'Xin chào! Nặn giúp mình một que Tò He thật xinh nhé!',
    cheer: 'Tuyệt vời quá! Cảm ơn bạn nhiều lắm!',
    greet_blunt: 'Cầm lấy đi! (nói trống không, hơi gắt)',
    greet_friendly: 'Của bạn đây! Chúc bạn thật nhiều may mắn nhé!',
    greet_respectful: 'Cháu kính biếu que Tò He thủ công với lòng trân trọng ạ.',
    dye_rice: 'Trắng · bột gạo nếp dẻo nguyên bản',
    dye_gac: 'Đỏ son · màu tự nhiên từ ruột quả gấc chín',
    dye_hoe: 'Vàng rực · màu nấu từ nụ hoa hòe dân gian',
    dye_cham: 'Xanh chàm · nước giã từ lá chàm tươi',
    dye_nhonoi: 'Đen mực · lá nhọ nồi và nhọ chảo truyền thống',
    mix_orange: 'Cam hoàng hôn · đỏ quả gấc + vàng hoa hòe',
    mix_pink: 'Hồng cánh sen · đỏ quả gấc + trắng bột gạo',
    mix_bamboo: 'Xanh đọt tre · xanh lá chàm + vàng hoa hòe',
    mix_purple: 'Tím Huế · đỏ quả gấc + xanh lá chàm',
    mix_jade: 'Xanh ngọc bích · xanh lá chàm + trắng bột gạo',
    base_carp: 'Cá chép may mắn · biểu tượng vượt vũ môn',
    base_lotus: 'Hoa sen · quốc hoa thanh cao của Việt Nam',
    base_dragon: 'Rồng con · linh vật mang mưa thuận gió hòa',
    base_cat: 'Mèo Thần Tài · linh vật gọi lộc cát tường',
    base_dragonfly: 'Chuồn chuồn tre · món đồ chơi dân gian tuổi thơ',
    base_rabbit: 'Thỏ Ngọc · nhân vật cổ tích đêm Trung Thu',
    base_phoenix: 'Phượng Hoàng · biểu tượng cao quý và tái sinh',
    base_buffalo: 'Trâu Vàng · bạn hiền mùa gặt no ấm',
    base_teu: 'Chú Tễu · nhân vật hóm hỉnh của rối nước Việt',
    base_monkey: 'Tôn Ngộ Không · nhân vật thông minh dũng cảm',
    acc_nonla: 'Nón Lá · chiếc nón chóp lá cọ truyền thống Việt Nam',
    acc_sensu: 'Quạt xếp · quạt giấy Sensu thanh tao của Nhật',
    acc_beret: 'Mũ nồi Pháp · chiếc mũ nghệ sĩ cổ điển',
    acc_hanbok: 'Mũ hoa Hanbok · vương miện Jokduri truyền thống Hàn Quốc',
    acc_lantern: 'Đèn lồng đỏ · ánh đèn ấm áp đêm hội làng',
    acc_ushanka: 'Mũ lông Nga · chiếc mũ Ushanka giữ ấm mùa đông',
  },
  handoverNotes: {
    en: {
      blunt: 'Trong tiếng Anh, nói quá ngắn gọn nghe hơi cộc lốc — hãy thêm lời chúc ấm áp nhé.',
      friendly: 'Giọng điệu vui vẻ, tự nhiên — rất hợp với bạn bè đồng trang lứa.',
      respectful: 'Cách nói trang trọng ("Please accept…") thể hiện sự kính trọng với thầy cô, người lớn.',
    },
    kr: {
      blunt: 'Nói trống không (반말 · banmal) với khách mới gặp bị xem là thiếu lịch sự ở Hàn Quốc.',
      friendly: 'Đuôi lịch sự thân mật 해요체 (-요) vừa ấm áp vừa đúng mực với bạn mới.',
      respectful: 'Kính ngữ trang trọng 합니다체 (hamnidache) bày tỏ lòng tôn kính sâu sắc với bậc trưởng bối.',
    },
    jp: {
      blunt: 'Câu "Hora, kore" quá suồng sã trong tiếng Nhật — khách hàng luôn mong lời trao chu đáo.',
      friendly: 'Lời chào vui tươi "Hai, douzo!" rất tự nhiên khi tặng bạn cùng lứa.',
      respectful: 'Kính ngữ Keigo (敬語) khiêm nhường thể hiện tinh thần hiếu khách và tôn trọng người lớn tuổi.',
    },
    fr: {
      blunt: 'Hơi cộc lốc — văn hóa Pháp luôn kèm một câu chúc duyên dáng khi trao quà.',
      friendly: 'Xưng hô "tu" tạo cảm giác gần gũi, thân tình với bạn cùng tuổi.',
      respectful: 'Xưng hô "vous" trang trọng, tinh tế chuẩn mực khi kính biếu người lớn tuổi.',
    },
    cn: {
      blunt: '"Ná qù ba!" nghe lạnh nhạt — lời chúc ấm áp giúp giữ thể diện (Mianzi · 面子) cho khách.',
      friendly: 'Câu "Gěi nǐ la!" vui vẻ, thân mật rất hợp với bạn bè đồng trang lứa.',
      respectful: 'Dùng "nín" và "请您笑纳" (kính mời đón nhận) là lễ nghi chuẩn mực với trưởng bối Trung Hoa.',
    },
    ru: {
      blunt: '"Na, zabiray!" nghe hơi gắt — người Nga rất quý một lời chúc chân thành khi nhận quà.',
      friendly: 'Xưng "ты" ấm áp, tự nhiên đậm chất tình bạn Nga giữa những người cùng lứa.',
      respectful: 'Xưng "Вы" lịch thiệp thể hiện sự tôn trọng sâu sắc dành cho thầy cô và người lớn tuổi.',
    },
    vi: {
      blunt: 'Nói trống không thiếu từ đệm nghe cộc lốc trong tiếng Việt — hãy thêm "nhé" hoặc "ạ".',
      friendly: 'Từ đệm "nhé" cùng cách gọi "bạn" nghe ngọt ngào, thân thiện với bạn cùng tuổi.',
      respectful: 'Xưng "cháu" và kết câu bằng chữ "ạ" ("cháu ... ạ") là nét lễ phép đặc trưng khi biếu người lớn.',
    },
  },
};

export default viGlossDictionary;
