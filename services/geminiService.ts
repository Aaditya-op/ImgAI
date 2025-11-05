
import { GoogleGenAI, Modality } from "@google/genai";
import type { ImageFile } from '../types';

const apiKey = process.env.API_KEY;
if (!apiKey) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey });

/**
 * Checks for specific API errors like rate limiting and returns a user-friendly message.
 * @param err The error object caught from the API call.
 * @returns A user-friendly error message string.
 */
const getApiErrorMessage = (err: any): string => {
  if (err instanceof Error && (err.message.includes('429') || err.message.includes('RESOURCE_EXHAUSTED'))) {
    return "The service is currently busy due to high demand. Please wait a minute and try again.";
  }
  return err instanceof Error ? err.message : 'An unknown error occurred.';
};

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        const parts = result.split(',');
        resolve(parts.length > 1 ? parts[1] : result);
      } else {
        reject(new Error('Failed to read file as data URL.'));
      }
    };
    reader.onerror = (error) => reject(error);
  });
};

const extractImageFromContentResponse = (response: any): string | null => {
  const parts: any[] | undefined = response?.candidates?.[0]?.content?.parts;
  if (Array.isArray(parts)) {
    for (const part of parts) {
      if (part.inlineData?.data && part.inlineData?.mimeType) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
  }
  return null;
};

export const generateProductMockup = async (prompt: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: `photorealistic product mockup of ${prompt}, clean background, professional lighting`,
          },
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    const imageData = extractImageFromContentResponse(response);
    if (imageData) return imageData;
    throw new Error("Image generation failed, no images returned.");
  } catch (err) {
    console.error("Error generating product mockup:", err);
    throw new Error(getApiErrorMessage(err));
  }
};


export const combineImagesWithPrompt = async (
  mockupImage: ImageFile,
  logoImage: ImageFile,
  prompt: string
): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              data: mockupImage.data,
              mimeType: mockupImage.mimeType,
            },
          },
          {
            inlineData: {
              data: logoImage.data,
              mimeType: logoImage.mimeType,
            },
          },
          {
            text: `Using the second image provided as a logo, ${prompt}. Place it realistically on the product in the first image.`,
          },
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    const imageData = extractImageFromContentResponse(response);
    if (imageData) return imageData;
    throw new Error("Image editing failed, no image data in response.");
  } catch (err) {
    console.error("Error combining images:", err);
    throw new Error(getApiErrorMessage(err));
  }
};

export const editImageWithPrompt = async (
  baseImage: ImageFile,
  prompt: string
): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              data: baseImage.data,
              mimeType: baseImage.mimeType,
            },
          },
          {
            text: prompt,
          },
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    const imageData = extractImageFromContentResponse(response);
    if (imageData) return imageData;
    throw new Error("Image editing failed, no image data in response.");
  } catch (err) {
    console.error("Error editing image:", err);
    throw new Error(getApiErrorMessage(err));
  }
};

export const analyzeImage = async (
  image: ImageFile
): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              data: image.data,
              mimeType: image.mimeType,
            },
          },
          {
            text: "Describe this image in detail. What is happening? What are the key objects? What is the mood?",
          },
        ],
      },
    });

    if (response.text) {
      return response.text;
    }

    throw new Error("No analysis text returned from the API.");
  } catch (err) {
    console.error("Error analyzing image:", err);
    throw new Error(getApiErrorMessage(err));
  }
};
