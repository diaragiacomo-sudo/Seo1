export interface Keyword {
  id: string;
  word: string;
  density: number; // percentage in the content
  count: number; // occurrences
  targetDensity?: string; // recommended
  relevance?: string; // Alto, Medio, Basso
  intent?: string; // Informativo, Commerciale, ecc.
  notes?: string;
}

export interface SEOArticle {
  title: string;
  subtitle: string;
  metaDescription: string;
  h1: string;
  h2: string;
  h3: string;
  draft: string;
  keywords: string[];
}

export interface SEOAnalysis {
  wordCount: number;
  readingTime: number; // in minutes
  sentenceCount: number;
  averageSentenceLength: number;
  readabilityScore: number; // GULPEASE index (Italian standard)
  readabilityLabel: string; // Facile, Medio, Difficile
  titleKeywordsInfo: { exists: boolean; score: number };
  metaKeywordsInfo: { exists: boolean; score: number };
  h1KeywordsInfo: { exists: boolean; score: number };
  h2KeywordsInfo: { exists: boolean; score: number };
  h3KeywordsInfo: { exists: boolean; score: number };
  draftKeywordsInfo: { densityScore: number; matches: number };
  headingStructureScore: number; // Heading order health
}

export interface UploadedImage {
  id: string;
  name: string;
  size: string;
  type: string;
  dataUrl: string; // base64 representation
  altText: string;
  isOptimizing: boolean;
  optimizedAlts: Array<{ label: string; altText: string; reasoning: string }>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}
