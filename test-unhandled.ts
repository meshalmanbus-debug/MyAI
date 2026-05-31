import { GoogleGenAI } from "@google/genai";
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
(async () => {
  let lastError = null;
  for (const model of ["gemini-3.5-flash"]) {
    try {
        await ai.models.generateContent({ model, contents: "test" });
    } catch(e) {
        lastError = e;
    }
  }
  if (lastError) throw lastError;
})();
