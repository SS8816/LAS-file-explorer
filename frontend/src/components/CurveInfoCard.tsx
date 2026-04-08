import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Plot from 'react-plotly.js';
import { getCurveHistogram } from '../services/api';
import { LoadingSpinner } from './ui/LoadingSpinner';
import { BarChartIcon, AlertTriangleIcon, ChevronDownIcon, ChevronUpIcon } from './ui/Icons';

interface CurveStats {
  curve_name: string;
  count: number;
  mean?: number;
  std?: number;
  min?: number;
  max?: number;
  median?: number;
  q1?: number;
  q3?: number;
  anomaly_count: number;
  anomalies?: Array<{ depth: number; value: number; z_score: number }>;
}

interface CurveInfoCardProps {
  stats: CurveStats;
  wellId?: string;
  isSelected?: boolean;
  onToggle?: () => void;
}

export const CurveInfoCard = ({ stats, wellId, isSelected = false, onToggle }: CurveInfoCardProps) => {
  const [showAnomalies, setShowAnomalies] = useState(false);
  const [showHistogram, setShowHistogram] = useState(false);

  const { data: histogramData, isLoading: isLoadingHistogram } = useQuery({
    queryKey: ['histogram', wellId, stats.curve_name],
    queryFn: () => getCurveHistogram(wellId!, stats.curve_name),
    enabled: !!wellId && showHistogram,
  });

  const formatNumber = (num?: number) => {
    if (num === undefined || num === null) return 'N/A';
    return num.toLocaleString(undefined, { maximumFractionDigits: 2 });
  };

  return (
    <div
      style={{
        background: isSelected ? '#F0EDE8' : '#F4F3EE',
        border: isSelected ? '1.5px solid #C15F3C' : '1px solid #B1ADA1',
        borderLeft: '3px solid #C15F3C',
        borderRadius: 8,
        padding: '12px 14px',
        cursor: onToggle ? 'pointer' : 'default',
        transition: 'all 0.15s',
      }}
      onMouseOver={(e) => { if (!isSelected) (e.currentTarget as HTMLDivElement).style.background = '#F0EDE8'; }}
      onMouseOut={(e) => { if (!isSelected) (e.currentTarget as HTMLDivElement).style.background = '#F4F3EE'; }}
      onClick={onToggle}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <BarChartIcon />
          <h3 className="font-semibold" style={{ color: '#1C1A17' }}>{stats.curve_name}</h3>
        </div>
        {stats.anomaly_count > 0 && (
          <span
            className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium"
            style={{ background: '#FDF0EB', color: '#A44F30' }}
          >
            <AlertTriangleIcon />
            {stats.anomaly_count}
          </span>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="space-y-1">
          <div className="flex justify-between">
            <span style={{ color: '#6B6760' }}>Points:</span>
            <span className="font-medium" style={{ color: '#1C1A17' }}>{formatNumber(stats.count)}</span>
          </div>
          <div className="flex justify-between">
            <span style={{ color: '#6B6760' }}>Mean:</span>
            <span className="font-medium" style={{ color: '#C15F3C' }}>{formatNumber(stats.mean)}</span>
          </div>
          <div className="flex justify-between">
            <span style={{ color: '#6B6760' }}>Median:</span>
            <span className="font-medium" style={{ color: '#1C1A17' }}>{formatNumber(stats.median)}</span>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between">
            <span style={{ color: '#6B6760' }}>Min:</span>
            <span className="font-medium" style={{ color: '#1C1A17' }}>{formatNumber(stats.min)}</span>
          </div>
          <div className="flex justify-between">
            <span style={{ color: '#6B6760' }}>Max:</span>
            <span className="font-medium" style={{ color: '#1C1A17' }}>{formatNumber(stats.max)}</span>
          </div>
          <div className="flex justify-between">
            <span style={{ color: '#6B6760' }}>Std Dev:</span>
            <span className="font-medium" style={{ color: '#1C1A17' }}>{formatNumber(stats.std)}</span>
          </div>
        </div>
      </div>

      {/* Anomalies and Histogram Sections */}
      <div className="mt-3 pt-3 flex gap-4 text-sm" style={{ borderTop: '1px solid #B1ADA1' }}>
        {stats.anomaly_count > 0 && stats.anomalies && stats.anomalies.length > 0 && (
          <button
            onClick={(e) => { e.stopPropagation(); setShowAnomalies(!showAnomalies); setShowHistogram(false); }}
            className="flex items-center gap-1 font-medium transition-colors"
            style={{ color: '#A44F30' }}
          >
            {showAnomalies ? <ChevronUpIcon /> : <ChevronDownIcon />}
            Anomalies ({stats.anomalies.length})
          </button>
        )}
        
        {wellId && (
          <button
            onClick={(e) => { e.stopPropagation(); setShowHistogram(!showHistogram); setShowAnomalies(false); }}
            className="flex items-center gap-1 font-medium transition-colors"
            style={{ color: '#1C1A17' }}
          >
            {showHistogram ? <ChevronUpIcon /> : <ChevronDownIcon />}
            Distribution
          </button>
        )}
      </div>

      {/* Expanded Content Area */}
      {showAnomalies && stats.anomalies && (
        <div className="mt-3 max-h-40 overflow-y-auto rounded" style={{ background: '#F7F5F2' }}>
          <table className="w-full text-xs">
            <thead style={{ background: '#F0EDE8', position: 'sticky', top: 0 }}>
              <tr>
                <th className="px-2 py-1 text-left" style={{ color: '#6B6760', fontWeight: 600 }}>Depth</th>
                <th className="px-2 py-1 text-left" style={{ color: '#6B6760', fontWeight: 600 }}>Value</th>
                <th className="px-2 py-1 text-left" style={{ color: '#6B6760', fontWeight: 600 }}>Z-Score</th>
              </tr>
            </thead>
            <tbody>
              {stats.anomalies.map((anomaly, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid #B1ADA1' }}>
                  <td className="px-2 py-1" style={{ color: '#1C1A17' }}>{formatNumber(anomaly.depth)}</td>
                  <td className="px-2 py-1" style={{ color: '#1C1A17' }}>{formatNumber(anomaly.value)}</td>
                  <td className="px-2 py-1 font-medium" style={{ color: '#C15F3C' }}>{formatNumber(anomaly.z_score)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showHistogram && (
        <div className="mt-3 h-48 rounded" style={{ background: '#FFFFFF', border: '1px solid #B1ADA1' }}>
          {isLoadingHistogram ? (
            <LoadingSpinner message="Calculating..." size="sm" />
          ) : histogramData ? (
            <Plot
              data={[
                {
                  x: histogramData.bin_edges.slice(0, -1).map((val, i) => `${formatNumber(val)} - ${formatNumber(histogramData.bin_edges[i+1])}`),
                  y: histogramData.counts,
                  type: 'bar',
                  marker: { color: '#C15F3C' },
                }
              ]}
              layout={{
                autosize: true,
                margin: { l: 30, r: 10, t: 10, b: 30 },
                paper_bgcolor: 'transparent',
                plot_bgcolor: 'transparent',
                xaxis: { showticklabels: false },
                yaxis: { gridcolor: '#e8e6e1' },
              }}
              config={{ displayModeBar: false, responsive: true }}
              style={{ width: '100%', height: '100%' }}
              useResizeHandler={true}
            />
          ) : null}
        </div>
      )}
    </div>
  );
};