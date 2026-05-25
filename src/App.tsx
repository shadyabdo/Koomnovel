import React, { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Home from './components/Home';
import NovelDetail from './components/NovelDetail';
import ChapterReader from './components/ChapterReader';
import Footer from './components/Footer';
import NotificationCenter from './components/NotificationCenter';
import About from './components/About';
import Privacy from './components/Privacy';

import Genres from './components/Genres';
import ChaptersArchive from './components/ChaptersArchive';
import Profile from './components/Profile';
import { seedInitialData } from './lib/seeder';

export default function App() {
  const { pathname } = useLocation();

  useEffect(() => {
    // Seed database only in development and during local testing.
    // if (import.meta.env.DEV) {
    //   seedInitialData();
    // }
  }, []);

  useEffect(() => {
    // Scroll to top on route change
    window.scrollTo(0, 0);
  }, [pathname]);

  const isReaderView = pathname.includes('/reader/');

  return (
    <div className="min-h-screen flex flex-col font-sans">
      {!isReaderView && <Header />}
      <NotificationCenter />
      
      <main className="flex-grow">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/genres" element={<Genres />} />
          <Route path="/archive" element={<ChaptersArchive />} />
          <Route path="/novel/:id/archive" element={<ChaptersArchive />} />
          <Route path="/about" element={<About />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/novel/:id" element={<NovelDetail />} />
          <Route path="/novel/:novelId/reader/:id" element={<ChapterReader />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>

      {!isReaderView && <Footer />}
    </div>
  );
}
