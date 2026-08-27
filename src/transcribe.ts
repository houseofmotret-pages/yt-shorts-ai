import fs from 'fs';
import OpenAI from 'openai';
import { config } from './config';

export interface TranscriptSegment {
  id: number;
  start: number;
  end: number;
  text: string;
}

export interface TranscriptResult {
  segments: TranscriptSegment[];
  fullText: string;
  language: string;
}

/**
 * Transcribe video using OpenAI Whisper API
 */
export async function transcribeVideo(videoPath: string): Promise<TranscriptResult> {
  const openai = new OpenAI({ apiKey: config.openaiApiKey });

  if (!fs.existsSync(videoPath)) {
    throw new Error(`Video file not found: ${videoPath}`);
  }

  console.log('🎙️  Transcribing with Whisper...');

  const response = await openai.audio.transcriptions.create({
    file: fs.createReadStream(videoPath),
    model: 'whisper-1',
    response_format: 'verbose_json',
    timestamp_granularities: ['segment'],
  });

  const segments: TranscriptSegment[] = (response.segments || []).map((seg: any, idx: number) => ({
    id: idx,
    start: seg.start,
    end: seg.end,
    text: seg.text.trim(),
  }));

  console.log(`✅ Transcribed: ${segments.length} segments, language: ${response.language}`);

  return {
    segments,
    fullText: response.text,
    language: response.language || 'id',
  };
}

/**
 * Save transcript as SRT file
 */
export function saveAsSRT(segments: TranscriptSegment[], outputPath: string): void {
  const srtContent = segments
    .map((seg, idx) => {
      const startTime = formatSRTTime(seg.start);
      const endTime = formatSRTTime(seg.end);
      return `${idx + 1}\n${startTime} --> ${endTime}\n${seg.text}\n`;
    })
    .join('\n');

  fs.writeFileSync(outputPath, srtContent, 'utf-8');
  console.log(`💾 SRT saved: ${outputPath}`);
}

function formatSRTTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.round((seconds % 1) * 1000);
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(ms, 3)}`;
}

function pad(n: number, len = 2): string {
  return String(n).padStart(len, '0');
}
