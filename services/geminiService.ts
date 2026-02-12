
import { GoogleGenAI, Type } from "@google/genai";
import { MODELS } from "../constants";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const transcribeAudio = async (base64Audio: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: MODELS.TEXT,
      contents: {
        parts: [
          { inlineData: { mimeType: 'audio/wav', data: base64Audio } },
          { text: "Trascrivi esattamente ciò che viene detto in questo audio. Restituisci solo il testo trascritto." }
        ]
      }
    });
    return response.text || "Impossibile trascrivere l'audio.";
  } catch (error) {
    console.error("Transcription error:", error);
    return "Errore durante la trascrizione.";
  }
};

export const getTutorResponse = async (
  prompt: string, 
  targetLanguage: string, 
  currentLevel: string, 
  history: { role: string, text: string }[] = []
) => {
  const systemInstruction = `Sei un tutor linguistico esperto di ${targetLanguage}. 
  Il livello dello studente è ${currentLevel}.
  Analizza l'input dell'utente e rispondi in ${targetLanguage}.
  Fornisci SEMPRE un feedback strutturato in JSON con queste chiavi:
  - content: la tua risposta nel linguaggio target
  - feedback: un oggetto con:
    - grammar: suggerimenti grammaticali (opzionale)
    - vocabulary: suggerimenti lessicali (opzionale)
    - positiveSuggestion: un incoraggiamento o curiosità
  Usa un tono empatico e motivante.`;

  try {
    const response = await ai.models.generateContent({
      model: MODELS.TEXT,
      contents: [
        ...history.map(h => ({ role: h.role, parts: [{ text: h.text }] })),
        { role: 'user', parts: [{ text: prompt }] }
      ],
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            content: { type: Type.STRING },
            feedback: {
              type: Type.OBJECT,
              properties: {
                grammar: { type: Type.STRING },
                vocabulary: { type: Type.STRING },
                positiveSuggestion: { type: Type.STRING }
              }
            }
          },
          required: ["content"]
        }
      }
    });

    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error("Gemini Error:", error);
    return { content: "Scusa, ho avuto un problema tecnico. Possiamo riprovare?", feedback: {} };
  }
};
