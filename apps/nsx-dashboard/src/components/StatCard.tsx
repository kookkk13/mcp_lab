"use client";

import { motion } from "framer-motion";

const fadeUp = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3 },
};

export default function StatCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number | string;
  color?: string;
}) {
  return (
    <motion.div {...fadeUp} className="card rounded-xl px-5 py-4">
      <p className="text-xs font-medium text-[var(--text-muted)]">{label}</p>
      <p
        className="mt-1 font-mono text-2xl font-bold"
        style={{ color: color ?? "var(--text)" }}
      >
        {value}
      </p>
    </motion.div>
  );
}
