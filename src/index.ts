#!/usr/bin/env node

import { Command } from 'commander';
import { downloadVideo } from './download';
import { transcribeVideo, saveAsSRT } from './transcribe';
import { analyzeForClips } from './analyze';
import { createShort } from './edit';
import { uploadToYouTube } from './upload';
import { config } from './config';
import path from 'path';
import fs from 'fs';

const program = new Command();

program
  .name('yt-shorts-ai')
  .description('AI-powered YouTube Shorts creator')
  .version('1.0.0');

program
  .command('process')
  .description('Full pipeline: download → transcribe → analyze → edit → upload')
  .argument('<url>', 'YouTube video URL')
  .option('--no-upload', 'Skip uploading to YouTube')
  .option('--clips <n>', 'Number of clips to generate', '3')
  .action(async (url: string, options: any) => {
    try {
      console.log('🎬 YouTube Shorts AI - Full Pipeline');
      console.log('=====================================\n');

      // Step 1: Download
      console.log('📥 STEP 1: Downloading video...');
      const { filePath, title, duration } = await downloadVideo(url);
      console.log();

      // Step 2: Transcribe
      console.log('🎙️  STEP 2: Transcribing...');
      const transcript = await transcribeVideo(filePath);
      
      // Save SRT
      const srtPath = path.join(config.outputDir, `${title.replace(/[^a-zA-Z0-9]/g, '_')}.srt`);
      saveAsSRT(transcript.segments, srtPath);
      console.log();

      // Step 3: Analyze for best clips
      console.log('🧠 STEP 3: Analyzing best moments...');
      const clips = await analyzeForClips(transcript.segments, transcript.fullText, duration);
      console.log();

      // Step 4: Create shorts
      console.log('✂️  STEP 4: Creating Shorts...');
      const maxClips = parseInt(options.clips) || 3;
      const selectedClips = clips.slice(0, maxClips);
      
      const results = [];
      for (let i = 0; i < selectedClips.length; i++) {
        const result = await createShort(filePath, selectedClips[i], transcript.segments, i);
        results.push(result);
      }
      console.log();

      // Step 5: Upload (optional)
      if (options.upload !== false && config.youtubeRefreshToken) {
        console.log('📤 STEP 5: Uploading to YouTube...');
        for (const result of results) {
          try {
            await uploadToYouTube(result.filePath, result.title);
          } catch (err: any) {
            console.error(`⚠️  Upload failed for "${result.title}": ${err.message}`);
          }
        }
      } else {
        console.log('⏭️  STEP 5: Upload skipped (use --upload flag and set YouTube credentials)');
      }

      // Summary
      console.log('\n=====================================');
      console.log('🎉 DONE! Generated files:');
      results.forEach(r => {
        const size = (fs.statSync(r.filePath).size / (1024 * 1024)).toFixed(1);
        console.log(`   📹 ${path.basename(r.filePath)} (${size}MB)`);
      });
      console.log(`   📝 ${path.basename(srtPath)} (subtitles)`);
      console.log(`\n📂 Output: ${config.outputDir}`);

    } catch (error: any) {
      console.error(`\n❌ Error: ${error.message}`);
      process.exit(1);
    }
  });

program
  .command('download')
  .description('Download a YouTube video')
  .argument('<url>', 'YouTube video URL')
  .action(async (url: string) => {
    try {
      const result = await downloadVideo(url);
      console.log(`\n✅ Saved to: ${result.filePath}`);
    } catch (error: any) {
      console.error(`❌ Error: ${error.message}`);
      process.exit(1);
    }
  });

program
  .command('transcribe')
  .description('Transcribe a local video file')
  .argument('<file>', 'Path to video file')
  .action(async (file: string) => {
    try {
      const result = await transcribeVideo(file);
      const srtPath = file.replace(/\.[^.]+$/, '.srt');
      saveAsSRT(result.segments, srtPath);
      console.log(`\n✅ Transcript saved to: ${srtPath}`);
    } catch (error: any) {
      console.error(`❌ Error: ${error.message}`);
      process.exit(1);
    }
  });

program.parse();
