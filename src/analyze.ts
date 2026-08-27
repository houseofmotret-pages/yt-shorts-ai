import OpenAI from 'openai';
import { config } from './config';
import { TranscriptSegment } from './transcribe';

export interface ClipCandidate {
  title: string;
  startTime: number;
  endTime: number;
  duration: number;
  reason: string;
  viralScore: number; // 1-10
}

/**
 * Use GPT-4 to analyze transcript and find best clips for YouTube Shorts
 */
export async function analyzeForClips(
  segments: TranscriptSegment[],
  fullText: string,
  videoDuration: number
): Promise<ClipCandidate[]> {
  const openai = new OpenAI({ apiKey: config.openaiApiKey });

  const transcriptFormatted = segments
    .map(s => `[${s.start.toFixed(1)}s - ${s.end.toFixed(1)}s] ${s.text}`)
    .join('\n');

  const prompt = `You are a viral content strategist for YouTube Shorts. 
Analyze this video transcript and find the BEST moments that would make engaging YouTube Shorts (15-60 seconds).

Video duration: ${videoDuration} seconds
Maximum clip duration: ${config.maxShortDuration} seconds
Minimum clip duration: ${config.minShortDuration} seconds

Transcript:
${transcriptFormatted}

Select 3-5 of the most engaging, viral-worthy moments. Each moment should:
- Have a clear hook or punchline
- Be self-contained (makes sense without context)
- Have high engagement potential

Return ONLY a JSON array with this structure:
[
  {
    "title": "short title for the clip",
    "startTime": 0.0,
    "endTime": 30.0,
    "reason": "why this clip would perform well",
    "viralScore": 8
  }
]

IMPORTANT: Return ONLY valid JSON, no markdown or extra text.`;

  console.log('🧠 Analyzing with GPT-4...');

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
    max_tokens: 1500,
  });

  const responseText = completion.choices[0].message.content || '[]';
  
  // Parse the JSON response, handling possible markdown code blocks
  let cleaned = responseText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
  }

  let clips: ClipCandidate[];
  try {
    clips = JSON.parse(cleaned);
  } catch (e) {
    console.error('Failed to parse GPT response:', cleaned);
    throw new Error('Failed to parse AI response as JSON');
  }

  // Clamp durations and validate
  clips = clips.map(clip => ({
    ...clip,
    startTime: Math.max(0, clip.startTime),
    endTime: Math.min(videoDuration, clip.endTime),
    duration: clip.endTime - clip.startTime,
    viralScore: Math.min(10, Math.max(1, clip.viralScore)),
  }));

  // Sort by viral score
  clips.sort((a, b) => b.viralScore - a.viralScore);

  console.log(`✅ Found ${clips.length} clip candidates`);
  clips.forEach((c, i) => {
    console.log(`   ${i + 1}. "${c.title}" (${c.duration.toFixed(1)}s) - Viral: ${c.viralScore}/10`);
  });

  return clips;
}
