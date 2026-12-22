import { useState, useEffect, useRef, useCallback } from 'react';

export function useSpeechRecognition({ onResult, onError, onEnd } = {}) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState(null);
  const recognitionRef = useRef(null);
  const latestTranscriptRef = useRef('');
  const onEndRef = useRef(onEnd);

  useEffect(() => {
    onEndRef.current = onEnd;
  }, [onEnd]);

  // Check Web Speech API support
  const isSupported = typeof window !== 'undefined' && Boolean(
    window.SpeechRecognition || window.webkitSpeechRecognition
  );

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.warn("Speech recognition stop warning:", e);
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback((lang = 'en-US') => {
    setError(null);

    const SpeechRecognition = typeof window !== 'undefined'
      ? (window.SpeechRecognition || window.webkitSpeechRecognition)
      : null;

    if (!SpeechRecognition) {
      const errMsg = "Speech recognition is not supported in this browser. Please use Chrome, Edge, or enter text manually.";
      setError(errMsg);
      if (onError) onError(errMsg);
      return;
    }

    // Stop any existing instance
    if (recognitionRef.current) {
      stopListening();
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = lang;
      latestTranscriptRef.current = '';

      recognition.onstart = () => {
        setIsListening(true);
        setError(null);
      };

      recognition.onresult = (event) => {
        let currentTranscript = '';
        for (let i = 0; i < event.results.length; ++i) {
          currentTranscript += event.results[i][0].transcript + ' ';
        }
        const trimmed = currentTranscript.trim();
        latestTranscriptRef.current = trimmed;
        setTranscript(trimmed);
        if (onResult) {
          onResult(trimmed);
        }
      };

      recognition.onerror = (event) => {
        console.warn("Speech recognition error:", event.error);
        let msg = null;
        if (event.error === 'not-allowed') {
          msg = "Microphone access was denied. Please allow microphone permission in your browser address bar.";
        } else if (event.error === 'network') {
          msg = "Network speech error. Please check your connection.";
        } else if (event.error === 'no-speech') {
          // Silent timeout, non-fatal
          return;
        } else {
          msg = `Speech recognition error: ${event.error}`;
        }
        setError(msg);
        if (onError && msg) onError(msg);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
        onEndRef.current?.(latestTranscriptRef.current);
      };

      recognition.start();
      recognitionRef.current = recognition;
    } catch (err) {
      console.error("Failed to start speech recognition:", err);
      const errMsg = "Microphone initialization failed: " + err.message;
      setError(errMsg);
      if (onError) onError(errMsg);
      setIsListening(false);
    }
  }, [onResult, onError, stopListening]);

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  return {
    isListening,
    transcript,
    error,
    isSupported,
    startListening,
    stopListening,
    setTranscript,
    setError
  };
}
