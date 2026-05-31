import { SEOArticle, SEOAnalysis, Keyword } from "../types";

// GULPEASE formula is: 89 + (300 * sentenceCount - 10 * letterCount) / wordCount
export function calculateGulpease(text: string): { score: number; label: string } {
  if (!text || text.trim().length === 0) {
    return { score: 100, label: "Inserisci del testo per calcolare" };
  }

  // Clean layout spacing
  const cleanedText = text.replace(/\s+/g, " ");
  const letters = cleanedText.replace(/[^a-zA-Zàèìòùòóèéùúìíāēīōū]/g, "").length;
  
  // Find words
  const words = cleanedText.trim().split(/\s+/).filter(w => w.length > 0).length;
  if (words === 0) return { score: 100, label: "Inserisci delle parole" };

  // Find sentences by splitting on punctuation marks (. ? !)
  const sentenceMatches = cleanedText.match(/[.!?]+(?: |$)/g);
  const sentences = sentenceMatches ? sentenceMatches.length : 1;

  let score = 89 + (300 * sentences - 10 * letters) / words;
  
  // Constrain between 0 and 100
  score = Math.max(0, Math.min(100, Math.round(score)));

  let label = "Medio";
  if (score < 40) {
    label = "Molto Difficile (Leggibile per istruzione universitaria)";
  } else if (score >= 40 && score < 60) {
    label = "Difficile (Ottimale per diplomati o professionisti)";
  } else if (score >= 60 && score < 80) {
    label = "Medio (Facile comprensione, ottimale per blog post)";
  } else {
    label = "Semplice (Molto leggibile per un pubblico universale)";
  }

  return { score, label };
}

export function performSEOAnalysis(article: SEOArticle): SEOAnalysis {
  // Combine all content parts for readability metrics
  const fullContentForReadability = [
    article.title,
    article.subtitle,
    article.h1,
    article.h2,
    article.h3,
    article.draft
  ].filter(Boolean).join("\n\n");

  const cleanedText = fullContentForReadability.replace(/\s+/g, " ").trim();
  const words = cleanedText.split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;

  const sentenceMatches = cleanedText.match(/[.!?]+(?: |$)/g);
  const sentenceCount = sentenceMatches ? sentenceMatches.length : (wordCount > 0 ? 1 : 0);
  const averageSentenceLength = sentenceCount > 0 ? Math.round(wordCount / sentenceCount) : 0;

  // Estimated reading speed: ~180-200 words per minute for Italian
  const readingTime = Math.max(1, Math.ceil(wordCount / 185));

  const { score: readabilityScore, label: readabilityLabel } = calculateGulpease(fullContentForReadability);

  // Keyword Presence
  const checkKeywordsPresence = (source: string) => {
    if (!source || article.keywords.length === 0) return { exists: false, score: 0 };
    const lowerSource = source.toLowerCase();
    
    // Check if at least one of the target keywords is included
    const matchesCount = article.keywords.filter(kw => 
      lowerSource.includes(kw.toLowerCase())
    ).length;

    const exists = matchesCount > 0;
    const score = exists ? Math.min(100, Math.round((matchesCount / article.keywords.length) * 100)) : 0;
    return { exists, score };
  };

  // Check density in the long body text
  let matches = 0;
  let densityScore = 0;
  if (article.keywords.length > 0 && article.draft) {
    const lowerBody = article.draft.toLowerCase();
    article.keywords.forEach(kw => {
      const escaped = kw.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, "gi");
      const kwMatches = lowerBody.match(regex);
      if (kwMatches) {
        matches += kwMatches.length;
      }
    });
    
    // Ideal density is usually between 1% and 2.5% of total words
    const density = wordCount > 0 ? (matches / wordCount) * 100 : 0;
    if (density >= 1 && density <= 2.5) {
      densityScore = 100;
    } else if (density > 0 && density < 1) {
      densityScore = Math.round((density / 1) * 70); // partial score
    } else if (density > 2.5) {
      densityScore = Math.max(40, Math.round(100 - (density - 2.5) * 15)); // penalize keyword stuffing
    }
  }

  // Heading hierarchy structures score
  // Should ideally have H1, then H2, then H3.
  let headingStructureScore = 100;
  if (!article.h1) {
    headingStructureScore -= 40;
  }
  if (!article.h2 && article.h3) {
    headingStructureScore -= 30; // H3 without H2 is bad hierarchy
  }
  if (!article.h2) {
    headingStructureScore -= 20;
  }
  if (!article.h3) {
    headingStructureScore -= 10;
  }
  headingStructureScore = Math.max(0, headingStructureScore);

  return {
    wordCount,
    readingTime,
    sentenceCount,
    averageSentenceLength,
    readabilityScore,
    readabilityLabel,
    titleKeywordsInfo: checkKeywordsPresence(article.title),
    metaKeywordsInfo: checkKeywordsPresence(article.metaDescription),
    h1KeywordsInfo: checkKeywordsPresence(article.h1),
    h2KeywordsInfo: checkKeywordsPresence(article.h2),
    h3KeywordsInfo: checkKeywordsPresence(article.h3),
    draftKeywordsInfo: { densityScore, matches },
    headingStructureScore
  };
}

export function computeKeywordsReport(article: SEOArticle): Keyword[] {
  if (article.keywords.length === 0) return [];

  const lowerDraft = (article.draft || "").toLowerCase();
  const wordsArray = lowerDraft.split(/\s+/).filter(w => w.length > 0);
  const totalWords = wordsArray.length;

  return article.keywords.map((kw, idx) => {
    const escaped = kw.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, "gi");
    const matches = lowerDraft.match(regex);
    const count = matches ? matches.length : 0;
    const density = totalWords > 0 ? (count / totalWords) * 100 : 0;

    return {
      id: `${idx}-${kw}`,
      word: kw,
      density: parseFloat(density.toFixed(2)),
      count,
      targetDensity: "1.0% - 2.0%"
    };
  });
}
