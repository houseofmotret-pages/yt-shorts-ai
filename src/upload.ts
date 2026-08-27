import { google } from 'googleapis';
import fs from 'fs';
import { config } from './config';

/**
 * Upload a video to YouTube as a Short
 */
export async function uploadToYouTube(
  filePath: string,
  title: string,
  description: string = '',
  tags: string[] = ['shorts', 'viral']
): Promise<{ videoId: string; url: string }> {
  const oauth2Client = new google.auth.OAuth2(
    config.youtubeClientId,
    config.youtubeClientSecret,
    'http://localhost:3000/oauth2callback'
  );

  oauth2Client.setCredentials({
    refresh_token: config.youtubeRefreshToken,
  });

  const youtube = google.youtube({ version: 'v3', auth: oauth2Client });

  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }

  const fileSize = fs.statSync(filePath).size;

  console.log(`📤 Uploading to YouTube: "${title}"...`);

  const res = await youtube.videos.insert({
    part: ['snippet', 'status'],
    requestBody: {
      snippet: {
        title: title.substring(0, 100), // YouTube max 100 chars
        description: description || `Auto-generated Short from YouTube Shorts AI\n\n${title}`,
        tags: [...tags, 'shorts'],
        categoryId: '22', // People & Blogs
      },
      status: {
        privacyStatus: 'public',
        selfDeclaredMadeForKids: false,
        madeForKids: false,
      },
    },
    media: {
      body: fs.createReadStream(filePath),
      mimeType: 'video/mp4',
    },
  }, {
    onUploadProgress: (evt) => {
      const progress = Math.round((evt.bytesRead / fileSize) * 100);
      process.stdout.write(`\r   Progress: ${progress}%`);
    },
  });

  const videoId = res.data.id || '';
  const url = `https://youtube.com/shorts/${videoId}`;

  console.log(`\n✅ Uploaded! ${url}`);

  return { videoId, url };
}

/**
 * Generate OAuth2 tokens (run once to get refresh_token)
 * This opens a browser for authorization
 */
export async function setupYouTubeAuth(): Promise<void> {
  const oauth2Client = new google.auth.OAuth2(
    config.youtubeClientId,
    config.youtubeClientSecret,
    'http://localhost:3000/oauth2callback'
  );

  const SCOPES = ['https://www.googleapis.com/auth/youtube.upload'];

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
  });

  console.log('🔐 Authorize this app by visiting:');
  console.log(authUrl);
  console.log('\nAfter authorization, paste the code here:');
}
