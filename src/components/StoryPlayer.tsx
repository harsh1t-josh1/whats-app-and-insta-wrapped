import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { toPng } from 'html-to-image';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { ChatStats } from '../types/chat';
import { FloatingEmojis } from './FloatingEmojis';
import {
  ApproachesFirstSlide,
  GhostingSlide,
  HourlyActivitySlide,
  IntroSlide,
  SLIDE_THEMES,
  StreakSlide,
  SummarySlide,
  TopEmojisSlide,
  TopWordsSlide,
  VolumeSlide,
} from './slides/StorySlides';

interface StoryPlayerProps {
  stats: ChatStats;
  onReset: () => void;
}

const TOTAL_SLIDES = 9;

export function StoryPlayer({ stats, onReset }: StoryPlayerProps) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isDownloading, setIsDownloading] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);

  const goNext = useCallback(() => {
    setDirection(1);
    setIndex((prev) => Math.min(TOTAL_SLIDES - 1, prev + 1));
  }, []);

  const goPrev = useCallback(() => {
    setDirection(-1);
    setIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const goTo = useCallback((target: number) => {
    setDirection(target >= index ? 1 : -1);
    setIndex(target);
  }, [index]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'Escape') {
        onReset();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, onReset]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -50 || info.velocity.x < -300) {
      goNext();
    } else if (info.offset.x > 50 || info.velocity.x > 300) {
      goPrev();
    }
  };

  const handleTap = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    if (relX < rect.width * 0.3) {
      goPrev();
    } else {
      goNext();
    }
  };

  const handleDownload = async () => {
    if (!summaryRef.current || isDownloading) return;
    setIsDownloading(true);
    try {
      const dataUrl = await toPng(summaryRef.current, {
        pixelRatio: 3,
        cacheBust: true,
      });
      const link = document.createElement('a');
      const [p1, p2] = stats.participants;
      link.download = `whatsapp-wrapped-${p1}-${p2}.png`
        .toLowerCase()
        .replace(/[^a-z0-9.-]+/g, '-');
      link.href = dataUrl;
      link.click();
    } finally {
      setIsDownloading(false);
    }
  };

  const theme = SLIDE_THEMES[index];

  const renderSlide = () => {
    switch (index) {
      case 0:
        return <IntroSlide stats={stats} />;
      case 1:
        return <VolumeSlide stats={stats} />;
      case 2:
        return <ApproachesFirstSlide stats={stats} />;
      case 3:
        return <GhostingSlide stats={stats} />;
      case 4:
        return <TopEmojisSlide stats={stats} />;
      case 5:
        return <TopWordsSlide stats={stats} />;
      case 6:
        return <HourlyActivitySlide stats={stats} />;
      case 7:
        return <StreakSlide stats={stats} />;
      case 8:
        return (
          <SummarySlide
            ref={summaryRef}
            stats={stats}
            onDownload={handleDownload}
            onReset={onReset}
            isDownloading={isDownloading}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex min-h-[100dvh] w-full items-center justify-center bg-[#f6eef5] p-0 sm:p-6">
      <div
        onClick={handleTap}
        className={`relative flex h-[100dvh] w-full max-w-[430px] flex-col overflow-hidden bg-gradient-to-br ${theme.gradient} transition-colors duration-500 sm:h-[780px] sm:rounded-[36px] sm:border sm:border-white/80 sm:shadow-[0_24px_60px_rgba(62,43,86,0.16)]`}
      >
        <FloatingEmojis emojis={theme.emojis} />

        {/* Top Progress Bar + Controls */}
        <div
          className="relative z-20 px-4 pt-4 pb-2"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex gap-1.5" role="tablist" aria-label="Story progress">
            {Array.from({ length: TOTAL_SLIDES }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Go to slide ${i + 1}`}
                className="h-1.5 flex-1 cursor-pointer overflow-hidden rounded-full bg-black/10"
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    i <= index ? 'w-full bg-[#2b2438]/75' : 'w-0 bg-transparent'
                  }`}
                />
              </button>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs font-bold text-[#2b2438]/70">
              {index + 1} / {TOTAL_SLIDES}
            </span>
            <button
              type="button"
              onClick={onReset}
              aria-label="Close story"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/60 text-[#2b2438] backdrop-blur-sm transition hover:bg-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Slide Content with Swipe & Transition */}
        <div className="relative z-10 flex-1 overflow-hidden px-6 py-4">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={index}
              custom={direction}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.25}
              onDragEnd={handleDragEnd}
              initial={{ opacity: 0, x: direction > 0 ? 40 : -40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction > 0 ? -40 : 40 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="h-full w-full cursor-grab active:cursor-grabbing"
            >
              {renderSlide()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom Navigation Hint */}
        <div
          className="relative z-20 flex items-center justify-between px-5 pb-5 text-[11px] font-semibold text-[#2b2438]/55"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={goPrev}
            disabled={index === 0}
            className="flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 transition hover:bg-white/50 disabled:opacity-0"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>

          <span>Tap or swipe</span>

          <button
            type="button"
            onClick={goNext}
            disabled={index === TOTAL_SLIDES - 1}
            className="flex cursor-pointer items-center gap-1 rounded-full px-2 py-1 transition hover:bg-white/50 disabled:opacity-0"
          >
            <span>Next</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
