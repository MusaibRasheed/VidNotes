import { createContext, useContext, useEffect, useState } from 'react';
import { INITIAL_VIDEOS, extractYouTubeId } from '../data/mockVideos.js';

const STORAGE_KEY = 'vidnotes_videos_v1';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const NotesContext = createContext(null);

export function NotesProvider({ children }) {
  const [videos, setVideos] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : INITIAL_VIDEOS;
    } catch {
      return INITIAL_VIDEOS;
    }
  });

  const [backendHealth, setBackendHealth] = useState({
    loading: true,
    connected: false,
    db: 'disconnected',
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(videos));
    } catch {
      // Ignore storage write errors
    }
  }, [videos]);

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
      } catch (err) {
        if (err.name === 'AbortError') return;
        setBackendHealth({
          loading: false,
          connected: false,
          db: 'disconnected',
        });
      }
    }

    checkHealth();
    return () => controller.abort();
  }, []);

  function getVideoById(id) {
    return videos.find((v) => v.id === id) || null;
  }

  function generateNotesFromUrl(rawUrl, authorName = 'VidNotes AI') {
    const youtubeId = extractYouTubeId(rawUrl);
    if (!youtubeId) {
      return { ok: false, error: 'Please enter a valid YouTube video URL.' };
    }

    const existing = videos.find((v) => v.youtubeId === youtubeId);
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
      createdAt: new Date().toISOString(),
      summary:
        'Preview notes generated locally on the frontend. Once connected to the backend AI pipeline, VidNotes will automatically fetch the video title, transcript, and AI-extracted key takeaways.',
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
        backendHealth,
        getVideoById,
        generateNotesFromUrl,
        addNote,
        updateNote,
        deleteNote,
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
