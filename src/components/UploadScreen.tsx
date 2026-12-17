import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, Sparkles, Upload, Smartphone, AlertCircle, Users } from 'lucide-react';
import { FloatingEmojis } from './FloatingEmojis';

interface UploadScreenProps {
  onFileSelected: (file: File) => void;
  onTryDemo: () => void;
  error: { message: string; isGroup?: boolean } | null;
  isLoading: boolean;
  progress: { percent: number; stage: string } | null;
}

export function UploadScreen({
  onFileSelected,
  onTryDemo,
  error,
  isLoading,
  progress,
}: UploadScreenProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [platform, setPlatform] = useState<'android' | 'iphone' | 'instagram'>('android');

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onFileSelected(files[0]);
  };

  return (
    <div className="relative flex min-h-[100dvh] w-full items-center justify-center bg-gradient-to-br from-[#ffe9f3] via-[#fff6e9] to-[#e7f6ff] p-0 sm:p-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="relative flex min-h-[100dvh] w-full max-w-[430px] flex-col justify-between overflow-hidden bg-white/75 px-5 py-7 backdrop-blur-xl sm:min-h-[760px] sm:rounded-[36px] sm:border sm:border-white/80 sm:shadow-[0_24px_60px_rgba(62,43,86,0.12)]"
      >
        <FloatingEmojis emojis={['💬', '✨', '🫶', '☕', '🌙', '🎉']} />

        <div className="relative z-10 flex flex-col gap-5">
          {/* Header */}
          <div className="text-center">
            <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full bg-pink-100/90 px-3 py-1 text-xs font-semibold text-pink-700">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Your chat story, unwrapped</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#2b2438] sm:text-3xl">
              WhatsApp &amp; Insta Wrapped of the Year
            </h1>
            <p className="mt-1.5 text-sm text-[#615674]">
              Turn any 1-on-1 WhatsApp or Instagram chat export into a cute, swipeable recap.
            </p>
          </div>

          {/* Privacy Badge */}
          <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200/80 bg-emerald-50/90 p-3.5 text-xs text-emerald-900">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div>
              <p className="font-bold">100% private &amp; client-side</p>
              <p className="mt-0.5 leading-relaxed text-emerald-800/90">
                Your chat data never leaves your browser. No backend, no database, no analytics, and no external uploads.
              </p>
            </div>
          </div>

          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFiles(e.dataTransfer.files);
            }}
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
            }}
            className={`group cursor-pointer rounded-3xl border-2 border-dashed p-6 text-center transition-all ${
              isDragging
                ? 'scale-[1.01] border-pink-400 bg-pink-50/90'
                : 'border-purple-200 bg-white/80 hover:border-pink-300 hover:bg-pink-50/40'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".txt,.zip,.json,.html,.htm"
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-400 to-violet-400 text-white shadow-md transition-transform group-hover:scale-105">
              <Upload className="h-5 w-5" />
            </div>
            <p className="text-sm font-bold text-[#2b2438]">
              {isLoading ? progress?.stage ?? 'Reading your chat...' : 'Drop your .txt, .zip, .json, or .html'}
            </p>
            {isLoading && progress ? (
              <div className="mt-3 w-full">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-purple-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-pink-400 to-violet-500 transition-all duration-200"
                    style={{ width: `${Math.max(6, progress.percent)}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs font-bold text-violet-700">
                  {progress.percent}%
                </p>
              </div>
            ) : (
              <p className="mt-1 text-xs text-[#736788]">
                or tap to browse files (up to 50 MB, without media)
              </p>
            )}
          </div>

          {/* Error / Group Chat Banner */}
          {error && (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs ${
                error.isGroup
                  ? 'border-amber-200 bg-amber-50 text-amber-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              {error.isGroup ? (
                <Users className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              )}
              <p className="leading-relaxed font-medium">{error.message}</p>
            </motion.div>
          )}

          {/* Try Demo Button */}
          <button
            type="button"
            onClick={onTryDemo}
            disabled={isLoading}
            className="w-full cursor-pointer rounded-2xl bg-[#2b2438] px-4 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#3c334d] active:scale-[0.98] disabled:opacity-60"
          >
            ✨ Try demo with sample chat
          </button>

          {/* Export Guide */}
          <div className="rounded-2xl border border-purple-100 bg-white/80 p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#2b2438]">
                <Smartphone className="h-3.5 w-3.5 text-violet-500" />
                <span>How to export your chat</span>
              </div>
              <div className="flex rounded-full bg-purple-100/70 p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setPlatform('android')}
                  className={`cursor-pointer rounded-full px-2.5 py-0.5 transition ${
                    platform === 'android'
                      ? 'bg-white text-[#2b2438] shadow-xs'
                      : 'text-[#6a5f7e]'
                  }`}
                >
                  Android
                </button>
                <button
                  type="button"
                  onClick={() => setPlatform('iphone')}
                  className={`cursor-pointer rounded-full px-2.5 py-0.5 transition ${
                    platform === 'iphone'
                      ? 'bg-white text-[#2b2438] shadow-xs'
                      : 'text-[#6a5f7e]'
                  }`}
                >
                  iPhone
                </button>
                <button
                  type="button"
                  onClick={() => setPlatform('instagram')}
                  className={`cursor-pointer rounded-full px-2.5 py-0.5 transition ${
                    platform === 'instagram'
                      ? 'bg-white text-[#2b2438] shadow-xs'
                      : 'text-[#6a5f7e]'
                  }`}
                >
                  Instagram
                </button>
              </div>
            </div>

            {platform === 'android' ? (
              <ol className="space-y-1 text-xs text-[#5d5270] list-decimal list-inside">
                <li>Open the chat → tap <strong>⋮</strong> (top right) → <strong>More</strong></li>
                <li>Tap <strong>Export chat</strong> → choose <strong>Without media</strong></li>
                <li>Save or share the <code>.txt</code> / <code>.zip</code> and drop it above</li>
              </ol>
            ) : platform === 'iphone' ? (
              <ol className="space-y-1 text-xs text-[#5d5270] list-decimal list-inside">
                <li>Open the chat → tap the <strong>contact name</strong> at the top</li>
                <li>Scroll down → tap <strong>Export Chat</strong> → <strong>Without Media</strong></li>
                <li>Save the <code>.zip</code> to Files and upload it above</li>
              </ol>
            ) : (
              <ol className="space-y-1 text-xs text-[#5d5270] list-decimal list-inside">
                <li>Instagram → <strong>Accounts Center</strong> → <strong>Your information and permissions</strong></li>
                <li>Tap <strong>Download your information</strong> → select <strong>Messages</strong> (JSON or HTML)</li>
                <li>Upload <code>message_1.json</code>, <code>message_1.html</code>, or the <code>.zip</code> above</li>
              </ol>
            )}
          </div>
        </div>

        <p className="relative z-10 mt-4 text-center text-[11px] text-[#84789a]">
          Version 1 · Made for two-person chats
        </p>
      </motion.div>
    </div>
  );
}
