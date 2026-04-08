export interface Well {
  id: string;
  name: string;
  company: string;
  field: string;
  location: string;
  country: string;
  start_depth: number;
  stop_depth: number;
  step: number;
  null_value: number;
  las_version: string;
  uploaded_at: string;
  curve_count?: number;
  data_point_count?: number;
}

export interface WellCurve {
  id: string;
  well_id: string;
  name: string;
  unit: string;
  description: string;
  api_code: string;
}

export interface WellDataPoint {
  depth: number;
  values: Record<string, number>;
}

export interface WellData {
  wellId: string;
  dataPoints: number;
  data: WellDataPoint[];
}

export interface InterpretationRequest {
  curves: string[];
  startDepth?: number;
  endDepth?: number;
  includeStatistics?: boolean;
  detectAnomalies?: boolean;
}

export interface InterpretationResponse {
  wellId: string;
  curves: string[];
  depthRange: { start: number; end: number };
  interpretation: string;
  statistics?: Array<{
    curve: string;
    count: number;
    mean: number;
    std: number;
    min: number;
    max: number;
    median: number;
    q1: number;
    q3: number;
  }>;
  aiProvider?: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatRequest {
  message: string;
  conversationHistory?: ChatMessage[];
}

export interface ChatResponse {
  wellId: string;
  response: string;
  aiProvider?: string;
}

export interface User {
  id: string;
  email: string;
  is_active: boolean;
  created_at: string;
}

export interface AIUsage {
  interpretations_used: number;
  interpretations_limit: number;
  chats_used: number;
  chats_limit: number;
  resets_at: string;
}
