'use client';

import { useEffect, useRef } from 'react';
import Hls from 'hls.js';

interface HlsVideoPlayerProps {
  hlsUrl?: string;
  fallbackUrl: string;
  poster?: string;
  isActive: boolean;
  isPreloading?: boolean;
  isMuted: boolean;
  onPlayStateChange?: (paused: boolean) => void;
  onTelemetry?: (data: { completionPct: number; rewatchCount: number; watchMs: number }) => void;
}

export default function HlsVideoPlayer({
  hlsUrl,
  fallbackUrl,
  poster,
  isActive,
  isPreloading = false,
  isMuted,
  onPlayStateChange,
  onTelemetry,
}: HlsVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  const telemetryRef = useRef({
    maxPct: 0,
    rewatches: 0,
    lastTime: 0,
    startMs: 0,
  });
  const onTelemetryRef = useRef(onTelemetry);
  useEffect(() => {
    onTelemetryRef.current = onTelemetry;
  }, [onTelemetry]);

  // Attach HLS.js (or native HLS / MP4 fallback)
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const streamUrl = hlsUrl || fallbackUrl;
    const isHls = streamUrl.includes('.m3u8');

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        // Preload 3s for upcoming clips, 8s for active clip
        maxBufferLength: isActive ? 8 : 3,
        maxMaxBufferLength: isActive ? 16 : 5,
      });
      hls.loadSource(streamUrl);
      hls.attachMedia(video);
      hlsRef.current = hls;

      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data.fatal && fallbackUrl && video.src !== fallbackUrl) {
          hls.destroy();
          hlsRef.current = null;
          video.src = fallbackUrl;
        }
      });

      return () => {
        hls.destroy();
        hlsRef.current = null;
      };
    }

    if (isHls && video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = streamUrl;
    } else {
      video.src = fallbackUrl;
    }
  }, [hlsUrl, fallbackUrl, isActive]);

  // Control playback & flush watch-time telemetry when leaving clip
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isActive) {
      telemetryRef.current = {
        maxPct: 0,
        rewatches: 0,
        lastTime: 0,
        startMs: Date.now(),
      };
      video.play().catch(() => {});
    } else {
      video.pause();
      const t = telemetryRef.current;
      if (t.startMs > 0) {
        const watchMs = Date.now() - t.startMs;
        if (watchMs > 400 && onTelemetryRef.current) {
          onTelemetryRef.current({
            completionPct: Math.round(t.maxPct * 10) / 10,
            rewatchCount: t.rewatches,
            watchMs,
          });
        }
        t.startMs = 0;
      }
      video.currentTime = 0;
    }
  }, [isActive]);

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !video.duration || !Number.isFinite(video.duration)) return;

    const pct = (video.currentTime / video.duration) * 100;
    const t = telemetryRef.current;
    if (pct > t.maxPct) {
      t.maxPct = pct;
    }
    // Detect loop/rewatch when currentTime wraps back near 0 after passing 75%
    if (t.lastTime > video.duration * 0.75 && video.currentTime < 1.5) {
      t.rewatches += 1;
    }
    t.lastTime = video.currentTime;
  };

  return (
    <video
      ref={videoRef}
      poster={poster}
      className="w-full h-full object-cover md:max-w-[460px] md:rounded-2xl shadow-2xl"
      loop
      muted={isMuted}
      playsInline
      preload={isActive || isPreloading ? 'auto' : 'metadata'}
      onPlay={() => onPlayStateChange?.(false)}
      onPause={() => onPlayStateChange?.(true)}
      onTimeUpdate={handleTimeUpdate}
    />
  );
}
