'use client';

import React from "react";
import { FaClock, FaHeadphones, FaSpotify } from "react-icons/fa";
import SpotifyPlayer from "@/components/SpotifyPlayer";

// ─── Theme Colors matching the site design ────────────────────────────────────
const theme = {
  primary: 'var(--color-tan, #8A6240)',
  foreground: 'var(--color-dark, #66371B)',
  muted: 'var(--color-muted, #9B7A5C)',
  pale: 'var(--color-pale, #E8DCC8)',
  cream: 'var(--color-cream, #F7F1E1)',
};

export default function MeditationsPage() {
  return (
    <div className="bg-[var(--color-cream)] px-4 py-12 sm:px-6 lg:px-8 min-h-screen">
      <div className="mx-auto max-w-6xl">
        
        {/* Blog-style Hero Section */}
        <section className="mb-12 rounded-3xl border border-[var(--color-pale)] bg-white p-6 shadow-[0_20px_50px_rgba(102,55,27,0.08)] sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--color-tan)]">Meditations</p>
          <h1 className="mt-3 text-3xl font-bold text-[var(--color-dark)] sm:text-4xl lg:text-5xl">Curated Sounds for Your Practice</h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[var(--color-muted)] sm:text-base">
            Discover a sanctuary of sound. We've curated these playlists to accompany your yoga flow, 
            deepen your meditation, or simply provide a peaceful background for your mindful moments.
          </p>
        </section>

        {/* Spotify Featured Playlist */}
        <div className="mb-16">
          <div className="flex items-center gap-3 mb-8">
            <FaSpotify className="text-3xl text-[#1DB954]" />
            <h2 className="text-2xl font-bold text-[var(--color-dark)]">Featured Flow</h2>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white rounded-3xl p-6 sm:p-10 border border-[var(--color-pale)] shadow-[0_16px_36px_rgba(102,55,27,0.05)]">
            <div className="lg:col-span-7">
              <span className="inline-block px-3 py-1 rounded-full bg-[var(--color-light-cream)] text-[var(--color-tan)] text-[10px] font-bold uppercase tracking-wider mb-4 border border-[var(--color-pale)]">
                Official Selection
              </span>
              <h3 className="text-3xl font-bold mb-4 text-[var(--color-dark)]">Yoga in the Park Official</h3>
              <p className="text-lg mb-8 leading-relaxed text-[var(--color-muted)]">
                Take a moment to breathe. Listen, relax, and flow with our community's favorite sounds. 
                This playlist is designed to help you find your rhythm and stay present.
              </p>
              <div className="flex flex-wrap gap-6 pt-4 border-t border-[var(--color-pale)]">
                <div className="flex items-center gap-2 text-sm font-medium text-[var(--color-dark)]">
                  <FaClock className="text-[var(--color-tan)]" /> <span>2h 45m of Peace</span>
                </div>
                <div className="flex items-center gap-2 text-sm font-medium text-[var(--color-dark)]">
                  <FaHeadphones className="text-[var(--color-tan)]" /> <span>Curated for Flow</span>
                </div>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="transform transition-transform hover:scale-[1.01]">
                <SpotifyPlayer playlistId="665ZxCr1f2xJxN6tUeTx68" />
              </div>
            </div>
          </div>
        </div>

        {/* Explore More Spotify Playlists */}
        <div className="mb-16">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h2 className="text-3xl font-bold text-[var(--color-dark)]">Explore Discovery</h2>
              <p className="text-[var(--color-muted)] mt-2">Find the right frequency for your current energy.</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <SpotifyPlayer 
              playlistId="37i9dQZF1DX3Ogo9pFvBkY" 
              title="Deep Focus" 
              description="Keep calm and focus with ambient and post-rock music." 
            />
            <SpotifyPlayer 
              playlistId="37i9dQZF1DWZd79rJ6a7lp" 
              title="Sleep Meditation" 
              description="Gentle guidance and soothing sounds for a restful night." 
            />
            <SpotifyPlayer 
              playlistId="37i9dQZF1DX8Ueb990vS6F" 
              title="Chilled Yoga" 
              description="The perfect background for your daily yoga and relaxation." 
            />
          </div>
        </div>

        {/* Footer Note */}
        <div className="mt-12 text-center pb-8 border-t border-[var(--color-pale)] pt-12">
          <p className="text-sm text-[var(--color-muted)] max-w-lg mx-auto leading-relaxed">
            Music is a powerful tool for wellness. We recommend using headphones for the most 
            immersive experience and a stable internet connection for uninterrupted playback.
          </p>
        </div>

      </div>
    </div>
  );
}