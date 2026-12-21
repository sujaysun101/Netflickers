'use client';

import { useState } from 'react';
import {
  HeartIcon,
  ChatBubbleLeftIcon,
  ShareIcon,
  BookmarkIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon,
  PlayIcon,
  SparklesIcon,
  ArrowTopRightOnSquareIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import {
  HeartIcon as HeartIconSolid,
  BookmarkIcon as BookmarkIconSolid,
} from '@heroicons/react/24/solid';
import HlsVideoPlayer from '@/components/HlsVideoPlayer';
import type { FeedComment, FeedItem } from '@/types/flick';

interface FlickCardProps {
  item: FeedItem;
  isActive: boolean;
  isPreloading?: boolean;
  isLiked: boolean;
  isSaved: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
  onLike: (item: FeedItem) => void;
  onSave: (item: FeedItem) => void;
  onShare: (item: FeedItem) => void;
  onAddComment: (itemId: string, text: string) => Promise<FeedComment | null>;
  onTelemetry: (itemId: string, data: { completionPct: number; rewatchCount: number; watchMs: number }) => void;
}

export default function FlickCard({
  item,
  isActive,
  isPreloading = false,
  isLiked,
  isSaved,
  isMuted,
  onToggleMute,
  onLike,
  onSave,
  onShare,
  onAddComment,
  onTelemetry,
}: FlickCardProps) {
  const [isPaused, setIsPaused] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [copiedToast, setCopiedToast] = useState(false);

  const handleTogglePlay = (e: React.MouseEvent<HTMLDivElement>) => {
    const video = e.currentTarget.querySelector('video');
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  const handleShareClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onShare(item);
    setCopiedToast(true);
    setTimeout(() => setCopiedToast(false), 1800);
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed || submittingComment) return;
    setSubmittingComment(true);
    try {
      await onAddComment(item.id, trimmed);
      setCommentText('');
    } finally {
      setSubmittingComment(false);
    }
  };

  const commentsList = item.commentList || [];

  return (
    <div
      onClick={handleTogglePlay}
      className="relative h-screen w-full flex items-center justify-center bg-black overflow-hidden cursor-pointer"
    >
      {/* Adaptive HLS Video Player */}
      <HlsVideoPlayer
        hlsUrl={item.hlsUrl}
        fallbackUrl={item.videoUrl}
        poster={item.thumbnailUrl}
        isActive={isActive}
        isPreloading={isPreloading}
        isMuted={isMuted}
        onPlayStateChange={setIsPaused}
        onTelemetry={(data) => onTelemetry(item.id, data)}
      />

      {/* Center Play Indicator when paused */}
      {isPaused && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-10">
          <div className="w-16 h-16 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center">
            <PlayIcon className="w-8 h-8 text-white ml-1" />
          </div>
        </div>
      )}

      {/* Top & Bottom Gradients */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/70 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

      {/* Copied Toast */}
      {copiedToast && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 bg-white text-black px-4 py-1.5 rounded-full text-xs font-semibold shadow-lg">
          Link copied & share recorded
        </div>
      )}

      {/* Overlay Container */}
      <div className="relative z-10 w-full md:max-w-[480px] h-full flex flex-col justify-end pb-24 px-4 text-white pointer-events-none">
        {/* Right Sidebar Actions */}
        <div className="pointer-events-auto absolute right-4 bottom-28 flex flex-col items-center space-y-5">
          {/* Creator Avatar */}
          <div className="flex flex-col items-center">
            <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-white shadow-md">
              <img
                src={item.user.avatar}
                alt={item.user.name}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Like */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onLike(item);
            }}
            className="flex flex-col items-center space-y-1 group"
            aria-label="Like"
          >
            {isLiked ? (
              <HeartIconSolid className="w-8 h-8 text-pink-500 scale-110 transition-transform" />
            ) : (
              <HeartIcon className="w-8 h-8 group-hover:scale-110 transition-transform" />
            )}
            <span className="text-xs font-medium">{item.likes.toLocaleString()}</span>
          </button>

          {/* Comments */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowComments((v) => !v);
            }}
            className="flex flex-col items-center space-y-1 group"
            aria-label="Comments"
          >
            <ChatBubbleLeftIcon className="w-8 h-8 group-hover:scale-110 transition-transform" />
            <span className="text-xs font-medium">{item.comments.toLocaleString()}</span>
          </button>

          {/* Share */}
          <button
            type="button"
            onClick={handleShareClick}
            className="flex flex-col items-center space-y-1 group"
            aria-label="Share"
          >
            <ShareIcon className="w-8 h-8 group-hover:scale-110 transition-transform" />
            <span className="text-xs font-medium">{item.shares.toLocaleString()}</span>
          </button>

          {/* Save */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSave(item);
            }}
            className="flex flex-col items-center space-y-1 group"
            aria-label="Save"
          >
            {isSaved ? (
              <BookmarkIconSolid className="w-8 h-8 text-amber-400 scale-110 transition-transform" />
            ) : (
              <BookmarkIcon className="w-8 h-8 group-hover:scale-110 transition-transform" />
            )}
            <span className="text-xs font-medium">{isSaved ? 'Saved' : 'Save'}</span>
          </button>

          {/* Mute / Unmute */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMute();
            }}
            className="p-2 rounded-full bg-white/15 hover:bg-white/25 transition-colors"
            aria-label={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? (
              <SpeakerXMarkIcon className="w-5 h-5" />
            ) : (
              <SpeakerWaveIcon className="w-5 h-5" />
            )}
          </button>
        </div>

        {/* Bottom Metadata */}
        <div className="pointer-events-auto max-w-[80%] space-y-2">
          {/* Source & AI Recommendation Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                item.source === 'Netflix'
                  ? 'bg-red-600 text-white'
                  : 'bg-gradient-to-r from-pink-500 to-orange-500 text-white'
              }`}
            >
              {item.source}
            </span>
            {item.hlsUrl && (
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                HLS ABR
              </span>
            )}
            {item.genre && (
              <span className="px-2 py-0.5 rounded-full text-xs bg-white/15 text-white/90">
                {item.genre}
              </span>
            )}
            {item.rating && (
              <span className="px-2 py-0.5 rounded text-[11px] border border-white/30 text-white/80">
                {item.rating}
              </span>
            )}
            {item.recommendationReason && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-white/10 text-pink-300 backdrop-blur-sm">
                <SparklesIcon className="w-3.5 h-3.5" />
                {item.recommendationReason}
              </span>
            )}
          </div>

          <h2 className="text-lg font-bold leading-snug line-clamp-2">{item.title}</h2>

          <div className="flex items-center space-x-2 text-xs text-white/80">
            <span className="font-semibold text-white">@{item.user.name}</span>
            <span>•</span>
            <span>{item.views.toLocaleString()} views</span>
            {item.year && (
              <>
                <span>•</span>
                <span>{item.year}</span>
              </>
            )}
          </div>

          <p className="text-sm text-white/85 line-clamp-2">{item.description}</p>

          {item.cast && item.cast.length > 0 && (
            <p className="text-xs text-white/60 line-clamp-1">
              Starring: {item.cast.join(', ')}
            </p>
          )}

          {/* Tags & External Link */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {(item.tags || []).slice(0, 4).map((tag) => (
              <span
                key={tag}
                className="text-xs bg-white/10 px-2 py-0.5 rounded-full text-white/80"
              >
                #{tag}
              </span>
            ))}
            {item.externalUrl && (
              <a
                href={item.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 text-xs font-semibold bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded-full transition-colors ml-1"
              >
                Watch Full <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Comments Drawer */}
      {showComments && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-x-0 bottom-0 md:left-1/2 md:-translate-x-1/2 md:max-w-[480px] h-[60vh] bg-zinc-950/95 backdrop-blur-md border-t border-white/15 rounded-t-2xl z-30 flex flex-col p-4 text-white"
        >
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <h3 className="font-semibold text-sm">
              Comments ({item.comments.toLocaleString()})
            </h3>
            <button
              type="button"
              onClick={() => setShowComments(false)}
              className="p-1 rounded-full hover:bg-white/10"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto py-3 space-y-3 custom-scrollbar">
            {commentsList.length === 0 ? (
              <p className="text-xs text-white/50 text-center py-8">
                No comments yet. Be the first to share your thoughts!
              </p>
            ) : (
              commentsList.map((c) => (
                <div key={c.id} className="bg-white/5 rounded-lg p-2.5">
                  <div className="flex items-center justify-between text-xs text-white/60 mb-1">
                    <span className="font-semibold text-white">@{c.author}</span>
                    <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-sm text-white/90">{c.text}</p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleCommentSubmit} className="pt-2 flex gap-2">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Add a comment..."
              className="flex-1 bg-white/10 border border-white/20 rounded-full px-4 py-2 text-sm text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-pink-500"
            />
            <button
              type="submit"
              disabled={submittingComment || !commentText.trim()}
              className="px-4 py-2 rounded-full text-sm font-semibold bg-gradient-to-r from-pink-500 to-orange-500 text-white disabled:opacity-40"
            >
              Post
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
