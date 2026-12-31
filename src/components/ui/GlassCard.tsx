import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

export const reveal = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: .46, ease: [.16, 1, .3, 1] } },
};

export function GlassCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <motion.div className={'glass-card ' + className} variants={reveal}>{children}</motion.div>;
}
