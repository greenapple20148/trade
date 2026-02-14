
import React, { useState, useEffect } from 'react';
import { searchAssets } from '../services/publicService';

interface MarketPickerModalProps {
  onSelect: (ticker: string) => void;
  onClose: () => void;
  currentAsset: string;
}

const MarketPickerModal: React.FC<MarketPickerModalProps> = ({ onSelect, onClose, currentAsset }) => {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('public_com_token');
    if (!token || search.length < 2) {
      setResults([]);
      setError(null);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const assets = await searchAssets(search, token);
        setResults(assets || []);
      } catch (e: any) {
        console.error("Search API Error:", e);
        if (e.message === 'CONNECTION_FAILED') {
          setError("Direct connection failed. CORS may be blocking this request.");
        } else if (e.message === 'UNAUTHORIZED') {
          setError("Invalid or expired API token.");
        } else {
          setError("Market search is currently unavailable.");
        }
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 backdrop-blur-md animate-in fade-in duration-300 p-4">
      <div className="glass w-full max-w-2xl h-[600px] flex flex-col rounded-2xl border border-white/10 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600"></div>
        
        <div className="p-6 border-b border-white/5 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Public.com Asset Search</h2>
            <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Search 5000+ Stocks & Crypto</p>
          </div>
          <button onClick={onClose} className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-gray-400 hover:text-white transition-colors">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div className="px-6 py-4">
          <div className="relative">
            <input 
              type="text" 
              placeholder="Type ticker or company name..."
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-xl py-4 px-12 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-all font-medium"
            />
            {loading ? (
              <i className="fa-solid fa-circle-notch animate-spin absolute left-5 top-1/2 -translate-y-1/2 text-blue-400"></i>
            ) : (
              <i className="fa-solid fa-magnifying-glass absolute left-5 top-1/2 -translate-y-1/2 text-gray-500"></i>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-2 scrollbar-hide">
          {error ? (
            <div className="h-full flex flex-col items-center justify-center text-red-400/60 space-y-4">
              <i className="fa-solid fa-triangle-exclamation text-4xl"></i>
              <p className="text-xs font-bold uppercase tracking-widest text-center px-12">{error}</p>
            </div>
          ) : results.length > 0 ? (
            results.map((asset) => (
              <button
                key={asset.ticker}
                onClick={() => {
                  onSelect(asset.ticker);
                  onClose();
                }}
                className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all ${
                  currentAsset === asset.ticker ? 'bg-blue-600/10 border-blue-500/50' : 'bg-white/5 border-white/5 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center font-bold text-xs text-blue-400">
                    {asset.ticker.slice(0, 2)}
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-bold text-white">{asset.ticker}</p>
                    <p className="text-[10px] text-gray-500 truncate max-w-[300px]">{asset.name}</p>
                  </div>
                </div>
                {currentAsset === asset.ticker ? (
                  <i className="fa-solid fa-circle-check text-blue-400"></i>
                ) : (
                  <i className="fa-solid fa-chevron-right text-gray-700 text-xs"></i>
                )}
              </button>
            ))
          ) : (
            <div className="h-full flex flex-col items-center justify-center opacity-30 text-gray-500 space-y-4">
              <i className="fa-solid fa-search text-5xl"></i>
              <p className="text-xs font-bold uppercase tracking-widest">
                {search ? (loading ? "Searching..." : "No results found") : "Start typing to search markets"}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MarketPickerModal;
