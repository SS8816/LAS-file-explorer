import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getWellById } from '../services/api';
import WellVisualizationModern from '../components/WellVisualizationModern';
import { AIInterpretationModern } from '../components/AIInterpretationModern';
import { ChatbotModern } from '../components/ChatbotModern';
import DataTable from '../components/DataTable';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { ChartLineIcon, SparklesIcon, MessageSquareIcon, BarChartIcon } from '../components/ui/Icons';

// Chevron icons inline (avoid extra import)
const ChevronDown = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <polyline points="6 9 12 15 18 9" />
  </svg>
);
const ChevronUp = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <polyline points="18 15 12 9 6 15" />
  </svg>
);

// Single consistent metadata card — Pampas tinted
const MetaCard = ({ label, value }: { label: string; value: string }) => (
  <div style={{
    background: '#F4F3EE',
    border: '1px solid #B1ADA1',
    borderLeft: '3px solid #C15F3C',
    borderRadius: 8,
    padding: '8px 12px',
  }}>
    <p style={{ fontSize: 10, letterSpacing: '1.5px', textTransform: 'uppercase', color: '#6B6760', marginBottom: 2, fontWeight: 600 }}>
      {label}
    </p>
    <p style={{ fontSize: 13, fontWeight: 700, color: '#1C1A17' }}>{value}</p>
  </div>
);

const WellDetailPageModern = () => {
  const { id } = useParams<{ id: string }>();
  const [activeTab, setActiveTab] = useState<'visualization' | 'interpretation' | 'chat' | 'datatable'>(
    'visualization'
  );
  const [selectedCurves, setSelectedCurves] = useState<string[]>([]);
  const [headerCollapsed, setHeaderCollapsed] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['well', id],
    queryFn: () => getWellById(id!),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <LoadingSpinner message="Loading well data..." />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-2xl mx-auto mt-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <p className="text-red-800 mb-4">Error loading well: {(error as Error)?.message}</p>
          <Link to="/" className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors">
            ← Back to Wells
          </Link>
        </div>
      </div>
    );
  }

  const { well, curves } = data;

  const tabs = [
    { id: 'visualization' as const, label: 'Visualization', icon: ChartLineIcon },
    { id: 'interpretation' as const, label: 'AI Interpretation', icon: SparklesIcon },
    { id: 'chat' as const, label: 'Chatbot', icon: MessageSquareIcon },
    { id: 'datatable' as const, label: 'Data Table', icon: BarChartIcon },
  ];


  return (
    <div className="min-h-screen" style={{ background: '#F4F3EE' }}>
      {/* Sticky header */}
      <div style={{ background: '#F4F3EE', borderBottom: '1px solid #B1ADA1' }} className="sticky top-0 z-10 shadow-sm">
        <div className="w-full px-6 pt-3">

          {/* Top row: back link + well name + collapse toggle */}
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-4">
              <Link
                to="/"
                className="text-sm font-medium flex items-center gap-1 transition-colors"
                style={{ color: '#C15F3C' }}
              >
                ← Back
              </Link>
              <h1 className="text-xl font-bold" style={{ color: '#1C1A17' }}>{well.name}</h1>
              {headerCollapsed && (
                <div className="flex gap-2">
                  {[
                    { label: 'Company', value: well.company },
                    { label: 'Depth', value: `${well.start_depth.toFixed(0)}–${well.stop_depth.toFixed(0)} ft` },
                    { label: 'Curves', value: `${curves.length}` },
                  ].map(({ label, value }) => (
                    <span key={label} className="text-xs px-2 py-0.5 rounded" style={{ background: '#F0EDE8', color: '#6B6760' }}>
                      <span style={{ color: '#C15F3C', fontWeight: 600 }}>{label}:</span> {value}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <button
              onClick={() => setHeaderCollapsed(!headerCollapsed)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded text-sm transition-colors"
              style={{ border: '1px solid #B1ADA1', color: '#1C1A17', background: 'transparent', borderRadius: 6 }}
              onMouseOver={(e) => { (e.currentTarget.style.background = '#F4F3EE'); }}
              onMouseOut={(e) => { (e.currentTarget.style.background = 'transparent'); }}
            >
              {headerCollapsed ? <ChevronDown /> : <ChevronUp />}
              {headerCollapsed ? 'Show details' : 'Collapse'}
            </button>
          </div>

          {/* Expandable metadata + tabs */}
          {!headerCollapsed && (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-3">
              <MetaCard label="Company" value={well.company || '—'} />
              <MetaCard label="Field" value={well.field || '—'} />
              <MetaCard label="Location" value={well.location || '—'} />
              <MetaCard label="Depth Range" value={`${well.start_depth.toFixed(0)} – ${well.stop_depth.toFixed(0)} ft`} />
              <MetaCard label="Curves" value={`${curves.length} available`} />
            </div>
          )}

          {/* Tab bar */}
          <div className="flex gap-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className="flex items-center gap-2 px-5 py-2.5 font-medium text-sm transition-all rounded-t-lg"
                  style={{
                    color: isActive ? '#C15F3C' : '#6B6760',
                    borderBottom: isActive ? '2px solid #C15F3C' : '2px solid transparent',
                    background: isActive ? '#F7F5F2' : 'transparent',
                  }}
                  onMouseOver={(e) => { if (!isActive) (e.currentTarget as HTMLButtonElement).style.color = '#1C1A17'; }}
                  onMouseOut={(e) => { if (!isActive) (e.currentTarget as HTMLButtonElement).style.color = '#6B6760'; }}
                >
                  <Icon />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tab content — flex grows to fill remaining viewport */}
      <div className="w-full px-6 py-4 flex flex-col" style={{ minHeight: 'calc(100vh - var(--header-h, 10rem))' }}>
        {activeTab === 'visualization' && (
          <WellVisualizationModern
            wellId={id!}
            curves={curves}
            well={well}
            selectedCurves={selectedCurves}
            onSelectedCurvesChange={setSelectedCurves}
          />
        )}

        {activeTab === 'interpretation' && (
          <AIInterpretationModern
            wellId={id!}
            selectedCurves={selectedCurves}
            startDepth={well.start_depth}
            endDepth={well.stop_depth}
          />
        )}

        {activeTab === 'chat' && (
          <div className="flex-1 w-full" style={{ minHeight: 480 }}>
            <ChatbotModern wellId={id!} />
          </div>
        )}

        {activeTab === 'datatable' && (
          <DataTable wellId={id!} well={well} curves={curves} />
        )}
      </div>
    </div>
  );
};

export default WellDetailPageModern;