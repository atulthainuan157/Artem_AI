import type { Variants, Transition } from 'framer-motion';

/**
 * Checks whether the user has enabled 'prefers-reduced-motion' at the OS level.
 */
export const isReducedMotion = (): boolean => {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

/* ------------------------------------------------------------------ */
/*  Standard Transitions (0.2s - 0.4s)                                */
/* ------------------------------------------------------------------ */

export const transitions = {
  /**
   * Snappy physics spring for interactive elements (cards, buttons, popovers)
   */
  spring: {
    type: 'spring',
    stiffness: 400,
    damping: 30,
    mass: 0.8,
  } as Transition,

  /**
   * Smooth ease-out for page entries and route transitions (~240ms)
   */
  smooth: {
    duration: 0.24,
    ease: [0.16, 1, 0.3, 1],
  } as Transition,

  /**
   * Fast ease-out for modals and micro-interactions (~180ms)
   */
  easeOut: {
    duration: 0.2,
    ease: [0.25, 0.1, 0.25, 1],
  } as Transition,

  /**
   * Quick exit transition (~150ms)
   */
  exit: {
    duration: 0.15,
    ease: [0.4, 0, 1, 1],
  } as Transition,

  /**
   * Micro staggered child delay (0.04s)
   */
  stagger: 0.04,
};

/* ------------------------------------------------------------------ */
/*  Reusable Framer Motion Variants                                   */
/*  Strictly animates opacity and transform only (zero layout shifts) */
/* ------------------------------------------------------------------ */

/**
 * Fade in from slightly below (fadeUp: 10px translate)
 */
export const fadeUp: Variants = {
  initial: {
    opacity: 0,
    y: isReducedMotion() ? 0 : 10,
  },
  animate: {
    opacity: 1,
    y: 0,
    transition: transitions.smooth,
  },
  exit: {
    opacity: 0,
    y: isReducedMotion() ? 0 : -8,
    transition: transitions.exit,
  },
};

/**
 * Pure opacity fade
 */
export const fadeIn: Variants = {
  initial: {
    opacity: 0,
  },
  animate: {
    opacity: 1,
    transition: transitions.smooth,
  },
  exit: {
    opacity: 0,
    transition: transitions.exit,
  },
};

/**
 * Scale in (0.97 -> 1.0) with subtle fade
 */
export const scaleIn: Variants = {
  initial: {
    opacity: 0,
    scale: isReducedMotion() ? 1 : 0.97,
  },
  animate: {
    opacity: 1,
    scale: 1,
    transition: transitions.spring,
  },
  exit: {
    opacity: 0,
    scale: isReducedMotion() ? 1 : 0.97,
    transition: transitions.exit,
  },
};

/**
 * 3D Perspective Card/Section entrance variant (fade + 14px rise + subtle Z scale/tilt)
 */
export const spatial3DEnter: Variants = {
  initial: {
    opacity: 0,
    y: isReducedMotion() ? 0 : 14,
    scale: isReducedMotion() ? 1 : 0.965,
  },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: transitions.spring,
  },
  exit: {
    opacity: 0,
    y: isReducedMotion() ? 0 : -8,
    scale: isReducedMotion() ? 1 : 0.98,
    transition: transitions.exit,
  },
};

/**
 * Container that staggers child variants
 */
export const staggerContainer = (staggerChildren = 0.05, delayChildren = 0): Variants => ({
  initial: {},
  animate: {
    transition: {
      staggerChildren: isReducedMotion() ? 0 : staggerChildren,
      delayChildren: isReducedMotion() ? 0 : delayChildren,
    },
  },
  exit: {
    transition: {
      staggerChildren: 0.02,
      staggerDirection: -1,
    },
  },
});

/**
 * Route level page transition variant (fade + 8px slide, ~220ms)
 */
export const routeTransition: Variants = {
  initial: {
    opacity: 0,
    y: isReducedMotion() ? 0 : 10,
    scale: isReducedMotion() ? 1 : 0.985,
  },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.24,
      ease: [0.16, 1, 0.3, 1],
    },
  },
  exit: {
    opacity: 0,
    y: isReducedMotion() ? 0 : -6,
    scale: isReducedMotion() ? 1 : 0.992,
    transition: {
      duration: 0.16,
      ease: [0.4, 0, 1, 1],
    },
  },
};

