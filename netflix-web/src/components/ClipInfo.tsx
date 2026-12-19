import React from 'react';
import type { NetflixClip } from '../types';

interface ClipInfoProps {
  clip: NetflixClip;
  recommendationReason?: string;
}

export const ClipInfo: React.FC<ClipInfoProps> = ({ clip, recommendationReason }) => {
  return (
    <div className="absolute bottom-0 left-0 right-0 p-6 text-white z-10">
      {/* Title */}
      <h2 className="text-4xl font-bold mb-3 leading-tight drop-shadow-lg">
        {clip.title}
      </h2>
      
      {/* Description */}
      <p className="text-lg text-gray-100 mb-4 leading-relaxed max-w-lg drop-shadow-md">
        {clip.description}
      </p>
      
      {/* Metadata */}
      <div className="flex items-center space-x-4 text-base text-gray-200 mb-4">
        <span className="font-semibold">{clip.year}</span>
        <span>•</span>
        <span className="px-2 py-1 bg-red-600 text-sm rounded font-bold">{clip.rating}</span>
        <span>•</span>
        <span className="font-medium">{clip.genre}</span>
        <span>•</span>
        <span className="text-yellow-400 font-semibold">{clip.duration}s</span>
      </div>
      
      {/* Cast */}
      <div className="text-base text-gray-200 mb-4">
        <span className="text-gray-300 font-medium">Starring: </span>
        <span className="font-semibold">{clip.cast.slice(0, 3).join(', ')}</span>
        {clip.cast.length > 3 && <span className="text-gray-400"> and more</span>}
      </div>
      
      {/* Tags */}
      <div className="flex flex-wrap gap-2 mb-4">
        {clip.tags.slice(0, 4).map((tag, index) => (
          <span
            key={index}
            className="px-3 py-1 bg-white bg-opacity-25 rounded-full text-sm font-medium backdrop-blur-sm border border-white border-opacity-30"
          >
            #{tag}
          </span>
        ))}
      </div>
      
      {/* Recommendation Reason */}
      {recommendationReason && (
        <div className="text-base text-yellow-400 mb-4 flex items-center font-medium">
          <span className="mr-2 text-xl">✨</span>
          {recommendationReason}
        </div>
      )}
      
      {/* Action Buttons */}
      <div className="flex items-center space-x-4">
        <button className="bg-white text-black px-8 py-3 rounded-full font-bold text-lg hover:bg-gray-200 transition-all duration-200 transform hover:scale-105 shadow-lg">
          ▶ Watch Full
        </button>
        <button className="border-2 border-white text-white px-8 py-3 rounded-full font-bold text-lg hover:bg-white hover:text-black transition-all duration-200 transform hover:scale-105 backdrop-blur-sm">
          + Add to List
        </button>
      </div>
    </div>
  );
};
