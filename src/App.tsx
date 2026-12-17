import { useEffect, useRef, useState } from 'react';
import { UploadScreen } from './components/UploadScreen';
import { StoryPlayer } from './components/StoryPlayer';
import { DEMO_CHAT_TEXT } from './sample/demoChat';
import type { ChatStats } from './types/chat';
import type { WorkerRequest, WorkerResponse } from './workers/chatWorker';

export function App() {
  const [stats, setStats] = useState<ChatStats | null>(null);
  const [error, setError] = useState<{ message: string; isGroup?: boolean } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState<{ percent: number; stage: string } | null>(null);
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  const runInWorker = (request: WorkerRequest) => {
    workerRef.current?.terminate();
    const worker = new Worker(new URL('./workers/chatWorker.ts', import.meta.url), {
      type: 'module',
    });
    workerRef.current = worker;

    setIsLoading(true);
    setError(null);
    setProgress({ percent: 5, stage: 'Starting...' });

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const msg = event.data;
      if (msg.type === 'PROGRESS') {
        setProgress({ percent: msg.percent, stage: msg.stage });
      } else if (msg.type === 'SUCCESS') {
        setStats(msg.stats);
        setIsLoading(false);
        setProgress(null);
        worker.terminate();
        workerRef.current = null;
      } else if (msg.type === 'ERROR') {
        setError({
          message: msg.message,
          isGroup: msg.code === 'GROUP_CHAT',
        });
        setIsLoading(false);
        setProgress(null);
        worker.terminate();
        workerRef.current = null;
      }
    };

    worker.onerror = () => {
      setError({
        message: 'Something went wrong while processing this chat. Please try again.',
      });
      setIsLoading(false);
      setProgress(null);
      worker.terminate();
      workerRef.current = null;
    };

    worker.postMessage(request);
  };

  const handleFileSelected = (file: File) => {
    runInWorker({ type: 'PROCESS_FILE', file });
  };

  const handleTryDemo = () => {
    runInWorker({ type: 'PROCESS_TEXT', text: DEMO_CHAT_TEXT });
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
      progress={progress}
    />
  );
}

export default App;
