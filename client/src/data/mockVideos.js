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
