import type { GlossDictionary } from './types';

const krGlossDictionary: GlossDictionary = {
  lang: 'kr',
  entries: {
    greet_order: '안녕하세요! 예쁜 또헤 만들어 주세요!',
    cheer: '와, 정말 멋져요! 감사합니다!',
    greet_blunt: '자, 가져가! (너무 무뚝뚝한 말투)',
    greet_friendly: '여기 있어요! 행운의 또헤 예쁘게 간직해요!',
    greet_respectful: '정성껏 빚은 또헤입니다. 감사히 받아 주세요.',
    dye_rice: '하얀색 · 찹쌀 반죽 본연의 색',
    dye_gac: '다홍빛 빨강 · 잘 익은 걱(Gấc) 열매 천연 염료',
    dye_hoe: '황금 노랑 · 회화나무 꽃봉오리(Hoa Hòe) 염료',
    dye_cham: '청록 초록 · 쪽잎(Lá Chàm)을 찧어 낸 천연색',
    dye_nhonoi: '먹빛 검정 · 한련초(Nhọ Nồi)와 숯 먹물',
    mix_orange: '노을 주황 · 걱 빨강 + 회화나무 노랑',
    mix_pink: '연꽃 분홍 · 걱 빨강 + 쌀 반죽 하양',
    mix_bamboo: '새순 연두 · 쪽잎 초록 + 회화나무 노랑',
    mix_purple: '후에 궁정 보라 · 걱 빨강 + 쪽잎 초록',
    mix_jade: '옥빛 민트 · 쪽잎 초록 + 쌀 반죽 하양',
    base_carp: '행운의 잉어 · 용기와 도약의 상징',
    base_lotus: '연꽃 · 맑고 고요한 베트남의 국화',
    base_dragon: '아기 용 · 풍년과 복을 부르는 수호신',
    base_cat: '복 고양이 · 복과 재물을 부르는 마스코트',
    base_dragonfly: '대나무 잠자리 · 정겨운 민속 놀이감',
    base_rabbit: '달 토끼 · 추석 전설 속 옥토끼',
    base_phoenix: '민속 봉황 · 우아함과 길조의 새',
    base_buffalo: '황금 물소 · 풍요로운 농촌의 벗',
    base_teu: '광대 떼우(Chú Tễu) · 수상인형극의 익살꾼',
    base_monkey: '손오공 · 지혜롭고 재치 있는 영웅',
    acc_nonla: '논라(Nón Lá) · 베트남 전통 야자잎 원뿔 모자',
    acc_sensu: '접이식 부채 · 우아한 일본 센스(扇子)',
    acc_beret: '프랑스 베레모 · 예술가의 감성 모자',
    acc_hanbok: '족두리 · 한국 전통 혼례·축제 머리장식',
    acc_lantern: '빨간 등불 · 야시장을 밝히는 축제 등',
    acc_ushanka: '우샨카 털모자 · 포근한 러시아 겨울 모자',
  },
  handoverNotes: {
    en: {
      blunt: '영어권 축제에서도 너무 짧은 말투는 무뚝뚝하게 들려요. 따뜻한 축복을 더해 보세요.',
      friendly: '밝고 다정한 표현으로 또래 친구에게 자연스럽게 어울립니다.',
      respectful: '"Please accept…"처럼 정중한 표현은 어르신이나 스승님께 품격을 전해요.',
    },
    kr: {
      blunt: '처음 만난 손님에게 반말(반말체)을 쓰면 한국 예절상 매우 무례하게 느껴져요.',
      friendly: '부드러운 해요체(-요)는 또래 친구에게 친근하면서도 예의를 지켜줍니다.',
      respectful: '격식 있는 합니다체 경어는 어르신과 스승님께 깊은 존경을 표현합니다.',
    },
    jp: {
      blunt: '일본어 "ほら、これ"는 너무 무뚝뚝해요. 손님에게는 정성 어린 인사가 필요해요.',
      friendly: '밝은 "はい、どうぞ！"는 같은 나이대 친구에게 딱 맞는 친근한 말투예요.',
      respectful: '일본어 경어(敬語, Keigo)의 겸양 표현으로 어르신께 깊은 예의를 표합니다.',
    },
    fr: {
      blunt: '프랑스에서는 선물을 건넬 때 지나치게 짧은 말보다 우아한 한마디가 중요해요.',
      friendly: '친근한 "tu" 표현은 또래 친구와 가까워지는 따뜻한 프랑스식 인사예요.',
      respectful: '정중한 존칭 "vous"는 어르신께 격조 있는 예의를 갖추는 프랑스 문화입니다.',
    },
    cn: {
      blunt: '"拿去吧！"는 너무 퉁명스러워요. 따뜻한 말로 상대의 체면(面子·Mianzi)을 살려주세요.',
      friendly: '경쾌한 "给你啦！"는 또래 친구에게 자연스럽고 반가운 표현이에요.',
      respectful: '존칭 "您"과 "请您笑纳"는 어르신께 정중히 선물을 올리는 전통 예법입니다.',
    },
    ru: {
      blunt: '"На, забирай!"는 거칠게 들려요. 러시아에서도 따뜻한 덕담을 곁들이는 게 좋아요.',
      friendly: '친근한 "ты" 표현은 또래 친구 사이의 소탈한 우정을 보여줘요.',
      respectful: '격식 있는 존칭 "Вы"는 어르신과 선생님께 깊은 존중을 전합니다.',
    },
    vi: {
      blunt: '베트남어에서 공손한 어미를 빼고 말하면 무례해요. "nhé"나 "ạ"를 붙여 보세요.',
      friendly: '부드러운 어미 "nhé"와 "bạn"은 또래 친구에게 다정하게 쓰이는 표현이에요.',
      respectful: '어르신께 "cháu ... ạ"로 말씀드리면 베트남 특유의 깊은 공경심이 전해집니다.',
    },
  },
};

export default krGlossDictionary;
