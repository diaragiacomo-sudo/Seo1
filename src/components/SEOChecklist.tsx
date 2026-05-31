import { SEOArticle, SEOAnalysis, Keyword } from "../types";
import { CheckCircle2, AlertTriangle, HelpCircle, Eye, RefreshCw } from "lucide-react";

interface SEOChecklistProps {
  article: SEOArticle;
  analysis: SEOAnalysis;
  keywordReport: Keyword[];
  onAddKeyword: (kw: string) => void;
  onRemoveKeyword: (idx: number) => void;
}

export default function SEOChecklist({
  article,
  analysis,
  keywordReport,
  onAddKeyword,
  onRemoveKeyword
}: SEOChecklistProps) {
  // Length benchmarks
  const titleLen = article.title.length;
  const isTitleLenOk = titleLen >= 45 && titleLen <= 65;

  const descLen = article.metaDescription.length;
  const isDescLenOk = descLen >= 110 && descLen <= 160;

  // Global SEO Score calculation
  let seoScore = 0;
  if (isTitleLenOk) seoScore += 15;
  else if (titleLen > 0) seoScore += 7;

  if (isDescLenOk) seoScore += 15;
  else if (descLen > 0) seoScore += 7;

  if (analysis.headingStructureScore === 100) seoScore += 15;
  else seoScore += Math.round(analysis.headingStructureScore * 0.15);

  if (analysis.titleKeywordsInfo.exists) seoScore += 15;
  if (analysis.metaKeywordsInfo.exists) seoScore += 10;
  if (analysis.h1KeywordsInfo.exists) seoScore += 10;
  
  seoScore += Math.round(analysis.draftKeywordsInfo.densityScore * 0.20);
  
  // Constrain between 0 and 100
  seoScore = Math.min(100, Math.max(0, seoScore));

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-emerald-600 border-emerald-200 bg-emerald-50";
    if (score >= 50) return "text-amber-600 border-amber-200 bg-amber-50";
    return "text-rose-600 border-rose-200 bg-rose-50";
  };

  const getScoreBarColor = (score: number) => {
    if (score >= 80) return "bg-emerald-500";
    if (score >= 50) return "bg-amber-400";
    return "bg-rose-500";
  };

  return (
    <div className="space-y-6" id="seo-checklist-container">
      {/* Circle SEO Score Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-sans font-semibold text-slate-800 tracking-tight text-lg">Punteggio SEO On-Page</h3>
          <span className="text-xs font-mono text-slate-400">Tempo Reale</span>
        </div>

        <div className="flex items-center gap-5">
          <div className={`w-20 h-20 rounded-full flex flex-col items-center justify-center border-4 font-mono font-bold text-2xl ${getScoreColor(seoScore)}`}>
            {seoScore}
            <span className="text-[10px] font-sans font-medium text-slate-400 -mt-1">/100</span>
          </div>
          <div className="flex-1 space-y-2">
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-500 ease-out ${getScoreBarColor(seoScore)}`}
                style={{ width: `${seoScore}%` }}
              />
            </div>
            <p className="text-sm text-slate-500">
              {seoScore >= 80 
                ? "Ottimo lavoro! L'articolo è altamente ottimizzato per i motori di ricerca."
                : seoScore >= 50
                  ? "Sulla buona strada. Completa gli elementi suggeriti qui sotto per eccellere."
                  : "Ottimizzazione iniziale richiesta. Inserisci metadati e keyword target."}
            </p>
          </div>
        </div>
      </div>

      {/* Italian Readability Focus */}
      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
        <h3 className="font-sans font-semibold text-slate-800 tracking-tight text-md mb-4 flex items-center gap-2">
          <span>Analisi Leggibilità (GULPEASE)</span>
          <span className="text-[11px] font-mono bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full">Formula Italiana</span>
        </h3>

        <div className="space-y-4">
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-mono font-bold text-slate-800">{analysis.readabilityScore}</span>
            <span className="text-xs font-medium text-slate-500">livello su 100</span>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
            <p className="text-xs font-semibold text-slate-700">{analysis.readabilityLabel}</p>
            <p className="text-[11px] text-slate-500">
              La leggibilità misura la complessità della struttura sintattica delle frasi in rapporto al vocabolario.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 text-center">
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100/60">
              <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-0.5">Parole</span>
              <span className="font-mono text-base font-bold text-slate-700">{analysis.wordCount}</span>
            </div>
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100/60">
              <span className="block text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-0.5">Lettura Totale</span>
              <span className="font-sans text-base font-bold text-indigo-600">~{analysis.readingTime} Min</span>
            </div>
          </div>
        </div>
      </div>

      {/* Target Keywords density report */}
      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-sans font-semibold text-slate-800 tracking-tight text-md">Focus Keyword Tracker</h3>
          <span className="text-xs text-indigo-600 font-medium">Densità Target: 1-2.5%</span>
        </div>

        {keywordReport.length === 0 ? (
          <div className="text-center py-6 px-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            <HelpCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-medium text-slate-600 mb-1">Nessuna Keyword Target</p>
            <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
              Aggiungi keyword nel box sopra il testo per abilitare il monitoraggio in tempo reale.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {keywordReport.map((k, idx) => {
              const isStuffing = k.density > 2.5;
              const isOptimal = k.density >= 1.0 && k.density <= 2.5;
              const isLow = k.density > 0 && k.density < 1.0;
              
              let badgeStyle = "bg-slate-100 text-slate-600";
              if (isStuffing) badgeStyle = "bg-rose-50 text-rose-600 border border-rose-200";
              if (isOptimal) badgeStyle = "bg-emerald-50 text-emerald-600 border border-emerald-200";
              if (isLow) badgeStyle = "bg-blue-50 text-blue-600 border border-blue-200";

              return (
                <div key={k.id} className="p-3 bg-slate-50/60 border border-slate-100 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold font-mono text-slate-700 truncate max-w-[130px]">{k.word}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${badgeStyle}`}>
                      {k.density}% ({k.count} {k.count === 1 ? 'volta' : 'volte'})
                    </span>
                  </div>

                  {/* Density Bar Indicator */}
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-300 ${isStuffing ? 'bg-rose-500' : isOptimal ? 'bg-emerald-500' : isLow ? 'bg-blue-400' : 'bg-slate-300'}`}
                      style={{ width: `${Math.min(100, (k.density / 3) * 100)}%` }}
                    />
                  </div>

                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-400">
                      {isStuffing 
                        ? "⚠️ Keyword Stuffing! Riduci l'uso."
                        : isOptimal 
                          ? "✨ Frequenza di parole chiave ottimale."
                          : isLow 
                            ? "Aumenta leggermente l'uso."
                            : "Usa questa keyword nella bozza."}
                    </span>
                    <button 
                      onClick={() => onRemoveKeyword(idx)}
                      className="text-slate-400 hover:text-rose-500 transition-colors font-medium"
                    >
                      Rimuovi
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SEO On-Page Checklist Items */}
      <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-xs">
        <h3 className="font-sans font-semibold text-slate-800 tracking-tight text-md mb-4">Checklist SEO On-Page</h3>
        
        <div className="space-y-3">
          {/* Metadata Title Checklist */}
          <div className="flex gap-3 items-start">
            {isTitleLenOk ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
            )}
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-slate-800">Lunghezza Titolo SEO</p>
              <p className="text-[11px] text-slate-500">
                Attuale: {titleLen} car. {isTitleLenOk ? "(Ottimo, tra 45 e 65)" : "(Ideale: 45-65 caratteri)"}
              </p>
            </div>
          </div>

          {/* Metadata Description Checklist */}
          <div className="flex gap-3 items-start">
            {isDescLenOk ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
            )}
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-slate-800">Lunghezza Meta Descrizione</p>
              <p className="text-[11px] text-slate-500">
                Attuale: {descLen} car. {isDescLenOk ? "(Ottimo, tra 110 e 160)" : "(Ideale: 110-160 caratteri)"}
              </p>
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* Keywords placement in Titles */}
          <div className="flex gap-3 items-start">
            {analysis.titleKeywordsInfo.exists ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
            )}
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-slate-800">Keyword nel Titolo Principale</p>
              <p className="text-[11px] text-slate-500">
                {analysis.titleKeywordsInfo.exists ? "Ottimo! Almeno una keyword è presente." : "Inserisci una keyword target nel Titolo principale."}
              </p>
            </div>
          </div>

          {/* Keywords placement in H1 */}
          <div className="flex gap-3 items-start">
            {analysis.h1KeywordsInfo.exists ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-slate-300 mt-0.5 shrink-0" />
            )}
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-slate-800">Keyword nell'intestazione H1</p>
              <p className="text-[11px] text-slate-500">
                {analysis.h1KeywordsInfo.exists ? "Fatto! Ottimo segnale di rilevanza." : "Utilizza le tue keyword principali nell'H1."}
              </p>
            </div>
          </div>

          {/* Heading structure validation */}
          <div className="flex gap-3 items-start">
            {analysis.headingStructureScore === 100 ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
            )}
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-slate-800">Gerarchia e Struttura Tag (H1, H2, H3)</p>
              <p className="text-[11px] text-slate-500">
                {analysis.headingStructureScore === 100 
                  ? "Gerarchia ad albero logica e bilanciata." 
                  : "Assicurati di compilare H1, H2 e H3 in modo sequenziale senza saltare livelli."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
