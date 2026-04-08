import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Plot from 'react-plotly.js';
import { getWellData } from '../services/api';
import { WellCurve } from '../types';
import { LoadingSpinner } from './ui/LoadingSpinner';

interface CrossplotProps {
  wellId: string;
  curves: WellCurve[];
  startDepth: number;
  endDepth: number;
}

export const CrossplotView = ({ wellId, curves, startDepth, endDepth }: CrossplotProps) => {
  const [xAxisCurve, setXAxisCurve] = useState<string>(curves[0]?.name || '');
  const [yAxisCurve, setYAxisCurve] = useState<string>(curves[1]?.name || curves[0]?.name || '');
  const [zAxisCurve, setZAxisCurve] = useState<string>(''); // Optional color curve

  const activeCurves = [xAxisCurve, yAxisCurve];
  if (zAxisCurve) activeCurves.push(zAxisCurve);

  const { data, isLoading, error } = useQuery({
    queryKey: ['crossplotData', wellId, activeCurves, startDepth, endDepth],
    queryFn: () => getWellData(wellId, activeCurves, startDepth, endDepth),
    enabled: !!xAxisCurve && !!yAxisCurve,
  });

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-[#A44F30]">Error loading crossplot data: {(error as Error).message}</p>
      </div>
    );
  }

  const xData = data?.data.map((point) => point.values[xAxisCurve]) || [];
  const yData = data?.data.map((point) => point.values[yAxisCurve]) || [];
  const zData = zAxisCurve ? data?.data.map((point) => point.values[zAxisCurve]) || [] : null;

  return (
    <div className="flex flex-col h-full">
      {/* Controls */}
      <div className="flex flex-wrap gap-4 mb-4 p-4 rounded-lg border text-sm" style={{ background: '#F4F3EE', borderColor: '#B1ADA1' }}>
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-semibold mb-1 uppercase tracking-wider" style={{ color: '#6B6760' }}>X-Axis Curve</label>
          <select
            value={xAxisCurve}
            onChange={(e) => setXAxisCurve(e.target.value)}
            className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-1 focus:ring-[#C15F3C]"
            style={{ background: '#F7F5F2', borderColor: '#B1ADA1', color: '#1C1A17' }}
          >
            {curves.map(c => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </select>
        </div>
        
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-semibold mb-1 uppercase tracking-wider" style={{ color: '#6B6760' }}>Y-Axis Curve</label>
          <select
            value={yAxisCurve}
            onChange={(e) => setYAxisCurve(e.target.value)}
            className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-1 focus:ring-[#C15F3C]"
            style={{ background: '#F7F5F2', borderColor: '#B1ADA1', color: '#1C1A17' }}
          >
            {curves.map(c => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-semibold mb-1 uppercase tracking-wider" style={{ color: '#6B6760' }}>Color (Z-Axis) Optional</label>
          <select
            value={zAxisCurve}
            onChange={(e) => setZAxisCurve(e.target.value)}
            className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-1 focus:ring-[#C15F3C]"
            style={{ background: '#F7F5F2', borderColor: '#B1ADA1', color: '#1C1A17' }}
          >
            <option value="">None</option>
            {curves.map(c => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Plot Area */}
      <div className="flex-1 min-h-[500px]">
        {isLoading ? (
          <LoadingSpinner message="Generating Crossplot..." />
        ) : (
          <Plot
            data={[
              {
                x: xData,
                y: yData,
                type: 'scatter',
                mode: 'markers',
                marker: {
                  size: 4,
                  opacity: 0.7,
                  ...(zData && {
                    color: zData as number[],
                    colorscale: 'Portland', // A warm colorscale that fits our theme
                    showscale: true,
                    colorbar: {
                      title: zAxisCurve,
                      thickness: 15,
                    }
                  })
                },
                ...( !zData && { marker: { color: '#C15F3C', size: 4, opacity: 0.5 } } )
              }
            ]}
            layout={{
              autosize: true,
              margin: { l: 60, r: 20, t: 30, b: 60 },
              plot_bgcolor: '#F7F5F2', // Smoky background
              paper_bgcolor: '#F7F5F2',
              xaxis: {
                title: xAxisCurve,
                gridcolor: '#e8e6e1',
                zerolinecolor: '#B1ADA1',
              },
              yaxis: {
                title: yAxisCurve,
                gridcolor: '#e8e6e1',
                zerolinecolor: '#B1ADA1',
              },
              hovermode: 'closest',
            }}
            config={{ responsive: true, displayModeBar: false }}
            style={{ width: '100%', height: '100%' }}
            useResizeHandler={true}
          />
        )}
      </div>
    </div>
  );
};
