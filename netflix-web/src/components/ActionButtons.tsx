import React from 'react';
import { Heart, Bookmark, Share2, ExternalLink } from 'lucide-react';
import type { ClipAction } from '../types';

interface ActionButtonsProps {
  onAction: (action: ClipAction) => void;
  isLiked?: boolean;
  isSaved?: boolean;
}

export const ActionButtons: React.FC<ActionButtonsProps> = ({
  onAction,
  isLiked = false,
  isSaved = false
}) => {
  return (
    <div className="flex flex-col items-center space-y-8">
      {/* Like Button */}
      <button
        onClick={() => onAction('like')}
        className="flex flex-col items-center space-y-2 group"
      >
        <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 transform group-hover:scale-110 ${
          isLiked 
            ? 'bg-red-500 shadow-lg shadow-red-500/50' 
            : 'bg-black bg-opacity-60 hover:bg-opacity-80 backdrop-blur-sm'
        }`}>
          <Heart 
            className={`w-8 h-8 transition-all duration-300 ${
              isLiked ? 'text-white fill-white scale-110' : 'text-white group-hover:scale-110'
            }`} 
          />
        </div>
        <span className="text-white text-sm font-semibold drop-shadow-lg">{isLiked ? 'Liked' : 'Like'}</span>
      </button>

      {/* Save Button */}
      <button
        onClick={() => onAction('save')}
        className="flex flex-col items-center space-y-2 group"
      >
        <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 transform group-hover:scale-110 ${
          isSaved 
            ? 'bg-yellow-500 shadow-lg shadow-yellow-500/50' 
            : 'bg-black bg-opacity-60 hover:bg-opacity-80 backdrop-blur-sm'
        }`}>
          <Bookmark 
            className={`w-8 h-8 transition-all duration-300 ${
              isSaved ? 'text-white fill-white scale-110' : 'text-white group-hover:scale-110'
            }`} 
          />
        </div>
        <span className="text-white text-sm font-semibold drop-shadow-lg">{isSaved ? 'Saved' : 'Save'}</span>
      </button>

      {/* Share Button */}
      <button
        onClick={() => onAction('share')}
        className="flex flex-col items-center space-y-2 group"
      >
        <div className="w-16 h-16 rounded-full bg-black bg-opacity-60 hover:bg-opacity-80 flex items-center justify-center transition-all duration-300 transform group-hover:scale-110 backdrop-blur-sm">
          <Share2 className="w-8 h-8 text-white group-hover:scale-110 transition-all duration-300" />
        </div>
        <span className="text-white text-sm font-semibold drop-shadow-lg">Share</span>
      </button>

      {/* Watch Full Button */}
      <button
        onClick={() => onAction('watchFull')}
        className="flex flex-col items-center space-y-2 group"
      >
        <div className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-700 flex items-center justify-center transition-all duration-300 transform group-hover:scale-110 shadow-lg shadow-red-600/50">
          <ExternalLink className="w-8 h-8 text-white group-hover:scale-110 transition-all duration-300" />
        </div>
        <span className="text-white text-sm font-semibold drop-shadow-lg">Watch Full</span>
      </button>
    </div>
  );
};
