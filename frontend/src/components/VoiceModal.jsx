import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Check, X, AlertCircle, Volume2, Sparkles } from 'lucide-react';

export default function VoiceModal({ isOpen, onClose, onSubmitText, speechLang = 'en-US' }) {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [errorMessage, setErrorMessage] = useState(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  const recognitionRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setTranscript('');
      setInterimText('');
      setErrorMessage(null);
      setRecordingSeconds(0);
      startSpeechRecognition();
    } else {
      stopSpeechRecognition();
    }

    return () => {
      stopSpeechRecognition();
    };
  }, [isOpen]);

  const startSpeechRecognition = () => {
    // Check Web Speech API support
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setErrorMessage(
        "Speech recognition is not supported in this browser. Please use Google Chrome, Edge, or enter text manually."
      );
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = speechLang || 'en-US';

      recognition.onstart = () => {
        setIsRecording(true);
        setErrorMessage(null);
        // Start duration counter
        timerRef.current = setInterval(() => {
          setRecordingSeconds((prev) => prev + 1);
        }, 1000);
      };

      recognition.onresult = (event) => {
        let currentInterim = '';
        let currentFinal = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            currentFinal += event.results[i][0].transcript + ' ';
          } else {
            currentInterim += event.results[i][0].transcript;
          }
        }

        if (currentFinal) {
          setTranscript((prev) => (prev ? prev + ' ' + currentFinal.trim() : currentFinal.trim()));
        }
        setInterimText(currentInterim);
      };

      recognition.onerror = (event) => {
        console.error("Speech recognition error:", event.error);
        if (event.error === 'not-allowed') {
          setErrorMessage("Microphone permission was denied. Please allow microphone access in your browser settings to use voice input.");
        } else if (event.error === 'no-speech') {
          // Normal timeout if user was silent
        } else {
          setErrorMessage(`Speech recognition error: ${event.error}. Please try again.`);
        }
        stopRecordingTimer();
      };

      recognition.onend = () => {
        setIsRecording(false);
        stopRecordingTimer();
      };

      recognition.start();
      recognitionRef.current = recognition;
    } catch (err) {
      setErrorMessage(`Failed to initialize microphone: ${err.message}`);
      setIsRecording(false);
    }
  };

  const stopRecordingTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const stopSpeechRecognition = () => {
    stopRecordingTimer();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // already stopped
      }
      recognitionRef.current = null;
    }
    setIsRecording(false);
  };

  const handleToggleRecord = () => {
    if (isRecording) {
      stopSpeechRecognition();
    } else {
      startSpeechRecognition();
    }
  };

  const handleConfirm = () => {
    const fullText = (transcript + (interimText ? ' ' + interimText : '')).trim();
    if (fullText) {
      onSubmitText(fullText);
      onClose();
    }
  };

  if (!isOpen) return null;

  const currentDisplay = (transcript + (interimText ? ' ' + interimText : '')).trim();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/60">
          <div className="flex items-center gap-2.5">
            <div className={`p-2 rounded-xl ${isRecording ? 'bg-rose-500/20 text-rose-400' : 'bg-indigo-500/20 text-indigo-400'}`}>
              <Mic className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-100 flex items-center gap-2">
                Voice Query Assistant
                <Sparkles className="w-4 h-4 text-indigo-400" />
              </h3>
              <p className="text-xs text-slate-400">
                {isRecording ? 'Listening to your question...' : 'Speech paused. Review before sending.'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Area */}
        <div className="p-6 flex flex-col items-center">
          {/* Animated Mic Visualizer */}
          <div className="relative my-4 flex items-center justify-center">
            {isRecording && (
              <div className="absolute w-28 h-28 rounded-full bg-rose-500/20 mic-recording-pulse" />
            )}
            <button
              onClick={handleToggleRecord}
              className={`relative z-10 w-20 h-20 rounded-full flex items-center justify-center transition-all shadow-lg ${
                isRecording
                  ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-500/30 ring-4 ring-rose-500/30'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-500/30'
              }`}
            >
              {isRecording ? <Mic className="w-8 h-8 animate-pulse" /> : <MicOff className="w-8 h-8" />}
            </button>
          </div>

          {/* Recording Timer & Status */}
          <div className="text-center mb-4">
            {isRecording ? (
              <div className="flex items-center gap-2 text-xs font-medium text-rose-400">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                Recording ({recordingSeconds}s) - Speak clearly...
              </div>
            ) : (
              <div className="text-xs text-slate-400">
                Click microphone to resume recording
              </div>
            )}
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="w-full mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="flex-1">{errorMessage}</div>
            </div>
          )}

          {/* Recognized Text Display & Editable Box */}
          <div className="w-full space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400 font-medium">
              <span>Recognized Speech (Review or Edit):</span>
              {currentDisplay && <span className="text-[11px] text-indigo-400 font-normal">Editable</span>}
            </div>
            <textarea
              value={currentDisplay}
              onChange={(e) => {
                setTranscript(e.target.value);
                setInterimText('');
              }}
              placeholder={isRecording ? "Listening... Speak your question about the documents..." : "No speech detected yet. Click the mic to speak."}
              rows={4}
              className="w-full p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 resize-none font-sans"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/60 flex items-center justify-between gap-3">
          <button
            onClick={() => {
              setTranscript('');
              setInterimText('');
            }}
            disabled={!currentDisplay}
            className="px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-800 disabled:opacity-40 transition-colors"
          >
            Clear Transcript
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              disabled={!currentDisplay.trim()}
              className="px-5 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white shadow-md shadow-indigo-600/20 flex items-center gap-1.5 transition-all"
            >
              <Check className="w-4 h-4" />
              Submit Question
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
