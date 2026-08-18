/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { PhoneOff, Mic, MicOff, Volume2, Send, Sparkles } from 'lucide-react';
import { synths } from '../utils/audio';

interface SarahCallProps {
  onHangUp: (connected: boolean, durationSeconds: number) => void;
  useVoiceSynth: boolean;
  sarahTone: string;
  onSendCallMsg: (text: string) => Promise<string>;
  onDeclined?: (reason: string) => void;
}

interface CallLogMessage {
  id: string;
  sender: 'user' | 'sarah';
  text: string;
  timestamp: number;
}

export const SarahCall: React.FC<SarahCallProps> = ({
  onHangUp,
  useVoiceSynth,
  sarahTone,
  onSendCallMsg,
  onDeclined,
}) => {
  const [callState, setCallState] = useState<'dialing' | 'connected' | 'ended'>('dialing');
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(true);
  const [timerCount, setTimerCount] = useState(0);
  const [userText, setUserText] = useState('');
  const [subtitle, setSubtitle] = useState('Dialing Aafreen...');
  const [isWaitingReply, setIsWaitingReply] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [callLog, setCallLog] = useState<CallLogMessage[]>([]);
  
  // Real-time Mic Language and Amplitude level trackers
  const [micLanguage, setMicLanguage] = useState<'bn-BD' | 'en-US' | 'en-IN'>('bn-BD');
  const [userVolume, setUserVolume] = useState<number>(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const speechUttRef = useRef<SpeechSynthesisUtterance | null>(null);
  const recognitionRef = useRef<any>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll the live Call Logs Scrollbox
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollTop = chatEndRef.current.scrollHeight;
    }
  }, [callLog, isWaitingReply]);

  // Handle dial out, call reception, and connection timers
  useEffect(() => {
    synths.startRinging();
    setSubtitle("Simulating historical connection line... 📱📜");

    const rolledSuccess = Math.random() < 0.65; // High pick up rate for better call exploration!

    const connectionTimeout = setTimeout(() => {
      synths.stopRinging();

      if (rolledSuccess) {
        synths.playCallConnected();
        setCallState('connected');
        const initialGreeting = "heyya friend!... kemon acho? ami class notes gulo decktesilam. bolo yaar! 🥺💛";
        setSubtitle(initialGreeting);
        
        // Populate the isolated call log transcript window with greeting
        setCallLog([{
          id: 'callgreet-' + Date.now(),
          sender: 'sarah',
          text: initialGreeting,
          timestamp: Date.now()
        }]);

        // Speak out greeting if voice synth is checked
        if (useVoiceSynth) {
          speakText("heyya friend... kemon acho? ami class notes gulo decktesilam. bolo yaar!");
        }

        // Start timer
        timerRef.current = setInterval(() => {
          setTimerCount(prev => prev + 1);
        }, 1000);
      } else {
        // Declined / Missed route
        synths.playCallDisconnected();
        setSubtitle("Sarah is busy: Line missed/no answer... 🥺");
        
        const excuses = [
          "Oh sorry! Ami matro ammu er sathe mezban beef ranna kortesilam, hate moshla chilo, call dhorte parini! 🍖🥺 Text e kotha bolba?",
          "Uff sorry yaar, Chittagong coast e baje signal dactsa, phone bajtei kete gese! Acha brishtir shobdo shuntecho? Chat e kotha boli! 🌧️💛",
          "Arey sorry! Phone silent e rekhe study kortesilam, kothayo chilo table e! 🥺 Tomar text dekhei reply korlam, ki koro?",
          "Hey sorry yaar, phone table e rekhe kitchen e coffee banate gesilam, bajte bajte missed call hoye gese! ☕ Text koro, ki obostha dear?"
        ];
        const selectedExcuse = excuses[Math.floor(Math.random() * excuses.length)];
        
        setTimeout(() => {
          if (onDeclined) {
            onDeclined(selectedExcuse);
          }
          onHangUp(false, 0);
        }, 2200);
      }
    }, 4500); 

    return () => {
      clearTimeout(connectionTimeout);
      synths.stopRinging();
      if (timerRef.current) clearInterval(timerRef.current);
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (e) {}
      }
    };
  }, []);

  // Use refs to track latest values of dynamic states inside speech callbacks
  const isMutedRef = useRef(isMuted);
  const isWaitingReplyRef = useRef(isWaitingReply);
  const callStateRef = useRef(callState);
  const isListeningRef = useRef(isListening);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    isWaitingReplyRef.current = isWaitingReply;
  }, [isWaitingReply]);

  useEffect(() => {
    callStateRef.current = callState;
  }, [callState]);

  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  // Live Voice Input Level Meter effect using standard Audio Analysis
  useEffect(() => {
    let animationFrameId: number;
    if (callState === 'connected' && !isMuted) {
      navigator.mediaDevices.getUserMedia({ audio: true })
        .then(stream => {
          streamRef.current = stream;
          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          if (AudioContextClass) {
            const ctx = new AudioContextClass();
            audioContextRef.current = ctx;
            const source = ctx.createMediaStreamSource(stream);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 64;
            source.connect(analyser);
            analyserRef.current = analyser;
            
            const dataArray = new Uint8Array(analyser.frequencyBinCount);
            const checkVolume = () => {
              if (!analyserRef.current || isMutedRef.current) {
                setUserVolume(0);
                return;
              }
              analyserRef.current.getByteFrequencyData(dataArray);
              let sum = 0;
              for (let i = 0; i < dataArray.length; i++) {
                sum += dataArray[i];
              }
              const average = sum / dataArray.length;
              setUserVolume(average);
              animationFrameId = requestAnimationFrame(checkVolume);
            };
            animationFrameId = requestAnimationFrame(checkVolume);
          }
        })
        .catch(err => {
          console.warn("Could not start Web Audio volume analyser:", err);
        });
    } else {
      setUserVolume(0);
    }

    return () => {
      cancelAnimationFrame(animationFrameId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
      setUserVolume(0);
    };
  }, [callState, isMuted]);

  // Web Speech Recognition Initialization when Call connects or micLanguage changes
  useEffect(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch (e) {}
      recognitionRef.current = null;
    }

    if (callState === 'connected') {
      const SpeechRecognitionClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognitionClass) {
        const recognition = new SpeechRecognitionClass();
        recognition.continuous = true;
        recognition.interimResults = false;
        // Connecting chosen interactive bilinguality selector (supporting both Bangla and English)
        recognition.lang = micLanguage; 

        recognition.onstart = () => {
          setIsListening(true);
          isListeningRef.current = true;
        };

        recognition.onresult = (event: any) => {
          const lastIndex = event.results.length - 1;
          const resultText = event.results[lastIndex][0].transcript;
          if (resultText && resultText.trim()) {
            handleSpeechRecognized(resultText.trim());
          }
        };

        recognition.onerror = (event: any) => {
          console.warn("Speech recognition error:", event.error);
          setIsListening(false);
          isListeningRef.current = false;
          
          if (event.error === 'not-allowed') {
            setSubtitle("Microphone permission denied! Click microphone icon/prompt inside browser or open in a new tab. 🥺🎤");
          }
        };

        recognition.onend = () => {
          setIsListening(false);
          isListeningRef.current = false;
          // Auto restart only if call remains connected, not muted, and not actively generating reply
          if (callStateRef.current === 'connected' && !isMutedRef.current && !isWaitingReplyRef.current && recognitionRef.current) {
            try {
              recognition.start();
            } catch (e) {}
          }
        };

        recognitionRef.current = recognition;

        // Auto start speech recording if microphone isn't muted
        if (!isMutedRef.current) {
          try {
            recognition.start();
          } catch (e) {}
        }
      } else {
        console.warn("SpeechRecognition target is not supported in this browser environment.");
      }
    }

    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (e) {}
        recognitionRef.current = null;
      }
    };
  }, [callState, micLanguage]);

  // Integrated Voice Recognition Response Handler
  const handleSpeechRecognized = async (text: string) => {
    if (isWaitingReplyRef.current) return;
    
    // Play a click whoosh send sound
    synths.playSend();

    // Log user speech locally in isolated calling transcriptor
    setCallLog(prev => [...prev, {
      id: 'callusr-' + Date.now(),
      sender: 'user',
      text: text,
      timestamp: Date.now()
    }]);

    setIsWaitingReply(true);
    isWaitingReplyRef.current = true;
    setSubtitle(`You: "${text}"...`);

    try {
      // Execute the chat logic inside App.tsx (returns model's text)
      const reply = await onSendCallMsg(text);
      setSubtitle(reply);
      
      // Log Sarah's response in isolated calling transcriptor
      setCallLog(prev => [...prev, {
        id: 'callsarah-' + Date.now(),
        sender: 'sarah',
        text: reply,
        timestamp: Date.now()
      }]);

      if (useVoiceSynth) {
        speakText(reply);
      }
    } catch (err) {
      setSubtitle("Ami ektu load shedding e porechi yaar... please repeat? 🥺🔌");
    } finally {
      setIsWaitingReply(false);
      isWaitingReplyRef.current = false;
    }
  };

  // Text-To-Speech Synthesizer with automatic echo-loop gate protection
  const speakText = (text: string) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel(); // Clears any active voice synthesize queue
    
    // Stop mic recognition so the companion doesn't hear and interpret her own spoken script!
    if (recognitionRef.current && isListeningRef.current) {
      try { recognitionRef.current.abort(); } catch (e) {}
      setIsListening(false);
      isListeningRef.current = false;
    }

    const cleanText = text
      .replace(/[\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD00-\uDFFF]/g, '') 
      .replace(/yaar/gi, 'yaar')
      .replace(/bhaiya/gi, 'bhaiya');
       
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.volume = isSpeaker ? 1 : 0.2;
    utterance.rate = 0.95; 
    utterance.pitch = 1.35; 
    
    const voices = window.speechSynthesis.getVoices();
    const targetVoice = voices.find(v => v.lang.includes('en-IN') || v.lang.includes('en-GB') || v.lang.includes('bn-'));
    if (targetVoice) {
      utterance.voice = targetVoice;
    }

    utterance.onstart = () => {
      // Ensure mic stays disabled during oral readout
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (e) {}
        setIsListening(false);
        isListeningRef.current = false;
      }
    };

    utterance.onend = () => {
      // Safely turn the mic back on once speaking completes to listen for your reply!
      if (callStateRef.current === 'connected' && !isMutedRef.current && !isWaitingReplyRef.current && recognitionRef.current) {
        try {
          recognitionRef.current.start();
          setIsListening(true);
          isListeningRef.current = true;
        } catch (e) {}
      }
    };

    utterance.onerror = () => {
      // Fallback rescue to turn mic back on
      if (callStateRef.current === 'connected' && !isMutedRef.current && !isWaitingReplyRef.current && recognitionRef.current) {
        try {
          recognitionRef.current.start();
          setIsListening(true);
          isListeningRef.current = true;
        } catch (e) {}
      }
    };
    
    speechUttRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const handleMuteToggle = () => {
    synths.playClick();
    const nextMuteState = !isMuted;
    setIsMuted(nextMuteState);
    isMutedRef.current = nextMuteState;

    // Turn mic off/on physically inside browser Speech Recognition
    if (recognitionRef.current) {
      if (nextMuteState) {
        try {
          recognitionRef.current.abort();
        } catch (e) {}
        setIsListening(false);
        isListeningRef.current = false;
      } else {
        if (!isWaitingReplyRef.current) {
          try {
            recognitionRef.current.start();
            setIsListening(true);
            isListeningRef.current = true;
          } catch (e) {}
        }
      }
    }
  };

  const handleSpeakerToggle = () => {
    synths.playClick();
    setIsSpeaker(!isSpeaker);
  };

  const handleHangUpAction = () => {
    synths.playCallDisconnected();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setSubtitle("Call ended.");
    const wasConnected = callState === 'connected';
    const finalSeconds = timerCount;
    setCallState('ended');
    setTimeout(() => {
      onHangUp(wasConnected, finalSeconds);
    }, 600);
  };

  // Keyboard/Form Typing Submitter Backplane (Supports standard fallback input)
  const handleVoiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userText.trim() || isWaitingReply) return;

    if (isMuted) {
      setSubtitle("You are currently muted! Unmute to talk to Sarah. 🥺");
      return;
    }

    synths.playSend();
    const messageToSend = userText.trim();
    setUserText('');
    setSubtitle(`You: "${messageToSend}"...`);
    setIsWaitingReply(true);

    // Save and display inside the local call transcriptor logs
    setCallLog(prev => [...prev, {
      id: 'callusr-' + Date.now(),
      sender: 'user',
      text: messageToSend,
      timestamp: Date.now()
    }]);

    try {
      const reply = await onSendCallMsg(messageToSend);
      setSubtitle(reply);
      
      setCallLog(prev => [...prev, {
        id: 'callsarah-' + Date.now(),
        sender: 'sarah',
        text: reply,
        timestamp: Date.now()
      }]);

      if (useVoiceSynth) {
        speakText(reply);
      }
    } catch (err) {
      setSubtitle("Ami ektu load shedding e porechi yaar... please repeat? 🥺🔌");
    } finally {
      setIsWaitingReply(false);
    }
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 bg-[#111b21] text-white z-50 flex flex-col justify-between p-4 sm:p-6 overflow-hidden">
      
      {/* Background Ambience and Pulsing waves at the top */}
      <div className="absolute inset-x-0 top-1/4 flex justify-center pointer-events-none select-none">
        <div className="relative w-48 h-48 sm:w-64 sm:h-64 opacity-50">
          <div className="absolute inset-0 bg-[#00a884]/10 rounded-full animate-ping scale-150 duration-3000" />
          <div className="absolute inset-6 bg-[#00a884]/5 rounded-full animate-pulse scale-110" />
          <div className="absolute inset-12 bg-[#00a884]/15 rounded-full animate-pulse" />
        </div>
      </div>

      {/* Header Info Banner */}
      <div className="z-10 text-center mt-2 sm:mt-4 space-y-1 select-none">
        <div className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#202c33] rounded-full text-[10px] sm:text-xs font-semibold backdrop-blur-md text-[#00a884]">
          <Sparkles className="w-3.5 h-3.5" /> Direct Call Service
        </div>
        <div className="flex items-center justify-center gap-1.5 mt-1">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#e9edef]">Aafreen (Voice Call)</h2>
        </div>
        <p className="text-xs sm:text-sm font-mono text-[#8696a0]">
          {callState === 'dialing' ? 'Dialing Line...' : formatTimer(timerCount)}
        </p>
      </div>

      {/* Dynamic Sound Wave & Isolated Logs Card */}
      <div className="z-10 flex-1 flex flex-col justify-center items-center mt-4 sm:mt-6 max-w-lg mx-auto w-full px-2 overflow-hidden">
        
        {/* Real-time sound level visualizer */}
        {callState === 'connected' && (
          <div className="flex items-end justify-center gap-1 h-8 sm:h-12 w-full max-w-xs px-2 pointer-events-none mb-2">
            {[1,2,3,4,5,6,7,8,9,10,9,8,7,6,5,4,3,2,1].map((val, idx) => {
              // Scale heights using real-time vocal data sum
              const amplitudeScale = !isMuted ? (userVolume / 45) : 0;
              const jitter = Math.sin(timerCount + idx) * (amplitudeScale > 0.05 ? 18 : 3);
              const calculatedHeight = isWaitingReply ? 4 : Math.max(4, Math.min(45, (amplitudeScale * 45) + jitter + 12));
              
              return (
                <div 
                  key={idx} 
                  className="bg-[#00a884] w-1 rounded-full transition-all duration-75"
                  style={{ 
                    height: `${calculatedHeight}px`
                  }}
                />
              );
            })}
          </div>
        )}

        {/* BEAUTIFUL ISOLATED LIVE CALL DIALOGUE LOG CARD */}
        {callState === 'connected' && (
          <div className="flex-1 w-full max-h-[220px] sm:max-h-[300px] bg-white/5 border border-white/10 rounded-2xl p-3 flex flex-col justify-between overflow-hidden backdrop-blur-md shadow-xl my-2">
            <div className="flex items-center justify-between border-b border-white/5 pb-1.5 mb-1.5 select-none">
              <span className="text-[9px] sm:text-[10px] font-bold text-[#00a884] uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Call Dialogue Transcript
              </span>
              <span className="text-[8px] text-gray-400 font-mono">Isolated Call History</span>
            </div>

            {/* Scrollable Transcript logs */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 scrollbar-thin scrollbar-thumb-white/10" ref={chatEndRef}>
              {callLog.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-gray-400 font-sans italic">
                  Calling connection initialized...
                </div>
              ) : (
                callLog.map((m) => (
                  <div 
                    key={m.id} 
                    className={`flex flex-col max-w-[85%] rounded-xl px-2.5 py-1.5 text-xs font-sans animate-fade-in ${
                      m.sender === 'user' 
                        ? 'bg-[#005c4b] text-white ml-auto' 
                        : 'bg-[#202c33] text-gray-200 mr-auto border border-[#2a3942]'
                    }`}
                  >
                    <p className="text-[7.5px] font-bold opacity-60 uppercase mb-0.5 tracking-wider font-mono">
                      {m.sender === 'user' ? 'Ahmed (You)' : 'Aafreen (Companion)'}
                    </p>
                    <p className="leading-relaxed whitespace-pre-line text-[12.5px] font-medium">{m.text}</p>
                  </div>
                ))
              )}
              {isWaitingReply && (
                <div className="flex gap-1 items-center bg-[#202c33] border border-[#2a3942] rounded-xl px-2.5 py-1.5 text-xs mr-auto text-gray-400 font-sans">
                  <span className="italic text-[11px]">Aafreen is speaking</span>
                  <span className="w-1 h-1 rounded-full bg-[#00a884] animate-bounce delay-100" />
                  <span className="w-1 h-1 rounded-full bg-[#00a884] animate-bounce delay-200" />
                  <span className="w-1 h-1 rounded-full bg-[#00a884] animate-bounce delay-300" />
                </div>
              )}
            </div>

            {/* Voice-To-Text / Echo control status indicators */}
            <div className="mt-2 border-t border-white/5 pt-1.5 text-center select-none space-y-1.5">
              
              {/* Bilingual Switcher controls */}
              <div className="flex items-center justify-center gap-2">
                <span className="text-[8px] text-gray-400 font-mono uppercase tracking-wider animate-pulse">Speaking script:</span>
                <button
                  type="button"
                  onClick={() => {
                    try { synths.playClick(); } catch (e) {}
                    setMicLanguage(prev => prev === 'bn-BD' ? 'en-IN' : prev === 'en-IN' ? 'en-US' : 'bn-BD');
                  }}
                  className="px-2 py-0.5 bg-white/10 hover:bg-white/15 border border-white/10 rounded text-[9px] font-mono text-[#00a884] font-bold uppercase transition-colors cursor-pointer"
                  title="Click to toggle speaking microphone language script"
                >
                  🌐 {micLanguage === 'bn-BD' ? 'Bangla / Hinglish (bn-BD)' : micLanguage === 'en-IN' ? 'English (Indian Accent)' : 'English (US Accent)'}
                </button>
              </div>

              {/* Volume dB Meter */}
              {!isMuted && (
                <div className="flex items-center justify-center gap-1.5">
                  <span className="text-[8px] text-gray-400 font-mono uppercase">Vocal Amplitude:</span>
                  <div className="w-24 bg-white/10 h-1.5 rounded-full overflow-hidden border border-white/5 relative">
                    <div 
                      className="h-full bg-emerald-500 transition-all duration-75"
                      style={{ width: `${Math.min(100, (userVolume / 45) * 100)}%` }}
                    />
                  </div>
                  <span className="text-[8.5px] font-mono text-emerald-400 font-bold">
                    {userVolume > 1.5 ? `${Math.floor(userVolume)}dB` : 'Silent'}
                  </span>
                </div>
              )}

              {isListening ? (
                <p className="text-[9px] sm:text-[10px] text-emerald-400 font-mono flex items-center justify-center gap-1.5 animate-pulse">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                  </span>
                  🎙️ Mic is listening... speak now!
                </p>
              ) : isMuted ? (
                <p className="text-[9px] sm:text-[10px] text-red-400 font-mono">
                  🎙️ Mic is Muted. Click standard button to unmute!
                </p>
              ) : isWaitingReply ? (
                <p className="text-[9px] sm:text-[10px] text-[#00a884] font-mono animate-pulse">
                  🔊 Aafreen is speaking... (Mic temporarily gated)
                </p>
              ) : (
                <p className="text-[9px] sm:text-[10px] text-gray-400 font-mono">
                  🎙️ Wait, Chrome is starting... Speak or type anytime!
                </p>
              )}
            </div>
          </div>
        )}

        {/* Fallback Subtitle Display when Dialing */}
        {callState === 'dialing' && (
          <div className="bg-[#202c33] border border-[#2a3942] rounded-2xl p-4 w-full shadow-lg text-center my-4 select-none">
            <p className="text-xs font-bold text-[#00a884] uppercase tracking-wider mb-1">Status Report</p>
            <div className="text-sm font-medium leading-relaxed font-sans text-[#e9edef] h-12 flex items-center justify-center">
              {subtitle}
            </div>
          </div>
        )}
      </div>

      {/* Manual Keyboard Typing Form */}
      <div className="z-10 mt-2 max-w-md mx-auto w-full p-1">
        {callState === 'connected' && (
          <form onSubmit={handleVoiceSubmit} className="flex gap-2 bg-[#2a3942] p-1.5 rounded-2xl border border-[#2a3942] shadow-inner">
            <input 
              type="text" 
              placeholder={isMuted ? "You are muted..." : "Or type your words, friend..."}
              disabled={isMuted || isWaitingReply}
              value={userText}
              onChange={(e) => setUserText(e.target.value)}
              className="flex-1 bg-transparent px-3 text-sm focus:outline-none placeholder-[#8696a0] text-[#e9edef]"
              id="call-typing-box"
            />
            <button 
              type="submit" 
              disabled={!userText.trim() || isMuted || isWaitingReply}
              className="bg-[#00a884] hover:bg-[#008f72] disabled:opacity-40 p-2.5 rounded-xl transition-all cursor-pointer"
              id="call-submit-btn"
            >
              <Send className="w-4 h-4 text-white" />
            </button>
          </form>
        )}
      </div>

      {/* Control console operating cluster */}
      <div className="z-10 flex flex-col items-center gap-4 mb-4 mt-2 select-none">
        <div className="flex items-center gap-6 sm:gap-8">
          {/* Microphone toggle key */}
          <button 
            type="button" 
            onClick={handleMuteToggle}
            className={`p-3.5 sm:p-4 rounded-full border transition-all cursor-pointer ${
              isMuted 
                ? 'bg-red-500 border-red-500 text-white animate-pulse shadow-md shadow-red-500/20' 
                : 'bg-[#202c33]/80 border-[#2a3942] hover:bg-white/5 text-gray-300'
            }`}
            id="call-mic-toggle"
          >
            {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          {/* End Call hang up key */}
          <button 
            type="button" 
            onClick={handleHangUpAction}
            className="p-4 sm:p-5 bg-red-600 rounded-full hover:bg-red-700 shadow-lg shadow-red-500/30 transition-all text-white border-2 border-red-500 cursor-pointer active:scale-95"
            id="call-hangup"
          >
            <PhoneOff className="w-5 h-5 sm:w-6 sm:h-6 animate-pulse" />
          </button>

          {/* Speaker trigger */}
          <button 
            type="button" 
            onClick={handleSpeakerToggle}
            className={`p-3.5 sm:p-4 rounded-full border transition-all cursor-pointer ${
              isSpeaker 
                ? 'bg-[#00a884] border-[#00a884] text-white' 
                : 'bg-[#202c33]/80 border-[#2a3942] hover:bg-white/5 text-[#8696a0]'
            }`}
            id="call-speaker-toggle"
          >
            <Volume2 className="w-5 h-5" />
          </button>
        </div>

        <span className="text-[9px] sm:text-[10px] uppercase font-bold text-[#8696a0] tracking-widest leading-none">
          Simulated Mobile Calling Console
        </span>
      </div>

    </div>
  );
};
