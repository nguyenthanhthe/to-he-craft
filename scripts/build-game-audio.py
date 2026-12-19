#!/usr/bin/env python3
"""
Studio Audio Pipeline for Tò He: Làng Nghề Xuân La (v3).

1. Generates studio-rendered Vietnamese folk music (Karplus-Strong physical-modeled
   Đàn Tranh zither + soft breathy pentatonic Sáo Trúc bamboo flute + warm room reverb)
   and realistic tactile clay/bamboo/whistle foley SFX into `public/audio/sfx/`.
2. Pre-bakes real native Neural TTS MP3 voice clips across ALL 7 languages
   (EN, KR, JP, FR, CN, RU, VI) using Microsoft Edge Neural TTS (`edge_tts`) + `ffmpeg`
   for every pigment, blended dye, folk figurine, accessory, and short guest greeting,
   stored in `public/audio/voice/{lang}/{key}.mp3` plus `public/audio/manifest.json`.
"""

import asyncio
import json
import math
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

import edge_tts
import numpy as np
from scipy.signal import butter, filtfilt, lfilter

ROOT = Path(__file__).resolve().parent.parent
AUDIO_DIR = ROOT / "public" / "audio"
SFX_DIR = AUDIO_DIR / "sfx"
VOICE_DIR = AUDIO_DIR / "voice"

SR = 44100

VOICES = {
    "en": "en-US-AriaNeural",
    "kr": "ko-KR-SunHiNeural",
    "jp": "ja-JP-NanamiNeural",
    "fr": "fr-FR-DeniseNeural",
    "cn": "zh-CN-XiaoxiaoNeural",
    "ru": "ru-RU-SvetlanaNeural",
    "vi": "vi-VN-HoaiMyNeural",
}

# Exact phrase map matching src/game/data/lexicon.ts
VOICE_SCRIPT = {
    "en": {
        "dye_rice": "White rice dough",
        "dye_gac": "Crimson red",
        "dye_hoe": "Golden yellow",
        "dye_cham": "Bamboo green",
        "dye_nhonoi": "Charcoal ink",
        "mix_orange": "Sunset orange",
        "mix_pink": "Lotus pink",
        "mix_bamboo": "Spring green",
        "mix_purple": "Royal purple",
        "mix_jade": "Jade mist",
        "base_carp": "Lucky carp",
        "base_lotus": "Lotus flower",
        "base_dragon": "Baby dragon",
        "base_cat": "Lucky cat",
        "base_dragonfly": "Bamboo dragonfly",
        "base_rabbit": "Moon rabbit",
        "acc_nonla": "Conical hat",
        "acc_sensu": "Folding fan",
        "acc_beret": "French beret",
        "acc_hanbok": "Hanbok crown",
        "acc_lantern": "Red lantern",
        "acc_ushanka": "Warm fur hat",
        "greet_order": "Hello! Can you sculpt a Tò He for me?",
        "greet_blunt": "Take it. Next!",
        "greet_friendly": "Here you go! Enjoy your lucky Tò He!",
        "greet_respectful": "Please accept this handmade Tò He with my warm respects.",
        "cheer": "Amazing! Thank you so much!",
    },
    "kr": {
        "dye_rice": "하얀 쌀가루",
        "dye_gac": "빨간색",
        "dye_hoe": "노란색",
        "dye_cham": "초록색",
        "dye_nhonoi": "검은색",
        "mix_orange": "주황색",
        "mix_pink": "분홍색",
        "mix_bamboo": "연두색",
        "mix_purple": "보라색",
        "mix_jade": "민트색",
        "base_carp": "잉어",
        "base_lotus": "연꽃",
        "base_dragon": "아기 용",
        "base_cat": "복 고양이",
        "base_dragonfly": "잠자리",
        "base_rabbit": "달 토끼",
        "acc_nonla": "논라 모자",
        "acc_sensu": "부채",
        "acc_beret": "베레모",
        "acc_hanbok": "족두리",
        "acc_lantern": "등불",
        "acc_ushanka": "털모자",
        "greet_order": "안녕하세요! 예쁜 또헤 만들어 주세요!",
        "greet_blunt": "자, 가져가!",
        "greet_friendly": "여기 있어요! 예쁘게 간직해요!",
        "greet_respectful": "정성껏 빚은 또헤입니다. 감사히 받아 주세요.",
        "cheer": "와, 정말 예뻐요! 감사합니다!",
    },
    "jp": {
        "dye_rice": "しろい こめこ",
        "dye_gac": "あか",
        "dye_hoe": "きいろ",
        "dye_cham": "みどり",
        "dye_nhonoi": "くろ",
        "mix_orange": "オレンジ",
        "mix_pink": "ももいろ",
        "mix_bamboo": "わかばいろ",
        "mix_purple": "むらさき",
        "mix_jade": "ひすいいろ",
        "base_carp": "こい",
        "base_lotus": "はすのはな",
        "base_dragon": "こどもの りゅう",
        "base_cat": "まねきねこ",
        "base_dragonfly": "とんぼ",
        "base_rabbit": "つきの うさぎ",
        "acc_nonla": "ノンラー",
        "acc_sensu": "せんす",
        "acc_beret": "ベレーぼう",
        "acc_hanbok": "かんむり",
        "acc_lantern": "ちょうちん",
        "acc_ushanka": "ふゆの ぼうし",
        "greet_order": "こんにちは！かわいいトーヘを作ってください！",
        "greet_blunt": "ほら、これ。",
        "greet_friendly": "はい、どうぞ！喜んでくれたら嬉しいな！",
        "greet_respectful": "心を込めてお作りしました。どうぞお納めください。",
        "cheer": "わあ、すてき！ありがとうございます！",
    },
    "fr": {
        "dye_rice": "Blanc de riz",
        "dye_gac": "Rouge vermillon",
        "dye_hoe": "Jaune doré",
        "dye_cham": "Vert bambou",
        "dye_nhonoi": "Noir encre",
        "mix_orange": "Orange coucher de soleil",
        "mix_pink": "Rose lotus",
        "mix_bamboo": "Vert tendre",
        "mix_purple": "Violet royal",
        "mix_jade": "Vert jade",
        "base_carp": "Carpe porte-bonheur",
        "base_lotus": "Fleur de lotus",
        "base_dragon": "Petit dragon",
        "base_cat": "Chat porte-bonheur",
        "base_dragonfly": "Libellule en bambou",
        "base_rabbit": "Lapin de lune",
        "acc_nonla": "Chapeau conique",
        "acc_sensu": "Éventail",
        "acc_beret": "Béret français",
        "acc_hanbok": "Couronne hanbok",
        "acc_lantern": "Lanterne rouge",
        "acc_ushanka": "Chapka chaude",
        "greet_order": "Bonjour ! Pouvez-vous sculpter un Tò He pour moi ?",
        "greet_blunt": "Tiens, prends ça !",
        "greet_friendly": "Tiens, voilà ton Tò He porte-bonheur !",
        "greet_respectful": "Je vous offre ce Tò He façonné à la main avec tout mon respect.",
        "cheer": "Magnifique ! Merci beaucoup !",
    },
    "cn": {
        "dye_rice": "白米粉",
        "dye_gac": "朱红色",
        "dye_hoe": "金黄色",
        "dye_cham": "翠绿色",
        "dye_nhonoi": "墨黑色",
        "mix_orange": "日落橙",
        "mix_pink": "荷花粉",
        "mix_bamboo": "嫩竹绿",
        "mix_purple": "宫廷紫",
        "mix_jade": "翡翠青",
        "base_carp": "吉祥鲤鱼",
        "base_lotus": "莲花",
        "base_dragon": "小青龙",
        "base_cat": "招财猫",
        "base_dragonfly": "竹蜻蜓",
        "base_rabbit": "玉兔",
        "acc_nonla": "越南斗笠",
        "acc_sensu": "折扇",
        "acc_beret": "贝雷帽",
        "acc_hanbok": "韩服花冠",
        "acc_lantern": "红灯笼",
        "acc_ushanka": "毛绒帽",
        "greet_order": "你好！能帮我捏一个越南面人吗？",
        "greet_blunt": "拿去吧！",
        "greet_friendly": "给你啦！希望你喜欢这只小面人！",
        "greet_respectful": "这是我亲手捏制的面人，请您笑纳。",
        "cheer": "太可爱了！非常感谢！",
    },
    "ru": {
        "dye_rice": "Белое тесто",
        "dye_gac": "Алый красный",
        "dye_hoe": "Золотой жёлтый",
        "dye_cham": "Бамбуковый зелёный",
        "dye_nhonoi": "Угольный чёрный",
        "mix_orange": "Оранжевый закат",
        "mix_pink": "Розовый лотос",
        "mix_bamboo": "Весенний зелёный",
        "mix_purple": "Королевский фиолетовый",
        "mix_jade": "Нефритовый",
        "base_carp": "Счастливый карп",
        "base_lotus": "Цветок лотоса",
        "base_dragon": "Маленький дракон",
        "base_cat": "Кот удачи",
        "base_dragonfly": "Стрекоза",
        "base_rabbit": "Лунный кролик",
        "acc_nonla": "Шляпа нон-ла",
        "acc_sensu": "Веер",
        "acc_beret": "Берет",
        "acc_hanbok": "Корона ханбок",
        "acc_lantern": "Красный фонарик",
        "acc_ushanka": "Шапка-ушанка",
        "greet_order": "Привет! Слепи, пожалуйста, фигурку То Хе!",
        "greet_blunt": "На, забирай!",
        "greet_friendly": "Держи! Пусть эта фигурка принесёт удачу!",
        "greet_respectful": "Примите, пожалуйста, эту фигурку То Хе с глубоким уважением.",
        "cheer": "Чудесно! Большое спасибо!",
    },
    "vi": {
        "dye_rice": "Bột gạo nếp",
        "dye_gac": "Đỏ quả gấc",
        "dye_hoe": "Vàng hoa hòe",
        "dye_cham": "Xanh lá chàm",
        "dye_nhonoi": "Đen nhọ nồi",
        "mix_orange": "Cam hoàng hôn",
        "mix_pink": "Hồng cánh sen",
        "mix_bamboo": "Xanh đọt tre",
        "mix_purple": "Tím Huế",
        "mix_jade": "Xanh ngọc bích",
        "base_carp": "Cá chép",
        "base_lotus": "Hoa sen",
        "base_dragon": "Rồng con",
        "base_cat": "Mèo thần tài",
        "base_dragonfly": "Chuồn chuồn tre",
        "base_rabbit": "Thỏ ngọc",
        "acc_nonla": "Nón lá Việt Nam",
        "acc_sensu": "Quạt xếp Nhật",
        "acc_beret": "Mũ nồi Pháp",
        "acc_hanbok": "Mũ hoa Hanbok",
        "acc_lantern": "Đèn lồng đỏ",
        "acc_ushanka": "Mũ lông Nga",
        "greet_order": "Xin chào! Nặn giúp mình một que Tò He thật xinh nhé!",
        "greet_blunt": "Cầm lấy đi!",
        "greet_friendly": "Của bạn đây! Chúc bạn thật nhiều may mắn nhé!",
        "greet_respectful": "Cháu kính biếu que Tò He làng Xuân La ạ!",
        "cheer": "Tò te! Đẹp quá, cảm ơn bạn nhiều lắm!",
    },
}


def write_mp3_from_float(stereo_or_mono: np.ndarray, out_path: Path, bitrate: str = "96k") -> None:
    arr = np.asarray(stereo_or_mono, dtype=np.float32)
    if arr.ndim == 1:
        arr = np.stack([arr, arr], axis=1)
    peak = float(np.max(np.abs(arr))) if arr.size else 1.0
    if peak > 0.96:
        arr = arr * (0.94 / peak)
    pcm = np.clip(arr * 32767.0, -32768, 32767).astype(np.int16)

    with tempfile.NamedTemporaryFile(suffix=".raw", delete=False) as tf:
        raw_path = Path(tf.name)
        pcm.tofile(tf)
    try:
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-loglevel",
                "error",
                "-f",
                "s16le",
                "-ar",
                str(SR),
                "-ac",
                "2",
                "-i",
                str(raw_path),
                "-codec:a",
                "libmp3lame",
                "-b:a",
                bitrate,
                str(out_path),
            ],
            check=True,
        )
    finally:
        raw_path.unlink(missing_ok=True)


def karplus_strong_pluck(freq: float, duration: float, decay: float = 0.9965, brightness: float = 0.52, seed: int = 1) -> np.ndarray:
    """Physical string model simulating a warm Vietnamese Đàn Tranh silk/steel zither string."""
    rng = np.random.default_rng(seed)
    n_samples = int(SR * duration)
    period = max(4, int(round(SR / freq)))
    # Warm low-passed fingertip pluck excitation
    exc = rng.uniform(-1.0, 1.0, period).astype(np.float64)
    b, a = butter(2, min(0.85, (freq * 5.2) / (SR * 0.5)), btype="low")
    exc = filtfilt(b, a, exc) if len(exc) > 12 else exc
    exc -= np.mean(exc)

    buf = np.zeros(n_samples + period, dtype=np.float64)
    buf[:period] = exc
    c0 = brightness
    c1 = 1.0 - brightness
    for i in range(period, n_samples + period):
        buf[i] = decay * (c0 * buf[i - period] + c1 * buf[i - period - 1])

    out = buf[:n_samples]
    # Soft wooden soundboard resonance body filter + pluck attack envelope
    t = np.arange(n_samples) / SR
    env = np.minimum(1.0, t / 0.008) * np.exp(-t * (1.25 / max(0.35, duration)))
    return (out * env).astype(np.float32)


def bamboo_flute_note(freq: float, duration: float, amp: float = 0.22, seed: int = 1) -> np.ndarray:
    """Breathy Vietnamese Sáo Trúc bamboo flute note with gentle vibrato."""
    rng = np.random.default_rng(seed)
    n = int(SR * duration)
    t = np.arange(n) / SR
    vib = 1.0 + 0.007 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1.0, t / 0.35)
    phase = 2 * np.pi * np.cumsum(freq * vib) / SR
    tone = 0.72 * np.sin(phase) + 0.20 * np.sin(2 * phase) + 0.06 * np.sin(3 * phase)
    # Soft breath chiff around flute frequency
    breath = rng.normal(0, 1, n)
    lo = max(200.0, freq * 0.6) / (SR * 0.5)
    hi = min(SR * 0.45, freq * 2.4) / (SR * 0.5)
    b, a = butter(2, [lo, hi], btype="band")
    breath = lfilter(b, a, breath) * 0.14
    attack = np.minimum(1.0, t / 0.14)
    release = np.minimum(1.0, (duration - t) / 0.18)
    env = np.clip(np.minimum(attack, release), 0.0, 1.0)
    return ((tone + breath) * env * amp).astype(np.float32)


def add_warm_reverb(stereo: np.ndarray) -> np.ndarray:
    """Lightweight multi-tap Schroeder-like wooden pavilion ambience."""
    out = stereo.copy()
    taps = [
        (int(0.029 * SR), 0.20, 0.12),
        (int(0.053 * SR), 0.12, 0.19),
        (int(0.089 * SR), 0.15, 0.09),
        (int(0.131 * SR), 0.08, 0.13),
    ]
    for delay, gl, gr in taps:
        if delay < len(stereo):
            out[delay:, 0] += stereo[:-delay, 0] * gl + stereo[:-delay, 1] * (gr * 0.4)
            out[delay:, 1] += stereo[:-delay, 1] * gr + stereo[:-delay, 0] * (gl * 0.4)
    return out


def build_village_bgm() -> None:
    """28-second seamless cozy Xuân La village music loop (Đàn Tranh + Sáo Trúc + wooden phách)."""
    beat = 0.4375  # ~137 eighth-note pulse -> 64 steps = 28.0s exact seamless loop
    total_steps = 64
    total_sec = total_steps * beat
    n = int(round(total_sec * SR))
    buf = np.zeros((n, 2), dtype=np.float32)

    # D major Vietnamese Ngũ Cung scale: D4 E4 G4 A4 B4 D5 E5 G5 A5
    scale = [293.66, 329.63, 392.00, 440.00, 493.88, 587.33, 659.25, 783.99, 880.00]

    # Section A (32 steps) + Section B (32 steps) lyrical folk motif
    melody = [
        5, -1, 6, 7, 6, -1, 5, 3,   4, -1, 5, 3, 2, -1, 0, -1,
        2, 3, 5, -1, 7, 6, 5, 3,    4, 5, 3, 2, 0, -1, -1, -1,
        7, -1, 8, 7, 6, 5, 7, -1,   6, 5, 4, 3, 5, -1, 3, -1,
        2, 4, 5, 6, 7, -1, 6, 5,    3, 4, 5, 3, 2, 0, -1, -1,
    ]
    bass = [
        0, -1, -1, -1, 2, -1, -1, -1, 3, -1, -1, -1, 0, -1, 2, -1,
        0, -1, -1, -1, 3, -1, -1, -1, 2, -1, 1, -1, 0, -1, -1, -1,
        3, -1, -1, -1, 2, -1, -1, -1, 1, -1, 0, -1, 2, -1, -1, -1,
        0, -1, 2, -1, 3, -1, 2, -1,   1, -1, 2, -1, 0, -1, -1, -1,
    ]
    flute_phrases = [
        (4, 5, 2.6), (12, 3, 2.8), (20, 7, 2.4), (28, 5, 3.0),
        (36, 6, 2.6), (44, 5, 2.6), (52, 7, 2.4), (58, 5, 3.2),
    ]

    def mix_wrap(sample: np.ndarray, start_idx: int, pan: float = 0.0, gain: float = 1.0) -> None:
        l_g = gain * math.cos((pan + 1.0) * math.pi * 0.25)
        r_g = gain * math.sin((pan + 1.0) * math.pi * 0.25)
        idx = (np.arange(len(sample)) + start_idx) % n
        buf[idx, 0] += sample * l_g
        buf[idx, 1] += sample * r_g

    for step, m in enumerate(melody):
        pos = int(step * beat * SR)
        if m >= 0:
            note = karplus_strong_pluck(scale[m], 1.75, decay=0.9968, brightness=0.56, seed=100 + step)
            mix_wrap(note, pos, pan=-0.18 + (step % 5) * 0.09, gain=0.42)
        b_idx = bass[step]
        if b_idx >= 0:
            b_note = karplus_strong_pluck(scale[b_idx] * 0.5, 2.3, decay=0.9974, brightness=0.42, seed=400 + step)
            mix_wrap(b_note, pos, pan=-0.12, gain=0.34)
        # Soft bamboo phách wood tap every 4th beat
        if step % 4 == 2:
            t_p = np.arange(int(0.045 * SR)) / SR
            phach = np.sin(2 * np.pi * (820 + (step % 8) * 18) * t_p) * np.exp(-t_p * 78)
            mix_wrap(phach.astype(np.float32), pos, pan=0.28, gain=0.075)

    for idx_f, (step, s_idx, dur_beats) in enumerate(flute_phrases):
        pos = int(step * beat * SR)
        f_note = bamboo_flute_note(scale[s_idx], dur_beats * beat, amp=0.16, seed=700 + idx_f)
        mix_wrap(f_note, pos, pan=0.22 if idx_f % 2 == 0 else -0.22, gain=0.85)

    buf = add_warm_reverb(buf)
    write_mp3_from_float(buf * 0.62, SFX_DIR / "bgm-xuanla-village.mp3", bitrate="96k")


def build_foley_sfx() -> None:
    rng = np.random.default_rng(2026)

    # 1. Soft organic wet rice-dough clay squish
    n = int(0.18 * SR)
    t = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    b, a = butter(3, [140 / (SR * 0.5), 620 / (SR * 0.5)], btype="band")
    dough = lfilter(b, a, noise)
    pop = np.sin(2 * np.pi * np.cumsum(155 + 160 * np.exp(-t * 22)) / SR) * np.exp(-t * 24)
    env = np.sin(np.pi * np.clip(t / 0.18, 0, 1)) ** 1.3
    squish = (dough * 1.4 + pop * 0.55) * env
    write_mp3_from_float(squish * 0.75, SFX_DIR / "sfx-clay-squish.mp3", bitrate="64k")

    # 2. Tactile clay snap-pop (picking base/hat/face)
    n = int(0.14 * SR)
    t = np.arange(n) / SR
    f_sweep = 210 + 360 * (1.0 - np.exp(-t * 42))
    pop_s = np.sin(2 * np.pi * np.cumsum(f_sweep) / SR) * np.exp(-t * 28)
    click = np.sin(2 * np.pi * 1450 * t) * np.exp(-t * 140) * 0.25
    write_mp3_from_float((pop_s + click) * 0.78, SFX_DIR / "sfx-clay-pop.mp3", bitrate="64k")

    # 3. Bamboo comb carving scrape (3 subtle wooden teeth clicks)
    n = int(0.16 * SR)
    carve = np.zeros(n, dtype=np.float32)
    for k, off_ms in enumerate([0, 32, 66]):
        s0 = int(off_ms * 0.001 * SR)
        m = int(0.05 * SR)
        tk = np.arange(m) / SR
        tooth = (np.sin(2 * np.pi * (1080 + k * 140) * tk) + 0.35 * np.sin(2 * np.pi * 2260 * tk)) * np.exp(-tk * 85)
        carve[s0 : s0 + m] += tooth.astype(np.float32) * (0.65 - k * 0.08)
    write_mp3_from_float(carve * 0.72, SFX_DIR / "sfx-comb-carve.mp3", bitrate="64k")

    # 4. Authentic dual-tone Vietnamese "Tò Te" clay whistle
    n = int(0.46 * SR)
    t = np.arange(n) / SR
    freq = np.where(t < 0.16, 622.25 * (1 + 0.02 * np.sin(2 * np.pi * 16 * t)), 830.61 * (1 + 0.018 * np.sin(2 * np.pi * 14 * t)))
    phase = 2 * np.pi * np.cumsum(freq) / SR
    reed = 0.65 * np.sin(phase) + 0.24 * np.sin(2 * phase) + 0.09 * np.sin(3 * phase)
    air = lfilter(*butter(2, [900 / (SR * 0.5), 3200 / (SR * 0.5)], btype="band"), rng.normal(0, 1, n)) * 0.12
    env1 = np.where(t < 0.155, np.minimum(1, t / 0.018) * np.minimum(1, (0.155 - t) / 0.025), 0.0)
    env2 = np.where(t >= 0.17, np.minimum(1, (t - 0.17) / 0.02) * np.exp(-(t - 0.17) * 5.2), 0.0)
    whistle = (reed + air) * (env1 + env2)
    write_mp3_from_float(whistle * 0.76, SFX_DIR / "sfx-whistle-tote.mp3", bitrate="64k")

    # 5. Celebratory Xuân La Đàn Tranh arpeggio + chime
    n = int(1.45 * SR)
    cel = np.zeros((n, 2), dtype=np.float32)
    arp = [587.33, 659.25, 783.99, 880.00, 1174.66]
    for i, hz in enumerate(arp):
        start = int(i * 0.075 * SR)
        note = karplus_strong_pluck(hz, 1.05, decay=0.9965, brightness=0.62, seed=900 + i)
        end = min(n, start + len(note))
        pan = -0.3 + i * 0.15
        cel[start:end, 0] += note[: end - start] * (0.55 - pan * 0.2)
        cel[start:end, 1] += note[: end - start] * (0.55 + pan * 0.2)
    cel = add_warm_reverb(cel)
    write_mp3_from_float(cel * 0.85, SFX_DIR / "sfx-celebrate.mp3", bitrate="96k")

    # 6. Warm playful wooden block "tốc-tốc" on mismatch retry
    n = int(0.28 * SR)
    oops = np.zeros(n, dtype=np.float32)
    for k, (off_ms, hz) in enumerate([(0, 460.0), (105, 365.0)]):
        s0 = int(off_ms * 0.001 * SR)
        m = int(0.11 * SR)
        tk = np.arange(m) / SR
        w = (np.sin(2 * np.pi * hz * tk) + 0.25 * np.sin(2 * np.pi * hz * 2.75 * tk)) * np.exp(-tk * 38)
        oops[s0 : s0 + m] += w.astype(np.float32) * 0.7
    write_mp3_from_float(oops * 0.72, SFX_DIR / "sfx-oops-wood.mp3", bitrate="64k")

    # 7. Crisp bamboo UI tap
    n = int(0.07 * SR)
    t = np.arange(n) / SR
    tap = (np.sin(2 * np.pi * 760 * t) + 0.3 * np.sin(2 * np.pi * 1920 * t)) * np.exp(-t * 92)
    write_mp3_from_float(tap * 0.65, SFX_DIR / "sfx-bamboo-tap.mp3", bitrate="64k")


async def synth_one_voice(lang: str, key: str, text: str, sem: asyncio.Semaphore) -> tuple[str, str, bool]:
    out_file = VOICE_DIR / lang / f"{key}.mp3"
    out_file.parent.mkdir(parents=True, exist_ok=True)
    if out_file.exists() and out_file.stat().st_size > 800:
        return (lang, key, True)
    voice = VOICES[lang]
    async with sem:
        for attempt in range(3):
            try:
                with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as tf:
                    tmp_path = Path(tf.name)
                try:
                    comm = edge_tts.Communicate(text=text, voice=voice, rate="-4%")
                    await comm.save(str(tmp_path))
                    # Trim silence & normalize to clean 48kbps mono MP3 for fast mobile load
                    subprocess.run(
                        [
                            "ffmpeg",
                            "-y",
                            "-loglevel",
                            "error",
                            "-i",
                            str(tmp_path),
                            "-af",
                            "silenceremove=start_periods=1:start_threshold=-45dB:detection=peak,loudnorm=I=-16:TP=-1.5:LRA=11",
                            "-ac",
                            "1",
                            "-ar",
                            "24000",
                            "-b:a",
                            "48k",
                            str(out_file),
                        ],
                        check=True,
                    )
                    if out_file.exists() and out_file.stat().st_size > 400:
                        return (lang, key, True)
                finally:
                    tmp_path.unlink(missing_ok=True)
            except Exception as exc:
                if attempt == 2:
                    print(f"[voice-err] {lang}/{key}: {exc}")
                await asyncio.sleep(0.8 * (attempt + 1))
    return (lang, key, False)


async def build_all_voices() -> dict:
    sem = asyncio.Semaphore(6)
    tasks = [
        synth_one_voice(lang, key, text, sem)
        for lang, entries in VOICE_SCRIPT.items()
        for key, text in entries.items()
    ]
    results = await asyncio.gather(*tasks)
    manifest: dict[str, list[str]] = {lang: [] for lang in VOICES}
    ok_count = 0
    for lang, key, ok in results:
        if ok:
            manifest[lang].append(key)
            ok_count += 1
    for lang in manifest:
        manifest[lang].sort()
    print(f"[audio] Neural voices ready: {ok_count}/{len(results)} clips across {len(VOICES)} languages")
    return manifest


def main() -> None:
    SFX_DIR.mkdir(parents=True, exist_ok=True)
    VOICE_DIR.mkdir(parents=True, exist_ok=True)
    print("[audio] Rendering Karplus-Strong Đàn Tranh / Sáo Trúc BGM & clay foley SFX...")
    build_village_bgm()
    build_foley_sfx()
    manifest = asyncio.run(build_all_voices())
    manifest_data = {
        "sfx": sorted(p.stem for p in SFX_DIR.glob("*.mp3")),
        "voice": manifest,
    }
    (AUDIO_DIR / "manifest.json").write_text(
        json.dumps(manifest_data, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    total_kb = sum(p.stat().st_size for p in AUDIO_DIR.rglob("*.mp3")) / 1024
    print(f"[audio] Done! Total audio pack: {total_kb:.1f} KiB ({len(manifest_data['sfx'])} SFX/BGM + {sum(len(v) for v in manifest.values())} voice clips)")


if __name__ == "__main__":
    main()
