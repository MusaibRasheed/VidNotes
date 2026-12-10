import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from monorepo root first, falling back to current working directory
const rootEnvPath = path.resolve(__dirname, '../../../.env');
if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
} else {
  dotenv.config();
}

const rawPort = process.env.PORT ?? '5000';
const port = Number.parseInt(rawPort, 10);

if (Number.isNaN(port) || port < 1 || port > 65535) {
  throw new Error(`Invalid PORT value: "${rawPort}". Expected an integer between 1 and 65535.`);
}

const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').trim();
const rawMongoUri = (process.env.MONGODB_URI || '').trim();
const isPlaceholderMongoUri =
  !rawMongoUri || rawMongoUri.includes('<your');

if (isPlaceholderMongoUri) {
  console.warn(
    '[env] MONGODB_URI is not configured. Set MONGODB_URI in .env (e.g. mongodb://localhost:27017/vidnotes) to enable database connectivity.'
  );
}

const llmApiKey = (process.env.LLM_API_KEY || '').trim();
const openaiApiKey = (
  process.env.OPENAI_API_KEY ||
  (llmApiKey.startsWith('sk-') ? llmApiKey : '')
).trim();
const geminiApiKey = (
  process.env.GEMINI_API_KEY ||
  (llmApiKey.startsWith('AIza') ? llmApiKey : '')
).trim();

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port,
  clientUrl,
  mongodbUri: isPlaceholderMongoUri ? '' : rawMongoUri,
  llmApiKey,
  openaiApiKey,
  geminiApiKey,
  ffmpegPath: (process.env.FFMPEG_PATH || 'ffmpeg').trim(),
  ytDlpPath: (process.env.YT_DLP_PATH || 'yt-dlp').trim(),
};

export default env;
