"use client";

import { useEffect, useRef, useState } from 'react';
import FlickCard from '@/components/FlickCard';
import { mockFlicks } from '@/data/mockFlicks';
import { useInView } from 'react-intersection-observer';

export default function Home() {
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const [touchStartY, setTouchStartY] = useState(0);
  const [touchEndY, setTouchEndY] = useState(0);
  const [isScrolling, setIsScrolling] = useState(false);

  // Handle touch events for mobile swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartY(e.touches[0].clientY);
    setIsScrolling(false);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEndY(e.touches[0].clientY);
    // If user is scrolling up/down, prevent default to allow scrolling
    if (Math.abs(touchStartY - touchEndY) > 10) {
      setIsScrolling(true);
    }
  };

  const handleTouchEnd = () => {
    if (isScrolling) return;
    
    const diff = touchStartY - touchEndY;
    // Minimum swipe distance to trigger navigation
    const threshold = 50;

    if (diff > threshold && activeIndex < mockFlicks.length - 1) {
      // Swipe up - go to next flick
      setActiveIndex(prev => Math.min(prev + 1, mockFlicks.length - 1));
    } else if (diff < -threshold && activeIndex > 0) {
      // Swipe down - go to previous flick
      setActiveIndex(prev => Math.max(prev - 1, 0));
    }
  };

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' && activeIndex < mockFlicks.length - 1) {
        e.preventDefault();
        setActiveIndex(prev => prev + 1);
      } else if (e.key === 'ArrowUp' && activeIndex > 0) {
        e.preventDefault();
        setActiveIndex(prev => prev - 1);
      } else if (e.key === ' ' || e.key === 'Spacebar') {
        // Toggle play/pause on spacebar
        e.preventDefault();
        const videos = document.querySelectorAll('video');
        videos[activeIndex]?.paused 
          ? videos[activeIndex]?.play() 
          : videos[activeIndex]?.pause();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex]);

  // Auto-scroll to active flick
  useEffect(() => {
    if (containerRef.current) {
      const flickHeight = window.innerHeight;
      containerRef.current.scrollTo({
        top: activeIndex * flickHeight,
        behavior: 'smooth',
      });
    }
  }, [activeIndex]);

  // Set up intersection observer for video autoplay
  const [refs, setRefs] = useState<Array<HTMLDivElement | null>>([]);
  
  const { ref: inViewRef } = useInView({
    threshold: 0.5, // Trigger when 50% of the flick is visible
    onChange: (inView, entry) => {
      if (inView) {
        const index = refs.findIndex(ref => ref === entry.target);
        if (index !== -1) {
          setActiveIndex(index);
        }
      }
    },
  });

  // Combine refs for intersection observer
  const setFlickRef = (element: HTMLDivElement | null, index: number) => {
    if (element) {
      refs[index] = element;
      setRefs([...refs]);
      // Set the first flick as active by default
      if (index === 0 && activeIndex === 0) {
        setActiveIndex(0);
      }
    }
  };

  return (
    <main className="relative h-screen w-full overflow-hidden bg-black">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-20 p-4 flex justify-between items-center bg-gradient-to-b from-black/80 to-transparent">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-pink-500 to-orange-500 bg-clip-text text-transparent">
          FlickR
        </h1>
        <div className="flex items-center space-x-4">
          <button className="text-white">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </button>
          <button className="bg-white/10 hover:bg-white/20 text-white px-4 py-1 rounded-full text-sm font-medium transition-colors">
            Sign In
          </button>
        </div>
      </header>

      {/* Flick Feed */}
      <div 
        ref={containerRef}
        className="h-screen w-full overflow-y-auto snap-y snap-mandatory scrollbar-hide"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {mockFlicks.map((flick, index) => (
          <div 
            key={flick.id}
            ref={el => setFlickRef(el, index)}
            className="h-screen w-full snap-start"
          >
            <FlickCard 
              flick={flick} 
              isActive={activeIndex === index} 
            />
          </div>
        ))}
      </div>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-20 bg-gradient-to-t from-black/80 to-transparent p-4">
        <div className="flex justify-around items-center">
          <button className="flex flex-col items-center text-white/70 hover:text-white transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            <span className="text-xs mt-1">Home</span>
          </button>
          <button className="flex flex-col items-center text-white/70 hover:text-white transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <span className="text-xs mt-1">Discover</span>
          </button>
          <button className="flex flex-col items-center text-white/70 hover:text-white transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
          <button className="flex flex-col items-center text-white/70 hover:text-white transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            <span className="text-xs mt-1">Notifications</span>
          </button>
          <button className="flex flex-col items-center text-white/70 hover:text-white transition-colors">
            <div className="w-6 h-6 rounded-full bg-gray-500"></div>
            <span className="text-xs mt-1">Profile</span>
          </button>
        </div>
      </nav>
    </main>
  );
}
