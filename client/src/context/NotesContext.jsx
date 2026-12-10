import { createContext, useContext, useEffect, useState } from 'react';
import { INITIAL_VIDEOS, extractYouTubeId } from '../data/mockVideos.js';

const STORAGE_KEY = 'vidnotes_videos_v1';
const BOOKMARKS_KEY = 'vidnotes_bookmarks_v1';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const NotesContext = createContext(null);

export function NotesProvider({ children }) {
  const [videos, setVideos] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return INITIAL_VIDEOS;
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return INITIAL_VIDEOS;

      const initialMap = new Map(INITIAL_VIDEOS.map((v) => [v.id, v]));
      return parsed.map((video) => {
        const seed = initialMap.get(video.id);
        if (!seed) return video;
        return {
          ...video,
          lessonSections: seed.lessonSections || video.lessonSections || [],
          transcript: seed.transcript || video.transcript || [],
        };
      });
    } catch {
      return INITIAL_VIDEOS;
    }
  });

  const [bookmarkedIds, setBookmarkedIds] = useState(() => {
    try {
      const saved = localStorage.getItem(BOOKMARKS_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [backendHealth, setBackendHealth] = useState({
    loading: true,
    connected: false,
    db: 'disconnected',
  });

  const [pipelineCapabilities, setPipelineCapabilities] = useState({
    loading: true,
    ffmpeg: false,
    ytDlp: false,
    whisper: false,
    geminiVision: false,
  });

  const [localMediaUrls, setLocalMediaUrls] = useState({});

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(videos));
    } catch {
      // Ignore storage write errors
    }
  }, [videos]);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarkedIds));
    } catch {
      // Ignore storage write errors
    }
  }, [bookmarkedIds]);

  useEffect(() => {
    const controller = new AbortController();

    async function checkHealth() {
      try {
        const res = await fetch(`${API_URL}/api/health`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        setBackendHealth({
          loading: false,
          connected: data?.status === 'ok',
          db: data?.db || 'disconnected',
        });

        if (data?.status === 'ok') {
          try {
            const [videosRes, capsRes] = await Promise.all([
              fetch(`${API_URL}/api/videos`, { signal: controller.signal }),
              fetch(`${API_URL}/api/videos/capabilities`, { signal: controller.signal }),
            ]);

            if (capsRes.ok) {
              const capsPayload = await capsRes.json();
              if (capsPayload?.capabilities) {
                setPipelineCapabilities({
                  loading: false,
                  ...capsPayload.capabilities,
                });
              }
            } else {
              setPipelineCapabilities((prev) => ({ ...prev, loading: false }));
            }

            if (videosRes.ok) {
              const payload = await videosRes.json();
              if (Array.isArray(payload.videos) && payload.videos.length > 0) {
                setVideos((prev) => {
                  const byYoutubeId = new Map(prev.map((v) => [v.youtubeId, v]));
                  for (const serverVid of payload.videos) {
                    const localMatch = byYoutubeId.get(serverVid.youtubeId);
                    byYoutubeId.set(serverVid.youtubeId, {
                      ...serverVid,
                      notes:
                        localMatch && localMatch.notes?.length > serverVid.notes?.length
                          ? localMatch.notes
                          : serverVid.notes || [],
                    });
                  }
                  return Array.from(byYoutubeId.values());
                });
              }
            }
          } catch {
            setPipelineCapabilities((prev) => ({ ...prev, loading: false }));
          }
        } else {
          setPipelineCapabilities((prev) => ({ ...prev, loading: false }));
        }
      } catch (err) {
        if (err.name === 'AbortError') return;
        setBackendHealth({
          loading: false,
          connected: false,
          db: 'disconnected',
        });
        setPipelineCapabilities((prev) => ({ ...prev, loading: false }));
      }
    }

    checkHealth();
    return () => controller.abort();
  }, []);

  function getVideoById(id) {
    return videos.find((v) => v.id === id) || null;
  }

  async function generateNotesFromUrl(
    rawUrl,
    authorName = 'VidNotes AI',
    options = {}
  ) {
    const { force = false } = options;
    const youtubeId = extractYouTubeId(rawUrl);
    if (!youtubeId) {
      return { ok: false, error: 'Please enter a valid YouTube video URL.' };
    }

    const existing = videos.find((v) => v.youtubeId === youtubeId);
    if (
      !force &&
      existing &&
      Array.isArray(existing.lessonSections) &&
      existing.lessonSections.length > 1
    ) {
      return { ok: true, video: existing, alreadyExists: true };
    }

    try {
      const res = await fetch(`${API_URL}/api/videos/summarize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: rawUrl, authorName, force }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.video) {
          setVideos((prev) => {
            const withoutSame = prev.filter((v) => v.youtubeId !== data.video.youtubeId);
            return [data.video, ...withoutSame];
          });
          return {
            ok: true,
            video: data.video,
            alreadyExists: Boolean(data.cached),
            aiUsed: Boolean(data.aiUsed),
            pipelineInfo: data.pipelineInfo || data.video.pipelineInfo || {},
            transcriptCount: data.transcriptCount ?? data.video.transcript?.length ?? 0,
          };
        }
      }
    } catch {
      // Fall back to local preview generation if backend is unreachable
    }

    if (existing) {
      return { ok: true, video: existing, alreadyExists: true };
    }

    const newVideo = {
      id: `vid-${youtubeId}-${Date.now()}`,
      youtubeId,
      title: `AI Study Notes (${youtubeId})`,
      channel: 'YouTube Import',
      duration: '10:00',
      tags: ['AI Generated', 'Community'],
      isGenerated: true,
      createdAt: new Date().toISOString(),
      summary:
        'Preview notes generated locally because the backend summarizer was unreachable. Connect the backend server to extract the full YouTube transcript and AI teaching breakdown.',
      lessonSections: [
        {
          id: `ls-${youtubeId}-1`,
          timestamp: 15,
          heading: '1. Introduction & Core Topic',
          explanation:
            'Overview of the main topic introduced in the opening segment of the video.',
          keyPoints: [
            'Start the backend server to fetch the real YouTube transcript automatically.',
          ],
          codeSnippet: '',
        },
      ],
      transcript: [],
      notes: [
        {
          id: `n-${Date.now()}-1`,
          timestamp: 15,
          title: 'Introduction & Video Overview',
          content:
            'Core problem statement and learning objectives introduced at the start of the video. Click Edit to customize this note or refine the summary.',
          author: authorName,
          votes: 1,
          userVote: 1,
          edited: false,
          reviewed: false,
        },
        {
          id: `n-${Date.now()}-2`,
          timestamp: 120,
          title: 'Main Concept Walkthrough',
          content:
            'Primary implementation details and mental model explained. Use the timestamp badge to jump straight to 02:00 in the player.',
          author: authorName,
          votes: 1,
          userVote: 0,
          edited: false,
          reviewed: false,
        },
        {
          id: `n-${Date.now()}-3`,
          timestamp: 275,
          title: 'Key Takeaways & Best Practices',
          content:
            'Summary of common pitfalls, trade-offs, and actionable next steps discussed toward the end.',
          author: authorName,
          votes: 1,
          userVote: 0,
          edited: false,
          reviewed: false,
        },
      ],
    };

    setVideos((prev) => [newVideo, ...prev]);
    return { ok: true, video: newVideo, alreadyExists: false };
  }

  async function uploadLocalVideo(file, title, authorName = 'VidNotes AI') {
    if (!file) return { ok: false, error: 'Select a video file to process.' };

    try {
      const res = await fetch(`${API_URL}/api/videos/upload`, {
        method: 'POST',
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
          'x-file-name': file.name || 'lecture.mp4',
          'x-video-title': title?.trim() || file.name.replace(/\.[^.]+$/, ''),
          'x-author-name': authorName,
        },
        body: file,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.video) {
        return {
          ok: false,
          error: data?.message || 'Failed to upload and process local video.',
        };
      }

      const blobUrl = URL.createObjectURL(file);
      setLocalMediaUrls((prev) => ({
        ...prev,
        [data.video.youtubeId]: blobUrl,
      }));
      setVideos((prev) => [data.video, ...prev]);

      return {
        ok: true,
        video: data.video,
        pipelineInfo: data.pipelineInfo || data.video.pipelineInfo || {},
      };
    } catch {
      return {
        ok: false,
        error: 'Backend server unreachable. Start server/ to process video with FFmpeg, Whisper & Gemini Vision.',
      };
    }
  }

  async function regenerateVideoLesson(video, authorName = 'VidNotes AI') {
    if (!video?.youtubeId) return { ok: false, error: 'Invalid video' };
    return generateNotesFromUrl(
      `https://www.youtube.com/watch?v=${video.youtubeId}`,
      authorName,
      { force: true }
    );
  }

  function addNote(videoId, { timestamp, title, content, author }) {
    const newNote = {
      id: `n-${Date.now()}`,
      timestamp,
      title: title.trim(),
      content: content.trim(),
      author: author || 'guest_learner',
      votes: 1,
      userVote: 1,
      edited: false,
      reviewed: false,
    };

    setVideos((prev) =>
      prev.map((video) =>
        video.id === videoId
          ? { ...video, notes: [...video.notes, newNote] }
          : video
      )
    );
    return newNote;
  }

  function updateNote(videoId, noteId, { timestamp, title, content }) {
    setVideos((prev) =>
      prev.map((video) => {
        if (video.id !== videoId) return video;
        return {
          ...video,
          notes: video.notes.map((note) =>
            note.id === noteId
              ? {
                  ...note,
                  timestamp,
                  title: title.trim(),
                  content: content.trim(),
                  edited: true,
                }
              : note
          ),
        };
      })
    );
  }

  function deleteNote(videoId, noteId) {
    setVideos((prev) =>
      prev.map((video) =>
        video.id === videoId
          ? { ...video, notes: video.notes.filter((n) => n.id !== noteId) }
          : video
      )
    );
  }

  function restoreNote(videoId, note) {
    setVideos((prev) =>
      prev.map((video) => {
        if (video.id !== videoId) return video;
        if (video.notes.some((n) => n.id === note.id)) return video;
        return { ...video, notes: [...video.notes, note] };
      })
    );
  }

  function deleteVideo(videoId) {
    setVideos((prev) => prev.filter((video) => video.id !== videoId));
    setBookmarkedIds((prev) => prev.filter((id) => id !== videoId));
  }

  function toggleBookmark(videoId) {
    setBookmarkedIds((prev) =>
      prev.includes(videoId)
        ? prev.filter((id) => id !== videoId)
        : [...prev, videoId]
    );
  }

  function isBookmarked(videoId) {
    return bookmarkedIds.includes(videoId);
  }

  function voteNote(videoId, noteId, direction) {
    // direction: 1 (upvote) or -1 (downvote)
    setVideos((prev) =>
      prev.map((video) => {
        if (video.id !== videoId) return video;
        return {
          ...video,
          notes: video.notes.map((note) => {
            if (note.id !== noteId) return note;
            const prevVote = note.userVote || 0;
            const nextVote = prevVote === direction ? 0 : direction;
            const delta = nextVote - prevVote;
            return {
              ...note,
              votes: note.votes + delta,
              userVote: nextVote,
            };
          }),
        };
      })
    );
  }

  function toggleReviewed(videoId, noteId) {
    setVideos((prev) =>
      prev.map((video) => {
        if (video.id !== videoId) return video;
        return {
          ...video,
          notes: video.notes.map((note) =>
            note.id === noteId ? { ...note, reviewed: !note.reviewed } : note
          ),
        };
      })
    );
  }

  return (
    <NotesContext.Provider
      value={{
        videos,
        bookmarkedIds,
        backendHealth,
        pipelineCapabilities,
        localMediaUrls,
        getVideoById,
        generateNotesFromUrl,
        uploadLocalVideo,
        regenerateVideoLesson,
        addNote,
        updateNote,
        deleteNote,
        restoreNote,
        deleteVideo,
        toggleBookmark,
        isBookmarked,
        voteNote,
        toggleReviewed,
      }}
    >
      {children}
    </NotesContext.Provider>
  );
}

export function useNotes() {
  const ctx = useContext(NotesContext);
  if (!ctx) {
    throw new Error('useNotes must be used inside a NotesProvider');
  }
  return ctx;
}
