import React, { useState, useRef } from "react";
import { UploadedImage } from "../types";
import { Upload, Image as ImageIcon, Sparkles, Check, Copy, Trash2, ArrowRight } from "lucide-react";

interface ImageAltCenterProps {
  topic: string;
  keywords: string[];
  images: UploadedImage[];
  onAddImage: (image: UploadedImage) => void;
  onUpdateImageAlt: (id: string, altText: string) => void;
  onRemoveImage: (id: string) => void;
}

export default function ImageAltCenter({
  topic,
  keywords,
  images,
  onAddImage,
  onUpdateImageAlt,
  onRemoveImage
}: ImageAltCenterProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("Carica solo file immagine (PNG, JPG, JPEG, WEBP, ecc.)");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      const sizeFormatted = (file.size / 1024).toFixed(1) + " KB";
      
      const newImg: UploadedImage = {
        id: `img-${Date.now()}`,
        name: file.name,
        size: sizeFormatted,
        type: file.type,
        dataUrl: dataUrl,
        altText: "",
        isOptimizing: false,
        optimizedAlts: []
      };

      onAddImage(newImg);
      setSelectedImageId(newImg.id);
      
      // Auto-trigger SEO optimization for convenience!
      optimizeImageAlt(newImg);
    };
    reader.readAsDataURL(file);
  };

  const optimizeImageAlt = async (img: UploadedImage) => {
    if (img.isOptimizing) return;

    // Start loading state
    img.isOptimizing = true;
    onUpdateImageAlt(img.id, ""); // clear alt first or update target loading state

    try {
      const base64Clean = img.dataUrl.split(",")[1];
      const response = await fetch("/api/seo/optimize-alt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: base64Clean,
          mimeType: img.type,
          keywords: keywords,
          topic: topic
        }),
      });

      if (!response.ok) {
        throw new Error("Errore durante l'ottimizzazione dell'immagine.");
      }

      const data = await response.json();
      
      // Update image details in list
      img.optimizedAlts = data.options || [];
      img.isOptimizing = false;
      
      // Default auto-apply the SEO optimized ALT if available
      const seoAlt = data.options?.find((o: any) => o.label.toLowerCase().includes("seo")) || data.options?.[0];
      if (seoAlt) {
        onUpdateImageAlt(img.id, seoAlt.altText);
      } else {
        onUpdateImageAlt(img.id, "Immagine caricata");
      }
    } catch (error) {
      console.error(error);
      img.isOptimizing = false;
      onUpdateImageAlt(img.id, "Ottimizzazione non riuscita. Riprova.");
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const activeImage = images.find(img => img.id === selectedImageId) || images[0];

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden" id="image-alt-center-container">
      {/* Tab Header Banner */}
      <div className="bg-slate-50 border-b border-slate-100 px-6 py-4 flex items-center justify-between">
        <div>
          <h3 className="font-sans font-semibold text-slate-800 tracking-tight text-md flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-indigo-500" />
            <span>Ottimizzatore ALT Immagini (SEO & Accessibilità)</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Trascina una foto. L'IA analizzerà l'immagine associandola alle tue Focus Keywords.
          </p>
        </div>
      </div>

      <div className="p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Area: Upload / Image selector */}
          <div className="lg:col-span-5 space-y-4">
            
            {/* Input Selection Dropzone */}
            <div 
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-300 ${
                isDragging 
                  ? "border-indigo-500 bg-indigo-50/40" 
                  : "border-slate-200 hover:border-slate-300 bg-slate-50/40 hover:bg-slate-50/70"
              }`}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept="image/*" 
                className="hidden" 
              />
              <Upload className="w-8 h-8 text-slate-400 mx-auto mb-3" />
              <p className="text-xs font-semibold text-slate-700">Trascina qui l'immagine o sfoglia</p>
              <p className="text-[10px] text-slate-400 mt-1">Accetta PNG, JPG, JPEG, WEBP (fino a 10MB)</p>
            </div>

            {/* List of uploaded files */}
            {images.length > 0 && (
              <div className="space-y-2">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Galleria Articolo ({images.length})</span>
                <div className="max-h-[220px] overflow-y-auto space-y-1.5 pr-1">
                  {images.map((img) => (
                    <div 
                      key={img.id}
                      onClick={() => setSelectedImageId(img.id)}
                      className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors border ${
                        activeImage?.id === img.id
                          ? "bg-slate-100 border-slate-200"
                          : "bg-white border-transparent hover:bg-slate-50"
                      }`}
                    >
                      <img 
                        src={img.dataUrl} 
                        alt="Preview" 
                        className="w-10 h-10 object-cover rounded bg-slate-100 border border-slate-200"
                        referrerPolicy="no-referrer"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-slate-700 truncate">{img.name}</p>
                        <p className="text-[10px] text-slate-400">{img.size}</p>
                      </div>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveImage(img.id);
                          if (selectedImageId === img.id) {
                            setSelectedImageId(null);
                          }
                        }}
                        className="p-1 hover:text-rose-500 text-slate-400 transition-colors"
                        title="Rimuovi"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Area: Analysis pane */}
          <div className="lg:col-span-7">
            {activeImage ? (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row gap-4">
                  {/* Miniature Box Preview with active alt */}
                  <div className="w-full sm:w-1/3 space-y-2">
                    <img 
                      src={activeImage.dataUrl} 
                      alt={activeImage.altText} 
                      className="w-full aspect-video object-cover rounded-xl border border-slate-200 shadow-xs"
                      referrerPolicy="no-referrer"
                    />
                    <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-[10px] break-all">
                      <span className="font-semibold block text-slate-500 mb-0.5 uppercase tracking-wider">ALT Attuale:</span>
                      <p className="font-mono text-slate-700 bg-white p-1 rounded border border-slate-100 leading-snug">
                        {activeImage.altText || "Nessun alt impostato o in elaborazione..."}
                      </p>
                    </div>
                  </div>

                  {/* Metadata and Manual Alt Modifier */}
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center gap-2">
                      <h4 className="font-sans font-semibold text-slate-800 text-sm truncate max-w-[200px]">{activeImage.name}</h4>
                      <span className="text-[10px] bg-indigo-50 text-indigo-600 font-mono px-2 py-0.5 rounded-full">{activeImage.size}</span>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-600 block">Modifica Manuale Alt Text</label>
                      <input 
                        type="text"
                        value={activeImage.altText}
                        onChange={(e) => onUpdateImageAlt(activeImage.id, e.target.value)}
                        placeholder="Inserisci l'attributo alt manualmente..."
                        className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-sans text-slate-700 bg-white focus:outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400/40"
                      />
                      <span className="text-[9px] text-slate-400 block leading-tight">
                        L'attributo alt descrive l'immagine per motori di ricerca e ipovedenti. Sarà incorporato nell'immagine caricata.
                      </span>
                    </div>

                    {/* Rerun IA optimization buttons */}
                    <div className="flex gap-2 pt-1">
                      <button 
                        onClick={() => optimizeImageAlt(activeImage)}
                        disabled={activeImage.isOptimizing}
                        className="bg-indigo-50 border border-indigo-100 hover:bg-indigo-100 text-indigo-600 disabled:opacity-50 px-3 py-1.5 rounded-lg text-[10px] font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {activeImage.isOptimizing ? "Calcolo in corso..." : "Genera con IA"}
                      </button>
                      <button 
                        onClick={() => handleCopy(`<img src="${activeImage.name}" alt="${activeImage.altText}" />`, activeImage.id)}
                        className="bg-slate-50 border border-slate-100 hover:bg-slate-100 text-slate-600 px-3 py-1.5 rounded-lg text-[10px] font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedId === activeImage.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedId === activeImage.id ? "Copiato!" : "Copia Codice HTML"}
                      </button>
                    </div>
                  </div>
                </div>

                {/* AI Suggestions Details */}
                {activeImage.isOptimizing && (
                  <div className="bg-slate-50/80 rounded-xl p-5 border border-slate-100 text-center space-y-2 py-8">
                    <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                    <p className="text-xs font-semibold text-slate-700 animate-pulse">L'Intelligenza Artificiale sta scansionando i pixel...</p>
                    <p className="text-[10px] text-slate-500 max-w-sm mx-auto">
                      Identifichiamo gli oggetti, il contesto e iniettiamo le Focus Keywords in un italiano perfetto.
                    </p>
                  </div>
                )}

                {/* Display 3 Options generated */}
                {!activeImage.isOptimizing && activeImage.optimizedAlts?.length > 0 && (
                  <div className="space-y-2.5">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Soluzioni Suggerite da Gemini AI</span>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {activeImage.optimizedAlts.map((opt, oIdx) => (
                        <div 
                          key={oIdx} 
                          className={`p-3 rounded-xl border flex flex-col justify-between transition-all duration-200 ${
                            activeImage.altText === opt.altText
                              ? "bg-indigo-50/30 border-indigo-200 ring-1 ring-indigo-200/50 shadow-2xs"
                              : "bg-slate-50/40 hover:bg-slate-50/70 border-slate-200/60"
                          }`}
                        >
                          <div className="space-y-1.5">
                            <span className="text-[9px] uppercase tracking-wider font-extrabold text-indigo-600 block">
                              {opt.label}
                            </span>
                            <blockquote className="text-[11px] font-medium font-mono text-slate-700 leading-snug">
                              "{opt.altText}"
                            </blockquote>
                            <p className="text-[9px] text-slate-400 italic leading-snug">
                              {opt.reasoning}
                            </p>
                          </div>

                          <button 
                            onClick={() => onUpdateImageAlt(activeImage.id, opt.altText)}
                            className={`w-full text-center py-1.5 rounded-lg text-[10px] font-bold mt-3.5 transition-colors cursor-pointer block ${
                              activeImage.altText === opt.altText
                                ? "bg-emerald-500 text-white"
                                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            {activeImage.altText === opt.altText ? (
                              <span className="flex items-center justify-center gap-1"><Check className="w-3 h-3" /> Applicato</span>
                            ) : (
                              "Scegli Questo"
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-12 text-center text-slate-400 bg-slate-50/40 rounded-xl border border-dashed border-slate-200">
                <ImageIcon className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-semibold">Nessuna Immagine Selezionata</p>
                <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-0.5">
                  Fai l'upload di una foto a sinistra per vederne la catalogazione ed ottenerne l'ALT ottimizzato con l'intelligenza artificiale.
                </p>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
