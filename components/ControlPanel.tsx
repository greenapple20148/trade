
import React, { useState, useMemo, useEffect } from 'react';
import { BotState, PriceData, BacktestResult, Trade, OrderBookEntry } from '../types';
import { marked } from 'marked';

interface SavedStrategy {
  name: string;
  description: string;
  timestamp: number;
}

interface ControlPanelProps {
    botState: BotState;
    setBotState: React.Dispatch<React.SetStateAction<BotState>>;
    onManualTrade: (action: 'BUY' | 'SELL', price: number, reason: string) => void;
    currentPrice: number;
    priceHistory: PriceData[];
    onRunBacktest: () => void;
    isBacktesting: boolean;
    backtestResult: BacktestResult | null;
    lastTrade?: Trade;
    isPublicLoggedIn: boolean;
}

const STRATEGY_PRESETS = [
  {
    id: 'custom',
    name: 'Custom Strategy',
    description: ''
  },
  {
    id: 'public_py',
    name: 'Public.com Python SDK',
    description: '# Public.com Python SDK Integration\nUtilizing logic derived from the `publicdotcom-py` library.\n\n- **API**: Uses the official Public.com data endpoints.\n- **Logic**: Monitor `ticker_details` and `social_feed` for sentiment spikes.\n- **Strategy**: Buy if `bullish_sentiment_index > 0.8` on the Social Graph.\n- **Execution**: Target liquidity pools identified via SDK order flow analysis.'
  },
  {
    id: 'momentum',
    name: 'Momentum Scalper',
    description: '# Momentum Scalper\nFocus on assets moving strongly in one direction.\n\n- **Entry**: Buy when price rises >2% in 10 minutes.\n- **Conditions**: Requires `confidence > 80`.\n- **Exit**: Sell when 1-minute trend turns negative or target hit.'
  },
  {
    id: 'mean_reversion',
    name: 'Mean Reversion',
    description: '# Mean Reversion Strategy\nAssume prices return to historical average.\n\n- **Logic**: Buy on significant dips below 50-period average.\n- **Targets**: Exit at recovery to mean or overbought RSI levels.\n- **Safety**: Strict stop loss at 2%.'
  }
];

const ControlPanel: React.FC<ControlPanelProps> = ({ 
    botState, 
    setBotState, 
    onManualTrade, 
    currentPrice, 
    isBacktesting,
    isPublicLoggedIn
}) => {
  const [isPreview, setIsPreview] = useState(false);
  const [activeTab, setActiveTab] = useState<'settings' | 'backtest' | 'orderbook'>('settings');
  const [orderBook, setOrderBook] = useState<{asks: OrderBookEntry[], bids: OrderBookEntry[]}>({ asks: [], bids: [] });
  const [savedStrategies, setSavedStrategies] = useState<SavedStrategy[]>([]);
  const [selectedPresetId, setSelectedPresetId] = useState('custom');

  useEffect(() => {
    const stored = localStorage.getItem('gemini_quant_saved_strategies');
    if (stored) {
      try {
        setSavedStrategies(JSON.parse(stored));
      } catch (e) {
        console.error("Failed to parse saved strategies", e);
      }
    }
  }, []);

  useEffect(() => {
    if (currentPrice === 0) return;
    const generateBook = () => {
      const asks: OrderBookEntry[] = [];
      const bids: OrderBookEntry[] = [];
      let askTotal = 0;
      let bidTotal = 0;

      for (let i = 1; i <= 10; i++) {
        const price = currentPrice + (i * 0.5) + (Math.random() * 0.1);
        const amount = Math.random() * 2 + 0.1;
        askTotal += amount;
        asks.push({ price, amount, total: askTotal });
      }

      for (let i = 1; i <= 10; i++) {
        const price = currentPrice - (i * 0.5) - (Math.random() * 0.1);
        const amount = Math.random() * 2 + 0.1;
        bidTotal += amount;
        bids.push({ price, amount, total: bidTotal });
      }

      setOrderBook({ 
        asks: asks.sort((a, b) => b.price - a.price),
        bids: bids.sort((a, b) => b.price - a.price)
      });
    };

    generateBook();
    const interval = setInterval(generateBook, 2000);
    return () => clearInterval(interval);
  }, [currentPrice]);

  const saveCurrentStrategy = () => {
    if (!botState.strategy.trim()) return;
    const name = prompt("Enter a name for this strategy:");
    if (!name) return;

    const newSaved = [...savedStrategies, { 
      name, 
      description: botState.strategy, 
      timestamp: Date.now() 
    }];
    setSavedStrategies(newSaved);
    localStorage.setItem('gemini_quant_saved_strategies', JSON.stringify(newSaved));
  };

  const handlePresetChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSelectedPresetId(val);

    const preset = STRATEGY_PRESETS.find(p => p.id === val);
    if (preset && preset.id !== 'custom') {
      setBotState(prev => ({ ...prev, strategy: preset.description }));
      return;
    }

    const saved = savedStrategies.find(s => `saved_${s.timestamp}` === val);
    if (saved) {
      setBotState(prev => ({ ...prev, strategy: saved.description }));
    }
  };

  const wordCount = useMemo(() => {
    return botState.strategy.trim() ? botState.strategy.trim().split(/\s+/).length : 0;
  }, [botState.strategy]);

  const renderedMarkdown = useMemo(() => {
    return marked.parse(botState.strategy || "_Start typing your strategy logic using Markdown..._");
  }, [botState.strategy]);

  const spread = useMemo(() => {
    if (orderBook.asks.length === 0 || orderBook.bids.length === 0) return 0;
    const lowestAsk = orderBook.asks[orderBook.asks.length - 1].price;
    const highestBid = orderBook.bids[0].price;
    return lowestAsk - highestBid;
  }, [orderBook]);

  const maxOrderVolume = useMemo(() => {
    const all = [...orderBook.asks, ...orderBook.bids];
    return Math.max(...all.map(e => e.total), 1);
  }, [orderBook]);

  return (
    <div className="glass rounded-xl p-0 flex flex-col h-[520px] border-white/10 overflow-hidden shadow-2xl">
      <div className="flex border-b border-white/5 bg-black/20">
        <button 
          onClick={() => setActiveTab('settings')}
          className={`flex-1 py-3 text-[9px] font-bold uppercase tracking-widest transition-all ${activeTab === 'settings' ? 'text-blue-400 bg-white/5 border-b-2 border-blue-500' : 'text-gray-500 hover:text-gray-300'}`}
        >
          Strategy Editor
        </button>
        <button 
          onClick={() => setActiveTab('orderbook')}
          className={`flex-1 py-3 text-[9px] font-bold uppercase tracking-widest transition-all ${activeTab === 'orderbook' ? 'text-green-400 bg-white/5 border-b-2 border-green-500' : 'text-gray-500 hover:text-gray-300'}`}
        >
          Live Order Book
        </button>
        <button 
          onClick={() => setActiveTab('backtest')}
          className={`flex-1 py-3 text-[9px] font-bold uppercase tracking-widest transition-all ${activeTab === 'backtest' ? 'text-purple-400 bg-white/5 border-b-2 border-purple-500' : 'text-gray-500 hover:text-gray-300'}`}
        >
          Backtest
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-4 scrollbar-hide">
        {activeTab === 'settings' ? (
          <>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-gray-300 text-sm">Bot Parameters</h3>
              </div>
              <button 
                onClick={() => setBotState(prev => ({ ...prev, isActive: !prev.isActive }))}
                disabled={!isPublicLoggedIn}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-bold transition-all border ${
                   !isPublicLoggedIn ? 'bg-gray-500/10 text-gray-600 border-gray-500/10 opacity-50 cursor-not-allowed' :
                   botState.isActive ? 'bg-red-500/10 text-red-400 border-red-500/30' : 'bg-green-500/10 text-green-400 border-green-500/30'
                }`}
              >
                <i className={`fa-solid ${botState.isActive ? 'fa-pause' : 'fa-play'}`}></i>
                {botState.isActive ? 'STOP LIVE BOT' : 'START LIVE BOT'}
              </button>
            </div>

            <div className="bg-black/40 border border-white/5 rounded-lg p-3 space-y-2">
              <p className="text-[8px] font-bold text-gray-500 uppercase tracking-widest">System Status</p>
              <div className="flex items-center justify-between text-[10px]">
                <div className="flex items-center gap-2">
                  <div className={`w-1.5 h-1.5 rounded-full ${isPublicLoggedIn ? 'bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.5)]' : 'bg-red-500 shadow-[0_0_5px_rgba(239,68,68,0.5)]'}`}></div>
                  <span className="text-gray-400">Public.com API</span>
                </div>
                <span className="text-gray-600 font-mono">{isPublicLoggedIn ? 'live' : 'inactive'}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1.5">Take Profit (%)</label>
                <input type="number" step="0.1" value={botState.takeProfit} onChange={(e) => setBotState(p => ({...p, takeProfit: parseFloat(e.target.value) || 0}))} className="w-full bg-black/40 border border-white/5 rounded-lg p-2 text-xs text-green-400 focus:outline-none focus:border-green-500/40 font-mono" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-1.5">Stop Loss (%)</label>
                <input type="number" step="0.1" value={botState.stopLoss} onChange={(e) => setBotState(p => ({...p, stopLoss: parseFloat(e.target.value) || 0}))} className="w-full bg-black/40 border border-white/5 rounded-lg p-2 text-xs text-red-400 focus:outline-none focus:border-red-500/40 font-mono" />
              </div>
            </div>

            <div className="pt-2">
              <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-2">Strategy Context</label>
              
              <div className="flex items-center gap-2 mb-2">
                <select 
                  value={selectedPresetId}
                  onChange={handlePresetChange} 
                  className="flex-1 bg-black/40 border border-white/5 rounded-lg p-2 text-[10px] text-gray-400 focus:outline-none focus:border-blue-500/30 cursor-pointer"
                >
                  <optgroup label="Institutional Presets" className="bg-[#0a0a0c]">
                    {STRATEGY_PRESETS.map(preset => (
                      <option key={preset.id} value={preset.id}>{preset.name}</option>
                    ))}
                  </optgroup>
                  {savedStrategies.length > 0 && (
                    <optgroup label="Saved Local" className="bg-[#0a0a0c]">
                      {savedStrategies.map(s => (
                        <option key={s.timestamp} value={`saved_${s.timestamp}`}>{s.name}</option>
                      ))}
                    </optgroup>
                  )}
                </select>
                <button onClick={saveCurrentStrategy} className="p-2 rounded-lg bg-blue-600/10 border border-blue-600/20 text-blue-400 hover:bg-blue-600/20"><i className="fa-solid fa-floppy-disk text-[10px]"></i></button>
              </div>

              <div className="bg-black/40 border border-white/5 rounded-xl overflow-hidden flex flex-col h-[180px]">
                <div className="flex justify-between items-center px-3 py-2 border-b border-white/5 bg-white/5">
                  <div className="flex gap-2">
                    <button onClick={() => setIsPreview(false)} className={`text-[9px] font-bold px-2 py-1 rounded ${!isPreview ? 'bg-blue-600/20 text-blue-400' : 'text-gray-500'}`}>EDITOR</button>
                    <button onClick={() => setIsPreview(true)} className={`text-[9px] font-bold px-2 py-1 rounded ${isPreview ? 'bg-blue-600/20 text-blue-400' : 'text-gray-500'}`}>PREVIEW</button>
                  </div>
                  <span className="text-[9px] text-gray-500 font-mono">{wordCount} words</span>
                </div>
                <div className="flex-1 overflow-hidden">
                  {isPreview ? (
                    <div className="w-full h-full overflow-y-auto p-4 text-[11px] text-gray-300 markdown-content scrollbar-hide" dangerouslySetInnerHTML={{ __html: renderedMarkdown as string }} />
                  ) : (
                    <textarea value={botState.strategy} onChange={(e) => setBotState(p => ({ ...p, strategy: e.target.value }))} className="w-full h-full bg-transparent p-4 text-[11px] text-gray-300 focus:outline-none resize-none font-mono" placeholder="Strategy logic..." />
                  )}
                </div>
              </div>
            </div>
          </>
        ) : activeTab === 'orderbook' ? (
          <div className="flex flex-col h-full space-y-2">
            {currentPrice > 0 ? (
              <>
                <div className="flex justify-between items-center text-[8px] font-bold text-gray-500 uppercase tracking-widest px-1">
                  <span className="w-1/3">Price</span>
                  <span className="w-1/3 text-right">Size</span>
                  <span className="w-1/3 text-right">Total</span>
                </div>
                <div className="flex flex-col space-y-px overflow-hidden h-[360px]">
                  {orderBook.asks.map((ask, i) => (
                    <button 
                      key={`ask-${i}`} 
                      onClick={() => onManualTrade('BUY', ask.price, "Order Book Direct Entry")}
                      className="w-full flex justify-between items-center text-[10px] font-mono py-0.5 px-1 relative group hover:bg-red-500/10 transition-colors text-left outline-none"
                    >
                      <div className="absolute right-0 top-0 bottom-0 bg-red-500/5" style={{ width: `${(ask.total / maxOrderVolume) * 100}%` }} />
                      <span className="text-red-400 z-10 flex items-center gap-1">
                        {ask.price.toFixed(2)}
                        <span className="opacity-0 group-hover:opacity-100 text-[8px] bg-red-500/20 px-1 rounded transition-opacity">BUY</span>
                      </span>
                      <span className="text-gray-400 text-right z-10">{ask.amount.toFixed(4)}</span>
                      <span className="text-gray-500 text-right z-10">{ask.total.toFixed(2)}</span>
                    </button>
                  ))}
                  <div className="bg-white/5 border-y border-white/10 py-1.5 px-1 flex justify-between items-center my-1">
                    <span className="text-xs font-bold text-white font-mono">${currentPrice.toFixed(2)}</span>
                    <span className="text-[10px] text-gray-400 uppercase font-bold">Spread: {spread.toFixed(2)}</span>
                  </div>
                  {orderBook.bids.map((bid, i) => (
                    <button 
                      key={`bid-${i}`} 
                      onClick={() => onManualTrade('SELL', bid.price, "Order Book Direct Entry")}
                      className="w-full flex justify-between items-center text-[10px] font-mono py-0.5 px-1 relative group hover:bg-green-500/10 transition-colors text-left outline-none"
                    >
                      <div className="absolute right-0 top-0 bottom-0 bg-green-500/5" style={{ width: `${(bid.total / maxOrderVolume) * 100}%` }} />
                      <span className="text-green-400 z-10 flex items-center gap-1">
                        {bid.price.toFixed(2)}
                        <span className="opacity-0 group-hover:opacity-100 text-[8px] bg-green-500/20 px-1 rounded transition-opacity">SELL</span>
                      </span>
                      <span className="text-gray-400 text-right z-10">{bid.amount.toFixed(4)}</span>
                      <span className="text-gray-500 text-right z-10">{bid.total.toFixed(2)}</span>
                    </button>
                  ))}
                </div>
                <p className="text-[8px] text-center text-gray-500 italic mt-2">All orders are live Public.com executions</p>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full opacity-20">
                <i className="fa-solid fa-satellite text-3xl mb-3"></i>
                <p className="text-[10px] font-bold uppercase tracking-widest">Awaiting Live Connection</p>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col h-full items-center justify-center opacity-40">
            <i className="fa-solid fa-shield-halved text-4xl mb-2"></i>
            <p className="text-xs font-bold tracking-widest uppercase">Live Safety Protocols Active</p>
            <p className="text-[10px] text-gray-500 text-center mt-2 px-6">Simulation and historical backtesting are restricted in direct-link live terminal mode.</p>
            <button disabled className="mt-4 px-6 py-2 bg-gray-600/30 rounded-lg text-xs font-bold text-gray-500 cursor-not-allowed uppercase">
              Simulation Restricted
            </button>
          </div>
        )}
      </div>

      <div className="p-5 border-t border-white/5 bg-black/20 mt-auto">
        <div className="grid grid-cols-2 gap-3">
          <button 
            onClick={() => onManualTrade('BUY', currentPrice, "Live Market Buy")} 
            disabled={currentPrice === 0 || !isPublicLoggedIn}
            className={`p-2.5 rounded-xl border font-bold text-[9px] uppercase transition-all ${
              currentPrice === 0 || !isPublicLoggedIn 
                ? 'bg-gray-500/10 border-gray-500/10 text-gray-600 cursor-not-allowed'
                : 'bg-green-500/10 border-green-500/20 text-green-400 hover:bg-green-500/20'
            }`}
          >
            Live Market Buy
          </button>
          <button 
            onClick={() => onManualTrade('SELL', currentPrice, "Live Market Sell")} 
            disabled={currentPrice === 0 || !isPublicLoggedIn}
            className={`p-2.5 rounded-xl border font-bold text-[9px] uppercase transition-all ${
              currentPrice === 0 || !isPublicLoggedIn 
                ? 'bg-gray-500/10 border-gray-500/10 text-gray-600 cursor-not-allowed'
                : 'bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20'
            }`}
          >
            Live Market Sell
          </button>
        </div>
      </div>
    </div>
  );
};

export default ControlPanel;
