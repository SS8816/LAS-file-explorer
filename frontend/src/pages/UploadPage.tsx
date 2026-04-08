import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { uploadWellFile } from '../services/api';

const UploadPage = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string>('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (!selectedFile.name.toLowerCase().endsWith('.las')) {
        setError('Please select a .las file');
        setFile(null);
        return;
      }
      setFile(selectedFile);
      setError(null);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a file');
      return;
    }

    setUploading(true);
    setError(null);
    setProgress('Uploading file...');

    try {
      setProgress('Processing your file...');
      const response = await uploadWellFile(file);

      setProgress('Complete! Redirecting...');
      setTimeout(() => {
        navigate(`/wells/${response.well.id}`);
      }, 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload file');
      setProgress('');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Upload LAS File</h2>

      <div className="rounded-lg p-6" style={{ background: '#F7F5F2', border: '1px solid #B1ADA1' }}>
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select LAS File
          </label>
          <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dashed rounded-lg transition-colors" style={{ borderColor: '#B1ADA1' }}
            onMouseOver={(e) => (e.currentTarget.style.borderColor = '#C15F3C')}
            onMouseOut={(e) => (e.currentTarget.style.borderColor = '#B1ADA1')}>
            <div className="space-y-1 text-center">
              <svg
                className="mx-auto h-12 w-12 text-gray-400"
                stroke="currentColor"
                fill="none"
                viewBox="0 0 48 48"
              >
                <path
                  d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <div className="flex text-sm text-gray-600">
                <label className="relative cursor-pointer rounded-md font-medium transition-colors" style={{ color: '#C15F3C' }}>
                  <span>Upload a file</span>
                  <input
                    type="file"
                    className="sr-only"
                    accept=".las"
                    onChange={handleFileChange}
                    disabled={uploading}
                  />
                </label>
                <p className="pl-1">or drag and drop</p>
              </div>
              <p className="text-xs text-gray-500">LAS files only</p>
            </div>
          </div>
        </div>

        {file && (
          <div className="mb-4 p-4 rounded-lg" style={{ background: '#F0EDE8', border: '1px solid #B1ADA1' }}>
            <p className="text-sm text-gray-700">
              <span className="font-medium">Selected file:</span> {file.name}
            </p>
            <p className="text-sm text-gray-600">
              Size: {(file.size / 1024).toFixed(2)} KB
            </p>
          </div>
        )}

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {progress && (
          <div className="mb-4 p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-800">{progress}</p>
          </div>
        )}

        <div className="flex gap-4">
          <button
            onClick={handleUpload}
            disabled={!file || uploading}
            className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${!file || uploading
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'text-white'
              }`}
            style={!file || uploading ? undefined : { background: '#C15F3C' }}
            onMouseOver={(e) => { if (file && !uploading) e.currentTarget.style.background = '#A44F30'; }}
            onMouseOut={(e) => { if (file && !uploading) e.currentTarget.style.background = '#C15F3C'; }}
          >
            {uploading ? 'Uploading...' : 'Upload and Process'}
          </button>
          <button
            onClick={() => navigate('/')}
            disabled={uploading}
            className="px-4 py-2 border border-gray-300 rounded-lg font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </div>

      <div className="mt-8 rounded-lg p-6" style={{ background: '#F4F3EE', border: '1px solid #B1ADA1' }}>
        <h3 className="text-lg font-semibold text-gray-900 mb-3">About LAS Files</h3>
        <p className="text-sm text-gray-700 mb-2">
          LAS (Log ASCII Standard) files contain well-log data including depth measurements and
          various curve readings.
        </p>
        <p className="text-sm text-gray-700">
          The system will automatically parse the file, extract well information, curves, and data
          points, and store them for visualization and analysis.
        </p>
      </div>
    </div>
  );
};

export default UploadPage;
