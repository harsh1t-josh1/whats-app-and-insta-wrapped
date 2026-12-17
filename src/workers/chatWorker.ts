import {
  ChatParseError,
  parseWhatsAppChat,
  readChatFileWithKind,
  type ChatFileKind,
  type ChatParseErrorCode,
} from '../lib/parser';
import { parseInstagramHtml, parseInstagramJson } from '../lib/instagramParser';
import { computeChatStats } from '../lib/stats';
import type { ChatStats } from '../types/chat';

export type WorkerRequest =
  | { type: 'PROCESS_FILE'; file: File }
  | { type: 'PROCESS_TEXT'; text: string };

export type WorkerResponse =
  | { type: 'PROGRESS'; percent: number; stage: string }
  | { type: 'SUCCESS'; stats: ChatStats }
  | { type: 'ERROR'; code?: ChatParseErrorCode; message: string };

function postProgress(percent: number, stage: string) {
  self.postMessage({ type: 'PROGRESS', percent: Math.round(percent), stage } satisfies WorkerResponse);
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const payload = event.data;

  try {
    let rawText: string;
    let kind: ChatFileKind = 'whatsapp-txt';

    if (payload.type === 'PROCESS_FILE') {
      const isZip = payload.file.name.toLowerCase().endsWith('.zip');
      postProgress(5, isZip ? 'Unzipping chat archive...' : 'Reading chat file...');
      const result = await readChatFileWithKind(payload.file);
      rawText = result.text;
      kind = result.kind;
      postProgress(25, 'Parsing messages...');
    } else {
      postProgress(15, 'Parsing messages...');
      rawText = payload.text;
    }

    const onParseProgress = (frac: number) => {
      postProgress(25 + frac * 40, 'Parsing messages...');
    };

    const parsed =
      kind === 'instagram-json'
        ? parseInstagramJson(rawText, onParseProgress)
        : kind === 'instagram-html'
          ? parseInstagramHtml(rawText, onParseProgress)
          : parseWhatsAppChat(rawText, onParseProgress);

    postProgress(65, 'Crunching your stats...');
    const stats = computeChatStats(parsed, (frac) => {
      postProgress(65 + frac * 33, 'Crunching your stats...');
    });

    postProgress(100, 'Ready!');
    self.postMessage({ type: 'SUCCESS', stats } satisfies WorkerResponse);
  } catch (err) {
    if (err instanceof ChatParseError) {
      self.postMessage({
        type: 'ERROR',
        code: err.code,
        message: err.message,
      } satisfies WorkerResponse);
    } else {
      self.postMessage({
        type: 'ERROR',
        message: 'Something went wrong while reading this file. Please try another .txt, .zip, .json, or .html export.',
      } satisfies WorkerResponse);
    }
  }
};
