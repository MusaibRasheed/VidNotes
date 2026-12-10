import express from 'express';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import mongoose from 'mongoose';
import Video from '../models/Video.js';
import { getDbStatus } from '../config/db.js';
import { extractYouTubeId, fetchYouTubeVideoData } from '../services/youtubeService.js';
import { buildLessonFromVideo } from '../services/aiLessonService.js';
import {
  checkPipelineCapabilities,
  runMediaPipeline,
} from '../services/mediaPipelineService.js';

const router = express.Router();

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// GET /api/videos/capabilities
router.get('/capabilities', async (_req, res, next) => {
  try {
    const capabilities = await checkPipelineCapabilities();
    res.json({ capabilities });
  } catch (err) {
    next(err);
  }
});

// GET /api/videos
router.get('/', async (_req, res, next) => {
  try {
    if (getDbStatus() !== 'connected') {
      return res.json({ videos: [], db: 'disconnected' });
    }
    const videos = await Video.find().sort({ createdAt: -1 }).limit(50);
    res.json({ videos });
  } catch (err) {
    next(err);
  }
});

// POST /api/videos/summarize
router.post('/summarize', async (req, res, next) => {
  try {
    const { url, authorName, force = false } = req.body || {};
    const youtubeId = extractYouTubeId(url);

    if (!youtubeId) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Please provide a valid YouTube video URL.',
      });
    }

    const dbReady = getDbStatus() === 'connected';
    if (dbReady && !force) {
      const existing = await Video.findOne({ youtubeId });
      if (existing && Array.isArray(existing.lessonSections) && existing.lessonSections.length > 0) {
        return res.json({
          video: existing.toJSON(),
          cached: true,
          pipelineInfo: existing.pipelineInfo || {},
          transcriptCount: existing.transcript?.length || 0,
        });
      }
    }

    const videoData = await fetchYouTubeVideoData(youtubeId);
    const pipeline = await runMediaPipeline({
      youtubeId,
      durationSeconds: videoData.durationSeconds || 0,
    });

    // Prefer OpenAI Whisper transcript; fall back to YouTube captions if Whisper unavailable
    let finalTranscript = pipeline.whisperTranscript;
    let speechSource = pipeline.speechSource;
    if (finalTranscript.length === 0 && videoData.transcript.length > 0) {
      finalTranscript = videoData.transcript;
      speechSource = 'youtube-captions';
    }

    const lesson = await buildLessonFromVideo(
      { ...videoData, transcript: finalTranscript },
      authorName || 'VidNotes AI',
      pipeline.extractedCodeBlocks
    );

    const pipelineInfo = {
      speechSource,
      codeSource: pipeline.codeSource,
      framesAnalyzed: pipeline.framesAnalyzed,
      warnings: pipeline.warnings,
    };

    const payload = {
      youtubeId,
      sourceType: 'youtube',
      title: videoData.title,
      channel: videoData.channel,
      duration: videoData.duration,
      tags: lesson.tags,
      summary: lesson.summary,
      lessonSections: lesson.lessonSections,
      extractedCodeBlocks: pipeline.extractedCodeBlocks,
      transcript: finalTranscript,
      notes: lesson.notes,
      pipelineInfo,
      isGenerated: true,
    };

    if (dbReady) {
      const saved = await Video.findOneAndUpdate(
        { youtubeId },
        { $set: payload },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      );
      return res.status(201).json({
        video: saved.toJSON(),
        cached: false,
        persisted: true,
        aiUsed: Boolean(lesson.aiUsed),
        pipelineInfo,
        capabilities: pipeline.capabilities,
        transcriptCount: finalTranscript.length,
      });
    }

    return res.status(201).json({
      video: {
        id: `vid-${youtubeId}-${Date.now()}`,
        createdAt: new Date().toISOString(),
        ...payload,
      },
      cached: false,
      persisted: false,
      aiUsed: Boolean(lesson.aiUsed),
      pipelineInfo,
      capabilities: pipeline.capabilities,
      transcriptCount: finalTranscript.length,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/videos/upload (Local MP4/WebM/MKV upload processed with FFmpeg + Whisper + Gemini Vision)
router.post(
  '/upload',
  express.raw({ type: ['video/*', 'application/octet-stream'], limit: '200mb' }),
  async (req, res, next) => {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'vidnotes-upload-'));
    try {
      const buffer = req.body;
      if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        return res.status(400).json({
          error: 'ValidationError',
          message: 'Please attach a non-empty video file.',
        });
      }

      const rawTitle = String(req.headers['x-video-title'] || 'Uploaded Lecture Video').trim();
      const authorName = String(req.headers['x-author-name'] || 'VidNotes AI').trim();
      const ext = path.extname(String(req.headers['x-file-name'] || 'video.mp4')) || '.mp4';
      const localFilePath = path.join(tempDir, `upload${ext}`);
      await fs.writeFile(localFilePath, buffer);

      const uploadKey = `local-${Date.now()}`;
      const pipeline = await runMediaPipeline({ localFilePath });

      const videoData = {
        youtubeId: uploadKey,
        title: rawTitle,
        channel: 'Local Upload',
        duration: 'Local Video',
        description: '',
        keywords: ['Local Video', 'Whisper', 'Gemini Vision'],
        transcript: pipeline.whisperTranscript,
      };

      const lesson = await buildLessonFromVideo(
        videoData,
        authorName,
        pipeline.extractedCodeBlocks
      );

      const pipelineInfo = {
        speechSource: pipeline.speechSource,
        codeSource: pipeline.codeSource,
        framesAnalyzed: pipeline.framesAnalyzed,
        warnings: pipeline.warnings,
      };

      const payload = {
        youtubeId: uploadKey,
        sourceType: 'upload',
        title: videoData.title,
        channel: videoData.channel,
        duration: videoData.duration,
        tags: lesson.tags,
        summary: lesson.summary,
        lessonSections: lesson.lessonSections,
        extractedCodeBlocks: pipeline.extractedCodeBlocks,
        transcript: pipeline.whisperTranscript,
        notes: lesson.notes,
        pipelineInfo,
        isGenerated: true,
      };

      if (getDbStatus() === 'connected') {
        const saved = await Video.create(payload);
        return res.status(201).json({
          video: saved.toJSON(),
          persisted: true,
          pipelineInfo,
          capabilities: pipeline.capabilities,
        });
      }

      return res.status(201).json({
        video: {
          id: `vid-${uploadKey}`,
          createdAt: new Date().toISOString(),
          ...payload,
        },
        persisted: false,
        pipelineInfo,
        capabilities: pipeline.capabilities,
      });
    } catch (err) {
      next(err);
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    }
  }
);

// GET /api/videos/:id
router.get('/:id', async (req, res, next) => {
  try {
    if (getDbStatus() !== 'connected') {
      return res.status(503).json({ error: 'Database disconnected' });
    }
    const { id } = req.params;
    const query = isValidObjectId(id) ? { _id: id } : { youtubeId: id };
    const video = await Video.findOne(query);
    if (!video) {
      return res.status(404).json({ error: 'Not Found', message: 'Video not found' });
    }
    res.json({ video: video.toJSON() });
  } catch (err) {
    next(err);
  }
});

// POST /api/videos/:id/notes
router.post('/:id/notes', async (req, res, next) => {
  try {
    if (getDbStatus() !== 'connected') {
      return res.status(503).json({ error: 'Database disconnected' });
    }
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid video ID' });
    }

    const { timestamp, title, content, author } = req.body || {};
    if (typeof timestamp !== 'number' || !title?.trim() || !content?.trim()) {
      return res.status(400).json({ error: 'timestamp, title, and content are required' });
    }

    const newNote = {
      id: `n-${Date.now()}`,
      timestamp: Math.max(0, Math.floor(timestamp)),
      title: title.trim(),
      content: content.trim(),
      author: author?.trim() || 'guest_learner',
      votes: 1,
      edited: false,
    };

    const video = await Video.findByIdAndUpdate(
      id,
      { $push: { notes: newNote } },
      { new: true }
    );
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    res.status(201).json({ note: newNote, video: video.toJSON() });
  } catch (err) {
    next(err);
  }
});

export default router;
