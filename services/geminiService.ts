
import { GoogleGenAI, Type, GenerateContentResponse, Modality } from "@google/genai";
import { MessagePart, GroundingChunk } from "../types";

// Correct: Use process.env.API_KEY directly as per guidelines
const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Standardized error handler for Gemini API calls.
 * Logs detailed error for developers and returns a user-friendly message.
 */
export const handleApiError = (error: any, context: string): string => {
  console.error(`[GeminiService Error] Context: ${context}`, {
    message: error.message,
    stack: error.stack,
    cause: error.cause,
    raw: error
  });

  const msg = error.message?.toLowerCase() || "";
  if (msg.includes('api_key_invalid') || msg.includes('unauthorized')) {
    return "Authentication failed: The API key provided is invalid or expired.";
  }
  if (msg.includes('quota') || msg.includes('429')) {
    return "Quota exceeded: You've reached the rate limit for this model. Please wait a moment.";
  }
  if (msg.includes('safety') || msg.includes('blocked')) {
    return "Content blocked: The request or response triggered safety filters.";
  }
  if (msg.includes('network') || msg.includes('fetch')) {
    return "Network error: Please check your internet connection and try again.";
  }
  if (msg.includes('not found') || msg.includes('404')) {
    return "Model error: The requested AI model was not found or is currently unavailable.";
  }
  
  return `Service Error: ${error.message || "An unexpected error occurred while processing your request."}`;
};

export const chatWithGeminiStream = async (
  prompt: string,
  history: { role: string; parts: string }[] = [],
  useSearch: boolean = false,
  isTurbo: boolean = true,
  language: string = 'English'
) => {
  const ai = getAI();
  const model = isTurbo ? 'gemini-3-flash-preview' : 'gemini-3-pro-preview';

  return ai.models.generateContentStream({
    model,
    contents: [
      ...history.map(h => ({ role: h.role === 'user' ? 'user' : 'model', parts: [{ text: h.parts }] })),
      { role: 'user', parts: [{ text: prompt }] }
    ],
    config: {
      systemInstruction: isTurbo 
        ? `You are OmniAssist Turbo, a high-performance personal assistant. Always respond in ${language}. Be brief, use markdown, and prioritize speed. Solve problems with direct solutions.`
        : `You are OmniAssist Pro, a sophisticated personal assistant designed for complex reasoning and deep problem-solving. Always respond in ${language}. Use search for accuracy when needed.`,
      tools: useSearch ? [{ googleSearch: {} }] : undefined,
      temperature: 0.7,
    }
  });
};

export const summarizeChatTitle = async (firstMessage: string) => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Generate a short, 3-5 word descriptive title for a conversation starting with this message: "${firstMessage}". Return only the title text, no quotes or extra words.`,
      config: {
        temperature: 0.5,
        maxOutputTokens: 20,
        // Recommended: Disable thinking when setting a small maxOutputTokens for basic tasks
        thinkingConfig: { thinkingBudget: 0 }
      }
    });
    return response.text?.trim() || "New Conversation";
  } catch (e) {
    handleApiError(e, "summarizeChatTitle");
    return "New Conversation";
  }
};

export const generateImage = async (prompt: string) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [{ text: prompt }]
    },
    config: {
      imageConfig: {
        aspectRatio: "1:1"
      }
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  return null;
};

export const textToSpeech = async (text: string, voiceName: string = 'Kore') => {
  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  } catch (error) {
    handleApiError(error, "textToSpeech");
    return null;
  }
};

// Audio Helpers
export function encode(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}
