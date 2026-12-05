"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

type NavigatorWithConnection = Navigator & { connection?: { saveData?: boolean; effectiveType?: string } };

function shouldSkipVideo(): boolean {
  if (window.matchMedia("(prefers-reduced-motion: reduce), (max-width: 767px), (pointer: coarse)").matches) return true;
  const c = (navigator as NavigatorWithConnection).connection;
  return Boolean(c?.saveData) || c?.effectiveType === "2g" || c?.effectiveType === "slow-2g";
}

export function HeroVideo({ src }: { src: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (shouldSkipVideo()) return;
    let idle: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      const run = () => setEnabled(true);
      if ("requestIdleCallback" in window) idle = window.requestIdleCallback(run, { timeout: 2500 });
      else timer = setTimeout(run, 1200);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      if (idle !== undefined) window.cancelIdleCallback(idle);
      if (timer) clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !enabled) return;
    const onVisibility = () => {
      if (document.hidden) v.pause();
      else if (isPlaying) void v.play().catch(() => undefined);
    };
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) v.pause();
      else if (isPlaying) void v.play().catch(() => undefined);
    });
    io.observe(v);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled, isPlaying]);

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (!enabled) {
      setEnabled(true);
      return;
    }
    if (isPlaying) {
      v.pause();
      setIsPlaying(false);
    } else {
      void v.play().then(() => setIsPlaying(true)).catch(() => undefined);
    }
  };

  return (
    <>
      {enabled ? (
        <video
          ref={videoRef}
          src={src}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          tabIndex={-1}
          onPlaying={() => {
            setReady(true);
            setIsPlaying(true);
          }}
          className={cn("absolute inset-0 h-full w-full object-cover transition-opacity duration-1000", ready ? "opacity-100" : "opacity-0")}
        />
      ) : null}

      <div className="absolute bottom-5 left-5 z-30 flex items-center gap-2 opacity-80 transition-opacity duration-300 group-hover:opacity-100">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? "إيقاف الفيديو" : "تشغيل الفيديو"}
          title={isPlaying ? "إيقاف الفيديو" : "تشغيل الفيديو"}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-gold/35 bg-ink/75 text-gold backdrop-blur-md transition-colors duration-200 hover:border-azure hover:bg-navy hover:text-azure"
        >
          {isPlaying ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
        </button>
        {ready ? (
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? "تشغيل الصوت" : "كتم الصوت"}
            title={isMuted ? "تشغيل الصوت" : "كتم الصوت"}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-gold/35 bg-ink/75 text-gold backdrop-blur-md transition-colors duration-200 hover:border-azure hover:bg-navy hover:text-azure"
          >
            {isMuted ? <VolumeX className="h-4 w-4" aria-hidden="true" /> : <Volume2 className="h-4 w-4" aria-hidden="true" />}
          </button>
        ) : null}
      </div>
    </>
  );
}
