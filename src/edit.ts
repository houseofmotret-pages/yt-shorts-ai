import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { config } from './config';
import { TranscriptSegment } from './transcribe';
import { ClipCandidate } from './analyze';

export interface EditResult {
  filePath: string;
  title: string;
}

/**
 * Cut video, add subtitles, and format for YouTube Shorts (9:16 vertical)
 */
export async function createShort(
  videoPath: string,
  clip: ClipCandidate,
  segments: TranscriptSegment[],
  index: number
): Promise<EditResult> {
  if (!fs.existsSync(config.tempDir)) {
    fs.mkdirSync(config.tempDir, { recursive: true });
  }

  const safeTitle = clip.title.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 50);
  const outputName = `${String(index + 1).padStart(2, '0')}_${safeTitle}`;
  const outputPath = path.join(config.outputDir, `${outputName}.mp4`);

  // Filter segments that fall within this clip's time range
  const clipSegments = segments
    .filter(s => s.end > clip.startTime && s.start < clip.endTime)
    .map(s => ({
      ...s,
      start: Math.max(0, s.start - clip.startTime),
      end: Math.min(clip.duration, s.end - clip.startTime),
      text: s.text,
    }));

  // Generate ASS subtitle file (better styling than SRT)
  const assPath = path.join(config.tempDir, `${outputName}.ass`);
  generateASSSubtitle(clipSegments, assPath);

  console.log(`✂️  Creating short ${index + 1}: "${clip.title}"`);

  // Build FFmpeg command
  // Key filters:
  // 1. Crop to 9:16 (vertical for Shorts)
  // 2. Scale to 1080x1920
  // 3. Burn in subtitles
  const ffmpegCmd = [
    'ffmpeg', '-y',
    '-ss', clip.startTime.toFixed(3),
    '-t', clip.duration.toFixed(3),
    '-i', `"${videoPath}"`,
    '-vf', [
      // Scale to fill 1080 width, then crop to 1920 height (9:16)
      `scale=1080:1920:force_original_aspect_ratio=increase`,
      `crop=1080:1920`,
      // Burn subtitles
      `ass="${assPath.replace(/\\/g, '/').replace(/:/g, '\\:')}"`,
    ].join(','),
    '-c:v', 'libx264',
    '-preset', 'fast',
    '-crf', '23',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-movflags', '+faststart',
    '-r', '30',
    `"${outputPath}"`,
  ].join(' ');

  try {
    execSync(ffmpegCmd, { 
      encoding: 'utf-8', 
      stdio: 'pipe',
      timeout: 120000 // 2 min per clip
    });
  } catch (error: any) {
    throw new Error(`FFmpeg failed for clip "${clip.title}": ${error.stderr || error.message}`);
  }

  const fileSize = fs.statSync(outputPath).size / (1024 * 1024);
  console.log(`✅ Created: ${outputName}.mp4 (${fileSize.toFixed(1)}MB)`);

  return { filePath: outputPath, title: clip.title };
}

/**
 * Generate ASS (Advanced SubStation Alpha) subtitle file with styling
 */
function generateASSSubtitle(segments: TranscriptSegment[], outputPath: string): void {
  const fontName = config.subtitleFont;
  const fontSize = config.subtitleFontsize;

  const header = `[Script Info]
Title: YouTube Shorts Subtitles
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,${fontName},${fontSize},&H00FFFFFF,&H000000FF,&H00000000,&H80000000,1,0,0,0,100,100,0,0,1,3,1,2,30,30,80,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

  const events = segments
    .filter(s => s.text.trim())
    .map(s => {
      const start = formatASSTime(s.start);
      const end = formatASSTime(s.end);
      return `Dialogue: 0,${start},${end},Default,,0,0,0,,${escapeASS(s.text)}`;
    })
    .join('\n');

  fs.writeFileSync(outputPath, header + events, 'utf-8');
}

function formatASSTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h}:${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`;
}

function escapeASS(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\{/g, '\\{').replace(/\}/g, '\\}');
}
