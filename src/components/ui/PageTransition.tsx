"use client";

import React from "react";
import { motion } from "framer-motion";
import { EASE_FLUID } from "./MotionPrimitives";

export const PageTransition = ({ children }: { children: React.ReactNode }) => {
  return (
    <motion.div
      initial={{ y: 14, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{
        duration: 0.55,
        ease: EASE_FLUID,
      }}
    >
      {children}
    </motion.div>
  );
};
