import React, { useState, useRef } from 'react';
import { CommanderAction } from '../../types';

interface CommanderPanelProps {
  tacticalHint: string;
  activeDirectiveLabel: string | null;
  onIssueCommand: (action: CommanderAction, spokenText?: string) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function parseInstructionText(raw: string): { action: CommanderAction; feedback: string } | null {
  const text = raw.trim().toLowerCase();
  if (!text) return null;

  if (text.includes('left') || text.includes('back') || text.includes('बायाँ') || text.includes('baya')) {
    return { action: 'MOVE_LEFT', feedback: 'Moving left' };
  }
  if (text.includes('right') || text.includes('forward') || text.includes('ahead') || text.includes('दायाँ') || text.includes('daya')) {
    return { action: 'MOVE_RIGHT', feedback: 'Advancing right' };
  }
  if (text.includes('jump') || text.includes('leap') || text.includes('stomp') || text.includes('उफ्र') || text.includes('up')) {
    return { action: 'JUMP', feedback: 'Jumping' };
  }
  if (text.includes('power') || text.includes('boost') || text.includes('shield') || text.includes('item')) {
    return { action: 'SEEK_POWERUP', feedback: 'Seeking nearest power-up' };
  }
  if (text.includes('stop') || text.includes('halt') || text.includes('hold') || text.includes('रोक')) {
    return { action: 'STOP', feedback: 'Holding position' };
  }
  if (text.includes('pause') || text.includes('wait')) {
    return { action: 'PAUSE', feedback: 'Game paused' };
  }
  if (text.includes('resume') || text.includes('continue') || text.includes('play')) {
    return { action: 'RESUME', feedback: 'Resuming mission' };
  }
  if (text.includes('restart') || text.includes('retry')) {
    return { action: 'RESTART', feedback: 'Restarting mission' };
  }
  return null;
}

export const CommanderPanel: React.FC<CommanderPanelProps> = ({
  tacticalHint,
  activeDirectiveLabel,
  onIssueCommand,
}) => {
  const [commandInput, setCommandInput] = useState('');
  const [listening, setListening] = useState(false);
  const [commandStatus, setCommandStatus] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
    );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInstructionText(commandInput);
    if (parsed) {
      onIssueCommand(parsed.action, parsed.feedback);
      setCommandStatus(`Executed: ${parsed.feedback}`);
      setCommandInput('');
    } else if (commandInput.trim()) {
      setCommandStatus('Try: "go right", "go left", "jump", "powerup", "stop", "pause"');
    }
  };

  const toggleVoiceCommand = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const SpeechCtor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;

    if (!SpeechCtor) {
      setCommandStatus('Voice mic unavailable in this browser — use text or buttons.');
      return;
    }

    try {
      const rec = new SpeechCtor();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event: SpeechRecognitionEventLike) => {
        const transcript = event.results?.[0]?.[0]?.transcript ?? '';
        const parsed = parseInstructionText(transcript);
        if (parsed) {
          onIssueCommand(parsed.action, parsed.feedback);
          setCommandStatus(`Voice "${transcript}" -> ${parsed.feedback}`);
        } else {
          setCommandStatus(`Heard "${transcript}" — try "jump", "go right", "stop"`);
        }
      };
      rec.onerror = () => {
        setListening(false);
        setCommandStatus('Could not hear voice command — try text or quick buttons.');
      };
      rec.onend = () => {
        setListening(false);
      };
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      setCommandStatus('Voice mic unavailable — use text or quick buttons.');
    }
  };

  return (
    <div className="w-full max-w-[800px] bg-slate-900/90 border border-slate-700/90 rounded-2xl p-3 sm:p-4 shadow-xl backdrop-blur-md space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0">
          <span className="shrink-0 mt-0.5 px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-[9px] text-cyan-300 font-bold">
            TACTICAL GUIDE
          </span>
          <p className="text-[10px] sm:text-xs text-slate-200 font-sans leading-snug truncate">
            {tacticalHint}
          </p>
        </div>

        {activeDirectiveLabel && (
          <span className="shrink-0 px-2.5 py-1 rounded bg-emerald-500/20 border border-emerald-400/40 text-[9px] text-emerald-300 font-bold">
            CMD: {activeDirectiveLabel}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onIssueCommand('MOVE_LEFT', 'Moving left')}
          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[9px] text-slate-200 font-bold"
        >
          ◀ GO LEFT
        </button>
        <button
          type="button"
          onClick={() => onIssueCommand('MOVE_RIGHT', 'Advancing right')}
          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[9px] text-slate-200 font-bold"
        >
          GO RIGHT ▶
        </button>
        <button
          type="button"
          onClick={() => onIssueCommand('JUMP', 'Jumping')}
          className="px-2.5 py-1.5 rounded-lg bg-emerald-900/60 hover:bg-emerald-800/80 border border-emerald-500/50 text-[9px] text-emerald-300 font-bold"
        >
          ▲ JUMP
        </button>
        <button
          type="button"
          onClick={() => onIssueCommand('SEEK_POWERUP', 'Seeking nearest power-up')}
          className="px-2.5 py-1.5 rounded-lg bg-cyan-950/70 hover:bg-cyan-900/80 border border-cyan-500/50 text-[9px] text-cyan-300 font-bold"
        >
          ⚡ POWER-UP
        </button>
        <button
          type="button"
          onClick={() => onIssueCommand('STOP', 'Holding position')}
          className="px-2.5 py-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900/80 border border-rose-500/50 text-[9px] text-rose-300 font-bold"
        >
          ■ STOP
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={commandInput}
          onChange={(e) => setCommandInput(e.target.value)}
          placeholder='Give instruction: "go right", "jump", "powerup", "stop"...'
          className="flex-1 min-w-0 bg-slate-950/80 border border-slate-700 focus:border-cyan-400 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 font-sans outline-none"
        />
        <button
          type="submit"
          className="shrink-0 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-[10px] font-bold text-white"
        >
          SEND
        </button>
        {speechSupported && (
          <button
            type="button"
            onClick={toggleVoiceCommand}
            className={`shrink-0 px-3 py-1.5 rounded-lg text-[10px] font-bold border transition-colors ${
              listening
                ? 'bg-red-600 border-red-400 text-white animate-pulse'
                : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-cyan-300'
            }`}
          >
            {listening ? 'LISTENING...' : 'VOICE MIC'}
          </button>
        )}
      </form>

      {commandStatus && (
        <div className="text-[10px] text-cyan-300 font-sans">{commandStatus}</div>
      )}
    </div>
  );
};
