# 🎬 YT Shorts AI

AI-powered tool to automatically create YouTube Shorts from any YouTube video.

## Features

- 📥 **Auto Download** - Download any YouTube video
- 🎙️ **AI Transcription** - Transcribe with OpenAI Whisper
- 🧠 **Smart Clip Selection** - GPT-4 finds the most viral-worthy moments
- ✂️ **Auto Editing** - Cut, crop to 9:16, and add styled subtitles
- 📤 **Auto Upload** - Upload directly to YouTube Shorts

## Prerequisites

- Node.js 18+
- FFmpeg (`ffmpeg -v` to check)
- yt-dlp (`yt-dlp --version` to check)
- OpenAI API key

## Setup

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your API keys
```

## Usage

```bash
# Full pipeline: download → transcribe → analyze → edit
npx tsx src/index.ts process "https://youtube.com/watch?v=XXXXX"

# Skip upload (just create the shorts)
npx tsx src/index.ts process "https://youtube.com/watch?v=XXXXX" --no-upload

# Generate more clips
npx tsx src/index.ts process "https://youtube.com/watch?v=XXXXX" --clips 5

# Individual commands
npx tsx src/index.ts download "https://youtube.com/watch?v=XXXXX"
npx tsx src/index.ts transcribe ./path/to/video.mp4
```

## Output

Videos are saved to `./output/` directory:
- Each short is cropped to 9:16 (1080x1920) for YouTube Shorts
- Subtitles are burned in with bold styling
- SRT files are also saved for each video

## Environment Variables

| Variable | Description |
|----------|-------------|
| `OPENAI_API_KEY` | Your OpenAI API key |
| `YOUTUBE_CLIENT_ID` | YouTube API client ID |
| `YOUTUBE_CLIENT_SECRET` | YouTube API client secret |
| `YOUTUBE_REFRESH_TOKEN` | YouTube OAuth refresh token |

## Tech Stack

- **Runtime**: Node.js + TypeScript
- **Download**: yt-dlp
- **Transcription**: OpenAI Whisper API
- **AI Analysis**: GPT-4o
- **Video Editing**: FFmpeg
- **Upload**: YouTube Data API v3
