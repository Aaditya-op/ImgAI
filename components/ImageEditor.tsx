import React, { useState } from 'react';
import { editImageWithPrompt, fileToBase64 } from '../services/geminiService';
import type { ImageFile } from '../types';
import FileUpload from './FileUpload';
import Spinner from './Spinner';

const PREDEFINED_FILTERS = [
    { name: 'Vintage', prompt: 'apply a faded, retro, vintage filter' },
    { name: 'B & W', prompt: 'convert the image to a high-contrast black and white photo' },
    { name: 'Sepia', prompt: 'apply a warm, sepia tone filter' },
    { name: 'Cinematic', prompt: 'give the image a dramatic, cinematic look with teal and orange tones' },
];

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

const ImageEditor: React.FC = () => {
  const [sourceFile, setSourceFile] = useState<ImageFile | null>(null);
  const [sourceImageUrl, setSourceImageUrl] = useState<string | null>(null);
  const [editedImage, setEditedImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string>('add a retro, vintage filter');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = async (file: File) => {
    setEditedImage(null);
    setError(null);
    try {
      const base64Data = await fileToBase64(file);
      setSourceFile({ data: base64Data, mimeType: file.type });
      setSourceImageUrl(URL.createObjectURL(file));
    } catch (err) {
      setError('Failed to read the image file.');
      setSourceFile(null);
      setSourceImageUrl(null);
    }
  };

  const handleEditImage = async (overridePrompt?: string) => {
    const currentPrompt = overridePrompt || prompt;
    if (!sourceFile || !currentPrompt) return;
    setIsLoading(true);
    setError(null);
    setEditedImage(null);
    try {
      const resultUrl = await retryWithBackoff(() => editImageWithPrompt(sourceFile, currentPrompt));
      setEditedImage(resultUrl);
    } catch (err: any) {
      setError(err?.message || 'The service is busy. Please try again in a minute.');
    } finally {
      setIsLoading(false);
    }
  };

  const applyQuickFilter = (filterPrompt: string) => {
      if (isLoading || !sourceFile) return;
      setPrompt(filterPrompt);
      handleEditImage(filterPrompt);
  };

  return (
    <div className="space-y-8">
      {error && (
        <div className="bg-red-900 border border-red-700 text-red-200 px-4 py-3 rounded-lg" role="alert">
          <p>{error}</p>
        </div>
      )}

      <div className="p-6 bg-gray-800/50 rounded-2xl border border-gray-700 shadow-lg">
        <h3 className="text-xl font-semibold mb-1 text-indigo-400">Step 1: Upload an Image</h3>
        <p className="text-gray-400 mb-4">Select an image you want to edit.</p>
        <FileUpload onFileSelect={handleFileSelect} label="Select Image" disabled={isLoading} />
      </div>

      {sourceFile && (
        <div className="p-6 bg-gray-800/50 rounded-2xl border border-gray-700 shadow-lg">
          <h3 className="text-xl font-semibold mb-1 text-indigo-400">Step 2: Describe Your Edit</h3>
          <p className="text-gray-400 mb-4">Tell the AI what you want to change. Be descriptive! (e.g., "remove the person in the background", "change the color of the car to red").</p>
          <div className="flex flex-col sm:flex-row gap-4">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., add a retro filter"
              className="flex-grow bg-gray-900 border border-gray-600 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              disabled={isLoading}
            />
            <button
              onClick={() => handleEditImage()}
              disabled={isLoading || !prompt}
              className="bg-green-600 text-white font-semibold py-3 px-6 rounded-lg hover:bg-green-700 disabled:bg-gray-500 disabled:cursor-not-allowed flex items-center justify-center transition-colors duration-200"
            >
              {isLoading ? <Spinner /> : 'Apply Edit'}
            </button>
          </div>
           <div className="mt-6 text-center">
              <p className="text-gray-400 mb-3">Or try a quick filter:</p>
              <div className="flex flex-wrap justify-center gap-3">
                  {PREDEFINED_FILTERS.map(filter => (
                      <button
                          key={filter.name}
                          onClick={() => applyQuickFilter(filter.prompt)}
                          disabled={isLoading || !sourceFile}
                          className="bg-gray-700 text-gray-300 font-medium py-2 px-4 rounded-lg hover:bg-gray-600 disabled:bg-gray-600/50 disabled:cursor-not-allowed disabled:text-gray-500 transition-colors duration-200"
                      >
                          {filter.name}
                      </button>
                  ))}
              </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8">
        {sourceImageUrl && (
          <div className="space-y-2">
            <h4 className="text-lg font-medium text-center text-gray-300">Original</h4>
            <img src={sourceImageUrl} alt="Source" className="rounded-lg w-full aspect-square object-cover border-2 border-gray-700" />
          </div>
        )}
        {editedImage && (
          <div className="space-y-2">
            <h4 className="text-lg font-medium text-center text-green-400">Edited</h4>
            <img src={editedImage} alt="Edited" className="rounded-lg w-full aspect-square object-cover border-2 border-green-700" />
          </div>
        )}
      </div>
    </div>
  );
};

export default ImageEditor;