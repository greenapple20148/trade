
export interface PriceData {
  time: string;
  price: number;
  volume: number;
}

export interface Trade {
  id: string;
  type: 'BUY' | 'SELL';
  asset: string;
  price: number;
  amount: number;
  timestamp: Date;
  reason: string;
}

export interface BotState {
  isActive: boolean;
  strategy: string;
  balance: number;
  holdings: number;
  totalPnl: number;
  takeProfit: number; // Percentage
  stopLoss: number;   // Percentage
  entryPrice: number | null;
}

export interface AnalysisResponse {
  action: 'BUY' | 'SELL' | 'HOLD';
  confidence: number;
  reasoning: string;
  sentiment: string;
  recommendedPrice?: number;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface BacktestResult {
  initialBalance: number;
  finalBalance: number;
  totalPnl: number;
  pnlPercentage: number;
  tradeCount: number;
  winRate: number;
  maxDrawdown: number;
  trades: Trade[];
}

export interface OrderBookEntry {
  price: number;
  amount: number;
  total: number;
}
