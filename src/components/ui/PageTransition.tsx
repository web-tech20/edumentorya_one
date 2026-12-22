"use client";

import React from "react";
import { motion } from "framer-motion";
import { EASE_FLUID } from "./MotionPrimitives";

export const PageTransition = ({ children }: { children: React.ReactNode }) => {
  return (
    <motion.div
      initial={{ y: 12, opacity: 0, scale: 0.994 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      transition={{
        duration: 0.48,
        ease: EASE_FLUID,
      }}
    >
      {children}
    </motion.div>
  );
};
