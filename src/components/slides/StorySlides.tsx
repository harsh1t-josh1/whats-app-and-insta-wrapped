import { forwardRef } from 'react';
import { motion } from 'framer-motion';
import { Download, RotateCcw } from 'lucide-react';
import type { ChatStats } from '../../types/chat';
import {
  formatDateKeyNice,
  formatDateShort,
  formatDuration,
  formatHour,
  formatMonthKeyNice,
} from '../../lib/formatters';

export interface SlideTheme {
  gradient: string;
  emojis: string[];
  accentText: string;
}

export const SLIDE_THEMES: SlideTheme[] = [
  // 1. Intro
  {
    gradient: 'from-[#ffd6e8] via-[#ffe8d6] to-[#fff4cc]',
    emojis: ['✨', '💌', '🫶', '💬', '🌸', '🎀'],
    accentText: 'text-pink-700',
  },
  // 2. Total messages
  {
    gradient: 'from-[#d8f3dc] via-[#e9f5db] to-[#fefae0]',
    emojis: ['💬', '📱', '⚡', '🔥', '💭', '✨'],
    accentText: 'text-emerald-800',
  },
  // 3. Who approaches first
  {
    gradient: 'from-[#e0c3fc] via-[#f3d5ff] to-[#ffe5ec]',
    emojis: ['👋', '☀️', '💬', '🫶', '✨', '🌷'],
    accentText: 'text-purple-800',
  },
  // 4. Who ghosts whom
  {
    gradient: 'from-[#cdeac0] via-[#e2ece9] to-[#dfe7fd]',
    emojis: ['👻', '⏳', '👀', '🫧', '💨', '🕰️'],
    accentText: 'text-indigo-800',
  },
  // 5. Most used emoji
  {
    gradient: 'from-[#fff1c9] via-[#ffe0e9] to-[#f8edeb]',
    emojis: ['😂', '❤️‍🔥', '✨', '🥺', '🫶', '🎉'],
    accentText: 'text-rose-700',
  },
  // 6. Favourite words
  {
    gradient: 'from-[#d0f4de] via-[#e4c1f9] to-[#fcf6bd]',
    emojis: ['🗣️', '📝', '☕', '✨', '💫', '🎧'],
    accentText: 'text-violet-800',
  },
  // 7. Night owl or early bird
  {
    gradient: 'from-[#c8d8ff] via-[#e2d4ff] to-[#ffd6e0]',
    emojis: ['🦉', '🌙', '☀️', '🐦', '⭐', '☕'],
    accentText: 'text-indigo-900',
  },
  // 8. Streak & busiest month
  {
    gradient: 'from-[#ffcfd2] via-[#fde4cf] to-[#fbf8cc]',
    emojis: ['🔥', '📅', '🏆', '✨', '🎊', '💪'],
    accentText: 'text-orange-800',
  },
  // 9. Summary card
  {
    gradient: 'from-[#f3d5ff] via-[#ffe5ec] to-[#fff3d6]',
    emojis: ['🎁', '✨', '🫶', '📸', '💖', '🌟'],
    accentText: 'text-fuchsia-800',
  },
];

interface SlideProps {
  stats: ChatStats;
}

export function IntroSlide({ stats }: SlideProps) {
  const [p1, p2] = stats.participants;
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 18 }}
        className="mb-5 rounded-full bg-white/75 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-pink-700 shadow-xs"
      >
        WhatsApp &amp; Insta Wrapped of the Year
      </motion.div>

      <motion.h2
        initial={{ y: 18, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="text-4xl leading-tight font-black text-[#2b2438]"
      >
        {p1}
        <span className="mx-2 inline-block text-pink-500">&amp;</span>
        {p2}
      </motion.h2>

      <motion.div
        initial={{ y: 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.22 }}
        className="mt-6 rounded-3xl bg-white/75 px-6 py-4 shadow-sm backdrop-blur-sm"
      >
        <p className="text-xs font-bold uppercase tracking-wider text-[#7a6e8f]">
          Your Story Timeline
        </p>
        <p className="mt-1 text-base font-extrabold text-[#2b2438]">
          {formatDateShort(stats.dateRange.start)} — {formatDateShort(stats.dateRange.end)}
        </p>
        <p className="mt-1 text-xs font-semibold text-pink-600">
          {stats.dateRange.totalDays.toLocaleString()} days of memories
        </p>
      </motion.div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.35 }}
        className="mt-8 max-w-[280px] text-sm font-medium text-[#524766]"
      >
        Ready to see who texts more, who ghosts whom, and what you two talk about most? Tap to begin!
      </motion.p>
    </div>
  );
}

export function VolumeSlide({ stats }: SlideProps) {
  const [p1, p2] = stats.participants;
  const c1 = stats.messageCounts[p1] ?? 0;
  const c2 = stats.messageCounts[p2] ?? 0;
  const pct1 = Math.round((c1 / Math.max(1, stats.totalMessages)) * 100);
  const pct2 = 100 - pct1;
  const isTie = c1 === c2;

  return (
    <div className="flex h-full flex-col justify-center">
      <p className="text-xs font-bold uppercase tracking-wider text-emerald-800/80">
        Total Chatter
      </p>
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="mt-2 text-5xl font-black tracking-tight text-[#2b2438]"
      >
        {stats.totalMessages.toLocaleString()}
      </motion.div>
      <p className="text-sm font-bold text-emerald-900/80">messages exchanged</p>

      {/* Split bar */}
      <div className="mt-7 rounded-3xl bg-white/80 p-4 shadow-sm backdrop-blur-sm">
        <div className="mb-2 flex justify-between text-xs font-bold text-[#2b2438]">
          <span>
            {p1} · {pct1}%
          </span>
          <span>
            {p2} · {pct2}%
          </span>
        </div>
        <div className="flex h-4 w-full overflow-hidden rounded-full bg-emerald-100">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct1}%` }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="h-full bg-gradient-to-r from-emerald-400 to-teal-400"
          />
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct2}%` }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="h-full bg-gradient-to-r from-amber-300 to-orange-300"
          />
        </div>
        <div className="mt-2 flex justify-between text-xs font-semibold text-[#645978]">
          <span>{c1.toLocaleString()} msgs</span>
          <span>{c2.toLocaleString()} msgs</span>
        </div>
      </div>

      {/* Most active day */}
      <div className="mt-4 rounded-3xl bg-white/80 p-4 shadow-sm backdrop-blur-sm">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
          Most Active Day
        </p>
        <p className="mt-1 text-lg font-extrabold text-[#2b2438]">
          {formatDateKeyNice(stats.mostActiveDay.date)}
        </p>
        <p className="text-xs font-semibold text-[#645978]">
          {stats.mostActiveDay.count.toLocaleString()} messages in a single day!
        </p>
      </div>

      <p className="mt-6 text-center text-sm font-semibold text-[#473d59]">
        {isTie
          ? 'An exact 50/50 split — perfectly balanced, as all chats should be.'
          : `${stats.topTexter} carries the keyboard, but both of you clearly had a lot to say.`}
      </p>
    </div>
  );
}

export function ApproachesFirstSlide({ stats }: SlideProps) {
  const [p1, p2] = stats.participants;
  const a1 = stats.approachesFirst.counts[p1] ?? 0;
  const a2 = stats.approachesFirst.counts[p2] ?? 0;
  const isTie = a1 === a2;

  return (
    <div className="flex h-full flex-col justify-center">
      <p className="text-xs font-bold uppercase tracking-wider text-purple-800/80">
        Icebreaker Award
      </p>
      <h2 className="mt-1 text-3xl font-black text-[#2b2438]">
        Who approaches first?
      </h2>
      <p className="mt-1 text-xs font-medium text-[#645978]">
        Counted whenever someone texts after 6+ hours of silence ({stats.approachesFirst.totalConversations} convos)
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3">
        {[p1, p2].map((person, idx) => {
          const count = stats.approachesFirst.counts[person] ?? 0;
          const isLeader = !isTie && stats.approachesFirst.leader === person;
          return (
            <motion.div
              key={person}
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 + idx * 0.1 }}
              className={`rounded-3xl p-4 text-center shadow-sm backdrop-blur-sm ${
                isLeader
                  ? 'border-2 border-purple-400 bg-white/90'
                  : 'bg-white/75'
              }`}
            >
              {isLeader && (
                <span className="mb-1 inline-block rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-700">
                  First Mover
                </span>
              )}
              <p className="truncate text-sm font-bold text-[#2b2438]">{person}</p>
              <p className="mt-2 text-4xl font-black text-purple-700">{count}</p>
              <p className="text-xs font-semibold text-[#6f6384]">times</p>
            </motion.div>
          );
        })}
      </div>

      <p className="mt-7 text-center text-sm font-semibold text-[#4b3f61]">
        {isTie
          ? 'You both break the silence equally — zero ego in this chat!'
          : `${stats.approachesFirst.leader} is officially the one keeping the spark alive.`}
      </p>
    </div>
  );
}

export function GhostingSlide({ stats }: SlideProps) {
  const [p1, p2] = stats.participants;
  const m1 = stats.ghosting.medianReplyMinutes[p1] ?? 0;
  const m2 = stats.ghosting.medianReplyMinutes[p2] ?? 0;
  const longest = stats.ghosting.longestWait;

  return (
    <div className="flex h-full flex-col justify-center">
      <p className="text-xs font-bold uppercase tracking-wider text-indigo-800/80">
        Reply Speed Check
      </p>
      <h2 className="mt-1 text-3xl font-black text-[#2b2438]">
        Who ghosts whom? 👻
      </h2>
      <p className="mt-1 text-xs font-medium text-[#645978]">
        Median reply time (goodbyes &amp; good nights excluded)
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3">
        {[
          { name: p1, median: m1 },
          { name: p2, median: m2 },
        ].map((item, idx) => (
          <motion.div
            key={item.name}
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1 + idx * 0.1 }}
            className="rounded-3xl bg-white/80 p-4 text-center shadow-sm backdrop-blur-sm"
          >
            <p className="truncate text-sm font-bold text-[#2b2438]">{item.name}</p>
            <p className="mt-2 text-3xl font-black text-indigo-700">
              {formatDuration(item.median)}
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-[#6f6384]">
              median reply
            </p>
          </motion.div>
        ))}
      </div>

      {longest && (
        <div className="mt-4 rounded-3xl bg-white/80 p-4 shadow-sm backdrop-blur-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
            Longest Wait
          </p>
          <p className="mt-1 text-xl font-black text-[#2b2438]">
            {formatDuration(longest.minutes)}
          </p>
          <p className="mt-0.5 text-xs font-medium text-[#5d5270]">
            <strong>{longest.replier}</strong> left <strong>{longest.waiter}</strong> waiting on{' '}
            {formatDateKeyNice(longest.date)}
          </p>
        </div>
      )}

      <p className="mt-6 text-center text-sm font-semibold text-[#473d59]">
        {stats.ghosting.biggerGhoster
          ? `${stats.ghosting.biggerGhoster} likes to build a little suspense before replying.`
          : 'You both reply at basically the same speed — impressive!'}
      </p>
    </div>
  );
}

export function TopEmojisSlide({ stats }: SlideProps) {
  const [p1, p2] = stats.participants;

  return (
    <div className="flex h-full flex-col justify-center">
      <p className="text-xs font-bold uppercase tracking-wider text-rose-700/80">
        Emoji Personality
      </p>
      <h2 className="mt-1 text-3xl font-black text-[#2b2438]">
        Your signature emojis
      </h2>

      <div className="mt-6 space-y-4">
        {[p1, p2].map((person, idx) => {
          const list = stats.topEmojis[person] ?? [];
          return (
            <motion.div
              key={person}
              initial={{ x: idx === 0 ? -16 : 16, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.1 + idx * 0.12 }}
              className="rounded-3xl bg-white/80 p-4 shadow-sm backdrop-blur-sm"
            >
              <p className="mb-3 text-sm font-extrabold text-[#2b2438]">{person}</p>
              {list.length === 0 ? (
                <p className="text-xs text-[#736788]">No emojis used yet — pure text minimalist!</p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {list.map((item, rank) => (
                    <div
                      key={item.emoji}
                      className="flex flex-col items-center rounded-2xl bg-rose-50/80 py-2.5"
                    >
                      <span className="text-3xl">{item.emoji}</span>
                      <span className="mt-1 text-xs font-bold text-rose-800">
                        {item.count}×
                      </span>
                      <span className="text-[10px] font-semibold text-[#7a6e8f]">
                        #{rank + 1}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      <p className="mt-6 text-center text-sm font-semibold text-[#524766]">
        A picture says a thousand words, but these emojis did all the heavy lifting.
      </p>
    </div>
  );
}

export function TopWordsSlide({ stats }: SlideProps) {
  const [p1, p2] = stats.participants;

  return (
    <div className="flex h-full flex-col justify-center">
      <p className="text-xs font-bold uppercase tracking-wider text-violet-800/80">
        Vocabulary Check
      </p>
      <h2 className="mt-1 text-3xl font-black text-[#2b2438]">
        Favourite words
      </h2>
      <p className="mt-1 text-xs font-medium text-[#645978]">
        Top 5 per person (filler words &amp; links filtered out)
      </p>

      <div className="mt-6 space-y-4">
        {[p1, p2].map((person, idx) => {
          const words = stats.topWords[person] ?? [];
          return (
            <motion.div
              key={person}
              initial={{ y: 14, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 + idx * 0.12 }}
              className="rounded-3xl bg-white/80 p-4 shadow-sm backdrop-blur-sm"
            >
              <p className="mb-2.5 text-sm font-extrabold text-[#2b2438]">{person}</p>
              {words.length === 0 ? (
                <p className="text-xs text-[#736788]">Not enough words to rank yet.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {words.map((w, i) => (
                    <span
                      key={w.word}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                        i === 0
                          ? 'bg-violet-600 text-white'
                          : 'bg-violet-100/90 text-violet-900'
                      }`}
                    >
                      <span>{w.word}</span>
                      <span className="opacity-75">· {w.count}</span>
                    </span>
                  ))}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      <p className="mt-6 text-center text-sm font-semibold text-[#4e4363]">
        Basically your entire inside-joke dictionary in 10 words.
      </p>
    </div>
  );
}

export function HourlyActivitySlide({ stats }: SlideProps) {
  const [p1, p2] = stats.participants;
  const h1 = stats.hourlyActivity.hours[p1] ?? new Array(24).fill(0);
  const h2 = stats.hourlyActivity.hours[p2] ?? new Array(24).fill(0);
  const maxVal = Math.max(1, ...h1, ...h2);

  const badgeEmoji = (type: string) => {
    if (type === 'Night Owl') return '🦉';
    if (type === 'Early Bird') return '🐦';
    return '☀️';
  };

  return (
    <div className="flex h-full flex-col justify-center">
      <p className="text-xs font-bold uppercase tracking-wider text-indigo-900/80">
        Clock Watch
      </p>
      <h2 className="mt-1 text-3xl font-black text-[#2b2438]">
        Night owl or early bird?
      </h2>

      <div className="mt-5 space-y-4">
        {[p1, p2].map((person) => {
          const hours = stats.hourlyActivity.hours[person] ?? new Array(24).fill(0);
          const peak = stats.hourlyActivity.peakHour[person] ?? 0;
          const type = stats.hourlyActivity.chronotype[person];
          return (
            <div key={person} className="rounded-3xl bg-white/80 p-4 shadow-sm backdrop-blur-sm">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-extrabold text-[#2b2438]">{person}</span>
                <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-800">
                  {badgeEmoji(type)} {type} · Peak {formatHour(peak)}
                </span>
              </div>

              <div className="flex h-16 items-end gap-[3px]">
                {hours.map((count, hour) => {
                  const heightPct = Math.max(6, Math.round((count / maxVal) * 100));
                  return (
                    <div
                      key={hour}
                      title={`${formatHour(hour)}: ${count} msgs`}
                      className={`flex-1 rounded-t-sm transition-all ${
                        hour === peak ? 'bg-indigo-600' : 'bg-indigo-300/80'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  );
                })}
              </div>
              <div className="mt-1 flex justify-between text-[10px] font-semibold text-[#736788]">
                <span>12AM</span>
                <span>6AM</span>
                <span>12PM</span>
                <span>6PM</span>
                <span>11PM</span>
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-5 text-center text-sm font-semibold text-[#473d59]">
        Sleep schedules? Optional when the conversation is good.
      </p>
    </div>
  );
}

export function StreakSlide({ stats }: SlideProps) {
  return (
    <div className="flex h-full flex-col justify-center">
      <p className="text-xs font-bold uppercase tracking-wider text-orange-800/80">
        Consistency &amp; Peaks
      </p>
      <h2 className="mt-1 text-3xl font-black text-[#2b2438]">
        Unstoppable streak 🔥
      </h2>

      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="mt-6 rounded-3xl bg-white/85 p-6 text-center shadow-sm backdrop-blur-sm"
      >
        <p className="text-xs font-bold uppercase tracking-wider text-orange-700">
          Longest Daily Streak
        </p>
        <p className="mt-2 text-6xl font-black text-[#2b2438]">
          {stats.streaks.longestStreakDays}
        </p>
        <p className="text-sm font-bold text-orange-700">
          {stats.streaks.longestStreakDays === 1 ? 'day' : 'consecutive days'}
        </p>
        {stats.streaks.streakStart && stats.streaks.streakEnd && (
          <p className="mt-2 text-xs font-semibold text-[#6f6384]">
            {formatDateKeyNice(stats.streaks.streakStart)} →{' '}
            {formatDateKeyNice(stats.streaks.streakEnd)}
          </p>
        )}
      </motion.div>

      <div className="mt-4 rounded-3xl bg-white/80 p-4 text-center shadow-sm backdrop-blur-sm">
        <p className="text-xs font-bold uppercase tracking-wider text-orange-700">
          Busiest Month
        </p>
        <p className="mt-1 text-2xl font-black text-[#2b2438]">
          {formatMonthKeyNice(stats.streaks.busiestMonth.month)}
        </p>
        <p className="text-xs font-semibold text-[#6f6384]">
          {stats.streaks.busiestMonth.count.toLocaleString()} messages sent
        </p>
      </div>

      <p className="mt-6 text-center text-sm font-semibold text-[#524766]">
        {stats.streaks.longestStreakDays >= 7
          ? 'Not a single day missed — certified daily habit.'
          : 'Short and sweet streaks, always picking right back up.'}
      </p>
    </div>
  );
}

interface SummarySlideProps extends SlideProps {
  onDownload: () => void;
  onReset: () => void;
  isDownloading: boolean;
}

export const SummarySlide = forwardRef<HTMLDivElement, SummarySlideProps>(
  ({ stats, onDownload, onReset, isDownloading }, ref) => {
    const [p1, p2] = stats.participants;
    const e1 = stats.topEmojis[p1]?.[0]?.emoji ?? '💬';
    const e2 = stats.topEmojis[p2]?.[0]?.emoji ?? '✨';
    const w1 = stats.topWords[p1]?.[0]?.word ?? '—';
    const w2 = stats.topWords[p2]?.[0]?.word ?? '—';

    return (
      <div className="flex h-full flex-col justify-center">
        {/* Capture target */}
        <div
          ref={ref}
          className="rounded-3xl bg-gradient-to-br from-[#ffe2f0] via-[#fff2e2] to-[#e4f0ff] p-5 shadow-lg border border-white"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-fuchsia-700">
              WhatsApp &amp; Insta Wrapped of the Year
            </span>
            <span className="shrink-0 text-[11px] font-bold text-[#6f6384]">
              {formatDateShort(stats.dateRange.start)} – {formatDateShort(stats.dateRange.end)}
            </span>
          </div>

          <h3 className="mt-3 text-2xl font-black text-[#2b2438]">
            {p1} &amp; {p2}
          </h3>

          <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-2xl bg-white/85 p-3">
              <p className="font-bold text-[#736788]">Total Messages</p>
              <p className="mt-0.5 text-lg font-black text-[#2b2438]">
                {stats.totalMessages.toLocaleString()}
              </p>
            </div>
            <div className="rounded-2xl bg-white/85 p-3">
              <p className="font-bold text-[#736788]">Longest Streak</p>
              <p className="mt-0.5 text-lg font-black text-[#2b2438]">
                {stats.streaks.longestStreakDays} days 🔥
              </p>
            </div>
            <div className="rounded-2xl bg-white/85 p-3">
              <p className="font-bold text-[#736788]">First Mover</p>
              <p className="mt-0.5 truncate text-base font-black text-purple-700">
                {stats.approachesFirst.leader}
              </p>
            </div>
            <div className="rounded-2xl bg-white/85 p-3">
              <p className="font-bold text-[#736788]">Busiest Month</p>
              <p className="mt-0.5 truncate text-sm font-black text-orange-700">
                {formatMonthKeyNice(stats.streaks.busiestMonth.month)}
              </p>
            </div>
          </div>

          <div className="mt-2.5 rounded-2xl bg-white/85 p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#2b2438]">
                {p1}: {e1} · “{w1}”
              </span>
              <span className="font-semibold text-[#6f6384]">
                {stats.hourlyActivity.chronotype[p1]}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between">
              <span className="font-bold text-[#2b2438]">
                {p2}: {e2} · “{w2}”
              </span>
              <span className="font-semibold text-[#6f6384]">
                {stats.hourlyActivity.chronotype[p2]}
              </span>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div
          className="mt-4 flex flex-col gap-2.5"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onDownload}
            disabled={isDownloading}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#2b2438] px-4 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#3d344f] active:scale-[0.98] disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            <span>{isDownloading ? 'Saving PNG...' : 'Download summary card (PNG)'}</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-white/80 px-4 py-2.5 text-xs font-bold text-[#2b2438] transition hover:bg-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Upload another chat</span>
          </button>
        </div>
      </div>
    );
  }
);
SummarySlide.displayName = 'SummarySlide';
