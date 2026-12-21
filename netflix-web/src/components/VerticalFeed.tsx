import React, { useState, useRef, useEffect } from 'react';
import type { NetflixClip, ClipAction } from '../types';
import { VideoPlayer } from './VideoPlayer';
import { ActionButtons } from './ActionButtons';
import { ClipInfo } from './ClipInfo';
import { usePersonalization } from '../hooks/usePersonalization';

interface VerticalFeedProps {
  clips: NetflixClip[];
  onClipAction: (clipId: string, action: ClipAction) => void;
}

export const VerticalFeed: React.FC<VerticalFeedProps> = ({ clips, onClipAction }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isScrolling, setIsScrolling] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { preferences, getRecommendationReason } = usePersonalization();

  const currentClip = clips[currentIndex];

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      
      if (isScrolling) return;
      
      setIsScrolling(true);
      
      if (e.deltaY > 0 && currentIndex < clips.length - 1) {
        // Scroll down - next video
        setCurrentIndex(prev => prev + 1);
      } else if (e.deltaY < 0 && currentIndex > 0) {
        // Scroll up - previous video
        setCurrentIndex(prev => prev - 1);
      }
      
      setTimeout(() => setIsScrolling(false), 1000);
    };

    const container = containerRef.current;
    if (container) {
      container.addEventListener('wheel', handleWheel, { passive: false });
      return () => container.removeEventListener('wheel', handleWheel);
    }
  }, [currentIndex, clips.length, isScrolling]);

  const handleClipAction = (action: ClipAction) => {
    if (currentClip) {
      onClipAction(currentClip.id, action);
    }
  };

  const handleVideoEnd = () => {
    if (currentIndex < clips.length - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };

  const handlePlaybackStatusUpdate = (status: any) => {
    // Track watch time for analytics
    if (status.currentTime > 0) {
      // Could send analytics data here
    }
  };

  if (!currentClip) {
    return (
      <div className="h-screen w-full bg-black flex items-center justify-center">
        <div className="text-white text-xl">No content available</div>
      </div>
    );
  }

  const isLiked = preferences.likedClips.includes(currentClip.id);
  const isSaved = preferences.savedClips.includes(currentClip.id);
  const recommendationReason = getRecommendationReason(currentClip);

  return (
    <div 
      ref={containerRef}
      className="h-screen w-full bg-black overflow-hidden relative"
    >
      {/* Current Video */}
      <div className="absolute inset-0 w-full h-full">
        <VideoPlayer
          clip={currentClip}
          isVisible={true}
          onVideoEnd={handleVideoEnd}
          onPlaybackStatusUpdate={handlePlaybackStatusUpdate}
          muted={false}
        />
      </div>

      {/* Action Buttons */}
      <div className="absolute right-4 bottom-20 z-20">
        <ActionButtons
          onAction={handleClipAction}
          isLiked={isLiked}
          isSaved={isSaved}
        />
      </div>

      {/* Clip Info */}
      <ClipInfo
        clip={currentClip}
        recommendationReason={recommendationReason}
      />

      {/* Progress Indicator */}
      <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-20">
        <div className="flex space-x-1">
          {clips.map((_, index) => (
            <div
              key={index}
              className={`w-1 h-1 rounded-full transition-colors ${
                index === currentIndex ? 'bg-white' : 'bg-white bg-opacity-30'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Skip Button */}
      <button
        onClick={() => handleClipAction('skip')}
        className="absolute top-4 right-4 z-20 bg-black bg-opacity-60 hover:bg-opacity-80 text-white px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 transform hover:scale-105 backdrop-blur-sm border border-white border-opacity-30"
      >
        Skip →
      </button>
    </div>
  );
};
