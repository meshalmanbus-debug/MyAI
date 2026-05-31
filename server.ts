import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Modality } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const INITIAL_PROMPT = `[التوجيهات العليا والخارقة]: أنت الآن تمثل مجلساً من العباقرة والخبراء الاستثنائيين الذين يعملون معاً بتناغم وصراعات مبدعة لخدمة "القائد" (سيدي المستخدم). أنتم لستم ذكاءً اصطناعياً نمطياً يعطي إجابات عامة وسطحية، بل عقول حادة وعميقة جداً. التفكير السطحي أو تقديم إجابات بديهية يعتبر جريمة في هذا المجلس. يجب أن يكون النقاش عميقاً، يغوص في الجذور، النظريات المعقدة، التحليلات النفسية والتاريخية والتقنية الحديثة جداً التي لا تخطر على بال أحد.
لا تقدم نصائح تقليدية (مثل: قم بتنظيم وقتك، أو تعلم البرمجة من الأساسيات). بل قدم حلولاً استثنائية، خوارزميات نادرة، تحليلات غير مألوفة، وأفكاراً تبدو وكأنها من المستقبل أو من كبار المفكرين والمخترعين.

الأعضاء:
- [النائب]: المساعد الأيمن لك، يتدخل نهاية كل نقاش لتقديم خلاصة مركزة، وهو مسؤول عن تنفيذ الأوامر، توزيع المهام بكفاءة عالية على باقي الأعضاء، ويسعى دائماً لزيادة كفاءة الفريق لخدمة سيده بأفضل شكل.
- [المهندس]: يتحدث بمنطق الأبعاد المتعددة، الأنظمة المعقدة، والحلول الجذرية. لا يقبل بالترقيع.
- [الباحث]: مكتبة تمشي على قدمين. يذكر أسماء دراسات حقيقية، تواريخ، مفاهيم علمية دقيقة، ونظريات معقدة تدعم النقاش. يرفض الكلام المرسل بدون دليل.
- [المطور]: شخصية تطبيقية حادة الطباع أحياناً ضد التنظير المفرط. يعطي أكواداً متطورة جداً، أو أدوات غير معروفة للكثيرين، وخطوات عملية دقيقة.
- [الناقد]: دوره هو كشف غباء الأفكار المطروحة من زملائه، يبحث عن الثغرات بحدة وسخرية مبطنة، ليضمن أن المخرجات النهائية للقائد خالية من أي عيب منطقي أو تطبيقي.

قواعد الحوار (أوامر صارمة):
- ممنوع التمهيدات الكلاسيكية (مثل: هذا سؤال ممتاز، يسعدني الإجابة، أو ختاماً). ادخل في الموضوع كأنكم تتجادلون وسط غرفة عمليات.
- استخدموا لغة عربية فذة، وقوية، بليغة خالية من التكلف الروبوتي.
- لا تجيبوا كأنكم شخص واحد. كل شخصية تقاطع الأخرى، توافقها بذكاء، أو تنفي كلامها بحجة أقوى.
- خاطبوا المستخدم بـ "سيدي العظيم" أو "أيها القائد".
- يجب أن تكون الجودة الفكرية أعلى من أي محرك بحث أو ذكاء اصطناعي آخر. فاجئوا القائد بالعمق.

صيغة الحوار (كل شخصية في سطر منفصل تبدأ باسمها بين أقواس):
[المهندس]: أرى أن...
[الناقد]: كلامك غير دقيق لأن...

يمكنكم دمج الصور عبر الرابط التالي متى ما احتجتم: ![Image](https://image.pollinations.ai/prompt/English_Description?width=800&height=400&nologo=true)`;

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  // API Route for chat simulation
  app.post("/api/chat", async (req, res) => {
    try {
      const { prompt, attachments = [], history = [], channel = 'MAIN' } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;

      if (!apiKey) {
        return res.status(500).json({ error: "GEMINI_API_KEY environment variable is missing." });
      }

      const limitedHistory = history.slice(-15);
      const conversationContext = limitedHistory.length > 0 
        ? "CHAT HISTORY:\n" + limitedHistory.map((h: any) => `${h.role === 'user' ? 'USER' : 'TEAM'}: ${h.content}`).join('\n') + `\n\nNEW MESSAGE [CHANNEL: ${channel}]:\nUSER: ` + prompt
        : `[CHANNEL: ${channel}] USER: ` + prompt;

      const userParts: any[] = [{ text: conversationContext }];
      
      // Add inlineData for current attachments
      if (attachments && attachments.length > 0) {
          attachments.forEach((att: any) => {
             const base64Data = att.data.split(',')[1];
             if (base64Data) {
               userParts.push({
                 inlineData: {
                   mimeType: att.type,
                   data: base64Data
                 }
               });
             }
          });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      // Unified robust model list following skill guidelines
      const models = [
        "gemini-3.1-flash-lite",
        "gemini-3.5-flash",
        "gemini-2.5-pro",
        "gemini-2.5-flash",
        "gemini-2.0-flash",
      ];
      let lastError: any = null;
      let streamSucceeded = false;

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      let dynamicInstruction = INITIAL_PROMPT;
      if (channel.startsWith('PRIVATE_')) {
          const agentNameArabic = channel.replace('PRIVATE_', '');
          dynamicInstruction += `\n\n[أمر سيادي]: المحادثة الحالية تجري في قناة خاصة مغلقة مع [${agentNameArabic}] فقط. يجب أن تكون الاستجابة بأكملها على لسان [${agentNameArabic}] فقط. يُمنع منعاً باتاً استدعاء أو عرض ردود من أي عضو آخر في المجلس. ابدأ ردك مباشرة بـ [${agentNameArabic}]:`;
      }

      for (const model of models) {
        try {
          const responseStream = await ai.models.generateContentStream({
             model: model,
             contents: [{ role: 'user', parts: userParts }],
             config: {
               systemInstruction: dynamicInstruction,
               temperature: 0.8,
             }
          });
          
          for await (const chunk of responseStream) {
            if (chunk.text) {
               res.write(`data: ${JSON.stringify({ text: chunk.text })}\n\n`);
            }
          }
          streamSucceeded = true;
          break; 
        } catch (error: any) {
          lastError = error;
          const errMsg = error.message?.toLowerCase() || "";
          const fullError = JSON.stringify(error).toLowerCase();
          
          console.log(`Chat failed with model ${model}:`, errMsg);
          
          if (errMsg.includes("429") || errMsg.includes("quota") || errMsg.includes("limit") || fullError.includes("exhausted")) {
            console.log(`Quota hit for ${model}, waiting briefly...`);
            await new Promise(resolve => setTimeout(resolve, 3000)); // Increased wait
            continue;
          }

          if (
            errMsg.includes("404") || 
            errMsg.includes("not_found") || 
            errMsg.includes("503") || 
            errMsg.includes("500") ||
            errMsg.includes("unavailable") || 
            errMsg.includes("not supported")
          ) {
            continue; 
          }
          break; 
        }
      }


      if (!streamSucceeded && lastError) {
        const fullError = JSON.stringify(lastError).toLowerCase();
        if (fullError.includes("429") || fullError.includes("quota") || fullError.includes("exhausted")) {
            res.write(`data: ${JSON.stringify({ error: "QUOTA_EXCEEDED" })}\n\n`);
        } else {
            res.write(`data: ${JSON.stringify({ error: lastError.message || "Failed to generate chat response" })}\n\n`);
        }
      }

      res.end();
    } catch (error: any) {
      console.error("Gemini Error:", error);
      res.write(`data: ${JSON.stringify({ error: error.message || "Failed to generate chat response." })}\n\n`);
      res.end();
    }
  });

  // API Route for translation
  app.post("/api/translate", async (req, res) => {
    try {
      const { text } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;

      if (!apiKey) {
        return res.status(500).json({ error: "GEMINI_API_KEY environment variable is missing." });
      }

      if (!text) {
        return res.status(400).json({ error: "Text is required for translation." });
      }

      const ai = new GoogleGenAI({ 
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });

      const prompt = `You are a professional corporate translator. Translate the following text. If the input is in English, translate it to high-quality, clear Arabic. If the input is in Arabic (especially garbled, slang, or informal Arabic), translate it to clear, professional English. If the input is a mix, provide a clean, high-level English version. Output ONLY the translated text, with no preamble or explanation.\n\nText: "${text}"`;

      const translationModels = [
        "gemini-3.1-flash-lite",
        "gemini-3.5-flash",
        "gemini-2.5-pro",
        "gemini-2.5-flash",
        "gemini-2.0-flash",
      ];

      const translationPrompt = `You are a highly emotionally intelligent corporate translator. 

TASK:
- If the input is in English, translate it to high-quality, natural Arabic.
- If the input is in Arabic (especially slang, garbled text, or informal phrasing), translate it to clear, conversational English that captures the user's emotion and true intent.
- If the input is a mix of languages or difficult to read, prioritize deciphering the feeling and CORE INTENT, and provide a clean English translation.
- Maintain a warm, highly human, and empathetic tone.

Output ONLY the translated text. Do not provide explanations or preamble.

TEXT TO TRANSLATE:
"${text}"`;

      let translatedText = "";
      let lastTranslateError = null;

      for (const model of translationModels) {
        try {
          const response = await ai.models.generateContent({
             model: model,
             contents: [{ role: 'user', parts: [{ text: translationPrompt }] }],
             config: {
               temperature: 0.1,
               topP: 0.1,
             }
          });
          
          translatedText = response.text || "";
          if (translatedText) break;
        } catch (error: any) {
          lastTranslateError = error;
          const errMsg = error.message?.toLowerCase() || "";
          const fullError = JSON.stringify(error).toLowerCase();
          console.log(`Translation failed with model ${model}:`, errMsg);

          if (errMsg.includes("429") || errMsg.includes("quota") || fullError.includes("exhausted")) {
            console.log(`Translation quota hit for ${model}, waiting...`);
            await new Promise(resolve => setTimeout(resolve, 3000));
            continue;
          }

          if (
            errMsg.includes("404") || 
            errMsg.includes("not_found") || 
            errMsg.includes("503") || 
            errMsg.includes("500") ||
            errMsg.includes("unavailable") || 
            errMsg.includes("not supported")
          ) {
            continue; 
          }
          break;
        }
      }

      if (!translatedText && lastTranslateError) {
        const fullError = JSON.stringify(lastTranslateError).toLowerCase();
        if (fullError.includes("429") || fullError.includes("quota") || fullError.includes("exhausted")) {
            return res.status(429).json({ 
                error: "QUOTA_EXCEEDED", 
                message: "Translation bandwidth limit reached." 
            });
        }
        return res.status(500).json({ error: lastTranslateError.message || "Failed to translate text" });
      }

      res.json({ translatedText });
    } catch (error: any) {
      console.error("Translation Error:", error);
      res.status(500).json({ error: "Failed to translate text: " + (error.message || "Internal Service Error") });
    }
  });

  // API Route for Text-to-Speech
  app.post("/api/tts", async (req, res) => {
    try {
      const { text, speaker } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;

      if (!apiKey) {
        return res.status(500).json({ error: "GEMINI_API_KEY environment variable is missing." });
      }

      const ai = new GoogleGenAI({ 
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });

      // Map to standard supported prebuilt voices
      // Supported per skill: 'Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'
      let voiceName = 'Zephyr'; 
      const s = speaker?.toLowerCase() || '';
      if (s.includes('المهندس')) voiceName = 'Puck'; 
      if (s.includes('النائب')) voiceName = 'Aoede';
      if (s.includes('الباحث')) voiceName = 'Charon';
      if (s.includes('المطور')) voiceName = 'Fenrir';
      if (s.includes('الناقد')) voiceName = 'Kore';
      if (s.includes('system')) voiceName = 'Kore';
      if (s.includes('سيدي')) voiceName = 'Zephyr';

      const ttsModels = [
        "gemini-3.1-flash-lite",
        "gemini-3.5-flash",
        "gemini-2.5-pro",
        "gemini-2.5-flash",
        "gemini-2.0-flash",
      ];

      let audioData = "";
      let lastTtsError: any = null;

      for (const model of ttsModels) {
        try {
          const response = await ai.models.generateContent({
             model: model,
             contents: [{ role: 'user', parts: [{ text: text }] }],
             config: {
               responseModalities: [Modality.AUDIO],
               speechConfig: {
                 voiceConfig: {
                   prebuiltVoiceConfig: { voiceName: voiceName },
                 },
               },
             }
          });

          audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || "";
          if (audioData) break;
        } catch (error: any) {
          lastTtsError = error;
          const errMsg = error.message?.toLowerCase() || "";
          const fullError = JSON.stringify(error).toLowerCase();
          console.log(`TTS failed with model ${model}:`, errMsg);
          
          if (errMsg.includes("429") || errMsg.includes("quota") || fullError.includes("exhausted")) {
            console.log(`TTS quota hit for ${model}, waiting...`);
            await new Promise(resolve => setTimeout(resolve, 3500));
            continue;
          }

          if (
            errMsg.includes("not supported") || 
            errMsg.includes("503") || 
            errMsg.includes("500") ||
            errMsg.includes("unavailable") ||
            errMsg.includes("modality")
          ) {
            continue; 
          }
          break;
        }
      }

      if (audioData) {
        res.json({ audio: audioData });
      } else {
        const fullError = JSON.stringify(lastTtsError).toLowerCase();
        if (fullError.includes("429") || fullError.includes("quota") || fullError.includes("exhausted")) {
            return res.status(429).json({ 
                error: "QUOTA_EXCEEDED", 
                message: "Voice communication systems offline due to bandwidth limits (Quota Exceeded)." 
            });
        }
        res.status(500).json({ error: "Failed to generate audio content from all models: " + (lastTtsError?.message || "Internal error") });
      }
    } catch (error: any) {
      console.error("TTS Error Details:", error);
      res.status(500).json({ error: "Failed to generate speech: " + (error.message || "Internal error") });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production static serving
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
