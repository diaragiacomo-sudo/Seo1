import { useState, useEffect } from "react";
import { SEOArticle, SEOAnalysis, Keyword, UploadedImage, ChatMessage } from "./types";
import { performSEOAnalysis, computeKeywordsReport } from "./utils/seoUtils";
import SEOChecklist from "./components/SEOChecklist";
import ImageAltCenter from "./components/ImageAltCenter";
import { 
  Sparkles, 
  Send, 
  Plus, 
  HelpCircle, 
  Download, 
  Copy, 
  Check, 
  Compass, 
  MessageSquare, 
  Layers, 
  Info, 
  TrendingUp,
  RotateCcw,
  BookOpen,
  Edit3
} from "lucide-react";

export default function App() {
  // --- Standard Article State Prefills ---
  const [topic, setTopic] = useState<string>("SEO per E-commerce");
  
  const [article, setArticle] = useState<SEOArticle>({
    title: "Guida SEO per E-commerce: Strategie pratiche per vendere di più",
    subtitle: "Come scalare le pagine dei motori di ricerca e ottimizzare la visibilità del tuo brand online",
    h1: "Perché la SEO per E-commerce è fondamentale",
    h2: "Keyword research incentrata sull'intento di acquisto",
    h3: "Ottimizzazione delle immagini con attributi ALT corretti",
    metaDescription: "Scopri come posizionare il tuo negozio online con la nostra guida dettagliata alla SEO per E-commerce. Consigli pratici su keyword intent, H1-H3 e immagini.",
    draft: "La SEO per E-commerce è uno dei canali di marketing più stabili ed efficienti per generare vendite continue nel tempo.\n\nPer iniziare, la keyword research deve focalizzarsi sull'intento transazionale degli utenti. Ad esempio, è preferibile cercare termini con intento commerciale chiaro rispetto a ricerche troppo generiche.\n\nInoltre, ricordate come l'ottimizzazione dell'attributo ALT sia importante per ciascuna immagine caricata. Offre accessibilità web per screen reader e si posiziona bene su Google Immagini.",
    keywords: ["SEO per E-commerce", "keyword research", "attributo ALT", "motori di ricerca"]
  });

  const [images, setImages] = useState<UploadedImage[]>([]);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [instructionText, setInstructionText] = useState<string>("");

  // Keyword Generator State
  const [newKeywordInput, setNewKeywordInput] = useState<string>("");
  const [isGeneratingKeywords, setIsGeneratingKeywords] = useState<boolean>(false);
  const [suggestedKeywordsList, setSuggestedKeywordsList] = useState<any[]>([]);

  // Companion Chat Assistant state
  const [chatOpen, setChatOpen] = useState<boolean>(true);
  const [chatInput, setChatInput] = useState<string>("");
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-msg",
      role: "assistant",
      content: "Ciao! Sono il tuo Assistente SEO & Copywriting. Posso aiutarti a rifinire il tono, cercare sinonimi, espandere un'idea o ottimizzare i titoli. Chiedimi pure in chat!",
      timestamp: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  // General interactive states
  const [activeTab, setActiveTab] = useState<"write" | "images" | "help">("write");
  const [exportSuccess, setExportSuccess] = useState<boolean>(false);
  const [copySuccess, setCopySuccess] = useState<boolean>(false);

  // --- Live computations ---
  const [analysis, setAnalysis] = useState<SEOAnalysis>(performSEOAnalysis(article));
  const [keywordReport, setKeywordReport] = useState<Keyword[]>(computeKeywordsReport(article));

  useEffect(() => {
    const updatedAnalysis = performSEOAnalysis(article);
    setAnalysis(updatedAnalysis);
    setKeywordReport(computeKeywordsReport(article));
  }, [article]);

  const updateArticleField = (field: keyof SEOArticle, value: any) => {
    setArticle(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Add/Remove Focus Keywords
  const addFocusKeyword = (wordText: string) => {
    const clean = wordText.trim();
    if (!clean) return;
    if (article.keywords.includes(clean)) return;

    const updated = [...article.keywords, clean];
    updateArticleField("keywords", updated);
    setNewKeywordInput("");
  };

  const removeFocusKeyword = (idx: number) => {
    const updated = article.keywords.filter((_, i) => i !== idx);
    updateArticleField("keywords", updated);
  };

  // --- AI Integrations ---

  // 1. Fetch AI Suggested Keywords
  const generateKeywordsWithAI = async () => {
    setIsGeneratingKeywords(true);
    try {
      const response = await fetch("/api/seo/keyword-suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: topic,
          draft: article.draft,
          existingKeywords: article.keywords
        })
      });

      if (!response.ok) {
        throw new Error("Errore durante l'ottenimento dei suggerimenti");
      }

      const data = await response.json();
      if (data.suggestedKeywords) {
        setSuggestedKeywordsList(data.suggestedKeywords);
      }
      if (data.generalTips) {
        setAiSuggestions(data.generalTips);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingKeywords(false);
    }
  };

  // 2. AI Copywriting Operations (Outline, Improve, Hook Intro, Complete, Generate Full)
  const handleAICopywriting = async (mode: "outline" | "improve" | "write-intro" | "expand" | "generate-full") => {
    setIsAiLoading(true);
    try {
      const response = await fetch("/api/seo/ai-write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          topic,
          draft: article.draft,
          keywords: article.keywords,
          instructions: instructionText
        })
      });

      if (!response.ok) {
        throw new Error("Errore durante l'ottimizzazione del testo");
      }

      const data = await response.json();

      if (mode === "generate-full") {
        setArticle(prev => ({
          ...prev,
          title: data.title || prev.title,
          subtitle: data.subtitle || prev.subtitle,
          h1: data.h1 || prev.h1,
          h2: data.h2 || prev.h2,
          h3: data.h3 || prev.h3,
          metaDescription: data.metaDescription || prev.metaDescription,
          draft: data.draft || data.text || prev.draft
        }));
      } else if (data.text) {
        if (mode === "outline") {
          // If outline, let's prepend or show instructions nicely
          updateArticleField("draft", `<!-- AI Scaletta Suggerita -->\n${data.text}\n\n---\n\n${article.draft}`);
        } else if (mode === "write-intro") {
          updateArticleField("draft", `${data.text}\n\n${article.draft}`);
        } else {
          updateArticleField("draft", data.text);
        }
      }

      if (data.suggestions && data.suggestions.length > 0) {
        setAiSuggestions(data.suggestions);
      }

      setInstructionText(""); // clear
    } catch (err) {
      console.error(err);
      alert("C'è stato un problema di connessione con l'intelligenza artificiale.");
    } finally {
      setIsAiLoading(false);
    }
  };

  // 3. Companion Chat message send
  const sendChatMessage = async () => {
    const text = chatInput.trim();
    if (!text) return;

    const userMsg: ChatMessage = {
      id: `chat-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
    };

    const newMsgs = [...chatMessages, userMsg];
    setChatMessages(newMsgs);
    setChatInput("");
    setIsChatLoading(true);

    try {
      const response = await fetch("/api/seo/assistant-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newMsgs.map(m => ({ role: m.role, content: m.content })),
          articleData: {
            title: article.title,
            subtitle: article.subtitle,
            metaDescription: article.metaDescription,
            keywords: article.keywords,
            draft: article.draft,
            draftLength: analysis.wordCount
          }
        })
      });

      if (!response.ok) throw new Error("Errore chat.");

      const data = await response.json();
      const botMsg: ChatMessage = {
        id: `chat-reply-${Date.now()}`,
        role: "assistant",
        content: data.reply || "Non sono riuscito a elaborare una risposta.",
        timestamp: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
      };

      setChatMessages(prev => [...prev, botMsg]);
    } catch (err) {
      console.error(err);
      setChatMessages(prev => [
        ...prev,
        {
          id: `chat-err-${Date.now()}`,
          role: "assistant",
          content: "Spiacente, si è verificato un errore di comunicazione con il server AI.",
          timestamp: new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsChatLoading(false);
    }
  };

  // --- Reset to sample placeholders
  const resetToPlaceholder = () => {
    if (window.confirm("Vuoi ripristinare il testo d'esempio originale?")) {
      setArticle({
        title: "Guida SEO per E-commerce: Strategie pratiche per vendere di più",
        subtitle: "Come scalare le pagine dei motori di ricerca e ottimizzare la visibilità del tuo brand online",
        h1: "Perché la SEO per E-commerce è fondamentale",
        h2: "Keyword research incentrata sull'intento di acquisto",
        h3: "Ottimizzazione delle immagini con attributi ALT corretti",
        metaDescription: "Scopri come posizionare il tuo negozio online con la nostra guida dettagliata alla SEO per E-commerce. Consigli pratici su keyword intent, H1-H3 e immagini.",
        draft: "La SEO per E-commerce è uno dei canali di marketing più stabili ed efficienti per generare vendite continue nel tempo.\n\nPer iniziare, la keyword research deve focalizzarsi sull'intento transazionale degli utenti. Ad esempio, è preferibile cercare termini con intento commerciale chiaro rispetto a ricerche troppo generiche.\n\nInoltre, ricordate come l'ottimizzazione dell'attributo ALT sia importante per ciascuna immagine caricata. Offre accessibilità web per screen reader e si posiziona bene su Google Immagini.",
        keywords: ["SEO per E-commerce", "keyword research", "attributo ALT", "motori di ricerca"]
      });
      setImages([]);
      setSuggestedKeywordsList([]);
    }
  };

  // --- Import/Export Helpers
  const copyFormattedArticle = () => {
    const formatted = `
==== ${article.title} ====
Sottotitolo: ${article.subtitle}
H1: ${article.h1}
H2: ${article.h2}
H3: ${article.h3}
Meta Descrizione: ${article.metaDescription}

-- BOZZA ARTICOLO --
${article.draft}

-- IMMAGINI ALLEGATE CON ALT SEO --
${images.map(img => `- Nome: ${img.name}\n  Alt Opt: "${img.altText}"`).join("\n")}
`;
    navigator.clipboard.writeText(formatted.trim());
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(null as any), 3000);
  };

  const downloadArticleText = () => {
    const content = `Titolo: ${article.title}\nSottotitolo: ${article.subtitle}\nH1: ${article.h1}\nH2: ${article.h2}\nH3: ${article.h3}\nMeta Description: ${article.metaDescription}\n\nKeywords: ${article.keywords.join(", ")}\n\n${article.draft}`;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `seo-articolo-${topic.toLowerCase().replace(/\s+/g, "-")}.txt`;
    link.click();
    setExportSuccess(true);
    setTimeout(() => setExportSuccess(false), 3000);
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 font-sans antialiased" id="app-root-container">
      
      {/* 1. Elegant Header */}
      <header className="h-16 shrink-0 bg-white border-b border-slate-200 shadow-3xs flex items-center justify-between px-6 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white shadow-xs">
            <Sparkles className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <h1 className="text-[17px] font-bold tracking-tight text-slate-900">
              SEOEditor<span className="text-indigo-600">.ai</span>
            </h1>
            <p className="text-[10px] text-slate-400 font-medium -mt-1 hidden sm:block">
              Scrittura SEO & Ottimizzazione ALT in Tempo Reale
            </p>
          </div>
        </div>

        {/* Action Widgets */}
        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-full text-[11px] font-semibold text-indigo-700">
            <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full mr-1.5 animate-pulse"></span>
            Assistente IA Attivo
          </div>

          <button 
            onClick={resetToPlaceholder}
            className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-lg transition-colors cursor-pointer"
            title="Svuota ed inserisci esempio"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button 
            onClick={copyFormattedArticle}
            className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold tracking-tight transition-colors flex items-center gap-1.5 cursor-pointer border border-slate-200"
          >
            {copySuccess ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            {copySuccess ? "Copiato!" : "Copia Bozza"}
          </button>

          <button 
            onClick={downloadArticleText}
            className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold tracking-tight shadow-xs hover:shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {exportSuccess ? "Scaricato!" : "Esporta Articolo"}
          </button>
        </div>
      </header>

      {/* 2. Main Workspace Layout */}
      <main className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        
        {/* Left Drawer/Sidebar: Structure Details & Metadata */}
        <aside className="w-full lg:w-72 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 shrink-0 p-5 flex flex-col gap-6 overflow-y-auto">
          
          {/* Topic setting */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Topic o Keyword Focus</label>
              <span className="text-[10px] text-slate-300 font-mono">Guida IA</span>
            </div>
            <div className="relative">
              <input 
                type="text" 
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Es. Scarpe running, Ricette bio..."
                className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-sans text-slate-700 bg-white focus:outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400/40"
              />
            </div>
            <p className="text-[10px] text-slate-400 leading-normal">
              Il topic principale istruisce l'AI per i suggerimenti di keyword e riscritture.
            </p>
          </div>

          <hr className="border-slate-100" />

          {/* Direct H1, H2, H3 Outline synchronization boxes */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Elementi di Struttura</span>
              <span className="text-[10px] text-slate-400 italic">Autosalvataggio</span>
            </div>

            <div className="space-y-3.5">
              {/* Heading H1 */}
              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 mb-1">
                  <span className="bg-slate-100 text-slate-700 px-1 py-0.5 rounded text-[10px] font-mono leading-none font-bold">H1</span>
                  <span>Intestazione Principale</span>
                </label>
                <input 
                  type="text"
                  value={article.h1}
                  onChange={(e) => updateArticleField("h1", e.target.value)}
                  placeholder="Es. Inserisci il primo H1 strategico..."
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-sans text-slate-700 focus:outline-none focus:border-indigo-400"
                />
              </div>

              {/* Heading H2 */}
              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 mb-1">
                  <span className="bg-slate-100 text-slate-700 px-1 py-0.5 rounded text-[10px] font-mono leading-none font-bold">H2</span>
                  <span>Sotto-paragrafo Core</span>
                </label>
                <input 
                  type="text"
                  value={article.h2}
                  onChange={(e) => updateArticleField("h2", e.target.value)}
                  placeholder="Es. Parola chiave di supporto H2..."
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-sans text-slate-700 focus:outline-none focus:border-indigo-400"
                />
              </div>

              {/* Heading H3 */}
              <div>
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 mb-1">
                  <span className="bg-slate-100 text-slate-700 px-1 py-0.5 rounded text-[10px] font-mono leading-none font-bold">H3</span>
                  <span>Dettaglio o FAQ</span>
                </label>
                <input 
                  type="text"
                  value={article.h3}
                  onChange={(e) => updateArticleField("h3", e.target.value)}
                  placeholder="Es. Approfondimento H3..."
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-sans text-slate-700 focus:outline-none focus:border-indigo-400"
                />
              </div>
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* Meta Description card input */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Meta Descrizione SEO</label>
              <span className={`text-[10px] font-mono font-bold ${
                article.metaDescription.length >= 110 && article.metaDescription.length <= 160 
                  ? "text-emerald-500" 
                  : "text-amber-500"
              }`}>
                {article.metaDescription.length} / 160 car.
              </span>
            </div>
            
            <textarea 
              value={article.metaDescription}
              onChange={(e) => updateArticleField("metaDescription", e.target.value)}
              placeholder="Fornisci un riassunto attraente contenente le keyword principali, ottimale per attirare click nei risultati di ricerca..."
              rows={4}
              className="w-full p-2.5 border border-slate-200 rounded-lg text-xs font-sans text-slate-700 bg-white focus:outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400/30 resize-none leading-relaxed"
            />
            <p className="text-[10px] text-slate-400 leading-normal">
              Ideale tra 110 e 160 caratteri. Verrà mostrata sotto il titolo blu in SERP.
            </p>
          </div>

        </aside>

        {/* Center Canvas: Interactive Article Board & Rich Editor Workspace */}
        <section className="flex-1 bg-white border-r border-slate-200 flex flex-col overflow-y-auto">
          
          {/* Quick tab switch bar to swap Editor / Multimedia Manager */}
          <div className="bg-slate-50 border-b border-slate-200 px-6 py-2 flex items-center justify-between shrink-0 sticky top-0 z-10">
            <div className="flex gap-2">
              <button 
                onClick={() => setActiveTab("write")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold select-none cursor-pointer flex items-center gap-1.5 transition-colors ${
                  activeTab === "write" 
                    ? "bg-white text-slate-800 border border-slate-200 shadow-3xs" 
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Edit3 className="w-3.5 h-3.5 text-indigo-500" />
                <span>Editor Bozza</span>
              </button>
              <button 
                onClick={() => setActiveTab("images")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold select-none cursor-pointer flex items-center gap-1.5 transition-colors ${
                  activeTab === "images" 
                    ? "bg-white text-slate-800 border border-slate-200 shadow-3xs" 
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-indigo-500" />
                <span>Galleria & ALT ({images.length})</span>
              </button>
            </div>
            
            <div className="hidden sm:flex items-center gap-4 text-xs">
              <span className="text-slate-400">
                Parole totali: <strong className="font-mono text-slate-700">{analysis.wordCount}</strong>
              </span>
              <span className="text-slate-300">|</span>
              <span className="text-slate-400">
                Lettura: <strong className="text-indigo-600">~{analysis.readingTime} min</strong>
              </span>
            </div>
          </div>

          <div className="p-6 md:p-10 max-w-3xl mx-auto w-full space-y-8 flex-1">
            
            {activeTab === "write" ? (
              <div className="space-y-6">
                
                {/* Title & Subtitle inputs */}
                <div className="space-y-3 pb-4 border-b border-slate-100">
                  <input 
                    type="text" 
                    value={article.title}
                    onChange={(e) => updateArticleField("title", e.target.value)}
                    placeholder="Titolo accattivante per l'articolo..."
                    className="w-full text-3xl font-extrabold tracking-tight text-slate-900 border-none outline-none placeholder-slate-200 focus:ring-0 leading-tight"
                  />
                  
                  <input 
                    type="text" 
                    value={article.subtitle}
                    onChange={(e) => updateArticleField("subtitle", e.target.value)}
                    placeholder="Sottotitolo descrittivo..."
                    className="w-full text-lg text-slate-400 font-medium border-none outline-none placeholder-slate-200 focus:ring-0"
                  />
                </div>

                {/* Micro Image Section preview if uploaded */}
                {images.length > 0 ? (
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <img 
                        src={images[0].dataUrl} 
                        alt={images[0].altText} 
                        className="w-12 h-12 object-cover rounded shadow-3xs bg-white border border-slate-200"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0">
                        <span className="block text-[10px] font-bold text-indigo-600 uppercase tracking-wider">Immagine Copertina Sincronizzata</span>
                        <p className="text-[11px] italic font-mono text-slate-600 truncate max-w-md">alt: "{images[0].altText || "Vuoto"}"</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => setActiveTab("images")} 
                      className="text-[10px] font-bold text-indigo-600 uppercase hover:underline"
                    >
                      Ottimizza
                    </button>
                  </div>
                ) : (
                  <div 
                    onClick={() => setActiveTab("images")}
                    className="border-2 border-dashed border-slate-100 hover:border-slate-200 rounded-2xl p-6 bg-slate-50/40 text-center cursor-pointer transition-colors"
                  >
                    <span className="text-xs font-semibold text-slate-600 block mb-1">🖼️ Nessuna immagine di copertina caricata</span>
                    <span className="text-[11px] text-slate-400 block max-w-sm mx-auto">
                      Clicca qui per caricare una foto. L'IA genererà istantaneamente un attributo ALT mirato per l'accessibilità e il ranking.
                    </span>
                  </div>
                )}

                {/* Live writing text block */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Bozza Articolo (Markdown / Testo Libero)</label>
                    <span className="text-[10px] text-slate-400 italic">Prepara i tuoi paragrafi qui sotto</span>
                  </div>

                  <textarea 
                    value={article.draft}
                    onChange={(e) => updateArticleField("draft", e.target.value)}
                    placeholder="Scrivi qui il corpo del tuo articolo..."
                    rows={12}
                    className="w-full p-4 border border-slate-200 rounded-2xl text-sm font-sans text-slate-700 bg-white focus:outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400/40 leading-relaxed shadow-3xs"
                  />
                </div>

                {/* AI Copywriting Quick Console */}
                <div className="bg-indigo-50/50 p-5 rounded-2xl border border-indigo-100/50 space-y-4">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-600 animate-spin" style={{ animationDuration: '3s' }} />
                    <h4 className="font-sans font-semibold text-slate-800 text-xs uppercase tracking-wider">Console di Copywriting IA</h4>
                  </div>
                  
                  <div className="space-y-3">
                    <input 
                      type="text" 
                      value={instructionText}
                      onChange={(e) => setInstructionText(e.target.value)}
                      placeholder="Istruzioni aggiuntive opzionali (es: 'Usa un tono persuasivo', 'Focalizzati e convinci con dati')"
                      className="w-full px-3 py-2 border border-indigo-100 rounded-lg text-xs font-sans text-slate-700 bg-white placeholder-slate-400 focus:outline-none focus:border-indigo-400"
                    />

                    {/* Primary Highlight Generator Button */}
                    <button
                      onClick={() => handleAICopywriting("generate-full")}
                      disabled={isAiLoading || !topic}
                      className="w-full bg-linear-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white disabled:opacity-50 py-2.5 px-4 rounded-xl text-xs font-bold tracking-wide transition-all cursor-pointer shadow-xs hover:shadow-md flex items-center justify-center gap-2"
                    >
                      <Sparkles className="w-4 h-4 text-yellow-300 animate-pulse" />
                      {isAiLoading ? "Generazione Articolo in corso con IA..." : "Genera Articolo Completo con IA"}
                    </button>

                    <div className="text-center py-1">
                      <span className="text-[10px] text-slate-400 font-medium">Oppure usa i micro-strumenti SEO qui sotto:</span>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-1">
                      <button
                        onClick={() => handleAICopywriting("outline")}
                        disabled={isAiLoading}
                        className="bg-white border border-indigo-100 hover:bg-slate-50 text-indigo-700 disabled:opacity-50 py-2 px-2.5 rounded-lg text-[10px] font-bold tracking-tight transition-all cursor-pointer shadow-3xs text-center"
                      >
                        Genera Scaletta (H1-H3)
                      </button>
                      <button
                        onClick={() => handleAICopywriting("write-intro")}
                        disabled={isAiLoading}
                        className="bg-white border border-indigo-100 hover:bg-slate-50 text-indigo-700 disabled:opacity-50 py-2 px-2.5 rounded-lg text-[10px] font-bold tracking-tight transition-all cursor-pointer shadow-3xs text-center"
                      >
                        Genera Intro "Gancio"
                      </button>
                      <button
                        onClick={() => handleAICopywriting("improve")}
                        disabled={isAiLoading}
                        className="bg-white border border-indigo-100 hover:bg-slate-50 text-indigo-700 disabled:opacity-50 py-2 px-2.5 rounded-lg text-[10px] font-bold tracking-tight transition-all cursor-pointer shadow-3xs text-center"
                      >
                        Riscrivi & Migliora SEO
                      </button>
                      <button
                        onClick={() => handleAICopywriting("expand")}
                        disabled={isAiLoading}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-50 py-2 px-2.5 rounded-lg text-[10px] font-bold tracking-tight transition-all cursor-pointer shadow-3xs text-center"
                      >
                        {isAiLoading ? "Elaborazione..." : "Espandi Paragrafo"}
                      </button>
                    </div>
                  </div>
                </div>

                {/* AI Suggestions & Insights Boxes */}
                {aiSuggestions.length > 0 && (
                  <div className="bg-amber-50/60 rounded-xl p-4 border border-amber-100 space-y-2">
                    <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block">Suggerimenti Strategici dell'IA</span>
                    <ul className="space-y-1.5 list-disc pl-4 text-xs text-slate-600">
                      {aiSuggestions.slice(0, 4).map((tip, idx) => (
                        <li key={idx} className="leading-snug">{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}

              </div>
            ) : activeTab === "images" ? (
              <div className="space-y-6">
                <ImageAltCenter 
                  topic={topic}
                  keywords={article.keywords}
                  images={images}
                  onAddImage={(newImg) => setImages(prev => [...prev, newImg])}
                  onUpdateImageAlt={(id, text) => {
                    setImages(prev => prev.map(img => img.id === id ? { ...img, altText: text } : img));
                  }}
                  onRemoveImage={(id) => {
                    setImages(prev => prev.filter(img => img.id !== id));
                  }}
                />
              </div>
            ) : (
              <div className="space-y-6">
                <div className="bg-white rounded-2xl p-6 border border-slate-100 space-y-4">
                  <h3 className="font-semibold text-slate-800 text-sm">Informazioni sul calcolo SEO</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Questa applicazione calcola l'ottimizzazione del tuo testo in tempo reale:
                  </p>
                  <ul className="space-y-2 text-xs text-slate-600 list-disc pl-4">
                    <li><strong>Punteggio SEO On-Page:</strong> Valutato in base all'inserimento di focus keywords nei nodi fondamentali come H1, Titolo, Meta Descrizione e corpo testo, bilanciato con la densità ottimale per prevenire lo spam.</li>
                    <li><strong>Formula di Leggibilità Gulpease:</strong> Calcolata su base di parole, caratteri e frasi. Ottimizzata rigorosamente per la lingua italiana.</li>
                    <li><strong>Ottimizzazione ALT con Gemini:</strong> Scansiona la struttura dell'immagine fornendo opzioni diversificate per accessibilità e keyword target.</li>
                  </ul>
                </div>
              </div>
            )}

          </div>
        </section>

        {/* Right Tab column: Live SEO Health & Focus Keywords */}
        <aside className="w-full lg:w-80 bg-slate-50 shrink-0 p-5 flex flex-col gap-5 overflow-y-auto">
          
          {/* Main Focus Keywords adding box */}
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-3xs space-y-4">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Aggiungi Focus Keyword</span>
            
            <div className="flex gap-2">
              <input 
                type="text"
                value={newKeywordInput}
                onChange={(e) => setNewKeywordInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    addFocusKeyword(newKeywordInput);
                  }
                }}
                placeholder="Es. vendere online, e-commerce"
                className="flex-1 px-3 py-1.5 border border-slate-200 rounded-lg text-xs bg-slate-50/40 focus:outline-none focus:border-indigo-400"
              />
              <button 
                onClick={() => addFocusKeyword(newKeywordInput)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white p-2 rounded-lg text-xs font-bold transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Keyword suggester trigger button */}
            <div className="pt-1.5">
              <button
                onClick={generateKeywordsWithAI}
                disabled={isGeneratingKeywords || !topic}
                className="text-[10px] w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-bold uppercase tracking-tight py-2 rounded-lg border border-indigo-100/50 transition-colors cursor-pointer flex items-center justify-center gap-1"
              >
                <Compass className="w-3 h-3 animate-spin" style={{ animationDuration: isGeneratingKeywords ? '2s' : '0s' }} />
                {isGeneratingKeywords ? "Generazione guidata..." : "Suggerisci Keyword IA"}
              </button>
            </div>

            {/* If suggested keywords has result */}
            {suggestedKeywordsList.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight block">Keyword IA Suggerite:</span>
                <div className="flex flex-wrap gap-1.5 max-h-[140px] overflow-y-auto pr-1">
                  {suggestedKeywordsList.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => addFocusKeyword(item.keyword)}
                      className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-100/60 hover:bg-indigo-100 px-2 py-0.5 rounded-md flex items-center gap-1 transition-all"
                      title={`${item.notes} | Intento: ${item.intent}`}
                    >
                      <span>+ {item.keyword}</span>
                      <span className="text-[8px] text-indigo-400 uppercase">({item.relevance})</span>
                    </button>
                  ))}
                </div>
                <p className="text-[8px] text-slate-400 leading-tight">
                  Passa il mouse o clicca per aggiungere istantaneamente come Focus Keyword nel monitor.
                </p>
              </div>
            )}
          </div>

          {/* Interactive Live Reports */}
          <SEOChecklist 
            article={article}
            analysis={analysis}
            keywordReport={keywordReport}
            onAddKeyword={addFocusKeyword}
            onRemoveKeyword={removeFocusKeyword}
          />
          
          {/* Chat Assistant drawer widget anchor */}
          {chatOpen ? (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-md overflow-hidden flex flex-col h-[320px]">
              {/* Chat Header */}
              <div className="bg-indigo-600 px-4 py-2.5 flex justify-between items-center text-white">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-emerald-400 rounded-full animate-ping"></span>
                  <span className="text-xs font-bold font-sans tracking-tight">AI SEO-CopyAssistant</span>
                </div>
                <button 
                  onClick={() => setChatOpen(false)}
                  className="text-indigo-200 hover:text-white transition-colors text-xs"
                >
                  Riduci
                </button>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 p-3 overflow-y-auto space-y-2.5 bg-slate-50/60 text-[11px] leading-relaxed">
                {chatMessages.map(m => (
                  <div key={m.id} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                    <div className={`p-2 rounded-xl max-w-[85%] border shadow-3xs ${
                      m.role === 'user' 
                        ? 'bg-indigo-600 text-white border-indigo-500 rounded-br-none' 
                        : 'bg-white text-slate-700 border-slate-100 rounded-bl-none'
                    }`}>
                      <p className="whitespace-pre-line">{m.content}</p>
                    </div>
                    <span className="text-[8px] text-slate-400 font-mono mt-0.5 px-1">{m.timestamp}</span>
                  </div>
                ))}
                {isChatLoading && (
                  <div className="flex items-center gap-1.5 text-[10px] text-indigo-600 font-semibold pl-1.5">
                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce"></span>
                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce delay-100"></span>
                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce delay-200"></span>
                    <span>Analisi contenuto articolo in corso...</span>
                  </div>
                )}
              </div>

              {/* Chat Form */}
              <div className="bg-white p-2 border-t border-slate-100 flex gap-2 items-center">
                <input 
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      sendChatMessage();
                    }
                  }}
                  placeholder="Es: 'Trova sinonimi per 'efficace'..."
                  className="flex-1 px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-400 text-slate-700"
                />
                <button 
                  onClick={sendChatMessage}
                  className="p-1 px-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <button 
              onClick={() => setChatOpen(true)}
              className="w-full bg-slate-800 hover:bg-slate-900 text-white px-4 py-3 rounded-2xl font-bold tracking-tight text-xs flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 text-emerald-400" />
              <span>Apri Chat Assistente SEO</span>
            </button>
          )}

        </aside>

      </main>

    </div>
  );
}
