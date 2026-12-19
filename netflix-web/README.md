# Netflix ShortStream - Web Version

A TikTok-style vertical feed web app for Netflix short-form content clips, built with React and Vite.

## 🎯 Features

- **Vertical Video Feed**: Swipeable TikTok-style interface for 60-second Netflix clips
- **Auto-Play Videos**: Smooth video playback with auto-play when visible
- **Interactive Actions**: Like, Save, Share, and "Watch Full on Netflix" buttons
- **Personalization**: AI-driven recommendations based on user preferences
- **Responsive Design**: Works on desktop and mobile browsers
- **Local Storage**: User preferences and engagement data stored locally

## 🚀 Tech Stack

- **Frontend**: React with TypeScript
- **Build Tool**: Vite
- **Icons**: Lucide React
- **Styling**: CSS with Tailwind-like utilities
- **Video**: HTML5 Video API

## 📱 Getting Started

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Run Development Server**
   ```bash
   npm run dev
   ```

3. **Open in Browser**
   Navigate to `http://localhost:5173`

## 🎮 How to Use

- **Scroll**: Use mouse wheel or touch gestures to navigate between videos
- **Like**: Click the heart button to like a video
- **Save**: Click the bookmark button to save for later
- **Share**: Click the share button to share the video
- **Watch Full**: Click the external link button to open on Netflix
- **Skip**: Click the skip button to move to the next video

## 🏗️ Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── VideoPlayer.tsx  # Video playback component
│   ├── ActionButtons.tsx # Like, save, share buttons
│   ├── ClipInfo.tsx     # Video metadata display
│   └── VerticalFeed.tsx # Main feed component
├── screens/             # App screens
│   └── HomeScreen.tsx   # Main screen
├── hooks/               # Custom React hooks
│   └── usePersonalization.ts # User preferences logic
├── types/               # TypeScript type definitions
│   └── index.ts         # App-wide types
├── data/                # Mock data and utilities
│   └── mockClips.ts     # Netflix clips mock data
└── App.tsx              # Main app component
```

## 🎬 Mock Content

The app includes 8 sample Netflix clips featuring:
- Stranger Things comedy moments
- The Witcher action scenes
- Bridgerton romantic scenes
- Dark thriller moments
- Space Force comedy
- Orange Is the New Black drama
- Money Heist suspense
- Our Planet documentary clips

## 🔧 Personalization

The app learns from your interactions:
- Tracks likes, saves, and watch time
- Recommends content based on genre preferences
- Shows personalized recommendation reasons
- Stores all data locally in your browser

## 🚀 Production Considerations

For a production deployment, consider:

1. **Backend Integration**
   - Replace mock data with real Netflix API integration
   - Implement proper authentication
   - Add analytics tracking

2. **Performance Optimization**
   - Video preloading and caching
   - Image optimization
   - Lazy loading for large feeds

3. **Content Management**
   - AI clip generation pipeline
   - Content moderation
   - Rights management

## 📄 License

MIT License - See LICENSE file for details.

---

**Note**: This is a conceptual implementation for demonstration purposes. Any production use would require proper licensing agreements with Netflix and adherence to their content policies.