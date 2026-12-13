"use client";

import { MotionConfig } from "motion/react";

/** Turns off transform and layout animations for people who ask their OS for reduced motion. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
