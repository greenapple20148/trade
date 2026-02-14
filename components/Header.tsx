
import React, { useState, useRef, useEffect } from 'react';

interface HeaderProps {
  asset: string;
  price: number;
  isAnalyzing: boolean;
  onAnalyze: () => void;
  onAssetChange: (newAsset: string) => void;
  onOpenMarkets: () => void;
  isLiveApiActive: boolean;
}

const SUGGESTIONS = ["BTC/USD", "ETH/USD", "NVDA", "AAPL", "TSLA", "GOOGL", "AMZN", "MSFT"];

const Header: React.FC<HeaderProps> = ({ asset, price, isAnalyzing, onAnalyze, onAssetChange, onOpenMarkets, isLiveApiActive }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      onAssetChange(searchTerm.toUpperCase());
      setSearchTerm("");
      setShowSuggestions(false);
    }
  };

  const selectSuggestion = (s: string) => {
    onAssetChange(s);
    setSearchTerm("");
    setShowSuggestions(false);
  };

  return (
    <header className="h-20 border-b border-white/5 flex items-center justify-between px-6 bg-[#0a0a0c]/80 backdrop-blur-md sticky top-0 z-20">
      <div className="flex items-center gap-6">
        <div className="relative group" ref={containerRef}>
          <div className="flex flex-col cursor-pointer" onClick={() => setShowSuggestions(!showSuggestions)}>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white group-hover:text-blue-400 transition-colors uppercase">
                {asset}
              </h1>
              <i className="fa-solid fa-chevron-down text-[10px] text-gray-500"></i>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <div className={`w-2 h-2 rounded-full ${isLiveApiActive ? 'bg-blue-400 shadow-[0_0_5px_rgba(96,165,250,0.8)]' : 'bg-red-500 shadow-[0_0_5px_rgba(239,68,68,0.5)]'}`}></div>
              <span className="text-[10px] font-medium text-gray-500 uppercase tracking-widest">
                {isLiveApiActive ? 'Public.com Live' : 'API Connection Required'}
              </span>
            </div>
          </div>

          {showSuggestions && (
            <div className="absolute top-full left-0 mt-2 w-64 glass rounded-xl border border-white/10 shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              <form onSubmit={handleSearch} className="mb-2">
                <div className="relative">
                  <input 
                    type="text" 
                    autoFocus
                    placeholder="Search Ticker..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-lg py-2 px-3 pl-8 text-xs text-white focus:outline-none focus:border-blue-500/50"
                  />
                  <i className="fa-solid fa-magnifying-glass absolute left-3 top-2.5 text-gray-500 text-[10px]"></i>
                </div>
              </form>
              <div className="max-h-48 overflow-y-auto scrollbar-hide space-y-1">
                <p className="text-[8px] font-bold text-gray-500 uppercase tracking-widest px-2 mb-1">Quick Select</p>
                {SUGGESTIONS.map(s => (
                  <button 
                    key={s}
                    onClick={() => selectSuggestion(s)}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs text-gray-300 hover:bg-blue-600/20 hover:text-blue-400 transition-all font-medium flex justify-between items-center"
                  >
                    <span>{s}</span>
                    {asset === s && <i className="fa-solid fa-check text-[10px]"></i>}
                  </button>
                ))}
                <button 
                  onClick={() => {
                    setShowSuggestions(false);
                    onOpenMarkets();
                  }}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-[10px] font-bold text-blue-400 hover:bg-blue-600/10 border border-transparent hover:border-blue-500/20 mt-1"
                >
                  <i className="fa-solid fa-layer-group"></i>
                  VIEW ALL MARKETS
                </button>
              </div>
            </div>
          )}
        </div>
        
        <div className="h-10 w-[1px] bg-white/5 mx-2"></div>
        
        <div className={price > 0 ? "" : "opacity-20"}>
          <span className="text-2xl font-mono font-medium tracking-tighter">
            {price > 0 ? `$${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "$---.---"}
          </span>
          {price > 0 && <span className="ml-2 text-xs text-blue-400 font-medium">LIVE</span>}
        </div>
      </div>
      
      <div className="flex items-center gap-3">
        <button 
          onClick={onAnalyze}
          disabled={isAnalyzing || !isLiveApiActive}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            isAnalyzing || !isLiveApiActive
              ? 'bg-purple-600/30 text-white/50 cursor-not-allowed' 
              : 'bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-900/20'
          }`}
        >
          {isAnalyzing ? (
            <i className="fa-solid fa-circle-notch animate-spin"></i>
          ) : (
            <i className="fa-solid fa-wand-magic-sparkles"></i>
          )}
          {isAnalyzing ? 'Analyzing...' : 'Deep AI Analysis'}
        </button>
        
        <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
          <i className="fa-solid fa-user text-gray-400"></i>
        </div>
      </div>
    </header>
  );
};

export default Header;
