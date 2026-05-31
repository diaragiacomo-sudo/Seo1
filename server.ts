import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Handle larger payloads for base64 images
  app.use(express.json({ limit: "15mb" }));

  // Initialize Gemini client lazily
  const getGeminiClient = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("⚠️ Warning: GEMINI_API_KEY environment variable is missing.");
    }
    return new GoogleGenAI({
      apiKey: apiKey || "",
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  };

  // --- API Routes ---

  // 1. Keyword Suggestions & Intent Analysis
  app.post("/api/seo/keyword-suggestions", async (req, res) => {
    try {
      const { topic, draft = "", existingKeywords = [] } = req.body;
      if (!topic) {
        return res.status(400).json({ error: "Il topic o parola chiave principale è richiesto." });
      }

      const ai = getGeminiClient();
      const prompt = `Analizza il topic principale: "${topic}".
      Bozza attuale dell'articolo (facoltativa): "${draft}".
      Keyword attuali inserite dall'utente: ${JSON.stringify(existingKeywords)}.

      Fornisci una lista di parole chiave suggerite (LSI, correlate, long-tail) ottimali per il posizionamento SEO su Google in lingua italiana. Classifica ciascuna keyword con pertinenza, intento di ricerca (Informativo, Commerciale, Transazionale, Navigazionale), densità raccomandata e una breve motivazione di utilità. Fornisci inoltre 3-5 consigli pratici e strategici generali per la stesura.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "Sei un esperto SEO Senior specializzato nel mercato editoriale italiano. Fornisci risposte strutturate in formato JSON.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              suggestedKeywords: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    keyword: { type: Type.STRING },
                    relevance: { type: Type.STRING, description: "Alto, Medio, Basso" },
                    intent: { type: Type.STRING, description: "Tipo di intento di ricerca dell'utente" },
                    recommendedDensity: { type: Type.STRING, description: "Esempio: 1-1.5%, 0.5-1%" },
                    notes: { type: Type.STRING, description: "Perché usarla e dove posizionarla" }
                  },
                  required: ["keyword", "relevance", "intent", "recommendedDensity", "notes"]
                }
              },
              generalTips: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            },
            required: ["suggestedKeywords", "generalTips"]
          }
        }
      });

      const jsonText = response.text || "{}";
      const result = JSON.parse(jsonText.trim());
      res.json(result);
    } catch (error: any) {
      console.error("Errore in keyword-suggestions:", error);
      res.status(500).json({ error: "Errore durante la generazione dei suggerimenti di parole chiave.", details: error.message });
    }
  });

  // 2. Multimodal Alt Text Optimizer
  app.post("/api/seo/optimize-alt", async (req, res) => {
    try {
      const { image, mimeType, keywords = [], topic = "" } = req.body;
      if (!image || !mimeType) {
        return res.status(400).json({ error: "Immagine base64 e mimeType sono richiesti." });
      }

      const ai = getGeminiClient();
      const imagePart = {
        inlineData: {
          mimeType: mimeType,
          data: image.replace(/^data:image\/\w+;base64,/, ""), // strip prefix just in case
        },
      };

      const promptStr = `Analizza criticamente questa immagine e proponi 3 attributi ALT ottimizzati in ottica SEO (in lingua italiana).
      Topic o argomento dell'articolo: "${topic}".
      Target keyword principali da considerare nell'ottimizzazione dell'alt text (se pertinenti con l'immagine): ${JSON.stringify(keywords)}.

      Genera tre opzioni diverse:
      1. Opzione 1: Descrittiva Naturale (perfetta per l'accessibilità screen reader, descrive i dettagli oggettivi dell'immagine).
      2. Opzione 2: Ottimizzata SEO (integra le keyword in modo fluido, mantenendo pertinenza con i contenuti dell'articolo).
      3. Opzione 3: Breve ed Essenziale (estremamente coincisa e focalizzata sul soggetto principale).`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: { parts: [imagePart, { text: promptStr }] },
        config: {
          systemInstruction: "Sei un esperto SEO e Accessibilità Web specializzato nell'ottimizzazione degli attributi ALT delle immagini per Google Immagini e screen-reader. Fornisci risposte strutturate in formato JSON.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              options: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING, description: "Esempio: Descrittiva Naturale, Ottimizzato SEO, Breve ed Essenziale" },
                    altText: { type: Type.STRING, description: "Il testo alternativo pronto all'uso" },
                    reasoning: { type: Type.STRING, description: "Spiegazione del perché questo alt text funziona ed è SEO-friendly" }
                  },
                  required: ["label", "altText", "reasoning"]
                }
              }
            },
            required: ["options"]
          }
        }
      });

      const jsonText = response.text || "{}";
      const result = JSON.parse(jsonText.trim());
      res.json(result);
    } catch (error: any) {
      console.error("Errore in optimize-alt:", error);
      res.status(500).json({ error: "Errore durante l'ottimizzazione dell'alt text dell'immagine.", details: error.message });
    }
  });

  // 3. AI Writing & SEO Editing Assistant
  app.post("/api/seo/ai-write", async (req, res) => {
    try {
      const { mode, topic, draft = "", keywords = [], instructions = "" } = req.body;
      if (!topic) {
        return res.status(400).json({ error: "Il topic o parola chiave principale è richiesto." });
      }

      const ai = getGeminiClient();

      let targetPrompt = "";
      if (mode === "generate-full") {
        targetPrompt = `Genera un articolo SEO completo, professionale e altamente ottimizzato per il topic: "${topic}".
        Assicurati di includere strategicamente queste keyword fornite dall'utente: ${JSON.stringify(keywords)}.
        Istruzioni o preferenze dell'utente: "${instructions || "Nessuna preferenza specifica, scrivi un articolo approfondito in tono autorevole."}".

        Compila con cura in lingua italiana ciascuno dei seguenti campi:
        - title: Un titolo magnetico e ottimizzato (circa 50-60 caratteri) contenente possibilmente la keyword focus.
        - subtitle: Un sottotitolo attraente che descrive il valore dell'articolo.
        - h1: L'intestazione H1 principale che racchiuda la keyword focus.
        - h2: Un'intestazione H2 di riepilogo o supporto strategico per approfondire.
        - h3: Un'intestazione H3 per affrontare aree specifiche o FAQ tipiche sull'argomento.
        - metaDescription: Una meta descrizione irresistibile di circa 125-155 caratteri per invogliare il click in SERP.
        - draft: Il corpo del post completo. Almeno 3-4 paragrafi ben scritti, scorrevoli, senza preamboli robotici dell'IA, inserendo organicamente le keyword fornite.
        - suggestions: 3-4 consigli specifici o focus SEO utili per posizionare l'articolo.`;
      } else if (mode === "outline") {
        targetPrompt = `Crea una scaletta e struttura SEO ottimale (in lingua italiana) per un articolo sul topic "${topic}".
        Includi un Titolo accattivante, un Sottotitolo descrittivo, e una struttura di intestazioni (H1, H2, H3) logica e strategica che utilizzi queste keyword: ${JSON.stringify(keywords)}.
        Istruzioni aggiuntive dell'utente: "${instructions}".`;
      } else if (mode === "improve") {
        targetPrompt = `Migliora e riscrivi in ottica SEO il seguente testo/bozza:
        "${draft}"
        Fai in modo che il testo mantenga una lettura naturale, ottimizzi la leggibilità (frasi più brevi, tono chiaro e professionale) e provi ad inserire fluidamente queste keyword: ${JSON.stringify(keywords)}.
        Istruzioni aggiuntive dell'utente: "${instructions}".`;
      } else if (mode === "write-intro") {
        targetPrompt = `Scrivi un'introduzione gancio incredibilmente accattivante e ottimizzata SEO sul topic "${topic}".
        Cerca di inserire la keyword principale nelle prime 100 parole, rendila attraente per i lettori per abbassare la frequenza di rimbalzo.
        Target keyword da inserire: ${JSON.stringify(keywords)}.
        Istruzioni aggiuntive: "${instructions}".`;
      } else {
        targetPrompt = `Aiutami a scrivere una sezione per l'articolo sul topic "${topic}".
        Boza attuale o contesto: "${draft}".
        Focalizzati sulle seguenti parole chiave: ${JSON.stringify(keywords)}.
        Istruzioni dell'utente su cosa scrivere: "${instructions || "Scrivi una sezione informativa e dettagliata adatta a un blog post standard."}"`;
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: targetPrompt,
        config: {
          systemInstruction: "Sei un Copywriter Professionista e SEO editor Senior italiano. Scrivi contenuti naturali, non ridondanti, privi di frasi preconfezionate da intelligenza artificiale standard. Concentrati sul valore aggiunto e l'ottimizzazione on-page.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING, description: "Il testo generato, l'outline o la riscrittura in formato strutturato (usato per azioni parziali)" },
              title: { type: Type.STRING, description: "Nuovo titolo ottimizzato (usato solo per mode 'generate-full')" },
              subtitle: { type: Type.STRING, description: "Nuovo sottotitolo (usato solo per mode 'generate-full')" },
              h1: { type: Type.STRING, description: "Nuovo tag H1 (usato solo per mode 'generate-full')" },
              h2: { type: Type.STRING, description: "Nuovo tag H2 (usato solo per mode 'generate-full')" },
              h3: { type: Type.STRING, description: "Nuovo tag H3 (usato solo per mode 'generate-full')" },
              metaDescription: { type: Type.STRING, description: "Nuova meta descrizione (usata solo per mode 'generate-full')" },
              draft: { type: Type.STRING, description: "Il corpo dell'articolo ottimizzato SEO (usato solo per mode 'generate-full')" },
              suggestions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Brevi consigli su come espandere ulteriormente o promuovere questo contenuto"
              }
            },
            required: ["text"]
          }
        }
      });

      const jsonText = response.text || "{}";
      const result = JSON.parse(jsonText.trim());
      res.json(result);
    } catch (error: any) {
      console.error("Errore in ai-write:", error);
      res.status(500).json({ error: "Errore durante la generazione assistita del testo.", details: error.message });
    }
  });

  // 4. Live Chat Assistant Contextual
  app.post("/api/seo/assistant-chat", async (req, res) => {
    try {
      const { messages, articleData } = req.body;
      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: "I messaggi della chat sono richiesti." });
      }

      const ai = getGeminiClient();

      // Collect the status of the current article as context
      const contextString = `
      Contesto dell'Articolo Corrente:
      - Titolo: "${articleData?.title || ""}"
      - Sottotitolo: "${articleData?.subtitle || ""}"
      - Meta Descrizione: "${articleData?.metaDescription || ""}"
      - Parole Chiave Target: "${JSON.stringify(articleData?.keywords || [])}"
      - Lunghezza Bozza: ${articleData?.draftLength || 0} parole.
      - Bozza: "${(articleData?.draft || "").substring(0, 3000)}" (tagliato per i limiti di contesto se troppo lungo).
      `;

      // Limit dialogue historical items for stability
      const listToPrompt = messages.slice(-8).map((m: any) => ({
        role: m.role === "user" ? "user" : "model",
        parts: [{ text: m.content }]
      }));

      // Prepend current article context as a system prompt instruction + content details
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [...listToPrompt],
        config: {
          systemInstruction: `Sei SEO-CopyAssistant, un assistente virtuale SEO italiano esperto, incorporato in questo editor di articoli in tempo reale.
          Il tuo compito è rispondere alle domande di copywriting, suggerire argomenti, scrivere titoli magnetici, trovare sinonimi, valutare l'intento di ricerca o correggere parti di testo.
          Sii sintetico, positivo, orientato ai risultati di ranking SEO ed evita risposte generiche.
          Ecco il contesto aggiornato del documento su cui l'utente sta lavorando:
          ${contextString}`
        }
      });

      res.json({ reply: response.text });
    } catch (error: any) {
      console.error("Errore in assistant-chat:", error);
      res.status(500).json({ error: "Errore durante la comunicazione con l'assistente SEO.", details: error.message });
    }
  });

  // --- Serve Frontend ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 SEO Article Creator server running on http://localhost:${PORT}`);
  });
}

startServer();
