import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

export type AnimationKind =
  | 'fadeInUp'
  | 'fadeInDown'
  | 'fadeInLeft'
  | 'fadeInRight'
  | 'rotateInDownRight'
  | 'scaleIn'
  | 'fadeIn';

interface RevealProps {
  children: React.ReactNode;
  animation?: AnimationKind;
  delay?: number;
  duration?: number;
  className?: string;
  immediate?: boolean;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

const VARIANTS: Record<
  AnimationKind,
  { initial: Record<string, number>; animate: Record<string, number> }
> = {
  fadeInUp: {
    initial: { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
  },
  fadeInDown: {
    initial: { opacity: 0, y: -20 },
    animate: { opacity: 1, y: 0 },
  },
  fadeInLeft: {
    initial: { opacity: 0, x: -28 },
    animate: { opacity: 1, x: 0 },
  },
  fadeInRight: {
    initial: { opacity: 0, x: 28 },
    animate: { opacity: 1, x: 0 },
  },
  rotateInDownRight: {
    initial: { opacity: 0, y: -16, scale: 0.985 },
    animate: { opacity: 1, y: 0, scale: 1 },
  },
  scaleIn: {
    initial: { opacity: 0, scale: 0.95 },
    animate: { opacity: 1, scale: 1 },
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
  duration = 0.56,
  className = '',
  immediate = false,
}: RevealProps) {
  const prefersReduced = useReducedMotion();
  const v = VARIANTS[animation];

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  if (immediate) {
    return (
      <motion.div
        initial={v.initial}
        animate={v.animate}
        transition={{ duration, delay, ease: EASE_OUT_EXPO }}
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
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration, delay, ease: EASE_OUT_EXPO }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface AnimatedRuleProps {
  className?: string;
  delay?: number;
  immediate?: boolean;
  origin?: 'left' | 'center';
}

export function AnimatedRule({
  className = 'w-14 h-[2px] bg-[#1ecd56] my-4',
  delay = 0.08,
  immediate = false,
  origin = 'left',
}: AnimatedRuleProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className} aria-hidden="true" />;
  }

  const originStyle = origin === 'center' ? 'origin-center' : 'origin-left';

  if (immediate) {
    return (
      <motion.div
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{ scaleX: 1, opacity: 1 }}
        transition={{ duration: 0.55, delay, ease: EASE_OUT_EXPO }}
        className={`${originStyle} ${className}`}
        aria-hidden="true"
      />
    );
  }

  return (
    <motion.div
      initial={{ scaleX: 0, opacity: 0 }}
      whileInView={{ scaleX: 1, opacity: 1 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.55, delay, ease: EASE_OUT_EXPO }}
      className={`${originStyle} ${className}`}
      aria-hidden="true"
    />
  );
}

interface HeroBackdropProps {
  imageUrl: string;
  overlayClassName?: string;
}

export function HeroBackdrop({
  imageUrl,
  overlayClassName = 'bg-[#181e19]/78',
}: HeroBackdropProps) {
  const prefersReduced = useReducedMotion();

  return (
    <>
      <motion.div
        initial={prefersReduced ? false : { scale: 1.07, opacity: 0.72 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1.1, ease: EASE_OUT_EXPO }}
        className="absolute inset-0 bg-cover bg-center bg-no-repeat will-change-transform"
        style={{ backgroundImage: `url(${imageUrl})` }}
        aria-hidden="true"
      />
      <div className={`absolute inset-0 ${overlayClassName}`} aria-hidden="true" />
    </>
  );
}
