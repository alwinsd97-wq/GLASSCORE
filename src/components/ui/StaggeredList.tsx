import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

export function StaggeredList({ animate, children, className }: { animate: boolean; children: ReactNode; className: string }) {
  return <motion.div className={'desktop-grid ' + className} initial={animate ? 'hidden' : false}
    whileInView="visible" viewport={{ once: true }} variants={{ visible: { transition: { staggerChildren: animate ? .05 : 0 } } }}>
    {children}
  </motion.div>;
}
