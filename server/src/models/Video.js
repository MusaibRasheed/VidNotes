import mongoose from 'mongoose';

const lessonSectionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    timestamp: { type: Number, required: true, min: 0 },
    heading: { type: String, required: true, trim: true },
    explanation: { type: String, required: true, trim: true },
    keyPoints: [{ type: String, trim: true }],
    codeLanguage: { type: String, default: '' },
    codeSnippet: { type: String, default: '' },
  },
  { _id: false }
);

const extractedCodeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    timestamp: { type: Number, required: true, min: 0 },
    title: { type: String, required: true, trim: true },
    language: { type: String, default: 'text', trim: true },
    code: { type: String, required: true },
    explanation: { type: String, default: '', trim: true },
    source: { type: String, default: 'gemini-vision' },
  },
  { _id: false }
);

const transcriptLineSchema = new mongoose.Schema(
  {
    timestamp: { type: Number, required: true, min: 0 },
    text: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const noteSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    timestamp: { type: Number, required: true, min: 0 },
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true, trim: true },
    author: { type: String, default: 'VidNotes AI', trim: true },
    votes: { type: Number, default: 1 },
    edited: { type: Boolean, default: false },
  },
  { _id: false }
);

const pipelineInfoSchema = new mongoose.Schema(
  {
    speechSource: { type: String, default: 'none' },
    codeSource: { type: String, default: 'none' },
    framesAnalyzed: { type: Number, default: 0 },
    warnings: [{ type: String }],
  },
  { _id: false }
);

const videoSchema = new mongoose.Schema(
  {
    youtubeId: { type: String, required: true, unique: true, index: true },
    sourceType: { type: String, enum: ['youtube', 'upload'], default: 'youtube' },
    title: { type: String, required: true, trim: true },
    channel: { type: String, default: 'YouTube', trim: true },
    duration: { type: String, default: '00:00' },
    tags: [{ type: String, trim: true }],
    summary: { type: String, default: '' },
    lessonSections: [lessonSectionSchema],
    extractedCodeBlocks: [extractedCodeSchema],
    transcript: [transcriptLineSchema],
    notes: [noteSchema],
    pipelineInfo: { type: pipelineInfoSchema, default: () => ({}) },
    isGenerated: { type: Boolean, default: true },
  },
  { timestamps: true }
);

videoSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id?.toString() || `vid-${ret.youtubeId}`;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

const Video = mongoose.model('Video', videoSchema);
export default Video;
