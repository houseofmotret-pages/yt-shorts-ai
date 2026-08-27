import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { config } from './config';

export interface DownloadResult {
  filePath: string;
  title: string;
  duration: number;
}

/**
 * Download YouTube video using yt-dlp
 */
export async function downloadVideo(url: string): Promise<DownloadResult> {
  // Ensure output directory exists
  if (!fs.existsSync(config.outputDir)) {
    fs.mkdirSync(config.outputDir, { recursive: true });
  }

  const outputPath = path.join(config.outputDir, '%(title)s.%(ext)s');
  
  // Get video info first
  console.log('📋 Getting video info...');
  const infoCmd = `yt-dlp --print filename -o "${outputPath}" --print title --print duration "${url}"`;
  const infoOutput = execSync(infoCmd, { encoding: 'utf-8' }).trim();
  const lines = infoOutput.split('\n');
  
  const filename = lines[0];
  const title = lines[1] || 'Unknown';
  const duration = parseInt(lines[2] || '0');

  // Download the video
  console.log('⬇️  Downloading video...');
  const downloadCmd = [
    'yt-dlp',
    '-f', 'bestvideo[height<=1080]+bestaudio/best[height<=1080]',
    '--merge-output-format', 'mp4',
    '-o', `"${outputPath}"`,
    url
  ].join(' ');

  try {
    execSync(downloadCmd, { 
      encoding: 'utf-8', 
      stdio: 'pipe',
      timeout: 300000 // 5 min timeout
    });
  } catch (error: any) {
    throw new Error(`Download failed: ${error.stderr || error.message}`);
  }

  // Find the downloaded file
  const files = fs.readdirSync(config.outputDir);
  const mp4Files = files.filter(f => f.endsWith('.mp4'));
  if (mp4Files.length === 0) {
    throw new Error('Downloaded file not found');
  }

  // Pick the most recent mp4 file
  const latestFile = mp4Files.sort((a, b) => {
    const statA = fs.statSync(path.join(config.outputDir, a));
    const statB = fs.statSync(path.join(config.outputDir, b));
    return statB.mtimeMs - statA.mtimeMs;
  })[0];

  const filePath = path.join(config.outputDir, latestFile);

  console.log(`✅ Downloaded: ${title} (${duration}s)`);
  
  return { filePath, title, duration };
}

/**
 * Get video info without downloading
 */
export async function getVideoInfo(url: string) {
  const cmd = `yt-dlp --dump-json "${url}"`;
  const output = execSync(cmd, { encoding: 'utf-8', timeout: 30000 });
  return JSON.parse(output);
}
