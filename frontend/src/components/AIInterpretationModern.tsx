import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import ReactMarkdown from 'react-markdown';
import { generateInterpretation, getUsage } from '../services/api';
import { SparklesIcon, CheckCircleIcon, AlertTriangleIcon, LoaderIcon, LayersIcon, InfoCircleIcon, ChevronDownIcon, ChevronUpIcon } from './ui/Icons';
import { LoadingSpinner } from './ui/LoadingSpinner';

const parseMarkdownSections = (markdown: string) => {
  if (!markdown.includes('## ')) {
    return [{ title: 'Interpretation', content: markdown }];
  }
  const sections = markdown.split(/^(?=## )/m).filter(Boolean);
  return sections.map((section) => {
    const lines = section.split('\n');
    const titleLine = lines[0].startsWith('## ') ? lines[0] : '';
    const title = titleLine.replace(/^##\s*/, '').trim() || 'Details';
    const content = titleLine ? lines.slice(1).join('\n').trim() : section;
    return { title, content };
  });
};

const StatCard = ({ stat }: { stat: any }) => {
  const [expanded, setExpanded] = useState(false);
  const rangeSpan = stat.max - stat.min;
  const meanPercentage = rangeSpan === 0 ? 50 : ((stat.mean - stat.min) / rangeSpan) * 100;

  return (
    <div className="rounded-lg border overflow-hidden" style={{ background: '#F7F5F2', borderColor: '#B1ADA1' }}>
      <button 
        className="w-full p-3 flex justify-between items-center transition-colors"
        style={{ background: '#F4F3EE' }}
        onMouseOver={(e) => (e.currentTarget.style.background = '#F0EDE8')}
        onMouseOut={(e) => (e.currentTarget.style.background = '#F4F3EE')}
        onClick={() => setExpanded(!expanded)}
      >
        <span className="text-sm font-semibold text-gray-900">{stat.curve}</span>
        {expanded ? <ChevronUpIcon /> : <ChevronDownIcon />}
      </button>
      {expanded && (
        <div className="p-4 space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Mean</span>
            <span className="font-medium text-gray-900">{stat.mean.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Range</span>
            <span className="font-medium text-gray-900">{stat.min.toFixed(1)} - {stat.max.toFixed(1)}</span>
          </div>
          <div className="mt-2">
            <div className="flex justify-between text-xs text-gray-400 mb-1">
              <span>{stat.min.toFixed(1)}</span>
              <span>{stat.max.toFixed(1)}</span>
            </div>
            <div className="h-2 w-full bg-gray-100 rounded-full relative">
              <div 
                className="absolute top-0 h-2 bg-[#C15F3C] rounded-full" 
                style={{ left: 0, width: '100%', opacity: 0.2 }}
              />
              <div 
                className="absolute top-0 h-3 w-1 bg-[#A44F30] -mt-0.5 rounded shadow" 
                style={{ left: `${Math.max(0, Math.min(100, meanPercentage))}%` }}
                title={`Mean: ${stat.mean.toFixed(2)}`}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface Props {
  wellId: string;
  selectedCurves: string[];
  startDepth?: number;
  endDepth?: number;
}

export const AIInterpretationModern = ({ wellId, selectedCurves, startDepth, endDepth }: Props) => {
  const [includeStats, setIncludeStats] = useState(true);
  const [detectAnomalies, setDetectAnomalies] = useState(true);

  const queryClient = useQueryClient();

  const { data: usage } = useQuery({
    queryKey: ['aiUsage'],
    queryFn: getUsage,
  });

  const isLimitReached = usage ? usage.interpretations_used >= usage.interpretations_limit : false;

  const interpretationMutation = useMutation({
    mutationFn: () =>
      generateInterpretation(wellId, {
        curves: selectedCurves,
        startDepth,
        endDepth,
        includeStatistics: includeStats,
        detectAnomalies,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['aiUsage'] });
    },
  });

  const handleGenerate = () => {
    interpretationMutation.mutate();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-lg p-6 border" style={{ background: '#F7F5F2', borderColor: '#B1ADA1' }}>
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 rounded-lg" style={{ background: '#C15F3C' }}>
            <SparklesIcon />
          </div>
          <div>
            <h2 className="text-xl font-bold" style={{ color: '#1C1A17' }}>AI-Powered Interpretation</h2>
            <div className="flex items-center gap-3">
              <p className="text-sm" style={{ color: '#6B6760' }}>
                Generate comprehensive geological analysis using {selectedCurves.length} selected curve{selectedCurves.length !== 1 ? 's' : ''}
              </p>
              {usage && (
                <span style={{ background: '#F0EDE8', color: isLimitReached ? '#C15F3C' : '#6B6760', borderRadius: 20, padding: '3px 10px', fontSize: 12, fontWeight: 500 }}>
                  Interpretations today: {usage.interpretations_used} / {usage.interpretations_limit}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Options */}
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 px-4 py-2 rounded-lg cursor-pointer transition-colors" style={{ background: '#F7F5F2', border: '1px solid #B1ADA1' }}
            onMouseOver={(e: any) => (e.currentTarget.style.background = '#F0EDE8')}
            onMouseOut={(e: any) => (e.currentTarget.style.background = '#F7F5F2')}>
            <input
              type="checkbox"
              checked={includeStats}
              onChange={(e) => setIncludeStats(e.target.checked)}
              className="w-4 h-4 rounded"
              style={{ accentColor: '#C15F3C' }}
            />
            <span className="text-sm font-medium" style={{ color: '#1C1A17' }}>Include Statistics</span>
          </label>

          <label className="flex items-center gap-2 px-4 py-2 rounded-lg cursor-pointer transition-colors" style={{ background: '#F7F5F2', border: '1px solid #B1ADA1' }}
            onMouseOver={(e: any) => (e.currentTarget.style.background = '#F0EDE8')}
            onMouseOut={(e: any) => (e.currentTarget.style.background = '#F7F5F2')}>
            <input
              type="checkbox"
              checked={detectAnomalies}
              onChange={(e) => setDetectAnomalies(e.target.checked)}
              className="w-4 h-4 rounded"
              style={{ accentColor: '#C15F3C' }}
            />
            <span className="text-sm font-medium" style={{ color: '#1C1A17' }}>Detect Anomalies</span>
          </label>

          <button
            onClick={handleGenerate}
            disabled={interpretationMutation.isPending || selectedCurves.length === 0 || isLimitReached}
            className="px-6 py-2 text-white rounded-lg font-medium transition-colors flex items-center gap-2 disabled:opacity-60"
            style={{ background: interpretationMutation.isPending || selectedCurves.length === 0 || isLimitReached ? '#B1ADA1' : '#C15F3C' }}
            onMouseOver={(e) => { if (!interpretationMutation.isPending && selectedCurves.length > 0 && !isLimitReached) (e.currentTarget.style.background = '#A44F30'); }}
            onMouseOut={(e) => { if (!interpretationMutation.isPending && selectedCurves.length > 0 && !isLimitReached) (e.currentTarget.style.background = '#C15F3C'); }}
          >
            {interpretationMutation.isPending ? <LoaderIcon /> : <SparklesIcon />}
            {isLimitReached ? 'Daily Limit Reached' : 'Generate Interpretation'}
          </button>
        </div>

        {isLimitReached && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
            You've reached your daily limit of {usage?.interpretations_limit} interpretations. Renews at midnight UTC.
          </div>
        )}

        {selectedCurves.length === 0 && !isLimitReached && (
          <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
            <p className="text-sm text-amber-800">
              ⚠️ Please select at least one curve from the visualization tab to generate interpretation.
            </p>
          </div>
        )}
      </div>

      {/* Loading State */}
      {interpretationMutation.isPending && (
        <div className="rounded-lg border p-8" style={{ background: '#F7F5F2', borderColor: '#B1ADA1' }}>
          <LoadingSpinner message="Analyzing well-log data and generating interpretation..." />
          <div className="mt-8 max-w-sm mx-auto">
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-sm text-gray-700">
                <CheckCircleIcon />
                <span className="font-medium">Loading statistics</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-gray-700">
                <CheckCircleIcon />
                <span className="font-medium">Detecting anomalies</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-[#C15F3C] font-medium pulse">
                <LoaderIcon />
                <span>Generating insights</span>
              </div>
            </div>
            <p className="mt-6 text-xs text-center text-gray-500">This may take 10-15 seconds...</p>
          </div>
        </div>
      )}

      {/* Error State */}
      {interpretationMutation.isError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertTriangleIcon />
            <div>
              <h4 className="font-semibold text-red-900 mb-1">Error Generating Interpretation</h4>
              <p className="text-sm text-red-700">
                {(interpretationMutation.error as any).response?.data?.detail?.error === 'daily_limit_reached'
                  ? 'Daily limit reached. Try again tomorrow.'
                  : (interpretationMutation.error as Error).message}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Success State */}
      {interpretationMutation.isSuccess && interpretationMutation.data && (
        <div className="flex flex-col gap-6">
          {/* Sticky Header Bar */}
          <div className="sticky top-0 z-10 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4" style={{ background: '#F4F3EE', border: '1px solid #B1ADA1' }}>
            <div className="flex items-center gap-6 text-sm text-gray-600">
              <div className="flex items-center gap-2">
                <LayersIcon />
                <span className="font-medium text-gray-900">{selectedCurves.length} Curves</span>
              </div>
              <div>
                <span className="text-gray-400">Depth:</span> <span className="font-medium text-gray-900">{startDepth?.toFixed(0)} - {endDepth?.toFixed(0)} ft</span>
              </div>
              <div className="flex items-center gap-2">
                <span style={{ color: '#B1ADA1' }}>Provider:</span>
                <span
                  className="font-medium"
                  style={{
                    color: '#C15F3C',
                    background: '#F0EDE8',
                    borderRadius: 20,
                    padding: '2px 10px',
                    fontSize: 12,
                    fontWeight: 600,
                    letterSpacing: '0.5px',
                    textTransform: 'uppercase',
                  }}
                >
                  {(interpretationMutation.data as any).ai_provider ?? interpretationMutation.data.aiProvider ?? 'AI'}
                </span>
              </div>
              <div className="hidden md:block">
                <span className="text-gray-400">Generated:</span> <span className="font-medium text-gray-900">{new Date().toLocaleTimeString()}</span>
              </div>
            </div>
            
            {/* Action Bar */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(interpretationMutation.data.interpretation);
                  alert('Copied to clipboard!');
                }}
                className="px-4 py-1.5 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors border border-gray-200"
              >
                Copy Raw Format
              </button>
              <button
                onClick={handleGenerate}
                disabled={isLimitReached}
                className="px-4 py-1.5 text-sm font-medium text-white rounded-lg transition-colors disabled:opacity-60"
                style={{ background: isLimitReached ? '#B1ADA1' : '#C15F3C' }}
              >
                Regenerate
              </button>
            </div>
          </div>

          {/* Parsed Output Rendering */}
          <div className="space-y-4">
            {parseMarkdownSections(interpretationMutation.data.interpretation).map((section, idx) => (
              <div key={idx} className="rounded-lg overflow-hidden flex" style={{ background: '#F7F5F2', border: '1px solid #B1ADA1' }}>
                <div className="w-1 flex-shrink-0" style={{ backgroundColor: '#C15F3C' }} />
                <div className="p-5 flex-1 w-full overflow-hidden">
                  <h3 style={{ fontSize: 11, fontWeight: 600, letterSpacing: 2, textTransform: 'uppercase', color: '#C15F3C', marginBottom: 12 }}>{section.title}</h3>
                  <div className="prose prose-sm max-w-none" style={{ color: '#1C1A17' }}>
                    <ReactMarkdown>{section.content}</ReactMarkdown>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Statistics Summary */}
          {interpretationMutation.data.statistics && interpretationMutation.data.statistics.length > 0 && (
            <div className="mt-4 rounded-lg p-5" style={{ background: '#F7F5F2', border: '1px solid #B1ADA1' }}>
              <div className="flex items-center gap-2 mb-4">
                <InfoCircleIcon />
                <h4 className="font-semibold text-gray-900">Statistical Summary</h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {interpretationMutation.data.statistics.map((stat: any) => (
                  <StatCard key={stat.curve} stat={stat} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};