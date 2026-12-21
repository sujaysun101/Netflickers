import React, { useState } from 'react';
import { VerticalFeed } from '../components/VerticalFeed';
import { mockNetflixClips, shuffleClips } from '../data/mockClips';
import type { ClipAction } from '../types';

export const HomeScreen: React.FC = () => {
  const [clips] = useState(() => shuffleClips(mockNetflixClips));
  const [hasStarted, setHasStarted] = useState(false);

  const handleClipAction = (clipId: string, action: ClipAction) => {
    console.log(`Action ${action} performed on clip ${clipId}`);
    // Here you would typically handle the action (like, save, share, etc.)
    // For now, we'll just log it to the console
  };

  if (!hasStarted) {
    return (
      <div className="h-screen w-full bg-black flex items-center justify-center relative overflow-hidden">
        {/* Background Video/Image */}
        <div className="absolute inset-0 bg-gradient-to-br from-red-900 via-black to-red-800"></div>
        
        {/* Content */}
        <div className="relative z-10 text-center text-white px-8 max-w-4xl mx-auto">
          <h1 className="text-6xl md:text-8xl font-bold mb-6 drop-shadow-2xl">
            Netflix
          </h1>
          <h2 className="text-2xl md:text-3xl mb-8 text-gray-200">
            Short Clips Experience
          </h2>
          <p className="text-lg md:text-xl mb-12 text-gray-300 max-w-2xl mx-auto leading-relaxed">
            Discover amazing moments from your favorite Netflix shows and movies in bite-sized clips
          </p>
          
          <button
            onClick={() => setHasStarted(true)}
            className="bg-red-600 hover:bg-red-700 text-white px-12 py-4 rounded-full text-xl font-bold transition-all duration-300 transform hover:scale-105 shadow-2xl active:scale-95"
          >
            Start Watching ▶
          </button>
          
          <div className="mt-8 text-sm text-gray-400">
            <p>Scroll to navigate • Click to play/pause</p>
          </div>
        </div>
        
        {/* Floating elements for visual appeal */}
        <div className="absolute top-20 left-20 w-4 h-4 bg-red-500 rounded-full animate-pulse"></div>
        <div className="absolute top-40 right-32 w-2 h-2 bg-yellow-400 rounded-full animate-pulse" style={{animationDelay: '1s'}}></div>
        <div className="absolute bottom-32 left-32 w-3 h-3 bg-blue-500 rounded-full animate-pulse" style={{animationDelay: '2s'}}></div>
      </div>
    );
  }

  return (
    <div className="h-screen w-full bg-black">
      <VerticalFeed 
        clips={clips} 
        onClipAction={handleClipAction}
      />
    </div>
  );
};
