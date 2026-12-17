import { useState } from 'react';
import { UploadScreen } from './components/UploadScreen';
import { StoryPlayer } from './components/StoryPlayer';
import { ChatParseError, parseWhatsAppChat, readChatFile } from './lib/parser';
import { computeChatStats } from './lib/stats';
import { DEMO_CHAT_TEXT } from './sample/demoChat';
import type { ChatStats } from './types/chat';

export function App() {
  const [stats, setStats] = useState<ChatStats | null>(null);
  const [error, setError] = useState<{ message: string; isGroup?: boolean } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const processChatText = (rawText: string) => {
    const parsed = parseWhatsAppChat(rawText);
    const computed = computeChatStats(parsed);
    setStats(computed);
    setError(null);
  };

  const handleFileSelected = async (file: File) => {
    setIsLoading(true);
    setError(null);
    try {
      const text = await readChatFile(file);
      processChatText(text);
    } catch (err) {
      if (err instanceof ChatParseError) {
        setError({
          message: err.message,
          isGroup: err.code === 'GROUP_CHAT',
        });
      } else {
        setError({
          message: 'Something went wrong while reading this file. Please try another .txt or .zip export.',
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleTryDemo = () => {
    setError(null);
    processChatText(DEMO_CHAT_TEXT);
  };

  if (stats) {
    return <StoryPlayer stats={stats} onReset={() => setStats(null)} />;
  }

  return (
    <UploadScreen
      onFileSelected={handleFileSelected}
      onTryDemo={handleTryDemo}
      error={error}
      isLoading={isLoading}
    />
  );
}

export default App;
