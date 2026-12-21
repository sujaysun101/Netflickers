import React, { useState, useRef, useEffect } from 'react';
import type { NetflixClip } from '../types';
import { Play } from 'lucide-react';

interface VideoPlayerProps {
  clip: NetflixClip;
  isVisible: boolean;
  onVideoEnd?: () => void;
  onPlaybackStatusUpdate?: (status: any) => void;
  muted?: boolean;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  clip,
  isVisible,
  onVideoEnd,
  onPlaybackStatusUpdate,
  muted = false
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasUserInteracted, setHasUserInteracted] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (isVisible && videoRef.current && hasUserInteracted) {
      videoRef.current.play().catch(console.error);
      setIsPlaying(true);
    } else if (!isVisible && videoRef.current) {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  }, [isVisible, hasUserInteracted]);

  const handlePlayPause = () => {
    if (videoRef.current) {
      setHasUserInteracted(true);
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        videoRef.current.play().catch(console.error);
        setIsPlaying(true);
      }
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      onPlaybackStatusUpdate?.({
        currentTime: videoRef.current.currentTime,
        duration: videoRef.current.duration,
        isPlaying: !videoRef.current.paused
      });
    }
  };

  const handleLoadedMetadata = () => {
    // Video metadata loaded - duration is available via videoRef.current.duration
  };

  const handleEnded = () => {
    setIsPlaying(false);
    onVideoEnd?.();
  };

  return (
    <div className="relative w-full h-full bg-black overflow-hidden">
      <video
        ref={videoRef}
        className="w-full h-full object-cover"
        src={clip.videoUrl}
        muted={muted}
        loop={false}
        playsInline
        preload="metadata"
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleEnded}
        poster={clip.thumbnailUrl}
      />
      
      {/* Play/Pause Overlay */}
      <div 
        className="absolute inset-0 flex items-center justify-center cursor-pointer z-10"
        onClick={handlePlayPause}
      >
        {!isPlaying && (
          <div className="bg-black bg-opacity-60 rounded-full p-6 backdrop-blur-sm">
            <Play className="w-16 h-16 text-white" fill="white" />
          </div>
        )}
      </div>

      {/* Video Overlay Gradient */}
      <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-black via-black/30 to-transparent pointer-events-none z-5" />
    </div>
  );
};
