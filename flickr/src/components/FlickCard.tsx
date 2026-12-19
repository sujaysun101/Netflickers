'use client';

import { motion } from 'framer-motion';
import { HeartIcon, ChatBubbleLeftIcon, ShareIcon, BookmarkIcon, EllipsisHorizontalIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartIconSolid, BookmarkIcon as BookmarkIconSolid } from '@heroicons/react/24/solid';
import { Flick } from '@/types/flick';
import { useState } from 'react';

interface FlickCardProps {
  flick: Flick;
  isActive: boolean;
}

export default function FlickCard({ flick, isActive }: FlickCardProps) {
  const [isLiked, setIsLiked] = useState(flick.isLiked || false);
  const [isSaved, setIsSaved] = useState(flick.isSaved || false);
  const [showComments, setShowComments] = useState(false);

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsLiked(!isLiked);
  };

  const handleSave = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsSaved(!isSaved);
  };

  const toggleComments = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowComments(!showComments);
  };

  return (
    <div className="relative h-screen w-full flex items-center justify-center bg-black overflow-hidden">
      {/* Video Player */}
      <div className="absolute inset-0 w-full h-full flex items-center justify-center">
        <video
          src={flick.videoUrl}
          poster={flick.thumbnailUrl}
          className="w-full h-full object-cover"
          autoPlay={isActive}
          loop
          muted
          playsInline
        />
      </div>

      {/* Gradient Overlay */}
      <div className="absolute bottom-0 left-0 right-0 h-1/3 bg-gradient-to-t from-black/80 to-transparent" />

      {/* Content */}
      <div className="relative z-10 w-full h-full flex flex-col justify-between p-4 text-white">
        {/* Top Bar */}
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-2 bg-black/50 px-3 py-1 rounded-full">
            <span className="text-sm font-medium">{flick.source}</span>
          </div>
          <button className="p-2 rounded-full bg-black/50 hover:bg-black/70 transition-colors">
            <EllipsisHorizontalIcon className="w-6 h-6" />
          </button>
        </div>

        {/* Right Sidebar - Actions */}
        <div className="absolute right-4 bottom-20 flex flex-col items-center space-y-6">
          {/* Profile */}
          <div className="flex flex-col items-center">
            <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-white">
              <img src={flick.user.avatar} alt={flick.user.name} className="w-full h-full object-cover" />
            </div>
          </div>

          {/* Like Button */}
          <button 
            onClick={handleLike}
            className="flex flex-col items-center space-y-1"
          >
            {isLiked ? (
              <HeartIconSolid className="w-8 h-8 text-red-500" />
            ) : (
              <HeartIcon className="w-8 h-8" />
            )}
            <span className="text-xs font-medium">{flick.likes.toLocaleString()}</span>
          </button>

          {/* Comment Button */}
          <button 
            onClick={toggleComments}
            className="flex flex-col items-center space-y-1"
          >
            <ChatBubbleLeftIcon className="w-8 h-8" />
            <span className="text-xs font-medium">{flick.comments.toLocaleString()}</span>
          </button>

          {/* Share Button */}
          <button className="flex flex-col items-center space-y-1">
            <ShareIcon className="w-8 h-8" />
            <span className="text-xs font-medium">{flick.shares.toLocaleString()}</span>
          </button>

          {/* Save Button */}
          <button 
            onClick={handleSave}
            className="flex flex-col items-center space-y-1"
          >
            {isSaved ? (
              <BookmarkIconSolid className="w-8 h-8 text-yellow-400" />
            ) : (
              <BookmarkIcon className="w-8 h-8" />
            )}
          </button>
        </div>

        {/* Bottom Content */}
        <div className="mb-8 max-w-[80%]">
          <h2 className="text-xl font-bold mb-2 line-clamp-2">{flick.title}</h2>
          <div className="flex items-center space-x-2 mb-2">
            <span className="text-sm font-medium">@{flick.user.name}</span>
            <span className="text-xs opacity-75">{flick.user.followers.toLocaleString()} followers</span>
          </div>
          <p className="text-sm opacity-90 line-clamp-2">{flick.description}</p>
          
          <div className="flex flex-wrap gap-2 mt-3">
            {flick.tags.map((tag, index) => (
              <span key={index} className="text-xs bg-white/20 px-2 py-1 rounded-full">
                #{tag}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Comments Panel */}
      {showComments && (
        <motion.div 
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 30 }}
          className="absolute bottom-0 left-0 right-0 h-2/3 bg-gray-900/95 rounded-t-3xl p-4 overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold">Comments ({flick.comments})</h3>
            <button 
              onClick={() => setShowComments(false)}
              className="text-white/70 hover:text-white"
            >
              ✕
            </button>
          </div>
          <div className="h-[calc(100%-60px)] overflow-y-auto">
            {/* Comments would be mapped here */}
            <div className="text-center py-10 text-gray-400">
              No comments yet. Be the first to comment!
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 p-4 bg-gray-900">
            <div className="flex items-center space-x-2">
              <input
                type="text"
                placeholder="Add a comment..."
                className="flex-1 bg-gray-800 text-white rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button className="text-blue-400 font-medium">Post</button>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
