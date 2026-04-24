'use client';

import { FaSpotify, FaExternalLinkAlt } from 'react-icons/fa';

interface SpotifyPlayerProps {
  playlistId: string;
  title?: string;
  description?: string;
}

const SpotifyPlayer = ({ playlistId, title, description }: SpotifyPlayerProps) => {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-[var(--color-pale)] bg-white p-5 shadow-[0_16px_36px_rgba(102,55,27,0.08)] transition-all duration-300 hover:scale-[1.02] hover:shadow-lg">
      {/* Title & Description if provided */}
      {(title || description) && (
        <div className="mb-4">
          {title && <h3 className="text-lg font-bold text-[var(--color-dark)]">{title}</h3>}
          {description && <p className="text-xs text-[var(--color-muted)]">{description}</p>}
        </div>
      )}

      {/* Spotify Embed */}
      <div className="overflow-hidden rounded-xl bg-[var(--color-light-cream)] shadow-inner">
        <iframe
          src={`https://open.spotify.com/embed/playlist/${playlistId}?utm_source=generator&theme=0`}
          width="100%"
          height="380"
          frameBorder="0"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
          className="w-full"
          title={`Spotify Playlist ${playlistId}`}
        />
      </div>

      {/* Open in Spotify Button */}
      <div className="mt-4 flex justify-end">
        <a
          href={`https://open.spotify.com/playlist/${playlistId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-[var(--color-pale)] bg-[var(--color-light-cream)] px-4 py-2 text-xs font-semibold text-[var(--color-dark)] transition-all hover:bg-[var(--color-tan)] hover:text-white"
        >
          <FaSpotify className="text-base" />
          <span>Open in Spotify</span>
          <FaExternalLinkAlt className="ml-1 text-[10px] opacity-50" />
        </a>
      </div>
    </div>
  );
};

export default SpotifyPlayer;
