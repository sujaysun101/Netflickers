'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  HomeIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  BookmarkIcon,
  UserCircleIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import FlickCard from '@/components/FlickCard';
import AuthModal from '@/components/AuthModal';
import CreateModal from '@/components/CreateModal';
import { mockFlicks } from '@/data/mockFlicks';
import { usePersonalization } from '@/hooks/usePersonalization';
import {
  engageItem,
  fetchCurrentUser,
  fetchPersonalizedFeed,
  postComment,
  recordWatchTelemetry,
} from '@/lib/api';
import type { AuthUser, FeedItem, MediaKind } from '@/types/flick';

type FeedTab = 'all' | MediaKind | 'saved';

const AUTH_TOKEN_KEY = 'netflickers_auth_token';
const GENRES = ['all', 'Sci-Fi', 'Fantasy', 'Thriller', 'Romance', 'Documentary', 'Urban', 'Nature', 'Music'];

export default function Home() {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiConnected, setApiConnected] = useState(true);
  const [activeTab, setActiveTab] = useState<FeedTab>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);

  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const [viewportHeight, setViewportHeight] = useState(800);

  useEffect(() => {
    const updateHeight = () => setViewportHeight(window.innerHeight || 800);
    updateHeight();
    window.addEventListener('resize', updateHeight);
    return () => window.removeEventListener('resize', updateHeight);
  }, []);

  const { preferences, hydrated, toggleLike, toggleSave, recordView, resetPreferences } =
    usePersonalization();

  // Restore auth session
  useEffect(() => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) return;
    fetchCurrentUser(token).then((user) => {
      if (user) {
        setAuthToken(token);
        setAuthUser(user);
      } else {
        localStorage.removeItem(AUTH_TOKEN_KEY);
      }
    });
  }, []);

  // Load AI-ranked feed from Express API
  const loadFeed = useCallback(async () => {
    if (!hydrated) return;
    setLoading(true);
    const kind = activeTab === 'clip' || activeTab === 'flick' ? activeTab : 'all';
    const { items: fetched, fromApi } = await fetchPersonalizedFeed({
      preferences,
      kind,
      query: searchQuery,
      genre: selectedGenre,
    });

    if (fromApi) {
      setItems(fetched);
      setApiConnected(true);
    } else {
      setItems(mockFlicks);
      setApiConnected(false);
    }
    setActiveIndex(0);
    setLoading(false);
  }, [hydrated, activeTab, searchQuery, selectedGenre, preferences]);

  // Reload feed when tab/search/genre changes (not on every like/save to avoid jumping)
  const prefsRef = useRef(preferences);
  useEffect(() => {
    prefsRef.current = preferences;
  }, [preferences]);

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    (async () => {
      const kind = activeTab === 'clip' || activeTab === 'flick' ? activeTab : 'all';
      const { items: fetched, fromApi } = await fetchPersonalizedFeed({
        preferences: prefsRef.current,
        kind,
        query: searchQuery,
        genre: selectedGenre,
      });
      if (cancelled) return;
      if (fromApi) {
        setItems(fetched);
        setApiConnected(true);
      } else {
        setItems(mockFlicks);
        setApiConnected(false);
      }
      setActiveIndex(0);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrated, activeTab, searchQuery, selectedGenre]);

  const displayedItems = useMemo(() => {
    if (activeTab === 'saved') {
      return items.filter((it) => preferences.savedIds.includes(it.id));
    }
    return items;
  }, [items, activeTab, preferences.savedIds]);

  const virtualizer = useVirtualizer({
    count: displayedItems.length,
    getScrollElement: () => containerRef.current,
    estimateSize: () => viewportHeight,
    overscan: 2,
  });

  const handleFeedScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el || viewportHeight <= 0 || displayedItems.length === 0) return;
    const idx = Math.min(
      displayedItems.length - 1,
      Math.max(0, Math.round(el.scrollTop / viewportHeight))
    );
    if (idx !== activeIndex) {
      setActiveIndex(idx);
      const item = displayedItems[idx];
      if (item) recordView(item.id);
    }
  }, [viewportHeight, displayedItems, activeIndex, recordView]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (e.key === 'ArrowDown' && activeIndex < displayedItems.length - 1) {
        e.preventDefault();
        const next = activeIndex + 1;
        setActiveIndex(next);
        virtualizer.scrollToIndex(next, { align: 'start', behavior: 'smooth' });
      } else if (e.key === 'ArrowUp' && activeIndex > 0) {
        e.preventDefault();
        const prev = activeIndex - 1;
        setActiveIndex(prev);
        virtualizer.scrollToIndex(prev, { align: 'start', behavior: 'smooth' });
      } else if (e.key.toLowerCase() === 'm') {
        setIsMuted((m) => !m);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, displayedItems.length, virtualizer]);

  const handleLike = async (item: FeedItem) => {
    const nowLiked = toggleLike(item);
    setItems((prev) =>
      prev.map((it) =>
        it.id === item.id
          ? { ...it, likes: Math.max(0, it.likes + (nowLiked ? 1 : -1)) }
          : it
      )
    );
    await engageItem(item.id, nowLiked ? 'like' : 'unlike', authToken);
  };

  const handleSave = (item: FeedItem) => {
    toggleSave(item);
  };

  const handleShare = async (item: FeedItem) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    setItems((prev) =>
      prev.map((it) => (it.id === item.id ? { ...it, shares: it.shares + 1 } : it))
    );
    await engageItem(item.id, 'share', authToken);
  };

  const handleAddComment = async (itemId: string, text: string) => {
    const res = await postComment(itemId, text, authUser?.name || 'Guest', authToken);
    if (res) {
      setItems((prev) =>
        prev.map((it) =>
          it.id === itemId
            ? {
                ...it,
                comments: res.comments,
                commentList: [res.comment, ...(it.commentList || [])],
              }
            : it
        )
      );
      return res.comment;
    }
    return null;
  };

  const handleAuthSuccess = (token: string, user: AuthUser) => {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    setAuthToken(token);
    setAuthUser(user);
  };

  const handleLogout = () => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setAuthToken(null);
    setAuthUser(null);
    setProfileOpen(false);
  };

  return (
    <main className="relative h-screen w-full overflow-hidden bg-black text-white">
      {/* Top Header */}
      <header className="fixed top-0 left-0 right-0 z-20 px-4 pt-3 pb-2 bg-gradient-to-b from-black/90 via-black/50 to-transparent">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-red-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
              Netflickers
            </h1>
            {!apiConnected && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                Offline
              </span>
            )}
          </div>

          {/* Feed Tabs */}
          <div className="flex items-center gap-1 bg-white/10 backdrop-blur-md rounded-full p-1 text-xs font-medium">
            {(
              [
                { id: 'all', label: 'For You' },
                { id: 'clip', label: 'Clips' },
                { id: 'flick', label: 'Flicks' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1 rounded-full transition-colors ${
                  activeTab === tab.id
                    ? 'bg-white text-black font-semibold'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
              aria-label="Search"
            >
              <MagnifyingGlassIcon className="w-5 h-5" />
            </button>
            {authUser ? (
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 pl-1.5 pr-3 py-1 rounded-full text-xs font-medium"
              >
                <img
                  src={authUser.avatar}
                  alt={authUser.name}
                  className="w-6 h-6 rounded-full object-cover"
                />
                <span className="hidden sm:inline">{authUser.name}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="bg-white/15 hover:bg-white/25 text-white px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors"
              >
                Sign In
              </button>
            )}
          </div>
        </div>

        {/* Search & Genre Bar */}
        {searchOpen && (
          <div className="max-w-3xl mx-auto mt-2.5 space-y-2 pb-1">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search titles, tags, creators..."
                className="flex-1 bg-zinc-900/90 border border-white/20 rounded-full px-4 py-1.5 text-sm text-white placeholder-white/40"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20"
                >
                  <XMarkIcon className="w-4 h-4" />
                </button>
              )}
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-1">
              {GENRES.map((genre) => (
                <button
                  key={genre}
                  type="button"
                  onClick={() => setSelectedGenre(genre)}
                  className={`px-3 py-1 rounded-full text-xs whitespace-nowrap transition-colors ${
                    selectedGenre === genre
                      ? 'bg-pink-500 text-white font-semibold'
                      : 'bg-white/10 text-white/75 hover:bg-white/20'
                  }`}
                >
                  {genre === 'all' ? 'All Genres' : genre}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Vertical Virtualized Feed */}
      <div
        ref={containerRef}
        onScroll={handleFeedScroll}
        className="h-screen w-full overflow-y-auto snap-y snap-mandatory scrollbar-hide"
      >
        {loading ? (
          <div className="h-screen w-full flex flex-col items-center justify-center gap-3 text-white/60">
            <div className="w-8 h-8 rounded-full border-2 border-pink-500 border-t-transparent animate-spin" />
            <p className="text-sm">Personalizing your Netflickers feed...</p>
          </div>
        ) : displayedItems.length === 0 ? (
          <div className="h-screen w-full flex flex-col items-center justify-center gap-3 text-white/60 px-6 text-center">
            <p className="text-base font-medium text-white">No matching clips or flicks</p>
            <p className="text-sm">
              {activeTab === 'saved'
                ? 'Bookmark clips or flicks to see them here.'
                : 'Try clearing your search or switching genres.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveTab('all');
                setSearchQuery('');
                setSelectedGenre('all');
              }}
              className="mt-2 px-5 py-2 rounded-full text-xs font-semibold bg-gradient-to-r from-pink-500 to-orange-500 text-white"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div
            style={{
              height: `${virtualizer.getTotalSize()}px`,
              width: '100%',
              position: 'relative',
            }}
          >
            {virtualizer.getVirtualItems().map((virtualRow) => {
              const item = displayedItems[virtualRow.index];
              if (!item) return null;
              return (
                <div
                  key={item.id}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: `${virtualRow.size}px`,
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                  className="snap-start"
                >
                  <FlickCard
                    item={item}
                    isActive={activeIndex === virtualRow.index}
                    isPreloading={
                      virtualRow.index === activeIndex + 1 ||
                      virtualRow.index === activeIndex + 2
                    }
                    isLiked={preferences.likedIds.includes(item.id)}
                    isSaved={preferences.savedIds.includes(item.id)}
                    isMuted={isMuted}
                    onToggleMute={() => setIsMuted((m) => !m)}
                    onLike={handleLike}
                    onSave={handleSave}
                    onShare={handleShare}
                    onAddComment={handleAddComment}
                    onTelemetry={(clipId, data) => {
                      recordWatchTelemetry(
                        {
                          userId: authUser?.id || 'guest',
                          clipId,
                          ...data,
                        },
                        authToken
                      );
                    }}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-20 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-4 py-3">
        <div className="max-w-md mx-auto flex justify-around items-center">
          <button
            type="button"
            onClick={() => {
              setActiveTab('all');
              loadFeed();
            }}
            className={`flex flex-col items-center transition-colors ${
              activeTab === 'all' ? 'text-white' : 'text-white/60 hover:text-white'
            }`}
          >
            <HomeIcon className="h-6 w-6" />
            <span className="text-[11px] mt-0.5">Home</span>
          </button>

          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            className={`flex flex-col items-center transition-colors ${
              searchOpen ? 'text-pink-400' : 'text-white/60 hover:text-white'
            }`}
          >
            <MagnifyingGlassIcon className="h-6 w-6" />
            <span className="text-[11px] mt-0.5">Discover</span>
          </button>

          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="flex items-center justify-center w-11 h-8 rounded-xl bg-gradient-to-r from-pink-500 to-orange-500 text-white shadow-lg hover:opacity-90 transition-opacity"
            aria-label="Create"
          >
            <PlusIcon className="h-5 w-5 stroke-[2.5]" />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`flex flex-col items-center transition-colors ${
              activeTab === 'saved' ? 'text-amber-400' : 'text-white/60 hover:text-white'
            }`}
          >
            <BookmarkIcon className="h-6 w-6" />
            <span className="text-[11px] mt-0.5">Saved</span>
          </button>

          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="flex flex-col items-center text-white/60 hover:text-white transition-colors"
          >
            <UserCircleIcon className="h-6 w-6" />
            <span className="text-[11px] mt-0.5">Profile</span>
          </button>
        </div>
      </nav>

      {/* Modals */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      <CreateModal
        isOpen={createModalOpen}
        token={authToken}
        onClose={() => setCreateModalOpen(false)}
        onRequireAuth={() => setAuthModalOpen(true)}
        onCreated={(newItem) => {
          setItems((prev) => [newItem, ...prev]);
          setActiveIndex(0);
          virtualizer.scrollToIndex(0, { align: 'start', behavior: 'smooth' });
        }}
      />

      {profileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-zinc-900 border border-white/15 rounded-2xl p-6 text-white space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Your Profile & AI Feed</h2>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="p-1 rounded-full hover:bg-white/10"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            {authUser ? (
              <div className="flex items-center justify-between bg-white/5 p-3 rounded-xl">
                <div className="flex items-center gap-3">
                  <img
                    src={authUser.avatar}
                    alt={authUser.name}
                    className="w-10 h-10 rounded-full"
                  />
                  <div>
                    <p className="font-semibold text-sm">{authUser.name}</p>
                    <p className="text-xs text-white/60">{authUser.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-xs px-3 py-1 rounded-full border border-white/20 hover:bg-white/10"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="bg-white/5 p-3 rounded-xl flex items-center justify-between">
                <p className="text-xs text-white/70">Browsing as Guest</p>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    setAuthModalOpen(true);
                  }}
                  className="text-xs px-3 py-1 rounded-full bg-gradient-to-r from-pink-500 to-orange-500 font-semibold"
                >
                  Sign In
                </button>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-white/5 rounded-xl p-3">
                <p className="text-lg font-bold">{preferences.likedIds.length}</p>
                <p className="text-[11px] text-white/60">Liked</p>
              </div>
              <div className="bg-white/5 rounded-xl p-3">
                <p className="text-lg font-bold">{preferences.savedIds.length}</p>
                <p className="text-[11px] text-white/60">Saved</p>
              </div>
              <div className="bg-white/5 rounded-xl p-3">
                <p className="text-lg font-bold">{preferences.watchHistory.length}</p>
                <p className="text-[11px] text-white/60">Watched</p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-white/70 mb-1.5">Favorite Genres</p>
              <div className="flex flex-wrap gap-1.5">
                {preferences.favoriteGenres.length === 0 ? (
                  <span className="text-xs text-white/40">
                    Like or save clips to train your AI feed.
                  </span>
                ) : (
                  preferences.favoriteGenres.map((g) => (
                    <span
                      key={g}
                      className="text-xs px-2.5 py-0.5 rounded-full bg-pink-500/20 text-pink-300"
                    >
                      {g}
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  resetPreferences();
                  loadFeed();
                }}
                className="flex-1 py-2 rounded-full text-xs font-semibold border border-white/20 hover:bg-white/10"
              >
                Reset AI Preferences
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  loadFeed();
                }}
                className="flex-1 py-2 rounded-full text-xs font-semibold bg-gradient-to-r from-pink-500 to-orange-500"
              >
                Refresh Feed
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
