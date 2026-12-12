'use client';

import Link from 'next/link';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Messages } from '@mindloom/shared';
import { pickVoice } from '../lib/tts';

export type TtsStatus = 'idle' | 'speaking' | 'paused';

export interface TtsStartOptions {
  nodeId: string;
  title: string;
  chunks: string[];
  lang: string;
  startIndex?: number;
  rate?: number;
  voiceURI?: string | null;
  onChunk?: (index: number) => void;
  onFinish?: () => void;
}

interface TtsContextValue {
  ready: boolean;
  supported: boolean;
  status: TtsStatus;
  nodeId: string | null;
  title: string;
  chunks: string[];
  index: number;
  rate: number;
  lang: string;
  voices: SpeechSynthesisVoice[];
  voiceURI: string | null;
  start: (options: TtsStartOptions) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  setRate: (rate: number) => void;
  setVoiceURI: (voiceURI: string | null) => void;
}

const RATE_STORAGE_KEY = 'mindloom_tts_rate';
const VOICE_STORAGE_KEY = 'mindloom_tts_voice';

const TtsContext = createContext<TtsContextValue | null>(null);

export function useTts(): TtsContextValue {
  const context = useContext(TtsContext);
  if (!context) {
    throw new Error('useTts must be used inside TtsProvider');
  }

  return context;
}

export function TtsProvider({ messages, children }: { messages: Messages; children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [supported, setSupported] = useState(false);
  const [status, setStatus] = useState<TtsStatus>('idle');
  const [nodeId, setNodeId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [chunks, setChunks] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [rate, setRateState] = useState(1);
  const [lang, setLang] = useState('tr-TR');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceURI, setVoiceURIState] = useState<string | null>(null);
  const optionsRef = useRef<TtsStartOptions | null>(null);
  const generationRef = useRef(0);

  useEffect(() => {
    setSupported(typeof window !== 'undefined' && 'speechSynthesis' in window);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!supported) {
      return;
    }

    const storedRate = Number(window.localStorage.getItem(RATE_STORAGE_KEY));
    if (Number.isFinite(storedRate) && storedRate >= 0.5 && storedRate <= 2) {
      setRateState(storedRate);
    }

    const storedVoice = window.localStorage.getItem(VOICE_STORAGE_KEY);
    if (storedVoice) {
      setVoiceURIState(storedVoice);
    }

    const loadVoices = () => setVoices(window.speechSynthesis.getVoices());
    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);

    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [supported]);

  const speakAt = useCallback(
    (position: number, generation: number) => {
      const options = optionsRef.current;
      if (!options) {
        return;
      }

      if (position >= options.chunks.length) {
        setStatus('idle');
        setIndex(0);
        options.onFinish?.();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(options.chunks[position]);
      const preferredVoice =
        voices.find((voice) => voice.voiceURI === (options.voiceURI ?? voiceURI)) ??
        pickVoice(voices, options.lang);
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }
      utterance.lang = options.lang;
      utterance.rate = options.rate ?? rate;

      utterance.onend = () => {
        if (generation !== generationRef.current) {
          return;
        }

        const next = position + 1;
        setIndex(next);
        options.onChunk?.(next);
        speakAt(next, generation);
      };

      utterance.onerror = () => {
        if (generation === generationRef.current) {
          setStatus('idle');
        }
      };

      setIndex(position);
      setStatus('speaking');
      window.speechSynthesis.speak(utterance);
    },
    [rate, voiceURI, voices],
  );

  const start = useCallback(
    (options: TtsStartOptions) => {
      if (!supported) {
        return;
      }

      window.speechSynthesis.cancel();
      const generation = generationRef.current + 1;
      generationRef.current = generation;
      optionsRef.current = options;

      setNodeId(options.nodeId);
      setTitle(options.title);
      setChunks(options.chunks);
      setLang(options.lang);
      setVoiceURIState((current) => options.voiceURI ?? current);
      setStatus('speaking');
      speakAt(options.startIndex ?? 0, generation);
    },
    [speakAt, supported],
  );

  const pause = useCallback(() => {
    if (!supported) {
      return;
    }

    window.speechSynthesis.pause();
    setStatus('paused');
  }, [supported]);

  const resume = useCallback(() => {
    if (!supported) {
      return;
    }

    window.speechSynthesis.resume();
    setStatus('speaking');
  }, [supported]);

  const stop = useCallback(() => {
    if (supported) {
      window.speechSynthesis.cancel();
    }

    generationRef.current += 1;
    setStatus('idle');
    setIndex(0);
  }, [supported]);

  const setRate = useCallback((value: number) => {
    setRateState(value);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(RATE_STORAGE_KEY, String(value));
    }
  }, []);

  const setVoiceURI = useCallback((value: string | null) => {
    setVoiceURIState(value);
    if (typeof window !== 'undefined') {
      if (value) {
        window.localStorage.setItem(VOICE_STORAGE_KEY, value);
      } else {
        window.localStorage.removeItem(VOICE_STORAGE_KEY);
      }
    }
  }, []);

  const value = useMemo<TtsContextValue>(
    () => ({
      ready,
      supported,
      status,
      nodeId,
      title,
      chunks,
      index,
      rate,
      lang,
      voices,
      voiceURI,
      start,
      pause,
      resume,
      stop,
      setRate,
      setVoiceURI,
    }),
    [
      ready,
      supported,
      status,
      nodeId,
      title,
      chunks,
      index,
      rate,
      lang,
      voices,
      voiceURI,
      start,
      pause,
      resume,
      stop,
      setRate,
      setVoiceURI,
    ],
  );

  return (
    <TtsContext.Provider value={value}>
      {children}
      {status !== 'idle' && nodeId ? (
        <div className="tts-mini" role="status">
          <div className="tts-mini-text">
            <strong>{messages.readerTtsPlayerTitle}</strong>
            <span>{title}</span>
            <span className="status">
              {messages.readerProgress}: {index + 1}/{chunks.length}
            </span>
          </div>
          <div className="tts-mini-actions">
            {status === 'speaking' ? (
              <button type="button" className="button-secondary" onClick={pause}>
                {messages.readerPause}
              </button>
            ) : (
              <button type="button" className="button-secondary" onClick={resume}>
                {messages.readerResume}
              </button>
            )}
            <button type="button" className="button-secondary" onClick={stop}>
              {messages.readerStop}
            </button>
            <Link className="media-download" href={`/reader/${nodeId}`}>
              {messages.readerOpenArticle}
            </Link>
          </div>
        </div>
      ) : null}
    </TtsContext.Provider>
  );
}
