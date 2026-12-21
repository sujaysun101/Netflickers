'use client';

import { useState } from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { createFeedItem } from '@/lib/api';
import type { FeedItem, MediaKind } from '@/types/flick';

interface CreateModalProps {
  isOpen: boolean;
  token: string | null;
  onClose: () => void;
  onRequireAuth: () => void;
  onCreated: (item: FeedItem) => void;
}

const SAMPLE_VIDEOS = [
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
];

export default function CreateModal({
  isOpen,
  token,
  onClose,
  onRequireAuth,
  onCreated,
}: CreateModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [videoUrl, setVideoUrl] = useState(SAMPLE_VIDEOS[0]);
  const [kind, setKind] = useState<MediaKind>('flick');
  const [genre, setGenre] = useState('Action');
  const [tagsInput, setTagsInput] = useState('trending, vertical');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      onClose();
      onRequireAuth();
      return;
    }

    setError('');
    setLoading(true);
    try {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

      const item = await createFeedItem(
        { title, description, videoUrl, kind, genre, tags },
        token
      );
      onCreated(item);
      setTitle('');
      setDescription('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-zinc-900 border border-white/15 rounded-2xl p-6 text-white shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">Post to Netflickers</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-full hover:bg-white/10"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        {!token ? (
          <div className="space-y-4 text-center py-4">
            <p className="text-sm text-white/70">
              You need to sign in before posting a new clip or flick.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequireAuth();
              }}
              className="px-6 py-2 rounded-full font-semibold text-sm bg-gradient-to-r from-pink-500 to-orange-500"
            >
              Sign In
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="flex gap-2">
              {(['flick', 'clip'] as MediaKind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wide border ${
                    kind === k
                      ? 'bg-pink-500/20 border-pink-500 text-pink-300'
                      : 'border-white/15 text-white/60'
                  }`}
                >
                  {k === 'flick' ? 'FlickR Reel' : 'Netflix Clip'}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs text-white/70 mb-1">Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Midnight Rooftop Chase"
                className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-white/70 mb-1">Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What happens in this clip?"
                className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-white/70 mb-1">Video URL (MP4)</label>
              <input
                type="url"
                required
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-white/70 mb-1">Genre</label>
                <input
                  type="text"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-white/70 mb-1">Tags (comma-separated)</label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            {error && <p className="text-xs text-red-400">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-full font-semibold text-sm bg-gradient-to-r from-pink-500 to-orange-500 hover:opacity-90 disabled:opacity-50"
            >
              {loading ? 'Publishing...' : 'Publish'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
