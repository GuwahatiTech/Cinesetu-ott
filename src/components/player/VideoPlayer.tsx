import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Globe,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Subtitles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Movie } from '../../types';
import { formatTimecode } from '../../utils/format';
import { MovieArtwork } from '../common/MovieArtwork';

interface VideoPlayerProps {
  movie: Movie;
  resumeSeconds?: number;
  onProgress?: (currentSeconds: number, durationSeconds: number) => void;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export function VideoPlayer({ movie, resumeSeconds = 0, onProgress }: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [currentTime, setCurrentTime] = useState(resumeSeconds);
  const [duration, setDuration] = useState(movie.duration * 60);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [selectedSubtitle, setSelectedSubtitle] = useState(movie.subtitles[0] ?? 'Off');
  const [selectedAudio, setSelectedAudio] = useState(movie.audioTracks[0] ?? movie.languageLabel);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showResumeBanner, setShowResumeBanner] = useState(resumeSeconds > 30);

  const hasLicensedSource = Boolean(movie.videoUrl);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!hasLicensedSource || !vid) return;
    if (vid.paused) {
      void vid.play();
      setIsPlaying(true);
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const vid = videoRef.current;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (vid) vid.muted = nextMuted;
  };

  const handleVolumeChange = (nextVol: number) => {
    setVolume(nextVol);
    setIsMuted(nextVol === 0);
    if (videoRef.current) {
      videoRef.current.volume = nextVol;
      videoRef.current.muted = nextVol === 0;
    }
  };

  const handleSeek = (nextTime: number) => {
    setCurrentTime(nextTime);
    if (videoRef.current && hasLicensedSource) {
      videoRef.current.currentTime = nextTime;
    }
  };

  const handleSpeedChange = (speed: number) => {
    setPlaybackRate(speed);
    if (videoRef.current) videoRef.current.playbackRate = speed;
  };

  const handleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      void containerRef.current.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  };

  const handleResume = () => {
    setShowResumeBanner(false);
    handleSeek(resumeSeconds);
    if (hasLicensedSource && videoRef.current) {
      void videoRef.current.play();
      setIsPlaying(true);
    }
  };

  const displayTitle = movie.title.replace(/\s*\(DEMO\)\s*/i, '');
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden rounded-xl border border-[#262626] bg-[#0a0a0a] shadow-2xl"
    >
      {/* Video Viewport */}
      <div className="relative aspect-video w-full bg-black">
        {hasLicensedSource ? (
          <video
            ref={videoRef}
            src={movie.videoUrl ?? undefined}
            className="h-full w-full bg-black"
            playsInline
            onLoadedMetadata={(e) => {
              const target = e.currentTarget;
              if (Number.isFinite(target.duration) && target.duration > 0) {
                setDuration(target.duration);
              }
            }}
            onTimeUpdate={(e) => {
              const target = e.currentTarget;
              setCurrentTime(target.currentTime);
              onProgress?.(target.currentTime, target.duration || duration);
            }}
            onEnded={() => setIsPlaying(false)}
          />
        ) : (
          <>
            <MovieArtwork movie={movie} variant="backdrop" className="h-full w-full opacity-35" />
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 px-6 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#dc2626]/50 bg-[#171717] text-[#dc2626]">
                <AlertCircle className="h-7 w-7" aria-hidden="true" />
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
                Playback Unavailable
              </h2>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#cfcfcf]">
                No licensed video stream is attached to <span className="text-white font-medium">{displayTitle}</span>.
                CineSetu Stage 1 uses fictional demo metadata only and never simulates fake playback or embeds unauthorized media.
              </p>
              <p className="mt-3 text-xs text-[#a3a3a3]">
                HTML5 player controls below remain active to preview subtitle, audio, and speed preferences ahead of Stage 2 streaming integration.
              </p>
            </div>
          </>
        )}

        {/* Resume Watching Prompt */}
        {showResumeBanner && (
          <div className="absolute top-4 left-4 right-4 sm:right-auto z-20 flex flex-wrap items-center gap-3 rounded-lg border border-[#323232] bg-[#141414]/95 px-4 py-2.5 text-xs text-white backdrop-blur-md">
            <RotateCcw className="h-4 w-4 text-[#dc2626] shrink-0" aria-hidden="true" />
            <span>
              Resume from <span className="font-mono tabular-nums">{formatTimecode(resumeSeconds)}</span>?
            </span>
            <button
              type="button"
              onClick={handleResume}
              className="rounded bg-[#dc2626] px-2.5 py-1 font-medium text-white hover:bg-[#b91c1c] cursor-pointer"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={() => {
                setShowResumeBanner(false);
                handleSeek(0);
              }}
              className="rounded border border-[#3a3a3a] px-2.5 py-1 text-[#d4d4d4] hover:text-white cursor-pointer"
            >
              Start Over
            </button>
          </div>
        )}
      </div>

      {/* Custom HTML5 Control Bar */}
      <div className="space-y-3 border-t border-[#242424] bg-[#111111] px-4 py-3 sm:px-5">
        {/* Seek Bar */}
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs tabular-nums text-[#cfcfcf] w-14">
            {formatTimecode(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={Math.max(1, duration)}
            value={currentTime}
            onChange={(e) => handleSeek(Number(e.target.value))}
            aria-label="Seek timeline"
            disabled={!hasLicensedSource}
            className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-[#2e2e2e] accent-[#dc2626] disabled:cursor-not-allowed disabled:opacity-60"
            style={{
              background: `linear-gradient(to right, #dc2626 ${progressPct}%, #2e2e2e ${progressPct}%)`,
            }}
          />
          <span className="font-mono text-xs tabular-nums text-[#a3a3a3] w-14 text-right">
            {formatTimecode(duration)}
          </span>
        </div>

        {/* Buttons Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={togglePlay}
              disabled={!hasLicensedSource}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="flex h-9 w-9 items-center justify-center rounded-md bg-[#dc2626] text-white transition-colors hover:bg-[#b91c1c] disabled:bg-[#2a2a2a] disabled:text-[#737373] disabled:cursor-not-allowed cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute volume' : 'Mute volume'}
              className="flex h-9 w-9 items-center justify-center rounded-md border border-[#2c2c2c] bg-[#1a1a1a] text-[#e5e5e5] hover:border-[#404040] cursor-pointer"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              aria-label="Volume level"
              className="hidden sm:block h-1 w-20 cursor-pointer appearance-none rounded-full bg-[#333333] accent-[#dc2626]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Audio Track Selector */}
            <label className="inline-flex items-center gap-1.5 rounded-md border border-[#2c2c2c] bg-[#1a1a1a] px-2.5 h-9 text-xs text-[#e5e5e5]">
              <Globe className="h-3.5 w-3.5 text-[#a3a3a3]" aria-hidden="true" />
              <span className="sr-only">Audio track</span>
              <select
                value={selectedAudio}
                onChange={(e) => setSelectedAudio(e.target.value)}
                aria-label="Audio selection"
                className="bg-transparent text-xs text-[#e5e5e5] focus:outline-none cursor-pointer"
              >
                {movie.audioTracks.map((track) => (
                  <option key={track} value={track} className="bg-[#171717]">
                    {track}
                  </option>
                ))}
              </select>
            </label>

            {/* Subtitles Selector */}
            <label className="inline-flex items-center gap-1.5 rounded-md border border-[#2c2c2c] bg-[#1a1a1a] px-2.5 h-9 text-xs text-[#e5e5e5]">
              <Subtitles className="h-3.5 w-3.5 text-[#a3a3a3]" aria-hidden="true" />
              <span className="sr-only">Subtitle selection</span>
              <select
                value={selectedSubtitle}
                onChange={(e) => setSelectedSubtitle(e.target.value)}
                aria-label="Subtitle selection"
                className="bg-transparent text-xs text-[#e5e5e5] focus:outline-none cursor-pointer"
              >
                <option value="Off" className="bg-[#171717]">
                  Subtitles: Off
                </option>
                {movie.subtitles.map((sub) => (
                  <option key={sub} value={sub} className="bg-[#171717]">
                    CC: {sub}
                  </option>
                ))}
              </select>
            </label>

            {/* Playback Speed */}
            <select
              value={playbackRate}
              onChange={(e) => handleSpeedChange(Number(e.target.value))}
              aria-label="Playback speed"
              className="h-9 rounded-md border border-[#2c2c2c] bg-[#1a1a1a] px-2.5 text-xs font-mono tabular-nums text-[#e5e5e5] focus:outline-none cursor-pointer"
            >
              {SPEED_OPTIONS.map((spd) => (
                <option key={spd} value={spd} className="bg-[#171717]">
                  {spd}x
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="flex h-9 w-9 items-center justify-center rounded-md border border-[#2c2c2c] bg-[#1a1a1a] text-[#e5e5e5] hover:border-[#404040] cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
