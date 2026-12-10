/**
 * Extracts a YouTube 11-character video ID from standard watch, short, embed, or shorts URLs.
 */
export function extractYouTubeId(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, '');

    if (host === 'youtu.be') {
      const id = url.pathname.slice(1).split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const vParam = url.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }

      const pathParts = url.pathname.split('/').filter(Boolean);
      if (['embed', 'shorts', 'live'].includes(pathParts[0]) && /^[a-zA-Z0-9_-]{11}$/.test(pathParts[1])) {
        return pathParts[1];
      }
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Formats seconds into mm:ss or hh:mm:ss.
 */
export function formatTimestamp(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  const pad = (n) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

/**
 * Parses mm:ss or hh:mm:ss into total seconds. Returns null if invalid.
 */
export function parseTimestamp(value) {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
    return Math.floor(value);
  }
  if (typeof value !== 'string') return null;

  const parts = value.trim().split(':').map((p) => Number(p));
  if (parts.some((n) => !Number.isInteger(n) || n < 0)) return null;

  if (parts.length === 2) {
    const [m, s] = parts;
    if (s >= 60) return null;
    return m * 60 + s;
  }

  if (parts.length === 3) {
    const [h, m, s] = parts;
    if (m >= 60 || s >= 60) return null;
    return h * 3600 + m * 60 + s;
  }

  return null;
}

export const INITIAL_VIDEOS = [
  {
    id: 'vid-react-hooks',
    youtubeId: 'TNhaISOUy6Q',
    title: 'React Hooks in 100 Seconds & Practical Patterns',
    channel: 'Fireship / Community Curated',
    duration: '12:40',
    tags: ['React', 'Frontend'],
    createdAt: '2026-12-06T10:15:00Z',
    summary:
      'Covers why React Hooks replaced class lifecycle methods, how useState and useEffect manage state and side effects, and common pitfalls like stale closures and missing dependency arrays.',
    lessonSections: [
      {
        id: 'ls-react-1',
        timestamp: 0,
        heading: '1. Why Hooks Exist & Rules of Hooks',
        explanation:
          'Before React 16.8, stateful logic and lifecycle methods required ES6 classes, leading to deeply nested Higher-Order Components (HOCs) and render props. Hooks let plain function components hold local state and tap into React lifecycle behavior directly without "this" binding bugs or wrapper hell. Every built-in and custom hook starts with the "use" prefix so React\'s linter and runtime can track hook call order consistently across re-renders.',
        keyPoints: [
          'Hooks always start with the "use" prefix (e.g., useState, useEffect, useRef).',
          'Only call hooks at the top level of a function component or custom hook — never inside loops, conditions, or nested callbacks.',
          'React relies on call order across renders to match each hook to its internal state slot.',
        ],
        codeLanguage: 'jsx',
        codeSnippet: `import { useState } from 'react';

export function Counter() {
  const [count, setCount] = useState(0);
  const [step, setStep] = useState(1);

  return (
    <div>
      <p>Current count: {count}</p>
      <button onClick={() => setCount((prev) => prev + step)}>
        Increment by {step}
      </button>
      <button onClick={() => setStep((s) => s + 1)}>
        Increase step
      </button>
    </div>
  );
}`,
      },
      {
        id: 'ls-react-2',
        timestamp: 145,
        heading: '2. State Updates & Avoiding Stale State',
        explanation:
          'useState returns a tuple of [currentValue, setter]. Calling the setter schedules an asynchronous re-render rather than mutating the local variable immediately inside the current render closure. If you update state multiple times in the same event handler or inside an async callback, referencing the plain variable can read a stale snapshot—passing a functional updater receives the guaranteed latest queued state.',
        keyPoints: [
          'Use the functional updater form setCount(prev => prev + 1) whenever the next state depends on the previous state.',
          'Batching groups multiple state updates inside event handlers into a single render for performance.',
          'Lazy initialization: pass a function useState(() => expensiveRead()) so it only runs on the first mount.',
        ],
        codeLanguage: 'jsx',
        codeSnippet: `import { useState } from 'react';

export function CartQuantity() {
  const [items, setItems] = useState(() => {
    const saved = localStorage.getItem('cart_qty');
    return saved ? Number(saved) : 1;
  });

  function addTwoItems() {
    // Both updates see the latest queued value instead of a stale closure
    setItems((prev) => prev + 1);
    setItems((prev) => prev + 1);
  }

  return <button onClick={addTwoItems}>Items in cart: {items}</button>;
}`,
      },
      {
        id: 'ls-react-3',
        timestamp: 310,
        heading: '3. Side Effects, Dependencies & Cleanup with useEffect',
        explanation:
          'useEffect synchronizes a component with external systems such as network requests, DOM listeners, timers, or WebSockets after React commits the DOM update. Its dependency array tells React when to tear down the previous effect and run the new one. Returning a cleanup function ensures stale requests are aborted and event listeners never leak when props change or the component unmounts.',
        keyPoints: [
          'Empty array [] runs once on mount; [id] re-runs whenever id changes; omitting the array runs after every render.',
          'Always return a cleanup function to clear intervals, remove event listeners, or abort in-flight fetch calls.',
          'Avoid storing derived state inside useEffect — compute it directly during render or with useMemo.',
        ],
        codeLanguage: 'jsx',
        codeSnippet: `import { useEffect, useState } from 'react';

export function UserProfile({ userId }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    fetch(\`/api/users/\${userId}\`, { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        setUser(data);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setLoading(false);
      });

    // Cleanup cancels stale requests if userId changes quickly
    return () => controller.abort();
  }, [userId]);

  if (loading) return <p>Loading user...</p>;
  return <h2>{user?.name}</h2>;
}`,
      },
      {
        id: 'ls-react-4',
        timestamp: 520,
        heading: '4. Extracting Reusable Custom Hooks',
        explanation:
          'Any repeated stateful behavior (debouncing, localStorage persistence, data fetching, keyboard shortcuts) can be extracted into a custom hook that composes built-in hooks. Each component that calls your custom hook gets its own completely isolated state slots while sharing clean, declarative behavior.',
        keyPoints: [
          'Custom hooks share logic, not state — each component calling useLocalStorage gets its own isolated state.',
          'Keep components focused on JSX rendering while hooks encapsulate async/browser logic.',
        ],
        codeLanguage: 'jsx',
        codeSnippet: `import { useEffect, useState } from 'react';

export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue];
}`,
      },
    ],
    transcript: [
      { timestamp: 0, text: 'React Hooks changed how we write components by replacing class lifecycles with composable functions.' },
      { timestamp: 18, text: 'Instead of wrapper hell from higher-order components and render props, you call useState right inside your function.' },
      { timestamp: 75, text: 'Remember the two rules of hooks: only call them at the top level, and only inside React functions.' },
      { timestamp: 145, text: 'When updating state based on the old value, always pass an updater function so React never uses a stale closure.' },
      { timestamp: 230, text: 'If you initialize state from localStorage, wrap it in a callback so it only parses once on mount.' },
      { timestamp: 310, text: 'Next is useEffect, which runs side effects after render—like fetching data or subscribing to events.' },
      { timestamp: 410, text: 'Whenever you subscribe or start a timer, return a cleanup function so you never leak memory on unmount.' },
      { timestamp: 520, text: 'Finally, bundle repeated hooks into your own custom hook like useLocalStorage or useDebounce.' },
    ],
    notes: [
      {
        id: 'n-101',
        timestamp: 18,
        title: 'Why Hooks Replaced Class Components',
        content:
          'Hooks let you reuse stateful logic across components without wrapper hell (HOCs or render props). Every hook starts with "use" and must be called at the top level of your component.',
        author: 'VidNotes AI',
        votes: 42,
        userVote: 0,
        edited: false,
      },
      {
        id: 'n-102',
        timestamp: 145,
        title: 'useState & Functional Updates',
        content:
          'When new state depends on previous state, always pass an updater function like setCount((prev) => prev + 1) so batched updates never drop intermediate changes.',
        author: 'maya_dev',
        votes: 31,
        userVote: 1,
        edited: true,
      },
      {
        id: 'n-103',
        timestamp: 310,
        title: 'useEffect Dependency Array & Cleanup',
        content:
          'Return a cleanup function from useEffect to cancel subscriptions, timers, or AbortControllers before the effect re-runs or the component unmounts.',
        author: 'VidNotes AI',
        votes: 27,
        userVote: 0,
        edited: false,
      },
      {
        id: 'n-104',
        timestamp: 520,
        title: 'Custom Hooks for Shared Logic',
        content:
          'Extract repeated fetch or form logic into a custom hook like useFetch() so UI components stay declarative and easy to test.',
        author: 'alex_r',
        votes: 19,
        userVote: 0,
        edited: false,
      },
    ],
  },
  {
    id: 'vid-node-express',
    youtubeId: 'Oe421EPjeBE',
    title: 'Node.js & Express API Architecture Deep Dive',
    channel: 'freeCodeCamp',
    duration: '45:18',
    tags: ['Backend', 'Node.js'],
    createdAt: '2026-12-07T14:30:00Z',
    summary:
      'Walks through structuring a production Express backend with routes, controllers, middleware, centralized error handling, and clean environment configuration.',
    lessonSections: [
      {
        id: 'ls-node-1',
        timestamp: 65,
        heading: '1. The Express Request & Middleware Pipeline',
        explanation:
          'Every incoming HTTP request travels sequentially through registered middleware functions (req, res, next). Security, logging, CORS, and JSON parsing run before your route handlers.',
        keyPoints: [
          'Order matters: register helmet(), cors(), and express.json() before route mounts.',
          'Every middleware must either send a response (res.json) or call next() so requests never hang.',
        ],
        codeLanguage: 'javascript',
        codeSnippet: `import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

const app = express();

// 1. Security & cross-origin headers run before routes
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));

// 2. Logging & JSON request body parsing
app.use(morgan('dev'));
app.use(express.json({ limit: '1mb' }));

// 3. Route handlers run after shared middleware
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});`,
      },
      {
        id: 'ls-node-2',
        timestamp: 480,
        heading: '2. Clean Separation: Routes -> Controllers -> Services',
        explanation:
          'Splitting an Express codebase into layers keeps HTTP concerns separate from database queries and external API logic. Route files only map HTTP verbs and URLs to controller functions, controllers validate inputs and send HTTP status codes, and services implement reusable business logic that can be unit tested independently.',
        keyPoints: [
          'Routes map URLs and HTTP verbs to controller handlers.',
          'Controllers validate inputs, call services, and format HTTP status codes.',
          'Services contain reusable business logic (e.g., AI calls, DB queries) without touching req/res.',
        ],
        codeLanguage: 'javascript',
        codeSnippet: `// routes/videos.js
import express from 'express';
import { getVideoById } from '../controllers/videoController.js';

const router = express.Router();
router.get('/:id', getVideoById);
export default router;

// controllers/videoController.js
import { findVideoService } from '../services/videoService.js';

export async function getVideoById(req, res, next) {
  try {
    const video = await findVideoService(req.params.id);
    if (!video) return res.status(404).json({ error: 'Video not found' });
    res.json({ video });
  } catch (err) {
    next(err);
  }
}`,
      },
      {
        id: 'ls-node-3',
        timestamp: 1120,
        heading: '3. Centralized Error Handling & Safe Responses',
        explanation:
          'Using a 4-argument error middleware (err, req, res, next) at the bottom of app.js ensures consistent JSON error payloads and prevents leaking internal stack traces in production.',
        keyPoints: [
          'Place the 404 handler after all valid routes, and the error handler last.',
          'In Express 4, wrap async route handlers in try/catch and pass errors to next(err).',
        ],
        codeLanguage: 'javascript',
        codeSnippet: `// 404 catch-all after all mounted routes
app.use((req, res) => {
  res.status(404).json({ error: \`Route \${req.method} \${req.originalUrl} not found\` });
});

// Centralized 4-argument error middleware
app.use((err, _req, res, _next) => {
  const status = err.statusCode || 500;
  res.status(status).json({
    error: status >= 500 ? 'Internal Server Error' : err.message,
  });
});`,
      },
    ],
    transcript: [
      { timestamp: 65, text: 'When a request hits an Express server, it passes through a chain of middleware functions in the exact order they were registered.' },
      { timestamp: 220, text: 'Helmet sets secure HTTP headers, CORS controls allowed origins, and express.json parses incoming request bodies.' },
      { timestamp: 480, text: 'Instead of putting database queries directly inside route callbacks, separate your routes, controllers, and services.' },
      { timestamp: 810, text: 'This makes unit testing services easy because they do not depend on Express req and res objects.' },
      { timestamp: 1120, text: 'Finally, define one centralized error middleware with four parameters at the bottom of your app.' },
    ],
    notes: [
      {
        id: 'n-201',
        timestamp: 65,
        title: 'Middleware Pipeline Explained',
        content:
          'Express processes requests sequentially through middleware functions (req, res, next). Security headers (helmet), CORS, and body parsing run before route handlers.',
        author: 'VidNotes AI',
        votes: 35,
        userVote: 0,
        edited: false,
      },
      {
        id: 'n-202',
        timestamp: 480,
        title: 'Separating Routes from Controllers',
        content:
          'Keep route files thin by mapping endpoints to controller functions. Controllers handle HTTP status codes and responses while services hold business logic.',
        author: 'samir_k',
        votes: 24,
        userVote: 0,
        edited: true,
      },
      {
        id: 'n-203',
        timestamp: 1120,
        title: 'Centralized Error Handling Middleware',
        content:
          'Define a 4-argument middleware (err, req, res, next) after all routes so thrown or forwarded errors return consistent JSON payloads without leaking stack traces in production.',
        author: 'VidNotes AI',
        votes: 38,
        userVote: 0,
        edited: false,
      },
    ],
  },
  {
    id: 'vid-mongodb-schema',
    youtubeId: 'ofme2o29ngU',
    title: 'MongoDB Schema Design & Indexing Fundamentals',
    channel: 'MongoDB University',
    duration: '28:12',
    tags: ['Databases', 'MongoDB'],
    createdAt: '2026-12-08T09:00:00Z',
    summary:
      'Explains embedding vs referencing documents in MongoDB, designing Mongoose schemas for read-heavy workloads, and speeding up queries with compound indexes.',
    lessonSections: [
      {
        id: 'ls-mongo-1',
        timestamp: 92,
        heading: '1. Embedding vs. Referencing Documents',
        explanation:
          'In MongoDB, data that is accessed together should usually be stored together. However, unbounded arrays can hit the 16MB document limit and slow down updates.',
        keyPoints: [
          'Embed small, bounded subdocuments (e.g., tags, video metadata, small chapter summaries).',
          'Reference separate collections via ObjectId when items grow unboundedly (e.g., thousands of user comments or votes).',
        ],
      },
      {
        id: 'ls-mongo-2',
        timestamp: 615,
        heading: '2. Mongoose Schema Validation & Timestamps',
        explanation:
          'Mongoose enforces structure at the application layer with required fields, string trimming, unique indexes, and automatic createdAt/updatedAt fields.',
        keyPoints: [
          'Add { timestamps: true } to schemas instead of manually managing createdAt.',
          'Mark lookup keys like youtubeId or email with unique: true and index: true.',
        ],
        codeLanguage: 'javascript',
        codeSnippet: `import mongoose from 'mongoose';

const noteSubSchema = new mongoose.Schema({
  timestamp: { type: Number, required: true, min: 0 },
  title: { type: String, required: true, trim: true },
  content: { type: String, required: true },
});

const videoSchema = new mongoose.Schema(
  {
    youtubeId: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    tags: [{ type: String, trim: true }],
    notes: [noteSubSchema], // Bounded embedded notes
  },
  { timestamps: true }
);

// ESR Compound Index: Equality (tags), Sort (createdAt), Range
videoSchema.index({ tags: 1, createdAt: -1 });

export default mongoose.model('Video', videoSchema);`,
      },
      {
        id: 'ls-mongo-3',
        timestamp: 1090,
        heading: '3. Compound Indexes & The ESR Rule',
        explanation:
          'Without an index, MongoDB performs a full collection scan (COLLSCAN). Ordering compound index keys using Equality, Sort, Range (ESR) lets MongoDB narrow down matching documents, return them already sorted in index order without an in-memory sort, and scan only the requested range.',
        keyPoints: [
          'Equality fields first (exact match filters like tag or videoId).',
          'Sort fields second (e.g., votes: -1 or createdAt: -1).',
          'Range fields last (e.g., timestamp >= 60).',
        ],
        codeLanguage: 'javascript',
        codeSnippet: `// Query: find videos with tag "MongoDB", sorted newest first, duration >= 600s
await Video.find({ tags: 'MongoDB', durationSeconds: { $gte: 600 } })
  .sort({ createdAt: -1 })
  .explain('executionStats');`,
      },
    ],
    transcript: [
      { timestamp: 92, text: 'The golden rule of MongoDB schema design is that data accessed together should be stored together.' },
      { timestamp: 260, text: 'If an array like comments or activity logs can grow without limit, move it to its own collection and reference the parent ID.' },
      { timestamp: 615, text: 'In Mongoose, enforce required fields, types, and unique constraints right inside your Schema definition.' },
      { timestamp: 1090, text: 'To speed up filtered and sorted queries, order compound index fields using the ESR rule: Equality, Sort, Range.' },
    ],
    notes: [
      {
        id: 'n-301',
        timestamp: 92,
        title: 'Embedding vs Referencing Documents',
        content:
          'Embed data that is queried together and bounded in size (like a few tags). Reference separate collections (ObjectId) when arrays grow unboundedly like comments or votes.',
        author: 'VidNotes AI',
        votes: 51,
        userVote: 0,
        edited: false,
      },
      {
        id: 'n-302',
        timestamp: 615,
        title: 'Mongoose Schema Validation',
        content:
          'Enforce required fields, enums, min/max bounds, and custom validators at the schema layer before documents hit MongoDB.',
        author: 'priya_db',
        votes: 22,
        userVote: 0,
        edited: false,
      },
      {
        id: 'n-303',
        timestamp: 1090,
        title: 'Compound Indexes & Query Plans',
        content:
          'Follow the ESR rule (Equality, Sort, Range) when ordering fields in a compound index, and inspect query performance with .explain("executionStats").',
        author: 'VidNotes AI',
        votes: 29,
        userVote: 0,
        edited: false,
      },
    ],
  },
];
