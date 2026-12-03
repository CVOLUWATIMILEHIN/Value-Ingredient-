import React from 'react';
import { motion } from 'motion/react';

export type AnimationKind = 'fadeInUp' | 'fadeInLeft' | 'fadeInDown' | 'rotateInDownRight' | 'fadeIn';

interface RevealProps {
  children: React.ReactNode;
  animation?: AnimationKind;
  delay?: number;
  className?: string;
  immediate?: boolean;
}

const VARIANTS: Record<AnimationKind, { initial: Record<string, number>; animate: Record<string, number> }> = {
  fadeInUp: {
    initial: { opacity: 0, y: 26 },
    animate: { opacity: 1, y: 0 },
  },
  fadeInDown: {
    initial: { opacity: 0, y: -24 },
    animate: { opacity: 1, y: 0 },
  },
  fadeInLeft: {
    initial: { opacity: 0, x: -30 },
    animate: { opacity: 1, x: 0 },
  },
  rotateInDownRight: {
    initial: { opacity: 0, y: -18, scale: 0.985 },
    animate: { opacity: 1, y: 0, scale: 1 },
  },
  fadeIn: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
  },
};

export function Reveal({
  children,
  animation = 'fadeInUp',
  delay = 0,
  className = '',
  immediate = false,
}: RevealProps) {
  const v = VARIANTS[animation];

  if (immediate) {
    return (
      <motion.div
        initial={v.initial}
        animate={v.animate}
        transition={{ duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={v.initial}
      whileInView={v.animate}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
