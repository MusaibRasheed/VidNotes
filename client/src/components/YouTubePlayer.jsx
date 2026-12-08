import { useEffect, useRef } from 'react';

export default function YouTubePlayer({ youtubeId, title, seekRequest }) {
  const iframeRef = useRef(null);

  useEffect(() => {
    if (!seekRequest || typeof seekRequest.seconds !== 'number') return;
    const frameWindow = iframeRef.current?.contentWindow;
    if (!frameWindow) return;

    const sendCommand = (func, args = []) => {
      frameWindow.postMessage(
        JSON.stringify({ event: 'command', func, args }),
        '*'
      );
    };

    sendCommand('seekTo', [seekRequest.seconds, true]);
    sendCommand('playVideo');
  }, [seekRequest]);

  const embedUrl = `https://www.youtube.com/embed/${youtubeId}?enablejsapi=1&rel=0`;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-800 bg-black shadow-xl">
      <div className="aspect-video w-full">
        <iframe
          ref={iframeRef}
          src={embedUrl}
          title={title}
          className="h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    </div>
  );
}
