import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { getAllWells, deleteWell } from '../services/api';
import { Well } from '../types';

const HomePage = () => {
  const queryClient = useQueryClient();
  const [wellToDelete, setWellToDelete] = useState<Well | null>(null);

  const { data: wells, isLoading, error } = useQuery<Well[]>({
    queryKey: ['wells'],
    queryFn: getAllWells,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteWell,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wells'] });
      setWellToDelete(null);
    },
    onError: (err: any) => {
      alert(`Error deleting well: ${err.message}`);
      setWellToDelete(null);
    }
  });

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-800">Error loading wells: {(error as Error).message}</p>
      </div>
    );
  }

  const handleDeleteClick = (e: React.MouseEvent, well: Well) => {
    e.preventDefault();
    e.stopPropagation();
    setWellToDelete(well);
  };

  const confirmDelete = () => {
    if (wellToDelete) {
      deleteMutation.mutate(wellToDelete.id);
    }
  };

  return (
    <div className="w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Available Wells</h2>
        <Link
          to="/upload"
          className="px-4 py-2 text-white rounded-lg transition-colors"
          style={{ background: '#C15F3C' }}
        >
          Upload New Well
        </Link>
      </div>

      {!wells || wells.length === 0 ? (
        <div className="text-center py-12 rounded-lg" style={{ background: '#F7F5F2', border: '1px solid #B1ADA1' }}>
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
            />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No wells found</h3>
          <p className="mt-1 text-sm text-gray-500">Get started by uploading a LAS file.</p>
          <div className="mt-6">
            <Link
              to="/upload"
              className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white transition-colors"
              style={{ background: '#C15F3C' }}
            >
              Upload LAS File
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {wells.map((well) => (
            <Link
              key={well.id}
              to={`/wells/${well.id}`}
              className="rounded-lg transition-shadow p-6 block relative group"
              style={{ background: '#F7F5F2', border: '1px solid #B1ADA1', boxShadow: '0 1px 3px rgba(177,173,161,0.2)' }}
              onMouseOver={(e) => (e.currentTarget.style.boxShadow = '0 4px 12px rgba(177,173,161,0.35)')}
              onMouseOut={(e) => (e.currentTarget.style.boxShadow = '0 1px 3px rgba(177,173,161,0.2)')}
            >
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-lg font-semibold text-gray-900 pr-8">{well.name}</h3>
                <button 
                  onClick={(e) => handleDeleteClick(e, well)}
                  className="absolute top-4 right-4 p-2 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity hover:text-[#C15F3C] hover:bg-red-50 rounded-full"
                  title="Delete Well"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-1 text-sm text-gray-600">
                <p>
                  <span className="font-medium">Company:</span> {well.company}
                </p>
                <p>
                  <span className="font-medium">Field:</span> {well.field}
                </p>
                <p>
                  <span className="font-medium">Location:</span> {well.location}
                </p>
                <p>
                  <span className="font-medium">Depth Range:</span> {well.start_depth.toFixed(2)} -{' '}
                  {well.stop_depth.toFixed(2)} ft
                </p>
                {well.curve_count !== undefined && (
                  <p>
                    <span className="font-medium">Curves:</span> {well.curve_count}
                  </p>
                )}
                {well.data_point_count !== undefined && (
                  <p>
                    <span className="font-medium">Data Points:</span>{' '}
                    {well.data_point_count.toLocaleString()}
                  </p>
                )}
              </div>
              <div className="mt-4 text-xs text-gray-500">
                Uploaded: {new Date(well.uploaded_at).toLocaleString()}
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {wellToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
          <div className="rounded-2xl shadow-xl p-6 w-full max-w-md" style={{ background: '#F4F3EE', border: '1px solid #B1ADA1' }}>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Delete Well</h3>
            <p className="text-sm text-gray-600 mb-6">
              This will permanently delete the well <strong>{wellToDelete.name}</strong> and its LAS file from all storage. This cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setWellToDelete(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                disabled={deleteMutation.isPending}
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleteMutation.isPending}
                className="px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors flex items-center gap-2"
                style={{ background: '#C15F3C' }}
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HomePage;
