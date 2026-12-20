/**
 * "Nhịp Cầu Văn Hóa Việt–Quốc Tế" — Concise 2-sentence cultural heritage stories
 * localized cleanly across ALL 7 languages (`en, kr, jp, fr, cn, ru, vi`) so there
 * are ZERO leftover Vietnamese strings when playing in another language!
 */
import type { AccessoryId, FolkBaseId } from '@/atelier/engine/figurineDna';
import type { GameLangId } from './lexicon';

export interface CulturalBridgeStory {
  titleVi: string;
  titleEn: string;
  bodyVi: string;
  bodyEn: string;
  badgeTag: string;
  /** Localized title & body in the exact active language (`en|kr|jp|fr|cn|ru|vi`). */
  title: string;
  body: string;
}

interface BridgeText {
  title: string;
  body: string;
}

type LocalizedBridge = {
  badgeTag: string;
  byLang: Record<GameLangId, BridgeText>;
};

const BASE_BRIDGES: Record<FolkBaseId, LocalizedBridge> = {
  carp: {
    badgeTag: 'VN × JP',
    byLang: {
      vi: {
        title: 'Cá Chép Tò He × Cờ Koinobori',
        body: 'Trong nghề nặn Tò He dân gian Việt Nam, cá chép mang lời chúc kiên trì vượt vũ môn hóa rồng. Sang Nhật Bản, cờ cá chép Koinobori cũng tung bay chúc trẻ em lớn khôn mạnh mẽ.',
      },
      en: {
        title: 'Vietnamese Folk Carp × Japanese Koinobori',
        body: 'In Vietnamese folk Tò He craft, a rice-dough carp wishes perseverance to leap the Dragon Gate. Across Japan, Koinobori carp streamers fly with the very same hope for growing courage.',
      },
      jp: {
        title: 'ベトナム伝統の鯉 × 日本の鯉のぼり',
        body: 'ベトナム伝統のトーヘの鯉は登竜門を越える粘り強さの象徴です。日本の鯉のぼりも同じく、子どもたちの健やかな成長を願って空に泳ぎます。',
      },
      kr: {
        title: '베트남 전통 잉어 × 동아시아 등용문 전설',
        body: '베트남 전통 또헤의 잉어는 용문을 뛰어넘는 끈기와 성장을 응원합니다. 동아시아 전역에서 잉어는 행운과 도약의 상징으로 사랑받습니다.',
      },
      fr: {
        title: 'Carpe Tò He × Koinobori',
        body: 'Dans l’art du Tò He traditionnel vietnamien, la carpe en pâte de riz incarne la persévérance. Au Japon, les manches à air Koinobori portent exactement le même vœu de courage.',
      },
      cn: {
        title: '越南面人鲤鱼 × 鲤跃龙门',
        body: '在越南传统面人艺术中，米粉捏成的鲤鱼寓意不畏艰难、鱼跃龙门。在东亚文化中，鲤鱼同样承载着祝福孩童勇敢成长的美好心愿。',
      },
      ru: {
        title: 'Вьетнамский карп То Хе × Коинобори',
        body: 'Во вьетнамском искусстве То Хе карп из рисового теста символизирует упорство и преодоление преград. В Японии флаги-карпы Коинобори несут точно такое же пожелание смелости.',
      },
    },
  },
  lotus: {
    badgeTag: 'VN × CN',
    byLang: {
      vi: {
        title: 'Hoa Sen Việt × Thanh Liên Á Đông',
        body: 'Hoa sen Tò He nặn từ bột gạo nếp trắng tinh như lời chúc bình an và lòng biết ơn. Trong văn hóa Á Đông, hoa sen vươn từ bùn lầy là biểu tượng của sự thanh cao.',
      },
      en: {
        title: 'Vietnamese Lotus × East Asian Purity',
        body: 'Sculpted from pure rice dough, the Tò He lotus carries wishes of peace and gratitude. Across East Asia, the lotus rising cleanly from still water symbolizes harmony.',
      },
      jp: {
        title: 'ベトナムの蓮 × 東アジアの清廉',
        body: '白い米粉から作られる蓮のトーヘは平安と感謝のしるしです。泥の中から清らかに咲く蓮は、アジア各地で調和の象徴とされています。',
      },
      kr: {
        title: '베트남 연꽃 × 동아시아의 맑은 조화',
        body: '하얀 쌀반죽으로 빚은 연꽃 또헤는 평안과 감사의 마음을 담습니다. 진흙 속에서도 맑게 피어나는 연꽃은 동아시아 곳곳에서 순수함의 상징입니다.',
      },
      fr: {
        title: 'Lotus du Vietnam × Pureté d’Asie',
        body: 'Modelé en pâte de riz pure, le lotus Tò He offre des vœux de paix et de gratitude. En Asie, le lotus s’élevant de l’eau calme symbolise l’harmonie.',
      },
      cn: {
        title: '越南莲花 × 东方清莲',
        body: '纯白糯米捏成的莲花面人寄托着平安与感恩之心。在东方文化里，出淤泥而不染的青莲始终象征着清雅与和谐。',
      },
      ru: {
        title: 'Вьетнамский лотос × Гармония Востока',
        body: 'Вылепленный из чистого рисового теста лотос То Хе дарит пожелание мира и благодарности. В культуре Восточной Азии лотос символизирует чистоту и гармонию.',
      },
    },
  },
  dragon: {
    badgeTag: 'VN × GLOBAL',
    byLang: {
      vi: {
        title: 'Rồng Con Dân Gian × Huyền Thoại Đông–Tây',
        body: 'Con rồng Tò He Việt Nam hiền hòa, uốn lượn mềm mại mang mưa thuận gió hòa. Chia sẻ câu chuyện về rồng Đông phương tốt lành luôn làm bạn bè quốc tế thích thú!',
      },
      en: {
        title: 'Folk Baby Dragon × East–West Legends',
        body: 'Vietnam’s folk Tò He dragon is gentle and playful, bringing rain and good harvests. Sharing how friendly Eastern dragons differ from Western myths sparks instant joy!',
      },
      jp: {
        title: '民芸の小さな龍 × 東西の龍伝説',
        body: 'ベトナムのトーヘの龍は穏やかで愛らしく、恵みの雨を運ぶ守り神です。西洋のドラゴンとの違いを語り合うと異文化交流がぐっと弾みます。',
      },
      kr: {
        title: '전통 아기 용 × 동서양 용 이야기',
        body: '베트남 민속 또헤 속 용은 온화하고 친근하게 단비를 내려주는 존재입니다. 서양의 드래곤과 다른 동양의 용 이야기를 나누며 문화가 이어집니다.',
      },
      fr: {
        title: 'Petit Dragon × Légendes d’Orient et d’Occident',
        body: 'Le dragon Tò He du Vietnam est doux et bienveillant, porteur de pluies fertiles. Comparer les dragons d’Orient et d’Occident ouvre toujours de beaux échanges !',
      },
      cn: {
        title: '民间小龙 × 东西方龙传说',
        body: '越南民间面人小龙温和灵动，象征风调雨顺与五谷丰登。与国际朋友聊聊东方祥龙与西方飞龙的不同，总能拉近彼此距离！',
      },
      ru: {
        title: 'Народный дракончик × Легенды Востока и Запада',
        body: 'Вьетнамский дракон То Хе добрый и игривый, он приносит благодатный дождь и урожай. Сравнение восточных и западных легенд о драконах всегда удивляет друзей!',
      },
    },
  },
  cat: {
    badgeTag: 'VN × JP/KR',
    byLang: {
      vi: {
        title: 'Mèo Tò He × Mèo Chiêu Tài Maneki-neko',
        body: 'Trong 12 con giáp Việt Nam, chú mèo nhanh nhẹn đại diện cho sự ấm êm và khéo léo. Bạn bè Nhật Bản và Hàn Quốc cũng gửi lời chúc may mắn qua chú mèo vẫy tay thân thiện.',
      },
      en: {
        title: 'Folk Clay Cat × Maneki-neko',
        body: 'In Vietnam’s zodiac, the nimble cat brings warmth and cleverness to every home. Friends in Japan and Korea share that exact joy through lucky beckoning cat charms.',
      },
      jp: {
        title: 'ベトナムの猫 × 日本の招き猫',
        body: 'ベトナムの干支では、賢い猫が家庭の温かさと器用さの象徴です。日本の招き猫と同じように、見る人に幸運と笑顔を届けます。',
      },
      kr: {
        title: '베트남 띠 고양이 × 행운의 복 고양이',
        body: '베트남 십이지의 고양이는 따뜻한 가정과 재치를 상징합니다. 한국과 일본에서도 행운을 부르는 귀여운 고양이 인형으로 마음을 전합니다.',
      },
      fr: {
        title: 'Chat du Zodiaque × Maneki-neko',
        body: 'Dans le zodiaque vietnamien, le chat agile apporte chaleur et finesse au foyer. Au Japon et en Corée, le chat porte-bonheur partage la même joie accueillante.',
      },
      cn: {
        title: '越南生肖猫 × 招财猫',
        body: '在越南十二生肖中，灵巧的猫咪代表温馨与聪慧。日本与韩国的朋友们也同样喜爱用微笑招手的幸运猫传递祝福。',
      },
      ru: {
        title: 'Кот То Хе × Манэки-нэко',
        body: 'Во вьетнамском зодиаке ловкий кот приносит дому уют и смекалку. Друзья в Японии и Корее также дарят фигурки счастливых котиков на удачу.',
      },
    },
  },
  dragonfly: {
    badgeTag: 'VN × FR/EN',
    byLang: {
      vi: {
        title: 'Chuồn Chuồn Tre × Mùa Hè Đồng Quê',
        body: 'Chuồn chuồn đậu mũi tre là món đồ chơi gắn liền tuổi thơ làng quê Bắc Bộ. Trong nghệ thuật Pháp và châu Âu, đôi cánh chuồn chuồn tượng trưng cho tự do và sáng tạo.',
      },
      en: {
        title: 'Bamboo Dragonfly × Meadow Folklore',
        body: 'Balancing bamboo dragonflies are cherished childhood toys of Northern Vietnamese villages. In French Art Nouveau and European tales, dragonfly wings celebrate freedom.',
      },
      jp: {
        title: '竹とんぼのトンボ × ふるさとの夏',
        body: 'ベトナム北部の村では、竹の上で揺れるトンボが子ども時代の懐かしい遊びです。フランスやヨーロッパでもトンボの羽は自由と創造の象徴です。',
      },
      kr: {
        title: '대나무 잠자리 × 여름 들판 민속',
        body: '베트남 북부 시골의 대나무 잠자리는 어린 시절의 정겨운 장난감입니다. 프랑스와 유럽 예술에서도 잠자리 날개는 자유와 상상력을 상징합니다.',
      },
      fr: {
        title: 'Libellule en Bambou × Art Nouveau',
        body: 'La libellule en équilibre sur bambou berce l’enfance des villages du Nord-Vietnam. Dans l’Art nouveau français, ses ailes célèbrent aussi la liberté et l’imagination.',
      },
      cn: {
        title: '竹蜻蜓 × 乡间夏趣',
        body: '停在竹尖的蜻蜓是越南北方乡村童年的经典玩具。在法国新艺术运动与欧洲故事中，蜻蜓翅膀同样象征着自由与灵感。',
      },
      ru: {
        title: 'Бамбуковая стрекоза × Летний фольклор',
        body: 'Балансирующая стрекоза — любимая деревенская игрушка детства в Северном Вьетнаме. В европейском искусстве крылья стрекозы также олицетворяют свободу.',
      },
    },
  },
  rabbit: {
    badgeTag: 'VN × KR',
    byLang: {
      vi: {
        title: 'Thỏ Ngọc Trung Thu × Dal-tokki Hàn Quốc',
        body: 'Đêm rằm tháng Tám ở Việt Nam, trẻ em rước đèn cùng que Tò He Thỏ Ngọc rực rỡ. Tại Hàn Quốc dịp Chuseok, chú thỏ Dal-tokki trên trăng cũng giã bánh gạo chúc sum vầy.',
      },
      en: {
        title: 'Mid-Autumn Rabbit × Korean Dal-tokki',
        body: 'Under Vietnam’s Mid-Autumn moon, children carry lanterns with colorful Moon Rabbits. During Korea’s Chuseok harvest, Dal-tokki pounds rice cakes on the moon for family reunion.',
      },
      jp: {
        title: '中秋の月のうさぎ × 韓国のタルトッキ',
        body: 'ベトナムの中秋節では、子どもたちが色鮮やかな月のうさぎのトーヘと提灯を掲げます。日本や韓国でも月のうさぎは餅つきと家族団らんの象徴です。',
      },
      kr: {
        title: '베트남 중추절 토끼 × 한국의 달토끼',
        body: '베트남 중추절 보름달 아래 아이들은 알록달록한 달토끼 또헤를 들고 등불을 밝힙니다. 한국의 추석 달토끼처럼 풍요와 가족의 화목을 기원합니다.',
      },
      fr: {
        title: 'Lapin de Lune × Dal-tokki de Corée',
        body: 'À la fête de la Mi-Automne au Vietnam, les enfants portent lanternes et lapins en pâte colorée. En Corée, le lapin lunaire Dal-tokki célèbre lui aussi la réunion familiale.',
      },
      cn: {
        title: '中秋玉兔 × 韩国月兔',
        body: '越南中秋节夜晚，孩子们提着灯笼与色彩缤纷的玉兔面人欢庆团圆。在韩国秋夕与东亚传说中，月宫玉兔同样寄托着阖家幸福。',
      },
      ru: {
        title: 'Лунный кролик × Корейский Даль-токки',
        body: 'В праздник Середины осени во Вьетнаме дети носят фонарики с яркими кроликами То Хе. В Корее лунный кролик Даль-токки так же символизирует семейное тепло.',
      },
    },
  },
  phoenix: {
    badgeTag: 'VN × EAST ASIA',
    byLang: {
      vi: {
        title: 'Phượng Hoàng Tò He × Cánh Chim Cát Tường',
        body: 'Trong tứ linh Việt Nam, chim Phượng Hoàng tượng trưng cho hòa bình, tài đức và mùa hội rực rỡ. Đôi cánh uốn lượn bằng bột nếp gợi nhắc vẻ thanh tao chung của nghệ thuật Á Đông.',
      },
      en: {
        title: 'Folk Phoenix × Wings of Renewal',
        body: 'One of Vietnam’s Four Sacred Creatures, the Phoenix embodies harmony, grace, and bright new beginnings—uniting folk clay artistry with timeless East Asian mythology.',
      },
      jp: {
        title: '民芸の鳳凰 × 吉祥の翼',
        body: 'ベトナムの四霊のひとつ鳳凰は、平和と気品、新たな門出の象徴です。米粉で象られた羽は、日本の鳳凰文様とも響き合う東アジアの美意識を映します。',
      },
      kr: {
        title: '전통 봉황 또헤 × 상서로운 날개',
        body: '베트남 사령수 중 하나인 봉황은 평화와 기품, 새로운 시작을 상징합니다. 쌀점토로 빚은 화려한 날개는 동아시아 전통 문양의 아름다움을 함께 나눕니다.',
      },
      fr: {
        title: 'Phénix Folklorique × Ailes d’Harmonie',
        body: 'L’un des quatre animaux sacrés du Vietnam, le Phénix symbolise la paix, l’élégance et le renouveau—un pont poétique entre l’artisanat populaire et les légendes d’Asie.',
      },
      cn: {
        title: '面人凤凰 × 吉祥羽翼',
        body: '凤凰是越南四灵之一，象征祥和、高洁与崭新希望。用糯米粉捏出的舒展羽翼，传递着东亚共同的吉祥美学。',
      },
      ru: {
        title: 'Птица Феникс × Крылья гармонии',
        body: 'Один из четырёх священных символов Вьетнама, Феникс олицетворяет мир, благородство и обновление, объединяя народную лепку с легендами Восточной Азии.',
      },
    },
  },
  buffalo: {
    badgeTag: 'VN × HARVEST',
    byLang: {
      vi: {
        title: 'Trâu Vàng Đồng Quê × Mùa Gặt No Ấm',
        body: 'Hình ảnh chú trâu gắn bó với lũy tre, cánh đồng lúa nước và câu đồng dao tuổi thơ Việt Nam. Tượng Trâu Vàng bằng bột gạo là lời chúc chăm chỉ, bình an và mùa màng bội thu.',
      },
      en: {
        title: 'Golden Water Buffalo × Rice-Field Heritage',
        body: 'The gentle water buffalo is the beloved companion of Vietnamese rice paddies and childhood folk songs. Sculpted in rice dough, it carries warm wishes for steady strength and abundance.',
      },
      jp: {
        title: '金の水牛 × 稲作のふるさと',
        body: 'ベトナムの田園風景とわらべ歌に欠かせない水牛は、勤勉と豊作の象徴です。米粉で作られた丸い姿が、穏やかな実りと幸運を運びます。',
      },
      kr: {
        title: '황금 물소 × 논밭의 풍요',
        body: '베트남 논밭과 동요 속 정겨운 친구인 물소는 성실함과 풍년을 상징합니다. 쌀점토로 빚은 황금 물소는 평안과 넉넉한 결실을 기원합니다.',
      },
      fr: {
        title: 'Buffle d’Or × Rizières du Vietnam',
        body: 'Compagnon fidèle des rizières et des comptines vietnamiennes, le buffle d’eau incarne la persévérance et l’abondance des récoltes.',
      },
      cn: {
        title: '稻乡金水牛 × 丰收祈愿',
        body: '水牛是越南稻田与童谣中最亲切的伙伴，象征勤劳踏实与五谷丰登。米塑金牛寄托着质朴而温暖的丰收祝福。',
      },
      ru: {
        title: 'Золотой буйвол × Рисовые поля Вьетнама',
        body: 'Добрый водяной буйвол — верный спутник вьетнамских рисовых полей и детских песен. Фигурка из рисовой пасты желает упорства и щедрого урожая.',
      },
    },
  },
  teu: {
    badgeTag: 'VN × PUPPETRY',
    byLang: {
      vi: {
        title: 'Chú Tễu Rối Nước × Tiếng Cười Hội Làng',
        body: 'Chú Tễu má tròn, nụ cười hóm hỉnh là nhân vật dẫn chuyện nổi tiếng của nghệ thuật Múa Rối Nước Việt Nam. Đưa Chú Tễu lên que Tò He mang trọn niềm vui hội làng đến bạn bè năm châu.',
      },
      en: {
        title: 'Chú Tễu × Vietnamese Water-Puppet Joy',
        body: 'With rosy cheeks and a playful grin, Chú Tễu is the iconic master of ceremonies in Vietnam’s thousand-year-old Water Puppetry—bringing village laughter to friends worldwide.',
      },
      jp: {
        title: '道化師テウ × 水上人形劇の笑顔',
        body: '丸い頬と明るい笑顔のテウは、ベトナム伝統の水上人形劇の案内役です。トーヘになったテウが、村祭りの陽気な笑い声を世界へ届けます。',
      },
      kr: {
        title: '광대 떼우 × 베트남 수상인형극의 웃음',
        body: '동그란 볼과 유쾌한 미소의 떼우는 천 년 역사의 베트남 수상인형극을 이끄는 인기 캐릭터입니다. 마을 축제의 유쾌한 에너지를 전합니다.',
      },
      fr: {
        title: 'Chú Tễu × Marionnettes sur l’Eau',
        body: 'Avec ses joues rondes et son sourire malicieux, Chú Tễu est le célèbre conteur du théâtre de marionnettes sur l’eau vietnamien, partageant la gaieté des fêtes de village.',
      },
      cn: {
        title: '水上木偶阿丑 × 乡村欢笑',
        body: '圆脸爱笑的阿丑（Chú Tễu）是越南千年水上木偶戏最具代表性的主持人，把热闹风趣的乡村节庆气氛带给世界各地的朋友。',
      },
      ru: {
        title: 'Весёлый Тэу × Театр кукол на воде',
        body: 'Круглощёкий и остроумный Тэу — знаменитый ведущий вьетнамского театра кукол на воде, дарящий радость деревенского праздника гостям со всего мира.',
      },
    },
  },
  monkey: {
    badgeTag: 'VN × FOLK HERO',
    byLang: {
      vi: {
        title: 'Tôn Ngộ Không Tò He × Tuổi Thơ Rực Rỡ',
        body: 'Tôn Ngộ Không cầm gậy như ý là một trong những mẫu Tò He được trẻ em Việt Nam yêu thích nhất suốt nhiều thế hệ — biểu tượng của trí thông minh, lòng dũng cảm và óc phiêu lưu.',
      },
      en: {
        title: 'Monkey King × Beloved Clay Stall Hero',
        body: 'Wielding his tiny rice-dough staff, the Monkey King has been a favorite figurine at Vietnamese Tò He stalls for generations—celebrating wit, courage, and playful adventure.',
      },
      jp: {
        title: '孫悟空トーヘ × 冒険と勇気のヒーロー',
        body: '小さな如意棒を持つ孫悟空は、ベトナムのトーヘ屋台で何世代もの子どもたちに愛されてきた人気者。知恵と勇気、冒険心の象徴です。',
      },
      kr: {
        title: '손오공 또헤 × 용기와 모험의 영웅',
        body: '작은 여의봉을 든 손오공은 베트남 또헤 가판대에서 여러 세대 아이들에게 사랑받아 온 인기 영웅으로, 지혜와 용기, 모험심을 상징합니다.',
      },
      fr: {
        title: 'Roi Singe × Héros des Fêtes Populaires',
        body: 'Muni de son petit bâton en pâte de riz, le Roi Singe fascine depuis des générations les enfants devant les étals de Tò He, incarnant l’esprit vif et le courage.',
      },
      cn: {
        title: '面人孙悟空 × 机智与勇气',
        body: '手持金箍棒的孙悟空是越南面人摊上几代孩子最喜爱的经典形象之一，寄托着机智勇敢与奇思妙想的童心。',
      },
      ru: {
        title: 'Царь Обезьян × Любимый герой детворы',
        body: 'Герой с волшебным посохом из рисовой пасты поколениями остаётся любимой фигуркой на ярмарках То Хе, символизируя смекалку, храбрость и приключения.',
      },
    },
  },
};

const ACC_BRIDGES: Partial<Record<AccessoryId, LocalizedBridge>> = {
  hanbok: {
    badgeTag: 'VN × KR',
    byLang: {
      vi: {
        title: 'Bột Nếp Thảo Mộc × Mũ Lễ Hội Jokduri',
        body: 'Chiếc mũ Jokduri đính ngọc đặt trên tượng Tò He gợi nhớ nét trang trọng của Hanbok ngày lễ. Sự kết hợp tạo nên món quà giao lưu Việt – Hàn đầy duyên dáng.',
      },
      en: {
        title: 'Botanical Rice Dough × Korean Jokduri',
        body: 'A miniature jeweled Jokduri crown perched on rice-dough clay evokes Korean festive Hanbok grace—creating a charming Vietnam–Korea friendship keepsake.',
      },
      kr: {
        title: '쌀점토 공예 × 한국 전통 족두리',
        body: '쌀점토 인형 위에 얹은 작은 족두리는 한국 명절 한복의 우아한 멋을 담아냅니다. 베트남과 한국의 공예가 만나 특별한 우정의 선물이 됩니다.',
      },
      jp: {
        title: '米粉の伝統工芸 × 韓国のチョクトゥリ',
        body: '米粉細工にのせた小さなチョクトゥリ冠は、韓国の晴れの日の韓服の気品を映します。ベトナムと韓国の工芸が響き合う素敵な贈り物です。',
      },
      fr: {
        title: 'Pâte de Riz × Couronne Jokduri',
        body: 'Une couronne Jokduri miniature posée sur la pâte de riz évoque l’élégance du Hanbok coréen—un souvenir d’amitié entre le Vietnam et la Corée.',
      },
      cn: {
        title: '米粉手工艺 × 韩国传统簇头里',
        body: '戴在米粉面人头上的小巧簇头里花冠，展现韩国传统韩服的端庄之美，化作一份别致的中越韩友好纪念。',
      },
      ru: {
        title: 'Рисовое тесто × Корейский чокту́ри',
        body: 'Миниатюрный праздничный венец чоктури на фигурке То Хе передаёт изящество корейского ханбока и объединяет традиции двух культур.',
      },
    },
  },
  beret: {
    badgeTag: 'VN × FR',
    byLang: {
      vi: {
        title: 'Nghề Nặn Tò He × Mũ Nồi Nghệ Sĩ Paris',
        body: 'Nghệ nhân nặn Tò He bằng tay không khác gì họa sĩ tự do đội mũ nồi Béret trên phố cổ Paris. Hai nét đẹp thủ công gặp nhau ở niềm vui sáng tạo không biên giới.',
      },
      en: {
        title: 'Artisan Rice-Dough Craft × Parisian Artist Beret',
        body: 'A Tò He artisan shaping rice dough by hand shares the free spirit of a Parisian beret painter—two craft traditions united by borderless creativity.',
      },
      fr: {
        title: 'Artisanat en Pâte de Riz × Béret de Paris',
        body: 'L’artisan Tò He qui façonne la pâte à la main partage l’esprit libre du peintre parisien au béret : deux traditions unies par la joie de créer.',
      },
      jp: {
        title: 'トーヘの職人 × パリのベレー帽',
        body: '素手で粘土を形づくるトーヘ職人と、パリのベレー帽をかぶる画家は同じ創造の喜びを分かち合います。国境を越えた手仕事の出会いです。',
      },
      kr: {
        title: '쌀점토 공예 장인 × 파리 예술가 베레모',
        body: '손끝으로 점토를 빚는 또헤 장인과 베레모를 쓴 파리의 화가는 국경 없는 창작의 즐거움을 함께 나눕니다.',
      },
      cn: {
        title: '越南面人手艺 × 巴黎画家贝雷帽',
        body: '用双手捏塑面人的越南匠人，正如戴着贝雷帽在巴黎街头作画的艺术家，两份手工之美在创意中相遇。',
      },
      ru: {
        title: 'Мастера То Хе × Парижский берет',
        body: 'Мастер То Хе, лепящий фигурки вручную, близок по духу свободному парижскому художнику в берете — творчество не знает границ.',
      },
    },
  },
  ushanka: {
    badgeTag: 'VN × RU',
    byLang: {
      vi: {
        title: 'Bột Thảo Mộc Ấm × Mũ Lông Ushanka Nga',
        body: 'Chiếc mũ lông Ushanka che tai ấm áp giữa mùa đông Nga nay hóa thành phụ kiện đất sét nhỏ xinh—lời chào từ nắng ấm làng quê Việt gửi tới xứ sở bạch dương.',
      },
      en: {
        title: 'Warm Folk Clay × Russian Ushanka',
        body: 'Russia’s cozy earflap Ushanka becomes a tiny sculpted clay charm atop a Vietnamese Tò He, sending warm village sunshine to friends from the land of birch forests.',
      },
      ru: {
        title: 'Тёплое рисовое тесто × Русская ушанка',
        body: 'Уютная русская шапка-ушанка превратилась в миниатюрное украшение из рисового теста — тёплый привет от солнечного Вьетнама друзьям из России.',
      },
      jp: {
        title: 'ぬくもりの米粉粘土 × ロシアのウシャンカ',
        body: 'ロシアの冬を温める耳あて帽子ウシャンカが小さな粘土飾りに。ベトナムの村から白樺の国へ贈る心あたたまる挨拶です。',
      },
      kr: {
        title: '따뜻한 쌀점토 × 러시아 털모자 우샨카',
        body: '러시아의 겨울을 감싸는 털모자 우샨카가 앙증맞은 점토 장식이 되어 베트남 마을의 따스한 인사를 전합니다.',
      },
      cn: {
        title: '温暖面人 × 俄罗斯护耳毛帽',
        body: '温暖俄罗斯冬天的护耳毛帽化作小巧米粉配饰，将越南乡村的明媚阳光化作亲切问候送给远方朋友。',
      },
      fr: {
        title: 'Pâte de Riz × Ouchanka Russe',
        body: 'La chaleureuse chapka russe devient un charmant chapeau modelé sur pâte de riz, envoyant le soleil du village vietnamien vers les forêts de bouleaux.',
      },
    },
  },
  sensu: {
    badgeTag: 'VN × JP',
    byLang: {
      vi: {
        title: 'Lược Tre Tò He × Quạt Giấy Sensu Nhật',
        body: 'Cả que Tò He thủ công lẫn chiếc quạt xếp Sensu Nhật Bản đều dùng thân tre mộc mạc làm khung nâng đỡ nghệ thuật—một làn gió văn hóa nối liền hai đất nước Á Đông.',
      },
      en: {
        title: 'Vietnamese Folk Bamboo × Japanese Sensu Fan',
        body: 'Both Vietnamese folk Tò He sticks and Japanese Sensu folding fans rely on humble bamboo to carry delicate artistry—a gentle cultural breeze linking two East Asian traditions.',
      },
      jp: {
        title: 'ベトナム伝統の竹細工 × 日本の扇子',
        body: 'ベトナム伝統のトーヘの竹串も日本の扇子も、しなやかな竹が繊細な美を支えています。二つの東アジアの工芸を結ぶ爽やかな文化の風です。',
      },
      kr: {
        title: '베트남 전통 대나무 × 일본 전통 부채 센스',
        body: '베트남 전통 또헤의 대나무 꼬치와 일본의 접이식 부채 센스는 모두 소박한 대나무로 섬세한 예술을 지탱합니다.',
      },
      fr: {
        title: 'Bambou du Tò He × Éventail Sensu',
        body: 'Les baguettes de Tò He comme les éventails Sensu japonais s’appuient sur l’humble bambou pour porter un art délicat entre deux cultures d’Asie.',
      },
      cn: {
        title: '传统面人竹签 × 日本折扇',
        body: '无论是越南传统面人的细竹签，还是日本折扇的竹骨，都以朴实翠竹托起精巧匠心，串起东亚工艺之美。',
      },
      ru: {
        title: 'Бамбук То Хе × Японский веер Сэнсу',
        body: 'И палочки То Хе, и японские складные веера Сэнсу держатся на тонком бамбуке, объединяя два изящных ремесла Восточной Азии.',
      },
    },
  },
  lantern: {
    badgeTag: 'VN × CN',
    byLang: {
      vi: {
        title: 'Đèn Lồng Hội Quê × Sắc Đỏ Cát Tường',
        body: 'Màu đỏ quả gấc trên bột nếp hòa cùng ánh đèn lồng đỏ vàng thắp sáng không khí hội làng. Ở cả Việt Nam và Trung Hoa, chiếc đèn lồng nhỏ gửi gắm lời chúc đoàn viên.',
      },
      en: {
        title: 'Village Lantern × Festive Crimson Glow',
        body: 'Natural Gấc-fruit crimson pairs with a miniature red-and-gold lantern glowing with village festival warmth—carrying wishes of reunion and good fortune across Vietnam and China.',
      },
      cn: {
        title: '乡村花灯 × 吉祥中国红',
        body: '木鳖果天然红与红金小灯笼交相辉映，点亮热闹温馨的乡间庙会。在越南与中国，小灯笼都承载着团圆与吉祥的祝福。',
      },
      jp: {
        title: '村祭りの提灯 × 吉祥の紅',
        body: '天然のガック果実の赤と小さな赤金の提灯が村祭りの温もりを灯します。ベトナムでも中国でも提灯は団らんと幸運の願いを運びます。',
      },
      kr: {
        title: '마을 축제의 등불 × 길상의 붉은 빛',
        body: '천연 걱 열매의 붉은빛과 작은 홍등이 어우러져 따뜻한 마을 축제를 밝힙니다. 베트남과 중국 모두에서 등불은 화합과 행운을 기원합니다.',
      },
      fr: {
        title: 'Lanterne du Village × Rouge Festif',
        body: 'Le vermillon du fruit gấc s’unit à une lanterne rouge et or pleine de chaleur festive, portant des vœux de réunion et de bonheur au Vietnam comme en Chine.',
      },
      ru: {
        title: 'Деревенский фонарик × Праздничный алый свет',
        body: 'Натуральный алый цвет плода гак и красно-золотой фонарик зажигают тепло праздника, неся пожелания благополучия во Вьетнаме и Китае.',
      },
    },
  },
};

export function getCulturalBridge(
  baseId: FolkBaseId,
  accId: AccessoryId,
  lang: GameLangId,
  uiLang: GameLangId = lang,
): CulturalBridgeStory {
  const useAcc =
    accId !== 'none' &&
    accId !== 'nonla' &&
    ACC_BRIDGES[accId] &&
    ((accId === 'hanbok' && lang === 'kr') ||
      (accId === 'beret' && lang === 'fr') ||
      (accId === 'ushanka' && lang === 'ru') ||
      (accId === 'sensu' && lang === 'jp') ||
      (accId === 'lantern' && lang === 'cn'));

  const picked = useAcc ? ACC_BRIDGES[accId]! : BASE_BRIDGES[baseId];
  const loc = picked.byLang[uiLang] ?? picked.byLang.en;

  return {
    badgeTag: picked.badgeTag,
    titleVi: picked.byLang.vi.title,
    titleEn: picked.byLang.en.title,
    bodyVi: picked.byLang.vi.body,
    bodyEn: picked.byLang.en.body,
    title: loc.title,
    body: loc.body,
  };
}
