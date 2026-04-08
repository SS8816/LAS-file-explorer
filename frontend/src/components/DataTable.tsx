import { useState, useMemo, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getWellData, getCurveStatistics } from '../services/api';
import { Well, WellCurve } from '../types';
import { LoadingSpinner } from './ui/LoadingSpinner';
import { ChevronUpIcon, ChevronDownIcon } from './ui/Icons';

interface Props {
  wellId: string;
  well: Well;
  curves: WellCurve[];
}

type SortDirection = 'asc' | 'desc' | null;

const DataTable = ({ wellId, well, curves }: Props) => {
  const rowsPerPage = 100;
  const totalRows = Math.ceil((well.stop_depth - well.start_depth) / well.step);
  const totalPages = Math.ceil(totalRows / rowsPerPage);

  const [currentPage, setCurrentPage] = useState(1);
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);
  // Show all columns by default (user can hide via dropdown)
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(
    new Set(curves.map(c => c.name))
  );
  const [jumpToDepthStart, setJumpToDepthStart] = useState('');
  const [jumpToDepthEnd, setJumpToDepthEnd] = useState('');
  const [jumpError, setJumpError] = useState<string | null>(null);

  const [showColumnsDropdown, setShowColumnsDropdown] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setShowColumnsDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Calculate depth range for current page
  const startDepth = well.start_depth + (currentPage - 1) * rowsPerPage * well.step;
  const endDepth = Math.min(startDepth + rowsPerPage * well.step, well.stop_depth);

  // Fetch data for current page
  const { data, isLoading } = useQuery({
    queryKey: ['wellDataTable', wellId, currentPage, Array.from(visibleColumns).sort().join(',')],
    queryFn: () => getWellData(wellId, Array.from(visibleColumns), startDepth, endDepth),
  });

  // Fetch anomaly data for highlighting
  const { data: anomalyData } = useQuery({
    queryKey: ['anomalyData', wellId, Array.from(visibleColumns)],
    queryFn: () => getCurveStatistics(wellId, Array.from(visibleColumns)),
  });

  // Build anomaly lookup map for fast checking
  const anomalyMap = useMemo(() => {
    const map = new Map<string, Set<number>>();
    if (anomalyData) {
      anomalyData.forEach((stat: any) => {
        const depths = new Set<number>(
          (stat.anomalies || []).map((a: any) => Math.round(a.depth) as number)
        );
        map.set(stat.curve_name, depths);
      });
    }
    return map;
  }, [anomalyData]);

  // Sort data if needed
  const sortedData = useMemo(() => {
    if (!data?.data || !sortColumn || !sortDirection) return data?.data || [];

    return [...data.data].sort((a, b) => {
      let aVal, bVal;

      if (sortColumn === 'depth') {
        aVal = a.depth;
        bVal = b.depth;
      } else {
        aVal = a.values[sortColumn] ?? -Infinity;
        bVal = b.values[sortColumn] ?? -Infinity;
      }

      if (sortDirection === 'asc') {
        return aVal - bVal;
      } else {
        return bVal - aVal;
      }
    });
  }, [data, sortColumn, sortDirection]);

  // Handle column sort
  const handleSort = (column: string) => {
    if (sortColumn === column) {
      // Cycle through: asc -> desc -> null
      if (sortDirection === 'asc') {
        setSortDirection('desc');
      } else if (sortDirection === 'desc') {
        setSortColumn(null);
        setSortDirection(null);
      }
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  // Toggle column visibility
  const toggleColumn = (curveName: string) => {
    const newVisible = new Set(visibleColumns);
    if (newVisible.has(curveName)) {
      newVisible.delete(curveName);
    } else {
      newVisible.add(curveName);
    }
    setVisibleColumns(newVisible);
  };

  // Jump to specific depth range
  const handleJumpToDepth = () => {
    const start = parseFloat(jumpToDepthStart);
    const end = parseFloat(jumpToDepthEnd);

    if (isNaN(start) || isNaN(end)) {
      setJumpError('Please enter valid depth values');
      return;
    }

    if (start < well.start_depth || end > well.stop_depth) {
      setJumpError(`Depth must be between ${well.start_depth} and ${well.stop_depth}`);
      return;
    }

    setJumpError(null);
    // Calculate which page contains this depth
    const page = Math.floor((start - well.start_depth) / (rowsPerPage * well.step)) + 1;
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  // Export to CSV
  const exportToCSV = () => {
    if (!sortedData.length) return;

    // Build CSV header
    const headers = ['Depth', ...Array.from(visibleColumns)];
    let csv = headers.join(',') + '\n';

    // Build CSV rows
    sortedData.forEach(row => {
      const values = [
        row.depth.toFixed(2),
        ...Array.from(visibleColumns).map(curve => {
          const val = row.values[curve];
          return val !== undefined && val !== null ? val.toFixed(4) : '';
        })
      ];
      csv += values.join(',') + '\n';
    });

    // Download
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${well.name}_page${currentPage}_${startDepth}-${endDepth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Check if value is anomaly
  const isAnomaly = (depth: number, curveName: string): boolean => {
    const curveAnomalies = anomalyMap.get(curveName);
    return curveAnomalies ? curveAnomalies.has(Math.round(depth)) : false;
  };

  return (
    <div className="space-y-4">
      {/* Info Banner */}
      {!isLoading && data && (
        <div className="bg-gray-50 border rounded-lg p-3" style={{ borderColor: '#B1ADA1' }}>
          <p className="text-sm text-gray-800">
            <strong>Page {currentPage} of {totalPages}</strong> -
            Showing {data.data.length} rows
            (Depth: {startDepth.toFixed(2)} to {endDepth.toFixed(2)} ft) -
            {visibleColumns.size} columns visible
          </p>
        </div>
      )}

      {/* Controls */}
      <div className="rounded-lg p-4" style={{ background: '#F7F5F2', border: '1px solid #B1ADA1' }}>
        <div className="flex flex-wrap gap-4 items-end">
          {/* Jump to Depth */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Jump to Depth Range
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                placeholder="Start"
                value={jumpToDepthStart}
                onChange={(e) => { setJumpToDepthStart(e.target.value); setJumpError(null); }}
                className="w-24 px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <span className="self-center text-gray-500">to</span>
              <input
                type="number"
                placeholder="End"
                value={jumpToDepthEnd}
                onChange={(e) => { setJumpToDepthEnd(e.target.value); setJumpError(null); }}
                className="w-24 px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={handleJumpToDepth}
                className="px-3 py-1.5 text-sm text-white rounded transition-colors"
                style={{ background: '#C15F3C' }}
                onMouseOver={(e) => (e.currentTarget.style.background = '#A44F30')}
                onMouseOut={(e) => (e.currentTarget.style.background = '#C15F3C')}
              >
                Go
              </button>
            </div>
            {jumpError && <p className="text-xs text-red-600 mt-1">{jumpError}</p>}
          </div>

          {/* Export CSV */}
          <button
            onClick={exportToCSV}
            disabled={!sortedData.length}
            className="px-4 py-1.5 text-sm text-white rounded disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
            style={!sortedData.length ? undefined : { background: '#C15F3C' }}
            onMouseOver={(e) => { if (sortedData.length) e.currentTarget.style.background = '#A44F30'; }}
            onMouseOut={(e) => { if (sortedData.length) e.currentTarget.style.background = '#C15F3C'; }}
          >
            Export to CSV
          </button>

          {/* Column Visibility */}
          <div className="ml-auto relative" ref={popoverRef}>
            <button
              onClick={() => setShowColumnsDropdown(!showColumnsDropdown)}
              title="Select which curve columns to display in the table"
              className="px-4 py-1.5 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors flex items-center gap-1"
            >
              Columns ({visibleColumns.size}/{curves.length}) {showColumnsDropdown ? <ChevronUpIcon /> : <ChevronDownIcon />}
            </button>
            {showColumnsDropdown && (
              <div className="absolute right-0 mt-2 w-64 rounded-lg shadow-lg z-10 max-h-96 flex flex-col" style={{ background: '#F7F5F2', border: '1px solid #B1ADA1' }}>
                <div className="p-3 rounded-t-lg" style={{ borderBottom: '1px solid #B1ADA1', background: '#F4F3EE' }}>
                  <p className="text-xs text-gray-600 mb-2">Select which curve columns to display in the table</p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setVisibleColumns(new Set(curves.map(c => c.name)))}
                      className="flex-1 px-2 py-1.5 text-xs rounded transition-colors font-medium"
                      style={visibleColumns.size === curves.length ? { background: '#C15F3C', color: 'white' } : { background: '#F3F4F6', color: '#4B5563' }}
                    >
                      All
                    </button>
                    <button
                      onClick={() => setVisibleColumns(new Set())}
                      className="flex-1 px-2 py-1.5 text-xs rounded transition-colors font-medium"
                      style={visibleColumns.size === 0 ? { background: '#C15F3C', color: 'white' } : { background: '#F3F4F6', color: '#4B5563' }}
                    >
                      None
                    </button>
                  </div>
                </div>
                <div className="p-2 overflow-y-auto">
                  {curves.map(curve => (
                    <label
                      key={curve.id}
                      className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={visibleColumns.has(curve.name)}
                        onChange={() => toggleColumn(curve.name)}
                        className="w-4 h-4 rounded text-[#C15F3C] focus:ring-[#C15F3C]"
                      />
                      <span className="text-sm text-gray-900">{curve.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg overflow-hidden" style={{ background: '#F7F5F2', border: '1px solid #B1ADA1' }}>
        {isLoading ? (
          <div className="p-8">
            <LoadingSpinner message="Loading data..." />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead style={{ background: '#F7F5F2', borderBottom: '2px solid #B1ADA1' }}>
                  <tr>
                    <th
                      onClick={() => handleSort('depth')}
                      className="px-4 py-3 text-left cursor-pointer hover:bg-gray-100 transition-colors sticky left-0"
                      style={{ background: '#F7F5F2', fontSize: 11, fontWeight: 600, letterSpacing: '0.8px', textTransform: 'uppercase', color: '#6B6760' }}
                    >
                      <div className="flex items-center gap-1">
                        Depth (ft)
                        {sortColumn === 'depth' && (
                          sortDirection === 'asc' ? <ChevronUpIcon /> : <ChevronDownIcon />
                        )}
                      </div>
                    </th>
                    {Array.from(visibleColumns).map(curveName => (
                      <th
                        key={curveName}
                        onClick={() => handleSort(curveName)}
                        className="px-4 py-3 text-left cursor-pointer hover:bg-gray-100 transition-colors whitespace-nowrap"
                        style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.8px', textTransform: 'uppercase', color: '#6B6760' }}
                      >
                        <div className="flex items-center gap-1">
                          {curveName}
                          {sortColumn === curveName && (
                            sortDirection === 'asc' ? <ChevronUpIcon /> : <ChevronDownIcon />
                          )}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sortedData.map((row, idx) => (
                    <tr
                      key={idx}
                      className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-4 py-2 font-medium sticky left-0" style={{ color: '#1C1A17', background: '#F7F5F2' }}>
                        {row.depth.toFixed(2)}
                      </td>
                      {Array.from(visibleColumns).map(curveName => {
                        const value = row.values[curveName];
                        const hasAnomaly = isAnomaly(row.depth, curveName);

                        return (
                          <td
                            key={curveName}
                            className="px-4 py-2"
                            style={hasAnomaly ? { background: '#FDF0EB', color: '#A44F30', fontWeight: 500 } : { color: '#1C1A17' }}
                            title={hasAnomaly ? 'Anomaly detected' : ''}
                          >
                            {value !== undefined && value !== null
                              ? value.toFixed(4)
                              : '-'}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="border-t px-4 py-3" style={{ borderColor: '#B1ADA1', background: '#F7F5F2' }}>
              <div className="flex items-center justify-between">
                <div style={{ fontSize: 12, color: '#6B6760' }}>
                  Showing rows {(currentPage - 1) * rowsPerPage + 1} to{' '}
                  {Math.min(currentPage * rowsPerPage, totalRows)} of {totalRows.toLocaleString()}
                  <span className="ml-2" style={{ color: '#B1ADA1' }}>
                    (Depth: {startDepth.toFixed(2)} - {endDepth.toFixed(2)} ft)
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    First
                  </button>
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Previous
                  </button>

                  <span className="px-3 py-1" style={{ fontSize: 12, color: '#6B6760' }}>
                    Page {currentPage} of {totalPages}
                  </span>

                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Next
                  </button>
                  <button
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Last
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default DataTable;