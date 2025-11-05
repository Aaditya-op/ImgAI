
import React, { useState } from 'react';
import ProductMockup from './components/ProductMockup.tsx';
import ImageEditor from './components/ImageEditor.tsx';
import ImageAnalyzer from './components/ImageAnalyzer.tsx';

type Mode = 'mockup' | 'editor' | 'analyzer';

const App: React.FC = () => {
  const [mode, setMode] = useState<Mode>('mockup');

  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 font-sans">
      <div className="container mx-auto p-4 sm:p-6 lg:p-8">
        <header className="text-center mb-10">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-500">
            AI Mockup & Image Suite
          </h1>
          <p className="mt-4 max-w-2xl mx-auto text-lg text-gray-400">
            Create stunning product mockups, edit photos, or analyze images with simple text prompts.
          </p>
        </header>

        <div className="flex justify-center mb-8 bg-gray-800/50 p-2 rounded-xl border border-gray-700 max-w-xl mx-auto">
          <button
            onClick={() => setMode('mockup')}
            className={`flex-1 py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors duration-300 ${
              mode === 'mockup' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:bg-gray-700/50'
            }`}
          >
            Product Mockup
          </button>
          <button
            onClick={() => setMode('editor')}
            className={`flex-1 py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors duration-300 ${
              mode === 'editor' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:bg-gray-700/50'
            }`}
          >
            Image Editor
          </button>
          <button
            onClick={() => setMode('analyzer')}
            className={`flex-1 py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors duration-300 ${
              mode === 'analyzer' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:bg-gray-700/50'
            }`}
          >
            Image Analyzer
          </button>
        </div>

        <main>
          {mode === 'mockup' && <ProductMockup />}
          {mode === 'editor' && <ImageEditor />}
          {mode === 'analyzer' && <ImageAnalyzer />}
        </main>
      </div>
    </div>
  );
};

export default App;