'use client';

import { motion } from 'framer-motion';
import { useMotionPreferences } from '@/components/MotionPreferencesProvider';
import { cn } from '@/lib/utils';

export interface ToHeIconProps {
  size?: number;
  className?: string;
  animate?: boolean;
}

/**
 * 1. QUE TÒ HE SẮC THÁI (ToHeStickIcon)
 * Que tre truyền thống nghề nặn Tò He, đầu que cắm viên tò he phân tầng ngũ sắc.
 * Chuyển động: Lắc lư tự nhiên theo gốc que, hạt bột nảy nhẹ theo nhịp.
 */
export function ToHeStickIcon({ size = 32, className, animate = true }: ToHeIconProps) {
  const { reducedMotion: prefersReduced } = useMotionPreferences();
  const shouldAnimate = animate && !prefersReduced;
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('inline-block shrink-0 overflow-visible', className)}
      whileHover={prefersReduced ? undefined : { scale: 1.12, rotate: 6 }}
      whileTap={prefersReduced ? undefined : { scale: 0.94 }}
    >
      <motion.g
        style={{ transformOrigin: '32px 58px' }}
        animate={
          shouldAnimate
            ? {
                rotate: [-3, 3, -3],
                transition: { repeat: Infinity, duration: 2.4, ease: 'easeInOut' },
              }
            : { rotate: 0, transition: { duration: 0 } }
        }
      >
        {/* Que tre (Bamboo stick) */}
        <line
          x1="32"
          y1="28"
          x2="32"
          y2="60"
          stroke="#92400E"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {/* Khớp đốt tre */}
        <line x1="30" y1="44" x2="34" y2="44" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
        <line x1="30.5" y1="52" x2="33.5" y2="52" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />

        {/* Cục bột đế xanh lục (Chàm - Green) */}
        <ellipse cx="32" cy="28" rx="10" ry="5.5" fill="#059669" />
        <ellipse cx="32" cy="27" rx="8" ry="4" fill="#10B981" />

        {/* Tầng bột vàng (Dành dành - Amber) */}
        <ellipse cx="32" cy="22" rx="8.5" ry="5" fill="#D97706" />
        <ellipse cx="32" cy="21" rx="6.5" ry="3.5" fill="#FBBF24" />

        {/* Tầng bột đỏ son chính (Gấc - Rose) */}
        <ellipse cx="32" cy="15" rx="7" ry="5.5" fill="#E11D48" />
        <ellipse cx="32" cy="14" rx="5.5" ry="4" fill="#FB7185" />

        {/* Chỏm nụ tò he trên đỉnh (Trắng gạo / Xanh lam) */}
        <motion.circle
          cx="32"
          cy="7"
          r="4"
          fill="#1D4ED8"
          animate={
            shouldAnimate
              ? {
                  scale: [1, 1.15, 1],
                  transition: { repeat: Infinity, duration: 1.6, ease: 'easeInOut' },
                }
              : { scale: 1, transition: { duration: 0 } }
          }
        />
        <circle cx="30.5" cy="5.8" r="1.2" fill="#FFFFFF" opacity="0.8" />
      </motion.g>
    </motion.svg>
  );
}

/**
 * 2. BỘT NGŨ SẮC TÒ HE VẦN VŨ (ToHeDoughOrbitIcon)
 * 5 viên bột màu tự nhiên (Gấc, Dành dành, Chàm, Than xoan, Gạo) xoay quanh tâm sắc thái.
 * Chuyển động: Xoay tròn theo quỹ đạo ngũ hành, các hạt phồng nở nhịp nhàng.
 */
export function ToHeDoughOrbitIcon({ size = 32, className, animate = true }: ToHeIconProps) {
  const { reducedMotion: prefersReduced } = useMotionPreferences();
  const shouldAnimate = animate && !prefersReduced;
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('inline-block shrink-0 overflow-visible', className)}
      whileHover={prefersReduced ? undefined : { scale: 1.14 }}
      whileTap={prefersReduced ? undefined : { scale: 0.92 }}
    >
      {/* Vòng quỹ đạo mờ */}
      <circle cx="32" cy="32" r="21" stroke="#E2DFD5" strokeWidth="1.5" strokeDasharray="3 3" />

      {/* Tâm điểm tinh hoa bột tò he */}
      <circle cx="32" cy="32" r="6" fill="#F7F5EE" stroke="#CBD5E1" strokeWidth="1.5" />
      <circle cx="32" cy="32" r="3.5" fill="#0F172A" />

      <motion.g
        style={{ transformOrigin: '32px 32px' }}
        animate={
          shouldAnimate
            ? {
                rotate: [0, 360],
                transition: { repeat: Infinity, duration: 8, ease: 'linear' },
              }
            : { rotate: 0, transition: { duration: 0 } }
        }
      >
        {/* 1. Bột Đỏ gấc (Rose) */}
        <circle cx="32" cy="11" r="5.5" fill="#E11D48" />
        <circle cx="30.5" cy="9.5" r="1.5" fill="#FFE4E6" opacity="0.8" />

        {/* 2. Bột Vàng dành dành (Amber) */}
        <circle cx="52" cy="25" r="5" fill="#D97706" />
        <circle cx="50.8" cy="23.8" r="1.3" fill="#FEF3C7" opacity="0.8" />

        {/* 3. Bột Xanh chàm (Emerald) */}
        <circle cx="44" cy="48" r="5.2" fill="#059669" />
        <circle cx="42.8" cy="46.8" r="1.4" fill="#D1FAE5" opacity="0.8" />

        {/* 4. Bột Xanh lam đại học (Academic Blue) */}
        <circle cx="20" cy="48" r="5" fill="#1D4ED8" />
        <circle cx="18.8" cy="46.8" r="1.3" fill="#DBEAFE" opacity="0.8" />

        {/* 5. Bột Trắng gạo sen (Ivory) */}
        <circle cx="12" cy="25" r="4.8" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.2" />
        <circle cx="11" cy="24" r="1.2" fill="#FFFFFF" />
      </motion.g>
    </motion.svg>
  );
}

/**
 * 3. TÒ HE CÁ CHÉP HÓA RỒNG (ToHeCarpIcon)
 * Hình tượng con giống cá chép dân gian cắm que tre, tượng trưng cho sự vượt khó học tập.
 * Chuyển động: Thân cá uốn lượn nhịp nhàng, đuôi cá quẫy sóng.
 */
export function ToHeCarpIcon({ size = 32, className, animate = true }: ToHeIconProps) {
  const { reducedMotion: prefersReduced } = useMotionPreferences();
  const shouldAnimate = animate && !prefersReduced;
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('inline-block shrink-0 overflow-visible', className)}
      whileHover={prefersReduced ? undefined : { scale: 1.15, y: -2 }}
      whileTap={prefersReduced ? undefined : { scale: 0.92 }}
    >
      {/* Que tre đỡ */}
      <line x1="32" y1="42" x2="32" y2="62" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />

      {/* Thân cá chép uốn lượn */}
      <motion.g
        style={{ transformOrigin: '32px 34px' }}
        animate={
          shouldAnimate
            ? {
                rotate: [-5, 5, -5],
                y: [-1.5, 1.5, -1.5],
                transition: { repeat: Infinity, duration: 2, ease: 'easeInOut' },
              }
            : { rotate: 0, y: 0, transition: { duration: 0 } }
        }
      >
        {/* Vây đuôi cá chép quẫy sóng */}
        <motion.path
          d="M32 36 C27 46 20 48 18 52 C24 49 32 46 32 42 C32 46 40 49 46 52 C44 48 37 46 32 36 Z"
          fill="#D97706"
          animate={
            shouldAnimate
              ? {
                  d: [
                    'M32 36 C27 46 20 48 18 52 C24 49 32 46 32 42 C32 46 40 49 46 52 C44 48 37 46 32 36 Z',
                    'M32 36 C29 46 23 47 21 51 C25 48 32 45 32 42 C32 45 39 48 43 51 C41 47 35 46 32 36 Z',
                    'M32 36 C27 46 20 48 18 52 C24 49 32 46 32 42 C32 46 40 49 46 52 C44 48 37 46 32 36 Z',
                  ],
                  transition: { repeat: Infinity, duration: 1.4, ease: 'easeInOut' },
                }
              : {
                  d: 'M32 36 C27 46 20 48 18 52 C24 49 32 46 32 42 C32 46 40 49 46 52 C44 48 37 46 32 36 Z',
                  transition: { duration: 0 },
                }
          }
        />

        {/* Thân cá bầu bĩnh (Đỏ gấc) */}
        <ellipse cx="32" cy="24" rx="14" ry="17" fill="#E11D48" />
        {/* Bụng cá vàng sáng */}
        <ellipse cx="32" cy="27" rx="8.5" ry="11" fill="#F59E0B" opacity="0.9" />

        {/* Vảy cá uốn cong truyền thống */}
        <path d="M26 21 C29 23 35 23 38 21" stroke="#FEF3C7" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M25 27 C28 29 36 29 39 27" stroke="#FEF3C7" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M27 32 C29 34 35 34 37 32" stroke="#FEF3C7" strokeWidth="1.8" strokeLinecap="round" />

        {/* Hai vây mang bên hông */}
        <path d="M18 26 C12 28 11 34 16 33 C18 31 18 28 18 26 Z" fill="#D97706" />
        <path d="M46 26 C52 28 53 34 48 33 C46 31 46 28 46 26 Z" fill="#D97706" />

        {/* Mắt cá tròn to tinh nghịch */}
        <circle cx="25" cy="14" r="3" fill="#FFFFFF" />
        <circle cx="24.5" cy="14" r="1.6" fill="#0F172A" />
        <circle cx="39" cy="14" r="3" fill="#FFFFFF" />
        <circle cx="39.5" cy="14" r="1.6" fill="#0F172A" />

        {/* Miệng cá ngậm hạt ngọc */}
        <circle cx="32" cy="8" r="2.5" fill="#10B981" />
      </motion.g>
    </motion.svg>
  );
}

/**
 * 4. TÒ HE CHIM CÔNG NGŨ SẮC (ToHePeacockIcon)
 * Con giống chim công tò he quý phái, đuôi xòe các đốm mắt ngọc.
 * Chuyển động: Cánh vỗ nhẹ, chỏm mào đung đưa uyển chuyển.
 */
export function ToHePeacockIcon({ size = 32, className, animate = true }: ToHeIconProps) {
  const { reducedMotion: prefersReduced } = useMotionPreferences();
  const shouldAnimate = animate && !prefersReduced;
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('inline-block shrink-0 overflow-visible', className)}
      whileHover={prefersReduced ? undefined : { scale: 1.15, rotate: -4 }}
      whileTap={prefersReduced ? undefined : { scale: 0.92 }}
    >
      {/* Que tre đỡ */}
      <line x1="32" y1="44" x2="32" y2="62" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />

      {/* Đuôi công xòe nan quạt phía sau */}
      <motion.g
        animate={
          shouldAnimate
            ? {
                scale: [0.97, 1.03, 0.97],
                transition: { repeat: Infinity, duration: 2.8, ease: 'easeInOut' },
              }
            : { scale: 1, transition: { duration: 0 } }
        }
      >
        <path d="M32 38 L14 16" stroke="#059669" strokeWidth="2" strokeLinecap="round" />
        <circle cx="14" cy="16" r="3.5" fill="#10B981" />
        <circle cx="14" cy="16" r="1.8" fill="#1D4ED8" />

        <path d="M32 38 L24 10" stroke="#059669" strokeWidth="2" strokeLinecap="round" />
        <circle cx="24" cy="10" r="3.5" fill="#F59E0B" />
        <circle cx="24" cy="10" r="1.8" fill="#E11D48" />

        <path d="M32 38 L40 10" stroke="#059669" strokeWidth="2" strokeLinecap="round" />
        <circle cx="40" cy="10" r="3.5" fill="#F59E0B" />
        <circle cx="40" cy="10" r="1.8" fill="#E11D48" />

        <path d="M32 38 L50 16" stroke="#059669" strokeWidth="2" strokeLinecap="round" />
        <circle cx="50" cy="16" r="3.5" fill="#10B981" />
        <circle cx="50" cy="16" r="1.8" fill="#1D4ED8" />
      </motion.g>

      {/* Thân mình chim công (Xanh lam kiêu sa) */}
      <ellipse cx="32" cy="34" rx="8" ry="11" fill="#1D4ED8" />
      <ellipse cx="32" cy="35" rx="5.5" ry="7.5" fill="#3B82F6" opacity="0.8" />

      {/* Cổ & Đầu chim công */}
      <path d="M32 26 C30 22 30 18 32 16" stroke="#1D4ED8" strokeWidth="5" strokeLinecap="round" />
      <circle cx="32" cy="15" r="4.5" fill="#1D4ED8" />
      <circle cx="33" cy="14" r="1.2" fill="#FFFFFF" />

      {/* Mỏ chim vàng */}
      <polygon points="36,15 41,16 36,18" fill="#F59E0B" />

      {/* Chỏm mào 3 cánh (Crown) */}
      <motion.g
        animate={
          shouldAnimate
            ? {
                rotate: [-6, 6, -6],
                transition: { repeat: Infinity, duration: 1.8, ease: 'easeInOut' },
              }
            : { rotate: 0, transition: { duration: 0 } }
        }
        style={{ transformOrigin: '32px 15px' }}
      >
        <line x1="31" y1="12" x2="27" y2="7" stroke="#E11D48" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="27" cy="6.5" r="1.5" fill="#E11D48" />

        <line x1="32" y1="11" x2="32" y2="5" stroke="#E11D48" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="32" cy="4.5" r="1.5" fill="#E11D48" />

        <line x1="33" y1="12" x2="37" y2="7" stroke="#E11D48" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="37" cy="6.5" r="1.5" fill="#E11D48" />
      </motion.g>
    </motion.svg>
  );
}

/**
 * 5. TÒ HE BÔNG HOA HỒNG (ToHeRoseIcon)
 * Bông hoa tò he với các lớp cánh hoa nặn thủ công mềm mại.
 * Chuyển động: Cánh hoa nở nhẹ nhàng (breathe bloom cycle), lá đung đưa.
 */
export function ToHeRoseIcon({ size = 32, className, animate = true }: ToHeIconProps) {
  const { reducedMotion: prefersReduced } = useMotionPreferences();
  const shouldAnimate = animate && !prefersReduced;
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('inline-block shrink-0 overflow-visible', className)}
      whileHover={prefersReduced ? undefined : { scale: 1.15 }}
      whileTap={prefersReduced ? undefined : { scale: 0.92 }}
    >
      {/* Cuống que tre */}
      <line x1="32" y1="36" x2="32" y2="60" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />

      {/* Hai lá xanh gắn trên cuống */}
      <motion.path
        d="M32 44 C24 43 20 40 18 43 C22 47 28 46 32 44 Z"
        fill="#059669"
        animate={
          shouldAnimate
            ? {
                rotate: [-3, 3, -3],
                transition: { repeat: Infinity, duration: 2.2, ease: 'easeInOut' },
              }
            : { rotate: 0, transition: { duration: 0 } }
        }
        style={{ transformOrigin: '32px 44px' }}
      />
      <motion.path
        d="M32 48 C40 47 44 44 46 47 C42 51 36 50 32 48 Z"
        fill="#059669"
        animate={
          shouldAnimate
            ? {
                rotate: [3, -3, 3],
                transition: { repeat: Infinity, duration: 2.2, ease: 'easeInOut' },
              }
            : { rotate: 0, transition: { duration: 0 } }
        }
        style={{ transformOrigin: '32px 48px' }}
      />

      {/* Đài hoa xanh */}
      <polygon points="26,36 32,41 38,36 32,32" fill="#047857" />

      {/* Các lớp cánh hoa tò he nặn nở xoắn ốc */}
      <motion.g
        animate={
          shouldAnimate
            ? {
                scale: [0.96, 1.04, 0.96],
                transition: { repeat: Infinity, duration: 2.5, ease: 'easeInOut' },
              }
            : { scale: 1, transition: { duration: 0 } }
        }
        style={{ transformOrigin: '32px 24px' }}
      >
        {/* Lớp cánh ngoài đỏ son */}
        <circle cx="24" cy="22" r="8" fill="#BE123C" />
        <circle cx="40" cy="22" r="8" fill="#BE123C" />
        <circle cx="32" cy="16" r="8" fill="#E11D48" />
        <circle cx="32" cy="30" r="8" fill="#E11D48" />

        {/* Lớp cánh giữa hồng tươi */}
        <circle cx="28" cy="24" r="6" fill="#F43F5E" />
        <circle cx="36" cy="24" r="6" fill="#F43F5E" />
        <circle cx="32" cy="20" r="6" fill="#FB7185" />

        {/* Nhụy hoa vàng tươi ở giữa */}
        <circle cx="32" cy="24" r="3.5" fill="#FBBF24" />
        <circle cx="31.2" cy="23.2" r="1" fill="#FFFFFF" />
      </motion.g>
    </motion.svg>
  );
}
