import React, { useState } from 'react';
import { generateProductMockup, combineImagesWithPrompt, fileToBase64 } from '../services/geminiService';
import type { ImageFile } from '../types';
import FileUpload from './FileUpload';
import Spinner from './Spinner';

const MAX_RETRIES = 3;
const RETRY_BASE_MS = 800;

const retryWithBackoff = async <T,>(
  fn: () => Promise<T>,
  retries = MAX_RETRIES
): Promise<T> => {
  let attempt = 0;
  let lastErr: any;
  while (attempt <= retries) {
    try {
      return await fn();
    } catch (err: any) {
      lastErr = err;
      const message = (err && err.message) ? err.message.toLowerCase() : '';
      const isTransient = message.includes('429') || message.includes('resource_exhausted') || message.includes('busy');
      if (!isTransient) throw err;
      if (attempt === retries) break;
      const delay = RETRY_BASE_MS * Math.pow(2, attempt);
      await new Promise((r) => setTimeout(r, delay));
      attempt++;
    }
  }
  throw lastErr;
};

const ProductMockup: React.FC = () => {
  const [mockupPrompt, setMockupPrompt] = useState<string>('a white coffee mug');
  const [editPrompt, setEditPrompt] = useState<string>('place the logo on the center of the mug');
  const [logoFile, setLogoFile] = useState<ImageFile | null>(null);
  const [mockupImage, setMockupImage] = useState<string | null>(null);
  const [finalImage, setFinalImage] = useState<string | null>(null);

  const [isLoadingMockup, setIsLoadingMockup] = useState<boolean>(false);
  const [isCombining, setIsCombining] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateMockup = async () => {
    if (!mockupPrompt) return;
    setIsLoadingMockup(true);
    setError(null);
    setMockupImage(null);
    setFinalImage(null);
    setLogoFile(null);
    try {
      const imageUrl = await retryWithBackoff(() => generateProductMockup(mockupPrompt));
      setMockupImage(imageUrl);
    } catch (err: any) {
      setError(err?.message || 'The service is busy. Please try again in a minute.');
    } finally {
      setIsLoadingMockup(false);
    }
  };

  const handleLogoSelect = async (file: File) => {
    try {
      const base64Data = await fileToBase64(file);
      setLogoFile({ data: base64Data, mimeType: file.type });
    } catch (err) {
      setError('Failed to read logo file.');
    }
  };

  const handleCombineImages = async () => {
    if (!mockupImage || !logoFile || !editPrompt) return;
    setIsCombining(true);
    setError(null);
    setFinalImage(null);
    try {
      const baseMockupImage = mockupImage.split(',')[1];
      const mockupMimeType = mockupImage.match(/data:(.*);/)?.[1] || 'image/jpeg';
      const resultUrl = await retryWithBackoff(() =>
        combineImagesWithPrompt(
          { data: baseMockupImage, mimeType: mockupMimeType },
          logoFile,
          editPrompt
        )
      );
      setFinalImage(resultUrl);
    } catch (err: any) {
      setError(err?.message || 'The service is busy. Please try again in a minute.');
    } finally {
      setIsCombining(false);
    }
  };

  return (
    <div className="space-y-8">
      {error && (
        <div className="bg-red-900 border border-red-700 text-red-200 px-4 py-3 rounded-lg" role="alert">
          <p>{error}</p>
        </div>
      )}

      <div className="p-6 bg-gray-800/50 rounded-2xl border border-gray-700 shadow-lg">
        <h3 className="text-xl font-semibold mb-1 text-indigo-400">Step 1: Generate a Product Mockup</h3>
        <p className="text-gray-400 mb-4">Describe the product you want to create a mockup for (e.g., "a black t-shirt", "a stainless steel water bottle").</p>
        <div className="flex flex-col sm:flex-row gap-4">
          <input
            type="text"
            value={mockupPrompt}
            onChange={(e) => setMockupPrompt(e.target.value)}
            placeholder="e.g., a white coffee mug"
            className="flex-grow bg-gray-900 border border-gray-600 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            disabled={isLoadingMockup}
          />
          <button
            onClick={handleGenerateMockup}
            disabled={isLoadingMockup || !mockupPrompt}
            className="bg-indigo-600 text-white font-semibold py-3 px-6 rounded-lg hover:bg-indigo-700 disabled:bg-gray-500 disabled:cursor-not-allowed flex items-center justify-center transition-colors duration-200"
          >
            {isLoadingMockup ? <Spinner /> : 'Generate Mockup'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 items-start">
        {mockupImage && (
          <div className="p-4 bg-gray-800/50 rounded-2xl border border-gray-700">
            <h4 className="text-lg font-medium mb-2 text-gray-300">Generated Mockup</h4>
            <img src={mockupImage} alt="Generated Mockup" className="rounded-lg w-full aspect-square object-cover" />
          </div>
        )}

        {mockupImage && (
          <div className="lg:col-span-2 space-y-8">
            <div className="p-6 bg-gray-800/50 rounded-2xl border border-gray-700 shadow-lg">
              <h3 className="text-xl font-semibold mb-1 text-indigo-400">Step 2: Upload Your Logo</h3>
              <p className="text-gray-400 mb-4">Upload a PNG or JPG file of your logo.</p>
              <div className="flex items-center gap-4">
                <FileUpload onFileSelect={handleLogoSelect} label="Select Logo" disabled={isCombining}/>
                {logoFile && <img src={`data:${logoFile.mimeType};base64,${logoFile.data}`} alt="Logo Preview" className="w-16 h-16 rounded-lg bg-white p-1 object-contain" />}
              </div>
            </div>

            {logoFile && (
              <div className="p-6 bg-gray-800/50 rounded-2xl border border-gray-700 shadow-lg">
                <h3 className="text-xl font-semibold mb-1 text-indigo-400">Step 3: Combine and Create</h3>
                <p className="text-gray-400 mb-4">Describe how to place the logo on the mockup.</p>
                <div className="flex flex-col sm:flex-row gap-4">
                  <input
                    type="text"
                    value={editPrompt}
                    onChange={(e) => setEditPrompt(e.target.value)}
                    placeholder="e.g., place it on the chest"
                    className="flex-grow bg-gray-900 border border-gray-600 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    disabled={isCombining}
                  />
                  <button
                    onClick={handleCombineImages}
                    disabled={isCombining || !editPrompt}
                    className="bg-green-600 text-white font-semibold py-3 px-6 rounded-lg hover:bg-green-700 disabled:bg-gray-500 disabled:cursor-not-allowed flex items-center justify-center transition-colors duration-200"
                  >
                    {isCombining ? <Spinner /> : 'Create Final Mockup'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {finalImage && (
        <div className="p-6 bg-gray-800/50 rounded-2xl border border-gray-700 shadow-lg mt-8">
            <h3 className="text-2xl font-bold mb-4 text-green-400">Your Masterpiece!</h3>
            <img src={finalImage} alt="Final Mockup" className="rounded-lg w-full max-w-lg mx-auto" />
        </div>
      )}
    </div>
  );
};

export default ProductMockup;