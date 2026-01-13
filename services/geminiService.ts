
import { GoogleGenAI, GenerateContentResponse, Chat } from "@google/genai";
import { ImageSize, Complexity, ArtStyle } from "../types";

// Standardize on the most accessible models to prevent Permission Denied errors
const IMAGE_MODEL_FLASH = 'gemini-2.5-flash-image';
const IMAGE_MODEL_PRO = 'gemini-3-pro-image-preview';
const TEXT_MODEL = 'gemini-3-flash-preview';

/**
 * Uses Gemini Pro to turn a simple child's theme into a detailed professional art prompt.
 */
export const enhancePrompt = async (theme: string, style: ArtStyle): Promise<string> => {
  // Always create a new instance right before the call to get the latest API key
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: TEXT_MODEL,
    contents: `Transform this coloring book theme into a detailed visual description for an image generator. 
    Theme: "${theme}"
    Style: ${style}
    Instructions: Keep it simple enough for a child's coloring book but describe specific characters and background elements. 
    Output ONLY the enhanced visual description, no extra text.`,
  });
  return response.text || theme;
};

export const generateColoringPage = async (
  theme: string, 
  size: ImageSize, 
  complexity: Complexity,
  style: ArtStyle = 'classic'
): Promise<string> => {
  // Always create a new instance right before the call
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Upgrade to Pro for high-quality (2K/4K) requests as per guidelines
  const model = (size === '2K' || size === '4K') ? IMAGE_MODEL_PRO : IMAGE_MODEL_FLASH;

  const stylePrompts = {
    classic: "Clean, professional line art with varied line weights.",
    mandala: "Incorporate intricate repetitive patterns and symmetrical geometric shapes.",
    cartoon: "Bold, thick lines with cute, expressive characters and simple shapes.",
    'thick-lines': "Ultra-thick bold outlines, huge open spaces, zero fine details."
  };

  const complexityInstructions = complexity === 'toddler' 
    ? "EXTREMELY SIMPLE. Huge shapes. Thickest lines possible. No small gaps. Perfect for 2-year-olds."
    : "Standard complexity. Some background detail. Normal coloring book lines.";

  const prompt = `[COLORING BOOK PAGE] 
  Subject: ${theme}. 
  Style: ${stylePrompts[style]}
  Quality: High-contrast pure black and white line art. 
  Background: Solid white.
  Rules: NO shading, NO colors, NO gray tones, NO gradients, NO solid black fills, NO text, NO labels. 
  Constraints: ${complexityInstructions}`;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
          // imageSize is only available for gemini-3-pro-image-preview
          ...(model === IMAGE_MODEL_PRO ? { imageSize: size } : {})
        }
      },
    });

    const candidate = response.candidates?.[0];
    if (!candidate) throw new Error("The Magic Ink dried up! No response.");

    // Iterate through all parts to find the image part
    for (const part of candidate.content.parts) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }

    throw new Error("Magic failed. No image found!");
  } catch (error: any) {
    if (error.message?.includes("403")) {
      throw new Error("ACCESS_DENIED: Please ensure your API key is from a project with Billing enabled.");
    }
    // Handle the requested entity not found error by prompting for a new key
    if (error.message?.includes("Requested entity was not found")) {
      throw new Error("API_KEY_INVALID: The selected API key is invalid or lacks necessary permissions.");
    }
    throw error;
  }
};

export const createColoringChat = (): Chat => {
  // Always create a new instance right before the call
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  return ai.chats.create({
    model: TEXT_MODEL,
    config: {
      systemInstruction: "You are the 'Doodle Wizard'. Help kids create coloring themes. Use emojis. If they speak Hindi, reply in a mix of Hindi and English. Be fun and encouraging!",
    },
  });
};

export const transcribeVoiceToTheme = async (audioBlob: Blob): Promise<string> => {
  // Always create a new instance right before the call
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const reader = new FileReader();
  const base64Promise = new Promise<string>((resolve) => {
    reader.onloadend = () => {
      const base64 = (reader.result as string).split(',')[1];
      resolve(base64);
    };
  });
  reader.readAsDataURL(audioBlob);
  const base64Data = await base64Promise;

  const response = await ai.models.generateContent({
    model: TEXT_MODEL,
    contents: {
      parts: [
        { inlineData: { data: base64Data, mimeType: 'audio/webm' } },
        { text: "What coloring book theme did the child say? Return ONLY the theme description, max 8 words." }
      ]
    }
  });

  return response.text || "A magic dragon";
};
