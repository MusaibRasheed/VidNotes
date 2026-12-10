import { useEffect, useRef } from 'react';

const YT_ORIGIN = 'https://www.youtube.com';

export default function YouTubePlayer({ youtubeId, title, seekRequest, onTimeUpdate }) {
  const iframeRef = useRef(null);
  const onTimeUpdateRef = useRef(onTimeUpdate);

  useEffect(() => {
    onTimeUpdateRef.current = onTimeUpdate;
  }, [onTimeUpdate]);

  useEffect(() => {
    function handleMessage(event) {
      if (event.origin !== YT_ORIGIN) return;
      if (typeof event.data !== 'string') return;

      try {
        const data = JSON.parse(event.data);
        if (
          data?.event === 'infoDelivery' &&
          typeof data?.info?.currentTime === 'number'
        ) {
          onTimeUpdateRef.current?.(Math.floor(data.info.currentTime));
        }
      } catch {
        // Ignore non-JSON messages
      }
    }

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  useEffect(() => {
    if (!seekRequest || typeof seekRequest.seconds !== 'number') return;
    const frameWindow = iframeRef.current?.contentWindow;
    if (!frameWindow) return;

    const sendCommand = (func, args = []) => {
      frameWindow.postMessage(
        JSON.stringify({ event: 'command', func, args }),
        YT_ORIGIN
      );
    };

    sendCommand('seekTo', [seekRequest.seconds, true]);
    sendCommand('playVideo');
    onTimeUpdateRef.current?.(Math.floor(seekRequest.seconds));
  }, [seekRequest]);

  function handleIframeLoad() {
    const frameWindow = iframeRef.current?.contentWindow;
    if (!frameWindow) return;
    frameWindow.postMessage(
      JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }),
      YT_ORIGIN
    );
  }

  const originParam =
    typeof window !== 'undefined' ? `&origin=${encodeURIComponent(window.location.origin)}` : '';
  const embedUrl = `https://www.youtube.com/embed/${youtubeId}?enablejsapi=1&rel=0${originParam}`;

  return (
    <div className="overflow-hidden rounded-2xl border border-[#1b2336] bg-black shadow-xl">
      <div className="aspect-video w-full">
        <iframe
          ref={iframeRef}
          src={embedUrl}
          title={title}
          onLoad={handleIframeLoad}
          className="h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    </div>
  );
}
