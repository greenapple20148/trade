
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip 
} from 'recharts';
import { analyzeMarket } from './services/geminiService';
import { 
  fetchPublicQuote, 
  placePublicOrder, 
  fetchAccountBalances, 
  fetchAccountPositions, 
  fetchOrderHistory, 
  fetchAssetHistory 
} from './services/publicService';
import { PriceData, Trade, BotState, GroundingSource } from './types';

// Components
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import StatsCard from './components/StatsCard';
import TradeHistory from './components/TradeHistory';
import ControlPanel from './components/ControlPanel';
import PublicLoginModal from './components/PublicLoginModal';
import MarketPickerModal from './components/MarketPickerModal';

const App: React.FC = () => {
  const [asset, setAsset] = useState<string>("BTC/USD");
  const [priceData, setPriceData] = useState<PriceData[]>([]);
  const [currentPrice, setCurrentPrice] = useState<number>(0);
  const [isLiveApiActive, setIsLiveApiActive] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  
  const [botState, setBotState] = useState<BotState>({
    isActive: false,
    strategy: "Scalping strategy focusing on short-term momentum and Google Search sentiment analysis.",
    balance: 0,
    holdings: 0,
    totalPnl: 0,
    takeProfit: 5.0, 
    stopLoss: 2.0,   
    entryPrice: null,
  });
  
  const [trades, setTrades] = useState<Trade[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [lastAnalysis, setLastAnalysis] = useState<any>(null);
  const [sources, setSources] = useState<GroundingSource[]>([]);
  
  const [isPublicLoggedIn, setIsPublicLoggedIn] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showMarketModal, setShowMarketModal] = useState(false);
  
  const netEquity = useMemo(() => {
    return botState.balance + (botState.holdings * currentPrice);
  }, [botState.balance, botState.holdings, currentPrice]);

  useEffect(() => {
    const token = localStorage.getItem('public_com_token');
    if (token) {
      setIsPublicLoggedIn(true);
    } else {
      setShowLoginModal(true);
    }
  }, []);

  const syncAccountData = useCallback(async (token: string) => {
    try {
      const [balances, positions, orders] = await Promise.all([
        fetchAccountBalances(token),
        fetchAccountPositions(token),
        fetchOrderHistory(token)
      ]);

      const usdBalance = balances.find(b => b.currency === 'USD')?.buying_power || 0;
      const normalizedAsset = asset.split('/')[0].toUpperCase();
      const assetPosition = positions.find(p => p.asset_ticker === normalizedAsset);

      setBotState(prev => ({
        ...prev,
        balance: usdBalance,
        holdings: assetPosition?.quantity || 0,
        entryPrice: assetPosition?.average_price || null
      }));

      const apiTrades: Trade[] = orders.map(o => ({
        id: o.order_id,
        type: o.side.toUpperCase() as 'BUY' | 'SELL',
        asset: o.asset_ticker,
        price: parseFloat(o.limit_price),
        amount: parseFloat(o.quantity),
        timestamp: new Date(o.created_at),
        reason: `Public.com Status: ${o.status}`
      }));
      setTrades(apiTrades);
    } catch (e: any) {
      console.error("Account Sync Error:", e);
    }
  }, [asset]);

  useEffect(() => {
    const pollPrice = async () => {
      const token = localStorage.getItem('public_com_token');
      if (isPublicLoggedIn && token) {
        try {
          const quote = await fetchPublicQuote(asset, token);
          setCurrentPrice(quote.last_price);
          
          if (priceData.length === 0) {
            const history = await fetchAssetHistory(asset, token);
            setPriceData(history);
          } else {
            setPriceData(prev => [...prev, {
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              price: quote.last_price,
              volume: quote.volume
            }].slice(-100));
          }

          setIsLiveApiActive(true);
          setApiError(null);
          syncAccountData(token);
        } catch (error: any) {
          console.error("Polling Error:", error.message);
          if (error.message === 'UNAUTHORIZED') {
            handlePublicLogout();
            setApiError("Authentication expired");
          } else if (error.message === 'CONNECTION_FAILED') {
            setApiError("Direct API connection blocked. CORS/Network error.");
          } else {
            setApiError("Terminal Sync Issues");
          }
          setIsLiveApiActive(false);
        }
      }
    };

    pollPrice();
    const timer = setInterval(pollPrice, 10000); 
    return () => clearInterval(timer);
  }, [asset, isPublicLoggedIn, syncAccountData]);

  const executeTrade = useCallback(async (action: 'BUY' | 'SELL', price: number, reason: string) => {
    const token = localStorage.getItem('public_com_token');
    if (!token) return;

    const amount = action === 'BUY' ? (botState.balance * 0.25) / price : botState.holdings;
    if (amount <= 0 && action === 'SELL') return;

    try {
      await placePublicOrder({ ticker: asset, side: action, price, quantity: amount, token });
      await syncAccountData(token);
    } catch (error: any) {
      alert(`Order failed: ${error.message}`);
    }
  }, [asset, botState, syncAccountData]);

  const runAnalysis = useCallback(async () => {
    if (isAnalyzing || !isLiveApiActive) return;
    setIsAnalyzing(true);
    const result = await analyzeMarket(asset, priceData, botState.strategy);
    setLastAnalysis(result.analysis);
    setSources(result.sources);
    if (botState.isActive && currentPrice > 0) {
      if (result.analysis.action === 'BUY' && botState.holdings === 0) {
        executeTrade('BUY', currentPrice, result.analysis.reasoning);
      } else if (result.analysis.action === 'SELL' && botState.holdings > 0) {
        executeTrade('SELL', currentPrice, result.analysis.reasoning);
      }
    }
    setIsAnalyzing(false);
  }, [priceData, botState.isActive, botState.holdings, botState.strategy, isAnalyzing, executeTrade, currentPrice, asset, isLiveApiActive]);

  const handlePublicLogin = (token: string) => {
    localStorage.setItem('public_com_token', token);
    setIsPublicLoggedIn(true);
    setShowLoginModal(false);
    setApiError(null);
  };

  const handlePublicLogout = () => {
    localStorage.removeItem('public_com_token');
    setIsPublicLoggedIn(false);
    setIsLiveApiActive(false);
    setPriceData([]);
    setCurrentPrice(0);
    setBotState(prev => ({ ...prev, isActive: false, balance: 0, holdings: 0 }));
  };

  const handleAssetChange = (newAsset: string) => {
    setAsset(newAsset);
    setPriceData([]);
    setCurrentPrice(0);
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#0a0a0c]">
      <Sidebar isPublicLoggedIn={isPublicLoggedIn} onConnect={() => setShowLoginModal(true)} onDisconnect={handlePublicLogout} onOpenMarkets={() => setShowMarketModal(true)} />
      <main className="flex-1 flex flex-col min-w-0">
        <Header asset={asset} price={currentPrice} isAnalyzing={isAnalyzing} onAnalyze={runAnalysis} onAssetChange={handleAssetChange} onOpenMarkets={() => setShowMarketModal(true)} isLiveApiActive={isLiveApiActive} />
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatsCard title="Portfolio Value" value={currentPrice > 0 ? `$${netEquity.toLocaleString(undefined, { maximumFractionDigits: 2 })}` : "---"} icon="fa-vault" color="text-indigo-400" />
            <StatsCard title="Buying Power" value={`$${botState.balance.toLocaleString(undefined, { maximumFractionDigits: 2 })}`} icon="fa-wallet" color="text-blue-400" />
            <StatsCard title="Asset Position" value={`${botState.holdings.toFixed(4)} ${asset.split('/')[0]}`} icon="fa-coins" color="text-yellow-500" />
            <StatsCard title="Net P&L" value={botState.entryPrice ? `${((currentPrice - botState.entryPrice) / botState.entryPrice * 100).toFixed(2)}%` : "0.00%"} icon="fa-chart-line" color="text-green-500" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="glass rounded-xl p-4 h-[400px] relative">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-semibold text-gray-300">Market History ({asset})</h3>
                  <div className="flex gap-2 text-[10px] font-bold text-gray-500 uppercase">
                    <span className="flex items-center gap-1"><i className="fa-solid fa-circle text-[6px] text-blue-500 animate-pulse"></i> Direct API</span>
                  </div>
                </div>
                {isLiveApiActive && priceData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="90%">
                    <AreaChart data={priceData}>
                      <defs>
                        <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1f2937" />
                      <XAxis dataKey="time" hide />
                      <YAxis domain={['auto', 'auto']} stroke="#4b5563" fontSize={10} tickFormatter={(val) => `$${val}`} />
                      <Tooltip contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', borderRadius: '8px' }} itemStyle={{ color: '#60a5fa' }} />
                      <Area type="monotone" dataKey="price" stroke="#3b82f6" fillOpacity={1} fill="url(#colorPrice)" strokeWidth={2} isAnimationActive={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm rounded-xl text-center px-10">
                    <i className="fa-solid fa-satellite-dish text-4xl text-gray-600 mb-4 animate-pulse"></i>
                    <p className="text-gray-400 text-sm">{apiError || "Attempting direct API connection..."}</p>
                    {apiError && <p className="text-[10px] text-red-500 mt-2 font-mono">{apiError}</p>}
                  </div>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-fit">
                <ControlPanel botState={botState} setBotState={setBotState} onManualTrade={executeTrade} currentPrice={currentPrice} isPublicLoggedIn={isPublicLoggedIn} priceHistory={priceData} onRunBacktest={() => {}} isBacktesting={false} backtestResult={null} />
                <div className="glass rounded-xl p-5 overflow-hidden flex flex-col h-full">
                  <h3 className="font-semibold text-gray-300 mb-4 flex items-center gap-2 text-sm"><i className="fa-solid fa-microchip text-purple-400"></i>AI Context</h3>
                  <div className="flex-1 overflow-y-auto space-y-4 pr-2 scrollbar-hide">
                    {lastAnalysis ? (
                      <div className="space-y-4">
                        <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                          <span className="text-[9px] uppercase tracking-wider text-gray-500 font-bold">Signal</span>
                          <p className={`text-xs font-bold ${lastAnalysis.action === 'BUY' ? 'text-green-400' : 'text-red-400'}`}>{lastAnalysis.sentiment}</p>
                          <p className="text-[11px] text-gray-400 mt-2 italic leading-relaxed">"{lastAnalysis.reasoning}"</p>
                        </div>
                        {sources.map((src, i) => (
                          <a key={i} href={src.uri} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-all">
                            <i className="fa-solid fa-link text-[10px] text-blue-400"></i>
                            <span className="text-[11px] text-gray-300 truncate">{src.title}</span>
                          </a>
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-gray-600 opacity-20 py-10">
                        <i className="fa-solid fa-brain text-5xl mb-4"></i>
                        <p className="text-xs font-bold tracking-widest uppercase text-center">Neural Link Offline</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className="space-y-6"><TradeHistory trades={trades} /></div>
          </div>
        </div>
      </main>
      {showLoginModal && <PublicLoginModal onLogin={handlePublicLogin} onClose={() => setShowLoginModal(false)} />}
      {showMarketModal && <MarketPickerModal currentAsset={asset} onSelect={handleAssetChange} onClose={() => setShowMarketModal(false)} />}
    </div>
  );
};

export default App;
