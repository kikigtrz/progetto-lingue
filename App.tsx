
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AppMode, UserStats, Goal, ChatMessage, Language } from './types';
import { LANGUAGES } from './constants';
import { getTutorResponse, transcribeAudio } from './services/geminiService';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { encode, decode, decodeAudioData, float32ToInt16 } from './services/audioUtils';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line 
} from 'recharts';

// Components
const Header: React.FC<{ language?: Language; onReset: () => void; mode: AppMode; setMode: (m: AppMode) => void }> = ({ language, onReset, mode, setMode }) => (
  <header className="bg-indigo-700 text-white p-4 shadow-lg flex justify-between items-center sticky top-0 z-50">
    <div className="flex items-center gap-2 cursor-pointer" onClick={onReset}>
      <span className="text-2xl">🌍</span>
      <h1 className="text-xl font-bold tracking-tight">Language Mentor Pro</h1>
    </div>
    {language && (
      <div className="flex gap-4 items-center">
        <div className="hidden md:flex gap-2">
          <button 
            onClick={() => setMode(AppMode.CONVERSATION)}
            className={`px-3 py-1 rounded-full text-sm font-medium transition ${mode === AppMode.CONVERSATION ? 'bg-white text-indigo-700' : 'hover:bg-indigo-600'}`}
          >
            Chat
          </button>
          <button 
            onClick={() => setMode(AppMode.LESSON)}
            className={`px-3 py-1 rounded-full text-sm font-medium transition ${mode === AppMode.LESSON ? 'bg-white text-indigo-700' : 'hover:bg-indigo-600'}`}
          >
            Lezione
          </button>
          <button 
            onClick={() => setMode(AppMode.LIVE)}
            className={`px-3 py-1 rounded-full text-sm font-medium transition ${mode === AppMode.LIVE ? 'bg-white text-indigo-700' : 'hover:bg-indigo-600'}`}
          >
            Live Voice
          </button>
        </div>
        <div className="bg-indigo-800 px-3 py-1 rounded-lg flex items-center gap-2">
          <span>{language.flag}</span>
          <span className="font-semibold">{language.name}</span>
        </div>
      </div>
    )}
  </header>
);

const LanguageSelector: React.FC<{ onSelect: (lang: Language) => void }> = ({ onSelect }) => (
  <div className="max-w-2xl mx-auto mt-12 p-6">
    <h2 className="text-3xl font-bold text-center mb-8 text-indigo-900">Benvenuto in Language Mentor Pro! ✦</h2>
    <p className="text-center text-slate-600 mb-10 text-lg">Seleziona la lingua che vuoi studiare:</p>
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      {LANGUAGES.map((lang) => (
        <button
          key={lang.id}
          onClick={() => onSelect(lang)}
          className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 hover:border-indigo-500 hover:shadow-md transition-all flex flex-col items-center gap-3 group"
        >
          <span className="text-4xl group-hover:scale-110 transition-transform">{lang.flag}</span>
          <span className="font-semibold text-slate-700">{lang.name}</span>
        </button>
      ))}
    </div>
  </div>
);

const Sidebar: React.FC<{ stats: UserStats; goals: Goal[]; level: string }> = ({ stats, goals, level }) => {
  const chartData = [
    { name: 'Vocab', val: stats.vocabulary },
    { name: 'Gram', val: stats.grammar },
    { name: 'Fluid', val: stats.fluency },
  ];

  return (
    <aside className="w-full lg:w-80 space-y-6 overflow-y-auto max-h-[calc(100vh-8rem)] custom-scrollbar pr-2">
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Stato Attuale</h3>
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-slate-600">Livello stimato</span>
              <span className="font-bold text-indigo-600">{level}</span>
            </div>
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div className="bg-indigo-500 h-full w-2/3"></div>
            </div>
          </div>
          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-600">Parole apprese</span>
            <span className="font-bold">~{stats.wordsLearned}</span>
          </div>
          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-600">Sessioni</span>
            <span className="font-bold">{stats.sessions}</span>
          </div>
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Progresso Globale</h3>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis domain={[0, 100]} hide />
              <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
              <Bar dataKey="val" fill="#6366f1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Obiettivi Attivi</h3>
        <div className="space-y-3">
          {goals.map(goal => (
            <div key={goal.id} className="space-y-1">
              <div className="flex justify-between text-xs font-medium">
                <span className="truncate w-3/4">{goal.text}</span>
                <span>{goal.progress}%</span>
              </div>
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div 
                  className="bg-emerald-500 h-full transition-all duration-500" 
                  style={{ width: `${goal.progress}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
};

export default function App() {
  const [mode, setMode] = useState<AppMode>(AppMode.SELECTION);
  const [selectedLanguage, setSelectedLanguage] = useState<Language | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [level, setLevel] = useState('A2 - Elementare');
  const [stats, setStats] = useState<UserStats>({
    vocabulary: 52,
    grammar: 68,
    fluency: 74,
    sessions: 12,
    wordsLearned: 184
  });
  const [goals, setGoals] = useState<Goal[]>([
    { id: '1', text: 'Padroneggiare il futuro e condizionale', progress: 72 },
    { id: '2', text: 'Vocabolario viaggi e trasporti', progress: 45 },
    { id: '3', text: 'Ridurre l\'uso di "muy" ripetuto', progress: 30 }
  ]);

  // Audio Recording State for Transcription
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Live API State
  const [isLiveActive, setIsLiveActive] = useState(false);
  const liveSessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleLanguageSelect = (lang: Language) => {
    setSelectedLanguage(lang);
    setMode(AppMode.CONVERSATION);
    setMessages([{
      role: 'model',
      content: `¡Hola! Sono il tuo tutor di ${lang.name}. Iniziamo la nostra conversazione? Puoi scrivermi qualsiasi cosa o chiedermi una lezione strutturata con /lesson.`
    }]);
  };

  const processCommand = (cmd: string) => {
    const cleanCmd = cmd.toLowerCase().trim();
    if (cleanCmd.startsWith('/lingua') || cleanCmd.startsWith('/language')) {
      setMode(AppMode.SELECTION);
      return true;
    }
    if (cleanCmd.startsWith('/stats') || cleanCmd.startsWith('/progressi')) {
      setMessages(prev => [...prev, { role: 'model', content: "Ecco i tuoi progressi! Visualizza il pannello laterale per le statistiche dettagliate. 📈" }]);
      return true;
    }
    if (cleanCmd.startsWith('/lesson') || cleanCmd.startsWith('/modalità lezione')) {
      setMode(AppMode.LESSON);
      setMessages(prev => [...prev, { role: 'model', content: "Ottima scelta! Iniziamo una sessione strutturata. Oggi ci concentreremo sul vocabolario quotidiano. Sei pronto?" }]);
      return true;
    }
    if (cleanCmd.startsWith('/chat') || cleanCmd.startsWith('/conversazione')) {
      setMode(AppMode.CONVERSATION);
      setMessages(prev => [...prev, { role: 'model', content: "Torniamo alla conversazione libera! Di cosa ti va di parlare?" }]);
      return true;
    }
    return false;
  };

  const handleSendMessage = async (text: string = inputText) => {
    if (!text.trim() || !selectedLanguage) return;

    const userMessage: ChatMessage = { role: 'user', content: text };
    setMessages(prev => [...prev, userMessage]);
    setInputText('');

    if (processCommand(text)) return;

    setIsTyping(true);
    const history = messages.slice(-6).map(m => ({ role: m.role, text: m.content }));
    const result = await getTutorResponse(text, selectedLanguage.name, level, history);
    
    setIsTyping(false);
    setMessages(prev => [...prev, {
      role: 'model',
      content: result.content,
      feedback: result.feedback
    }]);

    // Simple simulation of progress
    setStats(prev => ({
      ...prev,
      vocabulary: Math.min(100, prev.vocabulary + 0.5),
      wordsLearned: prev.wordsLearned + 2
    }));
  };

  // Audio Transcription Feature
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Audio = (reader.result as string).split(',')[1];
          setIsTyping(true);
          const transcription = await transcribeAudio(base64Audio);
          setIsTyping(false);
          if (transcription) {
            handleSendMessage(transcription);
          }
        };
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Mic access denied", err);
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  };

  // Live API Feature
  const startLiveConversation = async () => {
    if (isLiveActive) return;
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      audioContextRef.current = outputCtx;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            console.log("Live Session Opened");
            const source = inputCtx.createMediaStreamSource(stream);
            const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const int16Data = float32ToInt16(inputData);
              const pcmBlob = {
                data: encode(new Uint8Array(int16Data.buffer)),
                mimeType: 'audio/pcm;rate=16000',
              };
              sessionPromise.then(s => s.sendRealtimeInput({ media: pcmBlob }));
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputCtx.destination);
          },
          onmessage: async (msg: LiveServerMessage) => {
            const base64Audio = msg.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio) {
              const audioBytes = decode(base64Audio);
              const buffer = await decodeAudioData(audioBytes, outputCtx, 24000, 1);
              
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
              const source = outputCtx.createBufferSource();
              source.buffer = buffer;
              source.connect(outputCtx.destination);
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buffer.duration;
              sourcesRef.current.add(source);
              source.onended = () => sourcesRef.current.delete(source);
            }
            if (msg.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => s.stop());
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }
          },
          onerror: (e) => console.error("Live Error", e),
          onclose: () => setIsLiveActive(false)
        },
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: `Sei un tutor di ${selectedLanguage?.name}. Parla solo in ${selectedLanguage?.name}. Sii incoraggiante e aiuta lo studente con la pronuncia.`,
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } }
        }
      });

      liveSessionRef.current = await sessionPromise;
      setIsLiveActive(true);
    } catch (err) {
      console.error("Live Session failed", err);
    }
  };

  const stopLiveConversation = () => {
    liveSessionRef.current?.close();
    setIsLiveActive(false);
    audioContextRef.current?.close();
  };

  if (mode === AppMode.SELECTION || !selectedLanguage) {
    return (
      <div className="min-h-screen">
        <Header onReset={() => setMode(AppMode.SELECTION)} mode={mode} setMode={setMode} />
        <LanguageSelector onSelect={handleLanguageSelect} />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header 
        language={selectedLanguage} 
        onReset={() => setMode(AppMode.SELECTION)} 
        mode={mode} 
        setMode={setMode} 
      />
      
      <main className="flex-1 max-w-7xl mx-auto w-full p-4 lg:p-8 flex flex-col lg:flex-row gap-8">
        
        {/* Main Chat/Lesson Area */}
        <div className="flex-1 flex flex-col h-[calc(100vh-12rem)] min-h-[500px]">
          
          {/* Progress Indicator */}
          <div className="bg-white p-3 rounded-xl mb-4 border border-slate-200 flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-tighter">
            <span>{mode === AppMode.LESSON ? '📚 Modalità Lezione' : '💬 Conversazione Libera'}</span>
            <div className="flex gap-1">
              {[...Array(10)].map((_, i) => (
                <div key={i} className={`h-1.5 w-4 rounded-full ${i < 7 ? 'bg-indigo-500' : 'bg-slate-200'}`}></div>
              ))}
            </div>
            <span>Progresso Sessione: 70%</span>
          </div>

          <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col overflow-hidden relative">
            
            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
              {messages.map((m, idx) => (
                <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`max-w-[85%] md:max-w-[75%] p-4 rounded-2xl ${
                    m.role === 'user' 
                    ? 'bg-indigo-600 text-white rounded-tr-none' 
                    : 'bg-slate-100 text-slate-800 rounded-tl-none border border-slate-200'
                  }`}>
                    {m.content}
                  </div>
                  
                  {m.feedback && (
                    <div className="mt-2 w-full max-w-[85%] md:max-w-[75%] bg-indigo-50 border border-indigo-100 p-4 rounded-xl text-sm space-y-2 animate-in fade-in slide-in-from-top-1">
                      <div className="flex items-center gap-2 text-indigo-700 font-bold mb-1">
                        <i className="fas fa-lightbulb"></i> Feedback Panel
                      </div>
                      {m.feedback.grammar && (
                        <p><span className="font-bold">Grammatica:</span> {m.feedback.grammar}</p>
                      )}
                      {m.feedback.vocabulary && (
                        <p><span className="font-bold">Vocabolario:</span> {m.feedback.vocabulary}</p>
                      )}
                      {m.feedback.positiveSuggestion && (
                        <p className="text-emerald-700 italic">✨ {m.feedback.positiveSuggestion}</p>
                      )}
                    </div>
                  )}
                </div>
              ))}
              {isTyping && (
                <div className="flex items-center gap-2 text-slate-400 p-2">
                  <div className="flex gap-1">
                    <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>
                  <span className="text-xs font-medium">Mentor sta pensando...</span>
                </div>
              )}
              <div ref={chatEndRef}></div>
            </div>

            {/* Input Area */}
            <div className="p-4 border-t border-slate-100 bg-slate-50/50">
              <div className="flex items-end gap-2 bg-white p-2 rounded-2xl border border-slate-200 focus-within:border-indigo-400 transition-colors shadow-sm">
                <button 
                  onMouseDown={startRecording}
                  onMouseUp={stopRecording}
                  className={`p-3 rounded-xl transition ${isRecording ? 'bg-red-500 text-white animate-pulse' : 'text-slate-400 hover:bg-slate-100'}`}
                  title="Tieni premuto per parlare"
                >
                  <i className="fas fa-microphone"></i>
                </button>
                <textarea
                  rows={1}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSendMessage())}
                  placeholder="Scrivi qui..."
                  className="flex-1 bg-transparent border-none focus:ring-0 py-3 resize-none max-h-32 text-slate-700 placeholder:text-slate-400"
                />
                <button 
                  onClick={() => handleSendMessage()}
                  disabled={!inputText.trim()}
                  className="bg-indigo-600 text-white p-3 rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-md"
                >
                  <i className="fas fa-paper-plane"></i>
                </button>
              </div>
              <div className="mt-2 flex gap-4 text-[10px] text-slate-400 justify-center">
                <span>/lingua • cambia lingua</span>
                <span>/stats • vedi progressi</span>
                <span>/lesson • inizia lezione</span>
              </div>
            </div>

            {/* Live API Overlay */}
            {mode === AppMode.LIVE && (
              <div className="absolute inset-0 bg-indigo-900/95 z-40 flex flex-col items-center justify-center text-white p-6 animate-in fade-in zoom-in-95 duration-300">
                <div className="text-center space-y-8 max-w-md">
                  <div className="relative">
                    <div className={`w-32 h-32 rounded-full border-4 border-indigo-400/30 flex items-center justify-center mx-auto transition-all ${isLiveActive ? 'scale-110' : ''}`}>
                      <div className={`w-24 h-24 rounded-full flex items-center justify-center bg-indigo-500 shadow-[0_0_30px_rgba(99,102,241,0.5)] ${isLiveActive ? 'animate-pulse' : ''}`}>
                        <i className={`fas ${isLiveActive ? 'fa-volume-high' : 'fa-headset'} text-4xl`}></i>
                      </div>
                    </div>
                    {isLiveActive && (
                      <div className="absolute -top-2 -right-2 bg-emerald-500 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase animate-bounce">
                        Live
                      </div>
                    )}
                  </div>
                  
                  <div>
                    <h3 className="text-2xl font-bold mb-2">Live Conversazione</h3>
                    <p className="text-indigo-200 text-sm">
                      {isLiveActive 
                        ? "Parla pure! Sto ascoltando e ti risponderò a voce in tempo reale."
                        : `Pronto per una conversazione vocale fluida in ${selectedLanguage.name}?`}
                    </p>
                  </div>

                  <div className="flex gap-4 justify-center">
                    {!isLiveActive ? (
                      <button 
                        onClick={startLiveConversation}
                        className="bg-white text-indigo-700 px-8 py-3 rounded-full font-bold hover:bg-indigo-50 transition shadow-xl"
                      >
                        Inizia Ora
                      </button>
                    ) : (
                      <button 
                        onClick={stopLiveConversation}
                        className="bg-red-500 text-white px-8 py-3 rounded-full font-bold hover:bg-red-600 transition shadow-xl"
                      >
                        Interrompi
                      </button>
                    )}
                    <button 
                      onClick={() => setMode(AppMode.CONVERSATION)}
                      className="bg-indigo-800 text-white px-8 py-3 rounded-full font-bold hover:bg-indigo-700 transition"
                    >
                      Torna alla Chat
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Desktop Sidebar */}
        <Sidebar stats={stats} goals={goals} level={level} />

      </main>
    </div>
  );
}
