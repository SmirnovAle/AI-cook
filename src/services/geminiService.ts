import { GoogleGenAI, Type, GenerateContentResponse, Modality } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

export const getAI = () => {
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set");
  }
  return new GoogleGenAI({ apiKey });
};

export interface UserPreferences {
  dietary: string[];
  allergies: string[];
  focus: 'speed' | 'taste' | 'beauty';
  custom: string[];
}

export const analyzeIngredients = async (
  base64Image: string,
  preferences: UserPreferences
) => {
  const ai = getAI();
  const prompt = `
    Ты - профессиональный шеф-повар "AI-Кулинар". 
    Проанализируй это изображение продуктов и предложи 3 варианта блюд, которые можно приготовить.
    
    Предпочтения пользователя:
    - Диета: ${preferences.dietary.join(", ") || "Нет"}
    - Аллергии: ${preferences.allergies.join(", ") || "Нет"}
    - Акцент: ${preferences.focus === 'speed' ? 'Скорость (быстро и просто)' : preferences.focus === 'taste' ? 'Вкус (максимальное наслаждение)' : 'Красота (ресторанная подача)'}
    - Дополнительно: ${preferences.custom.join(", ") || "Нет"}

    Для каждого блюда укажи:
    1. Название
    2. Список необходимых ингредиентов (отметь те, которых нет на фото, если они нужны)
    3. Краткое описание процесса приготовления.
    
    Отвечай на русском языке в формате Markdown.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image.split(",")[1] || base64Image,
            },
          },
        ],
      },
    ],
  });

  return response.text;
};

export const chatWithCook = async (
  message: string,
  history: { role: "user" | "model"; parts: { text: string }[] }[],
  preferences: UserPreferences
) => {
  const ai = getAI();
  const chat = ai.chats.create({
    model: "gemini-3-flash-preview",
    config: {
      systemInstruction: `Ты - AI-Кулинар, дружелюбный и экспертный шеф-повар. Помогаешь пользователям с рецептами. 
      Всегда учитывай предпочтения: Диета: ${preferences.dietary.join(", ")}, Аллергии: ${preferences.allergies.join(", ")}, Акцент: ${preferences.focus}.
      Отвечай кратко, но информативно. Используй Markdown.`,
    },
    history: history,
  });

  const response = await chat.sendMessage({ message });
  return response.text;
};

export const generateSpeech = async (text: string) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });

  return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
};
