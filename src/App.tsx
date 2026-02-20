import React, { useState, useRef, useEffect } from 'react';
import { 
  Camera, 
  Upload, 
  Send, 
  Mic, 
  MicOff, 
  Volume2, 
  Trash2, 
  Share2, 
  ChefHat, 
  Plus, 
  X,
  Loader2,
  Utensils,
  Zap,
  Heart,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import confetti from 'canvas-confetti';
import { cn } from './lib/utils';
import { 
  analyzeIngredients, 
  chatWithCook, 
  generateSpeech, 
  UserPreferences 
} from './services/geminiService';

interface Message {
  role: 'user' | 'model';
  text: string;
}

const DIETARY_OPTIONS = ['Веган', 'Вегетарианец'];
const ALLERGY_OPTIONS = ['Без лактозы', 'Без орехов', 'Без глютена'];

export default function App() {
  const [preferences, setPreferences] = useState<UserPreferences>({
    dietary: [],
    allergies: [],
    focus: 'taste',
    custom: []
  });
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customPref, setCustomPref] = useState('');
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!imagePreview) return;
    setIsLoading(true);
    try {
      const result = await analyzeIngredients(imagePreview, preferences);
      if (result) {
        setMessages([...messages, { role: 'model', text: result }]);
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });
      }
    } catch (error) {
      console.error(error);
      setMessages([...messages, { role: 'model', text: "Извините, произошла ошибка при анализе фото." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!inputText.trim()) return;
    const userMsg = inputText;
    setInputText('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsLoading(true);

    try {
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));
      const result = await chatWithCook(userMsg, history, preferences);
      if (result) {
        setMessages(prev => [...prev, { role: 'model', text: result }]);
      }
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'model', text: "Ошибка связи с Кулинаром." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVoiceResponse = async (text: string) => {
    try {
      const base64Audio = await generateSpeech(text);
      if (base64Audio) {
        const audioUrl = `data:audio/mp3;base64,${base64Audio}`;
        if (audioRef.current) {
          audioRef.current.src = audioUrl;
          audioRef.current.play();
        } else {
          const audio = new Audio(audioUrl);
          audioRef.current = audio;
          audio.play();
        }
      }
    } catch (error) {
      console.error("TTS Error:", error);
    }
  };

  const startSpeechRecognition = () => {
    if (!('webkitSpeechRecognition' in window)) {
      alert("Ваш браузер не поддерживает распознавание речи.");
      return;
    }

    const recognition = new (window as any).webkitSpeechRecognition();
    recognition.lang = 'ru-RU';
    recognition.onstart = () => setIsRecording(true);
    recognition.onend = () => setIsRecording(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInputText(transcript);
    };
    recognition.start();
  };

  const togglePreference = (type: 'dietary' | 'allergies', value: string) => {
    setPreferences(prev => ({
      ...prev,
      [type]: prev[type].includes(value)
        ? prev[type].filter(v => v !== value)
        : [...prev[type], value]
    }));
  };

  const addCustomPreference = () => {
    if (customPref.trim()) {
      setPreferences(prev => ({
        ...prev,
        custom: [...prev.custom, customPref.trim()]
      }));
      setCustomPref('');
      setShowCustomInput(false);
    }
  };

  const clearChat = () => {
    setMessages([]);
    setImagePreview(null);
  };

  const shareRecipe = () => {
    const lastModelMessage = [...messages].reverse().find(m => m.role === 'model');
    if (lastModelMessage) {
      if (navigator.share) {
        navigator.share({
          title: 'Рецепт от AI-Кулинара',
          text: lastModelMessage.text,
          url: window.location.href
        });
      } else {
        navigator.clipboard.writeText(lastModelMessage.text);
        alert("Рецепт скопирован в буфер обмена!");
      }
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col items-center p-4 md:p-8 relative overflow-hidden">
      {/* Background Animation */}
      <div className="absolute inset-0 z-0 opacity-10 pointer-events-none">
        <div className="absolute top-10 left-10 animate-float">
          <ChefHat size={120} className="text-primary" />
        </div>
        <div className="absolute bottom-20 right-10 animate-float" style={{ animationDelay: '1s' }}>
          <Utensils size={100} className="text-accent" />
        </div>
        <div className="absolute top-1/2 left-1/4 animate-float" style={{ animationDelay: '2s' }}>
          <Sparkles size={80} className="text-primary" />
        </div>
      </div>

      <header className="z-10 w-full max-w-4xl flex flex-col items-center mb-8">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="flex items-center gap-3 mb-2"
        >
          <div className="bg-primary p-3 rounded-2xl shadow-lg shadow-primary/20">
            <ChefHat className="text-white" size={32} />
          </div>
          <h1 className="text-4xl font-display font-bold text-stone-800">AI-Кулинар</h1>
        </motion.div>
        <p className="text-stone-500 text-center max-w-md">
          Сфотографируйте продукты, и я подскажу, что из них приготовить!
        </p>
      </header>

      <main className="z-10 w-full max-w-4xl grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Controls & Preferences */}
        <div className="md:col-span-1 space-y-6">
          <section className="bg-white p-6 rounded-3xl shadow-sm border border-stone-200">
            <h2 className="font-display font-bold text-xl mb-4 flex items-center gap-2">
              <Sparkles size={20} className="text-accent" />
              Настройки
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-2 block">Диета</label>
                <div className="flex flex-wrap gap-2">
                  {DIETARY_OPTIONS.map(opt => (
                    <button
                      key={opt}
                      onClick={() => togglePreference('dietary', opt)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-sm transition-all",
                        preferences.dietary.includes(opt) 
                          ? "bg-primary text-white shadow-md shadow-primary/20" 
                          : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                      )}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-2 block">Аллергии</label>
                <div className="flex flex-wrap gap-2">
                  {ALLERGY_OPTIONS.map(opt => (
                    <button
                      key={opt}
                      onClick={() => togglePreference('allergies', opt)}
                      className={cn(
                        "px-3 py-1.5 rounded-full text-sm transition-all",
                        preferences.allergies.includes(opt) 
                          ? "bg-red-500 text-white shadow-md shadow-red-500/20" 
                          : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                      )}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-2 block">Акцент на</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'speed', icon: Zap, label: 'Скорость' },
                    { id: 'taste', icon: Heart, label: 'Вкус' },
                    { id: 'beauty', icon: Sparkles, label: 'Красота' }
                  ].map(item => (
                    <button
                      key={item.id}
                      onClick={() => setPreferences(p => ({ ...p, focus: item.id as any }))}
                      className={cn(
                        "flex flex-col items-center p-2 rounded-xl border transition-all",
                        preferences.focus === item.id 
                          ? "border-primary bg-primary/5 text-primary" 
                          : "border-stone-100 bg-stone-50 text-stone-400 hover:border-stone-200"
                      )}
                    >
                      <item.icon size={20} />
                      <span className="text-[10px] mt-1 font-medium">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                {preferences.custom.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {preferences.custom.map((p, i) => (
                      <span key={i} className="bg-stone-100 text-stone-600 px-2 py-1 rounded-md text-xs flex items-center gap-1">
                        {p}
                        <X size={12} className="cursor-pointer" onClick={() => setPreferences(prev => ({ ...prev, custom: prev.custom.filter((_, idx) => idx !== i) }))} />
                      </span>
                    ))}
                  </div>
                )}
                
                {showCustomInput ? (
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      value={customPref}
                      onChange={(e) => setCustomPref(e.target.value)}
                      placeholder="Напр: Без сахара"
                      className="flex-1 bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                      onKeyDown={(e) => e.key === 'Enter' && addCustomPreference()}
                    />
                    <button onClick={addCustomPreference} className="bg-primary text-white p-2 rounded-xl">
                      <Plus size={20} />
                    </button>
                  </div>
                ) : (
                  <button 
                    onClick={() => setShowCustomInput(true)}
                    className="w-full py-2 border-2 border-dashed border-stone-200 rounded-xl text-stone-400 text-sm hover:border-stone-300 hover:text-stone-500 transition-all flex items-center justify-center gap-2"
                  >
                    <Plus size={16} />
                    Добавить предпочтение
                  </button>
                )}
              </div>
            </div>
          </section>

          <section className="bg-white p-6 rounded-3xl shadow-sm border border-stone-200 overflow-hidden">
            <h2 className="font-display font-bold text-xl mb-4 flex items-center gap-2">
              <Camera size={20} className="text-primary" />
              Фото продуктов
            </h2>
            
            <div 
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "aspect-square rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden relative group",
                imagePreview ? "border-primary" : "border-stone-200 hover:border-primary/50 bg-stone-50"
              )}
            >
              {imagePreview ? (
                <>
                  <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Upload className="text-white" size={32} />
                  </div>
                </>
              ) : (
                <>
                  <div className="bg-white p-4 rounded-full shadow-sm mb-3 group-hover:scale-110 transition-transform">
                    <Camera size={32} className="text-stone-400 group-hover:text-primary" />
                  </div>
                  <p className="text-sm text-stone-500 text-center px-4">Нажмите, чтобы сделать фото или загрузить файл</p>
                </>
              )}
            </div>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleImageUpload} 
              accept="image/*" 
              className="hidden" 
            />
            
            <button
              disabled={!imagePreview || isLoading}
              onClick={handleAnalyze}
              className={cn(
                "w-full mt-4 py-4 rounded-2xl font-bold text-lg flex items-center justify-center gap-2 transition-all shadow-lg",
                imagePreview && !isLoading
                  ? "bg-primary text-white shadow-primary/20 hover:scale-[1.02] active:scale-[0.98]"
                  : "bg-stone-200 text-stone-400 cursor-not-allowed"
              )}
            >
              {isLoading ? <Loader2 className="animate-spin" /> : <ChefHat />}
              Узнать рецепт
            </button>
          </section>
        </div>

        {/* Right Column: Chat Interface */}
        <div className="md:col-span-2 flex flex-col h-[600px] md:h-[800px] bg-white rounded-3xl shadow-sm border border-stone-200 overflow-hidden">
          <div className="p-4 border-b border-stone-100 flex items-center justify-between bg-stone-50/50">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-sm font-medium text-stone-600">Шеф-повар онлайн</span>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={shareRecipe}
                className="p-2 text-stone-400 hover:text-primary hover:bg-white rounded-xl transition-all"
                title="Поделиться рецептом"
              >
                <Share2 size={20} />
              </button>
              <button 
                onClick={clearChat}
                className="p-2 text-stone-400 hover:text-red-500 hover:bg-white rounded-xl transition-all"
                title="Очистить чат"
              >
                <Trash2 size={20} />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-stone-200">
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-40">
                <ChefHat size={64} className="text-stone-300" />
                <p className="max-w-xs">Загрузите фото или напишите сообщение, чтобы начать общение с Кулинаром</p>
              </div>
            )}
            
            <AnimatePresence initial={false}>
              {messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "flex flex-col max-w-[85%]",
                    msg.role === 'user' ? "ml-auto items-end" : "items-start"
                  )}
                >
                  <div className={cn(
                    "p-4 rounded-2xl shadow-sm",
                    msg.role === 'user' 
                      ? "bg-primary text-white rounded-tr-none" 
                      : "bg-stone-100 text-stone-800 rounded-tl-none"
                  )}>
                    <div className="markdown-body">
                      <ReactMarkdown>{msg.text}</ReactMarkdown>
                    </div>
                  </div>
                  {msg.role === 'model' && (
                    <button 
                      onClick={() => handleVoiceResponse(msg.text)}
                      className="mt-2 p-2 text-stone-400 hover:text-primary transition-all flex items-center gap-1 text-xs"
                    >
                      <Volume2 size={16} />
                      Озвучить
                    </button>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
            {isLoading && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-2 text-stone-400 italic text-sm"
              >
                <Loader2 size={16} className="animate-spin" />
                Кулинар думает...
              </motion.div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="p-4 bg-stone-50 border-t border-stone-100">
            <div className="flex items-center gap-2 bg-white p-2 rounded-2xl shadow-inner border border-stone-200">
              <button 
                onClick={startSpeechRecognition}
                className={cn(
                  "p-3 rounded-xl transition-all",
                  isRecording ? "bg-red-500 text-white animate-pulse" : "text-stone-400 hover:bg-stone-50"
                )}
              >
                {isRecording ? <MicOff size={24} /> : <Mic size={24} />}
              </button>
              <input 
                type="text" 
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Спросите что-нибудь..."
                className="flex-1 bg-transparent border-none focus:ring-0 text-stone-800 px-2"
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              />
              <button 
                onClick={handleSendMessage}
                disabled={!inputText.trim() || isLoading}
                className={cn(
                  "p-3 rounded-xl transition-all",
                  inputText.trim() && !isLoading ? "bg-primary text-white shadow-md shadow-primary/20" : "text-stone-300"
                )}
              >
                <Send size={24} />
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className="mt-12 text-stone-400 text-sm pb-8">
        &copy; 2026 AI-Кулинар. Ваш умный помощник на кухне.
      </footer>
    </div>
  );
}
