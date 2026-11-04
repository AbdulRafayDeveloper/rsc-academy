"use client";
/**
 * Accessible custom video player (M6.2): play/pause, seek, captions toggle (WebVTT),
 * transcript panel, keyboard operable. Falls back to a simulated player if the file can't load.
 */
import * as React from "react";
import { Captions, FileText, Pause, Play, RotateCcw, ShieldCheck } from "lucide-react";
import { cn, formatDateTime, formatDuration } from "@/lib/utils";

interface Cue {
  start: number;
  end: number;
  text: string;
}

function parseVtt(src: string): Cue[] {
  const toSec = (t: string) => {
    const p = t.trim().split(":").map(Number);
    return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1];
  };
  return src
    .split(/\r?\n\r?\n/)
    .map((block) => {
      const lines = block.split(/\r?\n/).filter(Boolean);
      const i = lines.findIndex((l) => l.includes("-->"));
      if (i < 0) return null;
      const [a, b] = lines[i].split("-->");
      return { start: toSec(a), end: toSec(b.split(" ")[1] ?? b), text: lines.slice(i + 1).join(" ") };
    })
    .filter((c): c is Cue => !!c);
}

export function VideoPlayer({
  src,
  captionsUrl,
  transcript,
  title,
  expiresAt,
  startAt = 0,
  onProgress,
  onEnded,
}: {
  src: string;
  captionsUrl: string;
  transcript: string;
  title: string;
  expiresAt: string;
  startAt?: number;
  onProgress?: (sec: number) => void;
  onEnded?: () => void;
}) {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const [simulated, setSimulated] = React.useState(false);
  const [playing, setPlaying] = React.useState(false);
  const [time, setTime] = React.useState(startAt);
  const [duration, setDuration] = React.useState(60);
  const [captionsOn, setCaptionsOn] = React.useState(true);
  const [showTranscript, setShowTranscript] = React.useState(false);
  const [cues, setCues] = React.useState<Cue[]>([]);
  const lastReport = React.useRef(0);

  // Load cues (for simulated captions + interactive transcript)
  React.useEffect(() => {
    let alive = true;
    fetch(captionsUrl)
      .then((r) => (r.ok ? r.text() : ""))
      .then((t) => alive && setCues(parseVtt(t)))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [captionsUrl]);

  // Simulated playback clock
  React.useEffect(() => {
    if (!simulated || !playing) return;
    const t = setInterval(() => {
      setTime((x) => {
        const n = Math.min(duration, x + 0.25);
        if (n >= duration) {
          setPlaying(false);
          onEnded?.();
        }
        return n;
      });
    }, 250);
    return () => clearInterval(t);
  }, [simulated, playing, duration, onEnded]);

  // Report position every ~5s
  React.useEffect(() => {
    if (Math.abs(time - lastReport.current) >= 5) {
      lastReport.current = time;
      onProgress?.(time);
    }
  }, [time, onProgress]);

  // Captions on/off for the native track
  React.useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    for (const track of Array.from(v.textTracks)) track.mode = captionsOn ? "showing" : "hidden";
  }, [captionsOn, simulated]);

  const toggle = () => {
    if (simulated) {
      if (time >= duration) setTime(0);
      setPlaying((p) => !p);
      return;
    }
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) void v.play().catch(() => setSimulated(true));
    else v.pause();
  };

  const seek = (sec: number) => {
    const s = Math.max(0, Math.min(duration, sec));
    setTime(s);
    if (!simulated && videoRef.current) videoRef.current.currentTime = s;
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement) return;
    if (e.key === " " || e.key === "k") {
      e.preventDefault();
      toggle();
    } else if (e.key === "ArrowRight") seek(time + 5);
    else if (e.key === "ArrowLeft") seek(time - 5);
    else if (e.key === "c") setCaptionsOn((c) => !c);
  };

  const currentCue = cues.find((c) => time >= c.start && time < c.end);

  return (
    <div className="flex flex-col gap-4">
      <div
        className="relative overflow-hidden rounded-[2rem] bg-ink"
        role="region"
        aria-label={`Video: ${title}. Space to play or pause, arrow keys to skip, C for captions.`}
        tabIndex={0}
        onKeyDown={onKey}
      >
        {!simulated ? (
          <video
            ref={videoRef}
            className="aspect-video w-full bg-[#ecebff]"
            src={src}
            playsInline
            preload="metadata"
            crossOrigin="anonymous"
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              if (Number.isFinite(v.duration)) setDuration(v.duration);
              if (startAt > 0 && startAt < v.duration) v.currentTime = startAt;
            }}
            onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => {
              setPlaying(false);
              onEnded?.();
            }}
            onError={() => setSimulated(true)}
            onClick={toggle}
          >
            <track kind="captions" src={captionsUrl} srcLang="en" label="English" default />
          </video>
        ) : (
          <button onClick={toggle} className="relative grid aspect-video w-full place-items-center bg-gradient-to-br from-primary-soft to-sky-soft" aria-label={playing ? "Pause" : "Play"}>
            <span aria-hidden className="absolute left-[8%] top-[45%] size-14 rounded-xl bg-coral transition-transform" style={{ transform: `translateX(${(time % 10) * 40}%)` }} />
            <span className="font-display text-2xl font-bold text-ink">Demo lesson (simulated video)</span>
            {captionsOn && currentCue && (
              <span className="absolute inset-x-6 bottom-5 rounded-xl bg-ink/85 px-4 py-2 text-center text-lg text-white">{currentCue.text}</span>
            )}
          </button>
        )}
        {!playing && (
          <button
            onClick={toggle}
            aria-hidden
            tabIndex={-1}
            className="absolute left-1/2 top-1/2 grid size-24 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-primary shadow-[var(--shadow-float)] transition-transform hover:scale-105"
          >
            <Play className="ml-1 size-10 fill-current" />
          </button>
        )}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={toggle} className="grid size-14 place-items-center rounded-full bg-primary text-white" aria-label={playing ? "Pause" : "Play"}>
          {playing ? <Pause className="size-6 fill-current" aria-hidden /> : <Play className="ml-0.5 size-6 fill-current" aria-hidden />}
        </button>
        <button onClick={() => seek(time - 10)} className="grid size-14 place-items-center rounded-full bg-white text-ink shadow-[0_3px_0_0_#e3e2f1]" aria-label="Back 10 seconds">
          <RotateCcw className="size-6" aria-hidden />
        </button>
        <div className="flex min-w-[12rem] flex-1 items-center gap-3">
          <label htmlFor="video-seek" className="sr-only">
            Video position
          </label>
          <input
            id="video-seek"
            type="range"
            min={0}
            max={Math.max(1, Math.floor(duration))}
            step={1}
            value={Math.floor(time)}
            onChange={(e) => seek(Number(e.target.value))}
            aria-valuetext={`${formatDuration(time * 1000)} of ${formatDuration(duration * 1000)}`}
            className="h-3 w-full cursor-pointer accent-[var(--primary)]"
          />
          <span className="shrink-0 text-base font-semibold tabular text-slate">
            {formatDuration(time * 1000)} / {formatDuration(duration * 1000)}
          </span>
        </div>
        <button
          onClick={() => setCaptionsOn((c) => !c)}
          aria-pressed={captionsOn}
          className={cn("flex min-h-14 items-center gap-2 rounded-full px-5 text-lg font-bold", captionsOn ? "bg-ink text-white" : "bg-white text-ink shadow-[0_3px_0_0_#e3e2f1]")}
        >
          <Captions className="size-6" aria-hidden /> Captions {captionsOn ? "on" : "off"}
        </button>
        <button
          onClick={() => setShowTranscript((s) => !s)}
          aria-expanded={showTranscript}
          aria-controls="transcript"
          className={cn("flex min-h-14 items-center gap-2 rounded-full px-5 text-lg font-bold", showTranscript ? "bg-ink text-white" : "bg-white text-ink shadow-[0_3px_0_0_#e3e2f1]")}
        >
          <FileText className="size-6" aria-hidden /> Words
        </button>
      </div>

      {showTranscript && (
        <div id="transcript" className="border-l-4 border-sky bg-white/70 px-5 py-4">
          <h3 className="text-lg font-bold">What the teacher says</h3>
          {cues.length > 0 ? (
            <ol className="mt-2 flex flex-col gap-1">
              {cues.map((c, i) => (
                <li key={i}>
                  <button
                    onClick={() => seek(c.start)}
                    className={cn("rounded-lg px-2 py-1 text-left text-lg", currentCue === c ? "bg-sun-soft font-semibold" : "hover:bg-[#f0f3fb]")}
                  >
                    <span className="mr-2 text-sm text-slate tabular">{formatDuration(c.start * 1000)}</span>
                    {c.text}
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-2 text-lg leading-relaxed text-slate">{transcript}</p>
          )}
          {cues.length > 0 && <p className="mt-3 text-base leading-relaxed text-slate">{transcript}</p>}
        </div>
      )}

      <p className="flex flex-wrap items-center gap-2 text-sm text-slate">
        <ShieldCheck className="size-4 text-mint-text" aria-hidden />
        <span>
          Secure stream (demo): signed link, expires {formatDateTime(expiresAt)}.
        </span>
        <code className="max-w-full truncate rounded bg-white px-1.5 py-0.5 text-xs">{src}</code>
      </p>
    </div>
  );
}
