import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARP_WISHES,
  GIFT_CARD_HEIGHT,
  GIFT_CARD_WIDTH,
  GIFT_NAME_MAX,
  computeGiftImageRect,
  formatGiftRecipient,
  getWishText,
  giftRenderKey,
  wrapWishLines,
} from '../src/studio/CarpGift';

test('formatGiftRecipient handles empty names, Vietnamese diacritics, emoji code points, and max length', () => {
  assert.equal(formatGiftRecipient('', true), 'Tặng bạn');
  assert.equal(formatGiftRecipient('   ', false), 'For you');
  assert.equal(formatGiftRecipient('Nguyễn Thị Bảy', true), 'Tặng Nguyễn Thị Bảy');
  assert.equal(formatGiftRecipient('Nguyễn Thị Bảy', false), 'For Nguyễn Thị Bảy');

  const overLong = 'A'.repeat(GIFT_NAME_MAX + 12);
  const formatted = formatGiftRecipient(overLong, false);
  assert.equal(formatted, `For ${'A'.repeat(GIFT_NAME_MAX)}`);

  const withEmoji = `${'B'.repeat(GIFT_NAME_MAX - 1)}🐟extra`;
  assert.equal(formatGiftRecipient(withEmoji, false), `For ${'B'.repeat(GIFT_NAME_MAX - 1)}🐟`);
});

test('giftRenderKey uniquely tracks source, language, recipient name, and wish', () => {
  const k1 = giftRenderKey('data:image/webp;base64,AAA', true, 'Lan', 'shade');
  const k2 = giftRenderKey('data:image/webp;base64,AAA', false, 'Lan', 'shade');
  const k3 = giftRenderKey('data:image/webp;base64,AAA', true, 'An', 'shade');
  const k4 = giftRenderKey('data:image/webp;base64,AAA', true, 'Lan', 'joy');
  const k5 = giftRenderKey('data:image/webp;base64,BBB', true, 'Lan', 'shade');
  assert.equal(new Set([k1, k2, k3, k4, k5]).size, 5);
});

test('provides 3 short bilingual wishes for both VI and EN', () => {
  assert.equal(CARP_WISHES.length, 3);
  for (const wish of CARP_WISHES) {
    assert.ok(wish.vi.trim().length > 0 && wish.vi.length <= 60);
    assert.ok(wish.en.trim().length > 0 && wish.en.length <= 60);
    assert.equal(getWishText(wish.id, true), wish.vi);
    assert.equal(getWishText(wish.id, false), wish.en);
  }
});

test('computeGiftImageRect fits landscape, portrait, and degenerate images inside 720x960 card', () => {
  for (const [w, h] of [
    [1366, 768],
    [360, 560],
    [512, 512],
    [0, 0],
    [-10, Number.NaN],
  ]) {
    const rect = computeGiftImageRect(w, h);
    assert.ok(rect.x >= 24 && rect.x + rect.w <= GIFT_CARD_WIDTH - 24);
    assert.ok(rect.y >= 110 && rect.y + rect.h <= GIFT_CARD_HEIGHT - 260);
    assert.ok(rect.w > 0 && rect.h > 0);
  }
});

test('wrapWishLines keeps short text on 1 line and wraps longer wishes cleanly into <= 2 lines', () => {
  assert.deepEqual(wrapWishLines('Kỷ niệm ngày hội làng.', 34), ['Kỷ niệm ngày hội làng.']);
  const wrapped = wrapWishLines('Gửi bạn chú cá chép bột gạo mang niềm vui.', 34);
  assert.equal(wrapped.length, 2);
  assert.ok(wrapped[0].length <= 34);
  assert.ok(wrapped[1].length > 0);
});
