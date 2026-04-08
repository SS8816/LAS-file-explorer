import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import Plot from 'react-plotly.js';
import { getWellData, getCurveStatistics } from '../services/api';
import { Well, WellCurve } from '../types';
import { CurveInfoCard } from './CurveInfoCard';
import { CrossplotView } from './CrossplotView';
import { LoadingSpinner } from './ui/LoadingSpinner';
import { ChartLineIcon, AlertTriangleIcon } from './ui/Icons';

interface Props {
  wellId: string;
  curves: WellCurve[];
  well: Well;
  selectedCurves: string[];
  onSelectedCurvesChange: (curves: string[]) => void;
}

const WellVisualizationModern = ({ wellId, curves, well, selectedCurves, onSelectedCurvesChange }: Props) => {
  const [startDepth, setStartDepth] = useState<number>(well.start_depth);
  const [endDepth, setEndDepth] = useState<number>(well.stop_depth);
  const [showStats, setShowStats] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  type ViewMode = 'single' | 'multi' | 'crossplot';
  const [viewMode, setViewMode] = useState<ViewMode>('multi');

  // Filter curves based on search query
  const filteredCurves = curves.filter(curve =>
    curve.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Auto-select first curve
  useEffect(() => {
    if (curves.length > 0 && selectedCurves.length === 0) {
      onSelectedCurvesChange([curves[0].name]);
    }
  }, [curves, selectedCurves.length, onSelectedCurvesChange]);

  // Fetch well data for chart
  const { data, isLoading: isLoadingData, error, refetch } = useQuery({
    queryKey: ['wellData', wellId, selectedCurves, startDepth, endDepth],
    queryFn: () => getWellData(wellId, selectedCurves, startDepth, endDepth),
    enabled: selectedCurves.length > 0,
  });

  // Fetch cached statistics
  const { data: statsData, isLoading: isLoadingStats } = useQuery({
    queryKey: ['curveStats', wellId, selectedCurves],
    queryFn: () => getCurveStatistics(wellId, selectedCurves),
    enabled: selectedCurves.length > 0 && showStats,
  });

  const handleCurveToggle = (curveName: string) => {
    const newSelection = selectedCurves.includes(curveName)
      ? selectedCurves.filter((c) => c !== curveName)
      : [...selectedCurves, curveName];
    onSelectedCurvesChange(newSelection);
  };

  const handleSelectAll = () => {
    onSelectedCurvesChange(filteredCurves.map(c => c.name));
  };

  const handleClearAll = () => {
    onSelectedCurvesChange([]);
  };

  const handleApplyDepthRange = () => {
    refetch();
  };

  const handleResetDepthRange = () => {
    setStartDepth(well.start_depth);
    setEndDepth(well.stop_depth);
  };

  // Prepare chart data with conditional axis support
  const colors = [
    '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6',
    '#EC4899', '#14B8A6', '#F97316', '#6366F1', '#84CC16'
  ];

  const chartData = selectedCurves.map((curveName, index) => {
    const yValues = data?.data.map((point) => point.depth) || [];
    const xValues = data?.data.map((point) => point.values[curveName]) || [];

    if (viewMode === 'multi') {
      // Multi-axis: each curve gets its own X-axis
      return {
        x: xValues,
        y: yValues,
        type: 'scatter' as const,
        mode: 'lines' as const,
        name: curveName,
        line: { width: 2, color: colors[index % colors.length] },
        xaxis: `x${index + 1}`,
        yaxis: 'y',
      };
    } else {
      // Single axis: all curves share one X-axis
      return {
        x: xValues,
        y: yValues,
        type: 'scatter' as const,
        mode: 'lines' as const,
        name: curveName,
        line: { width: 2, color: colors[index % colors.length] },
      };
    }
  });

  // Build dynamic layout based on axis mode
  const layout: any = {
    autosize: true,
    margin: { l: 60, r: 40, t: 40, b: viewMode === 'multi' ? 120 : 60 },
    hovermode: 'closest' as const,
    legend: {
      orientation: 'h' as const,
      y: viewMode === 'multi' ? -0.25 : -0.15,
      x: 0.5,
      xanchor: 'center' as const,
    },
    yaxis: {
      title: 'Depth (feet)',
      autorange: 'reversed' as const,
      zeroline: false,
      side: 'left',
    },
  };

  if (viewMode === 'multi') {
    // Multi-axis mode: each curve gets its own X-axis
    selectedCurves.forEach((curveName, index) => {
      const axisKey = index === 0 ? 'xaxis' : `xaxis${index + 1}`;
      const color = colors[index % colors.length];

      layout[axisKey] = {
        title: {
          text: selectedCurves.length > 3 && curveName.length > 10 ? curveName.substring(0, 10) + '..' : curveName,
          font: { color: color, size: 11 },
          standoff: 10,
        },
        zeroline: false,
        showgrid: true,
        position: index / selectedCurves.length,
        domain: [index / selectedCurves.length, (index + 1) / selectedCurves.length],
        anchor: 'y',
        tickfont: { color: color, size: 10 },
        tickangle: -45,
      };
    });
  } else if (viewMode === 'single') {
    // Single axis mode: all curves share one X-axis
    layout.xaxis = {
      title: 'Value',
      zeroline: false,
      showgrid: true,
    };
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-800">Error loading data: {(error as Error).message}</p>
      </div>
    );
  }

  return (
    <div className="flex gap-4">
      {/* LEFT SIDEBAR - Fixed Controls */}
      <div className="w-80 flex-shrink-0 sticky top-4 self-start overflow-y-auto pr-4" style={{ borderRight: '1px solid #B1ADA1', paddingRight: '1rem' }}>
        <div className="space-y-6">
          {/* Curve Selection */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <ChartLineIcon />
              Select Curves ({selectedCurves.length} selected)
            </h3>

            {/* Search Bar */}
            <input
              type="text"
              placeholder="Search curves..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm mb-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            {/* Quick Actions */}
            <div className="flex gap-2 mb-2">
              <button
                onClick={handleSelectAll}
                className="flex-1 px-3 py-1.5 text-xs font-medium bg-blue-50 text-blue-700 rounded hover:bg-blue-100 transition-colors"
              >
                Select All
              </button>
              <button
                onClick={handleClearAll}
                className="flex-1 px-3 py-1.5 text-xs font-medium bg-gray-50 text-gray-700 rounded hover:bg-gray-100 transition-colors"
              >
                Clear All
              </button>
            </div>

            {/* Curve Count */}
            <div className="text-xs text-gray-500 mb-2">
              Showing {filteredCurves.length} of {curves.length} curves
            </div>

            {/* Curve List */}
            <div className="space-y-1 max-h-[calc(100vh-32rem)] overflow-y-auto border border-gray-200 rounded-lg p-2">
              {filteredCurves.length > 0 ? (
                filteredCurves.map((curve) => (
                  <label
                    key={curve.id}
                    className="flex items-center gap-2 p-2 rounded hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedCurves.includes(curve.name)}
                      onChange={() => handleCurveToggle(curve.name)}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-900">{curve.name}</span>
                  </label>
                ))
              ) : (
                <div className="text-sm text-gray-500 text-center py-4">
                  No curves found matching "{searchQuery}"
                </div>
              )}
            </div>
          </div>

          {/* Depth Range Controls */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Depth Range</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-600 mb-1">Start Depth (ft)</label>
                <input
                  type="number"
                  value={startDepth}
                  onChange={(e) => setStartDepth(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">End Depth (ft)</label>
                <input
                  type="number"
                  value={endDepth}
                  onChange={(e) => setEndDepth(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleApplyDepthRange}
                  className="flex-1 px-4 py-2 text-white rounded-lg text-sm font-medium transition-colors"
                  style={{ background: '#C15F3C' }}
                  onMouseOver={(e) => (e.currentTarget.style.background = '#A44F30')}
                  onMouseOut={(e) => (e.currentTarget.style.background = '#C15F3C')}
                >
                  Apply
                </button>
                <button
                  onClick={handleResetDepthRange}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>

          {/* Multi-Axis Toggle */}
          <div>
            <h3 className="text-sm font-semibold mb-3" style={{ color: '#1C1A17' }}>View Mode</h3>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => setViewMode('multi')}
                className="w-full px-3 py-2 text-sm font-medium rounded-lg transition-colors border"
                style={{
                  background: viewMode === 'multi' ? '#C15F3C' : '#FFFFFF',
                  color: viewMode === 'multi' ? '#FFFFFF' : '#1C1A17',
                  borderColor: viewMode === 'multi' ? '#C15F3C' : '#B1ADA1'
                }}
              >
                Multi-Track (Triple Combo)
              </button>
              <div className="flex gap-2">
                <button
                  onClick={() => setViewMode('single')}
                  className="flex-1 px-3 py-2 text-sm font-medium rounded-lg transition-colors border text-center"
                  style={{
                    background: viewMode === 'single' ? '#C15F3C' : '#FFFFFF',
                    color: viewMode === 'single' ? '#FFFFFF' : '#1C1A17',
                    borderColor: viewMode === 'single' ? '#C15F3C' : '#B1ADA1'
                  }}
                >
                  Single Axis
                </button>
                <button
                  onClick={() => setViewMode('crossplot')}
                  className="flex-1 px-3 py-2 text-sm font-medium rounded-lg transition-colors border text-center"
                  style={{
                    background: viewMode === 'crossplot' ? '#C15F3C' : '#FFFFFF',
                    color: viewMode === 'crossplot' ? '#FFFFFF' : '#1C1A17',
                    borderColor: viewMode === 'crossplot' ? '#C15F3C' : '#B1ADA1'
                  }}
                >
                  Crossplot
                </button>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              {viewMode === 'multi' && 'Each curve has its own track (best for 2-4 curves)'}
              {viewMode === 'single' && 'All curves share one scale (best for many curves)'}
              {viewMode === 'crossplot' && 'Plot variables against each other to identify lithology/fluids'}
            </p>
          </div>

          {/* Show Stats Toggle */}
          <div>
            <label className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors">
              <input
                type="checkbox"
                checked={showStats}
                onChange={(e) => setShowStats(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-900">Show Curve Statistics</span>
            </label>
          </div>
        </div>
      </div>

      {/* RIGHT CONTENT AREA - Chart + Stats */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Chart Area */}
        <div className="h-[calc(100vh-14rem)] min-h-[600px] rounded-lg p-4 mb-4" style={{ background: '#F7F5F2', border: '1px solid #B1ADA1' }}>
          {viewMode === 'crossplot' ? (
            <CrossplotView
              wellId={wellId}
              curves={filteredCurves.length > 0 ? filteredCurves : curves}
              startDepth={startDepth}
              endDepth={endDepth}
            />
          ) : isLoadingData ? (
            <LoadingSpinner message="Loading chart data..." />
          ) : data && data.dataPoints > 0 ? (
            <>
              <Plot
                data={chartData}
                layout={layout}
                config={{
                  responsive: true,
                  displayModeBar: true,
                  displaylogo: false,
                  toImageButtonOptions: {
                    format: 'png',
                    filename: `${well.name}_well_log`,
                    height: 1200,
                    width: 1600,
                    scale: 2,
                  },
                  modeBarButtonsToRemove: ['lasso2d', 'select2d'],
                }}
                style={{ width: '100%', height: '100%' }}
                useResizeHandler={true}
              />
              <div className="mt-2 text-xs text-gray-500 text-center">
                Showing {data.dataPoints.toLocaleString()} data points from {startDepth.toFixed(2)} to {endDepth.toFixed(2)} feet
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500">
              Select curves to visualize data
            </div>
          )}
        </div>

        {/* Curve Info Cards - Full space below chart */}
        {showStats && selectedCurves.length > 0 && (
          <div className="rounded-lg p-4" style={{ background: '#F4F3EE', border: '1px solid #B1ADA1' }}>
            <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <AlertTriangleIcon />
              Curve Statistics
            </h3>
            {isLoadingStats ? (
              <LoadingSpinner message="Loading statistics..." size="sm" />
            ) : statsData && statsData.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {statsData.map((stat: any) => (
                  <CurveInfoCard key={stat.curve_name} stats={stat} wellId={wellId} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500">No statistics available</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default WellVisualizationModern;
