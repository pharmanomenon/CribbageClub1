"use client";

import { motion } from "framer-motion";
import { CardBack } from "@/ui/primitives/CardBack";

/**
 * The deck source for the deal moment. Rendered absolute-positioned at the
 * top-centre of its parent (DiscardSurface's Stage zone). Mirrors the
 * CutSurface deck stack: 3 face-down CardBacks slightly offset and rotated.
 *
 * Opacity-only entrance/exit via framer-motion — INV-8 safe (no positional
 * motion). DiscardSurface mounts/unmounts this inside an `AnimatePresence`
 * so the exit animation plays when `useDealMoment` flips back to false.
 */
export function DealDeck(): React.ReactNode {
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2"
      aria-hidden
    >
      <div className="relative">
        <div className="absolute" style={{ left: 6, top: 6 }}>
          <CardBack rotate={-4} />
        </div>
        <div className="absolute" style={{ left: 3, top: 3 }}>
          <CardBack rotate={2} />
        </div>
        <div className="relative">
          <CardBack rotate={-1} />
        </div>
      </div>
    </motion.div>
  );
}
