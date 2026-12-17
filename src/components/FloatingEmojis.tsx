import { motion } from 'framer-motion';

interface FloatingEmojisProps {
  emojis: string[];
}

const POSITIONS = [
  { top: '8%', left: '10%', size: 'text-2xl', delay: 0, duration: 5.5 },
  { top: '16%', right: '12%', size: 'text-3xl', delay: 0.6, duration: 6.2 },
  { top: '42%', left: '6%', size: 'text-xl', delay: 1.1, duration: 5.0 },
  { top: '52%', right: '8%', size: 'text-2xl', delay: 0.3, duration: 6.8 },
  { bottom: '18%', left: '14%', size: 'text-3xl', delay: 0.9, duration: 5.8 },
  { bottom: '12%', right: '14%', size: 'text-2xl', delay: 0.4, duration: 6.0 },
];

export function FloatingEmojis({ emojis }: FloatingEmojisProps) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none" aria-hidden="true">
      {POSITIONS.map((pos, idx) => {
        const emoji = emojis[idx % emojis.length];
        return (
          <motion.span
            key={idx}
            className={`absolute ${pos.size} opacity-35`}
            style={{
              top: pos.top,
              left: pos.left,
              right: pos.right,
              bottom: pos.bottom,
            }}
            animate={{
              y: [0, -12, 0, 8, 0],
              rotate: [-6, 6, -4, 5, -6],
            }}
            transition={{
              duration: pos.duration,
              delay: pos.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            {emoji}
          </motion.span>
        );
      })}
    </div>
  );
}
