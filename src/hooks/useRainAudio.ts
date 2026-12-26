import { useCallback, useEffect, useRef, useState } from "react";

interface AudioGraph {
  ctx: AudioContext;
  node: AudioBufferSourceNode;
  gain: GainNode;
}

export function useRainAudio() {
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolumeState] = useState(0.5);

  const graphRef = useRef<AudioGraph | null>(null);
  const teardownTimerRef = useRef<number | null>(null);
  const playingRef = useRef(playing);
  const mutedRef = useRef(muted);
  const volumeRef = useRef(volume);

  playingRef.current = playing;
  mutedRef.current = muted;
  volumeRef.current = volume;

  const applyGain = useCallback((isPlaying: boolean, isMuted: boolean, level: number) => {
    const graph = graphRef.current;
    if (!graph) return;
    const target = isMuted || !isPlaying ? 0 : level;
    try {
      graph.gain.gain.setTargetAtTime(target, graph.ctx.currentTime, 0.05);
    } catch {
      // Ignore if context is already closing
    }
  }, []);

  const stopImmediate = useCallback(() => {
    if (teardownTimerRef.current !== null) {
      window.clearTimeout(teardownTimerRef.current);
      teardownTimerRef.current = null;
    }
    const graph = graphRef.current;
    graphRef.current = null;
    if (graph) {
      try {
        graph.node.stop();
        graph.node.disconnect();
      } catch {
        // Already stopped
      }
      void graph.ctx.close().catch(() => {
        // Ignore close errors
      });
    }
    setPlaying(false);
  }, []);

  const stop = useCallback(() => {
    if (!graphRef.current) {
      setPlaying(false);
      return;
    }
    const graph = graphRef.current;
    graphRef.current = null;
    setPlaying(false);
    try {
      graph.gain.gain.setTargetAtTime(0, graph.ctx.currentTime, 0.04);
    } catch {
      // Ignore
    }
    if (teardownTimerRef.current !== null) {
      window.clearTimeout(teardownTimerRef.current);
    }
    teardownTimerRef.current = window.setTimeout(() => {
      teardownTimerRef.current = null;
      try {
        graph.node.stop();
        graph.node.disconnect();
      } catch {
        // Already stopped
      }
      void graph.ctx.close().catch(() => {
        // Ignore close errors
      });
    }, 140);
  }, []);

  const start = useCallback(() => {
    // Cancel any pending teardown so rapid toggling never leaks or races
    if (teardownTimerRef.current !== null) {
      window.clearTimeout(teardownTimerRef.current);
      teardownTimerRef.current = null;
    }
    if (graphRef.current) {
      setPlaying(true);
      applyGain(true, mutedRef.current, volumeRef.current);
      return;
    }

    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Random-walk smoothed white noise produces soft rainfall texture
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.98 + white * 0.02;
      data[i] = last * 3.5;
    }

    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.loop = true;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 1000;

    const highpass = ctx.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.value = 400;

    const gain = ctx.createGain();
    gain.gain.value = 0;

    node.connect(lowpass);
    lowpass.connect(highpass);
    highpass.connect(gain);
    gain.connect(ctx.destination);
    node.start();

    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    graphRef.current = { ctx, node, gain };
    setPlaying(true);
    applyGain(true, mutedRef.current, volumeRef.current);
  }, [applyGain]);

  const toggle = useCallback(() => {
    if (playingRef.current) {
      stop();
    } else {
      start();
    }
  }, [start, stop]);

  const setVolume = useCallback(
    (nextVolume: number) => {
      const clamped = Math.max(0, Math.min(1, nextVolume));
      setVolumeState(clamped);
      const nextMuted = clamped === 0 ? true : false;
      setMuted(nextMuted);
      applyGain(playingRef.current, nextMuted, clamped);
    },
    [applyGain]
  );

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      applyGain(playingRef.current, next, volumeRef.current);
      return next;
    });
  }, [applyGain]);

  useEffect(() => {
    return () => {
      stopImmediate();
    };
  }, [stopImmediate]);

  const statusText = playing
    ? muted
      ? "Rain paused (muted)"
      : "Rain is falling..."
    : "Rain is off";

  return {
    playing,
    muted,
    volume,
    statusText,
    toggle,
    stop,
    setVolume,
    toggleMute,
  };
}
