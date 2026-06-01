import { useState } from 'react';
import { Upload, Wand2, Download, X, Image as ImageIcon } from 'lucide-react';

function AIEditor() {
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState('image-to-image');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(file);
        setPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEdit = async () => {
    if (!image || !prompt) {
      setError('Please upload an image and enter a prompt');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/ai-edit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: preview,
          prompt,
          mode
        })
      });
      const data = await response.json();
      if (data.success) {
        setResult(data.result);
      } else {
        setError(data.error || 'Failed to edit image');
      }
    } catch (err) {
      setError('Error editing image. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (result) {
      const link = document.createElement('a');
      link.href = result;
      link.download = 'ai-edited-image.png';
      link.click();
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white p-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2">AI Photo Editor</h1>
          <p className="text-gray-400">Transform your images with AI-powered editing</p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Upload Section */}
          <div className="bg-[#1a1a1a] rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Upload size={20} />
              Upload Image
            </h2>
            
            {!preview ? (
              <div className="border-2 border-dashed border-gray-600 rounded-xl p-12 text-center hover:border-primary cursor-pointer transition-colors">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  id="image-upload"
                />
                <label htmlFor="image-upload" className="cursor-pointer">
                  <ImageIcon size={48} className="mx-auto mb-4 text-gray-400" />
                  <p className="text-gray-400">Click or drag to upload an image</p>
                </label>
              </div>
            ) : (
              <div className="relative">
                <img src={preview} alt="Preview" className="w-full rounded-xl" />
                <button
                  onClick={() => { setImage(null); setPreview(null); }}
                  className="absolute top-2 right-2 bg-red-500 p-2 rounded-full hover:bg-red-600 transition-colors"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {/* Mode Selection */}
            <div className="mt-6">
              <h3 className="font-bold mb-3">Edit Mode</h3>
              <div className="flex gap-4">
                <button
                  onClick={() => setMode('image-to-image')}
                  className={`flex-1 py-3 px-4 rounded-xl transition-colors ${
                    mode === 'image-to-image' ? 'bg-primary' : 'bg-gray-700 hover:bg-gray-600'
                  }`}
                >
                  Image to Image
                </button>
                <button
                  onClick={() => setMode('text-to-image')}
                  className={`flex-1 py-3 px-4 rounded-xl transition-colors ${
                    mode === 'text-to-image' ? 'bg-primary' : 'bg-gray-700 hover:bg-gray-600'
                  }`}
                >
                  Text to Image
                </button>
              </div>
            </div>

            {/* Prompt Input */}
            <div className="mt-6">
              <h3 className="font-bold mb-3">Prompt</h3>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe how you want to edit the image..."
                className="w-full bg-[#0a0a0a] border border-gray-700 rounded-xl p-4 text-white placeholder-gray-500 resize-none h-32 focus:outline-none focus:border-primary"
              />
            </div>

            {/* Generate Button */}
            <button
              onClick={handleEdit}
              disabled={loading || !image || !prompt}
              className="w-full mt-6 bg-primary hover:bg-primary/80 disabled:bg-gray-700 disabled:cursor-not-allowed py-4 rounded-xl font-bold transition-colors flex items-center justify-center gap-2"
            >
              {loading ? (
                <>Processing...</>
              ) : (
                <>
                  <Wand2 size={20} />
                  Generate
                </>
              )}
            </button>

            {error && (
              <div className="mt-4 bg-red-500/20 border border-red-500 text-red-400 p-4 rounded-xl">
                {error}
              </div>
            )}
          </div>

          {/* Result Section */}
          <div className="bg-[#1a1a1a] rounded-2xl p-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <ImageIcon size={20} />
              Result
            </h2>
            
            {result ? (
              <div>
                <img src={result} alt="Result" className="w-full rounded-xl mb-4" />
                <button
                  onClick={handleDownload}
                  className="w-full bg-primary hover:bg-primary/80 py-3 rounded-xl font-bold transition-colors flex items-center justify-center gap-2"
                >
                  <Download size={20} />
                  Download
                </button>
              </div>
            ) : (
              <div className="border-2 border-dashed border-gray-600 rounded-xl p-12 text-center">
                <ImageIcon size={48} className="mx-auto mb-4 text-gray-600" />
                <p className="text-gray-600">Your edited image will appear here</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AIEditor;
