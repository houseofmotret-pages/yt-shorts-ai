import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export const config = {
  // OpenAI
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  
  // YouTube
  youtubeClientId: process.env.YOUTUBE_CLIENT_ID || '',
  youtubeClientSecret: process.env.YOUTUBE_CLIENT_SECRET || '',
  youtubeRefreshToken: process.env.YOUTUBE_REFRESH_TOKEN || '',
  
  // Video settings
  maxShortDuration: parseInt(process.env.MAX_SHORT_DURATION || '60'),
  minShortDuration: parseInt(process.env.MIN_SHORT_DURATION || '15'),
  
  // Subtitle settings
  subtitleFont: process.env.SUBTITLE_FONT || 'Arial',
  subtitleFontsize: parseInt(process.env.SUBTITLE_FONTSIZE || '24'),
  
  // Paths
  outputDir: path.resolve(__dirname, '..', 'output'),
  tempDir: path.resolve(__dirname, '..', 'output', 'temp'),
};
