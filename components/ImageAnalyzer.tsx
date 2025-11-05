
import React, { useState } from 'react';
import { analyzeImage, fileToBase64 } from '../services/geminiService.ts';
import type { ImageFile } from '../types';
import FileUpload from './FileUpload.tsx';
import Spinner from './Spinner.tsx';

const ImageAnalyzer: React.FC = () => {
  const [sourceFile, setSourceFile] = useState<ImageFile | null>(null);
  const [sourceImageUrl, setSourceImageUrl] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = async (file: File) => {
    setAnalysis(null);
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

  const handleAnalyzeImage = async () => {
    if (!sourceFile) return;
    setIsLoading(true);
    setError(null);
    setAnalysis(null);
    try {
      const resultText = await analyzeImage(sourceFile);
      setAnalysis(resultText);
    } catch (err: any) {
      setError(err.message || 'An unknown error occurred during image analysis.');
    } finally {
      setIsLoading(false);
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
        <h3 className="text-xl font-semibold mb-1 text-indigo-400">Step 1: Upload an Image</h3>
        <p className="text-gray-400 mb-4">Select an image you want to analyze.</p>
        <FileUpload onFileSelect={handleFileSelect} label="Select Image" disabled={isLoading} />
      </div>

      {sourceFile && (
        <div className="p-6 bg-gray-800/50 rounded-2xl border border-gray-700 shadow-lg">
          <h3 className="text-xl font-semibold mb-1 text-indigo-400">Step 2: Analyze</h3>
          <p className="text-gray-400 mb-4">Click the button to get a detailed analysis of the image from Gemini.</p>
            <button
              onClick={handleAnalyzeImage}
              disabled={isLoading || !sourceFile}
              className="w-full bg-green-600 text-white font-semibold py-3 px-6 rounded-lg hover:bg-green-700 disabled:bg-gray-500 disabled:cursor-not-allowed flex items-center justify-center transition-colors duration-200"
            >
              {isLoading ? <Spinner /> : 'Analyze Image'}
            </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8 items-start">
        {sourceImageUrl && (
          <div className="space-y-2">
            <h4 className="text-lg font-medium text-center text-gray-300">Your Image</h4>
            <img src={sourceImageUrl} alt="Source" className="rounded-lg w-full aspect-square object-cover border-2 border-gray-700" />
          </div>
        )}
        {(isLoading && !analysis) && (
          <div className="flex justify-center items-center h-full">
            <Spinner />
          </div>
        )}
        {analysis && (
          <div className="space-y-2">
            <h4 className="text-lg font-medium text-center text-green-400">AI Analysis</h4>
            <div className="p-4 bg-gray-900 border border-gray-600 rounded-lg min-h-[200px]">
              <p className="text-gray-300 whitespace-pre-wrap">{analysis}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ImageAnalyzer;