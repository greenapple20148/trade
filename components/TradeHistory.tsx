
import React from 'react';
import { Trade } from '../types';

interface TradeHistoryProps {
  trades: Trade[];
}

const TradeHistory: React.FC<TradeHistoryProps> = ({ trades }) => {
  return (
    <div className="glass rounded-xl flex flex-col h-[700px]">
      <div className="p-5 border-b border-white/5">
        <h3 className="font-semibold text-gray-300 flex items-center gap-2">
          <i className="fa-solid fa-list-ul text-blue-400"></i>
          Trade History
        </h3>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {trades.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center opacity-30 text-gray-400">
            <i className="fa-solid fa-box-open text-4xl mb-4"></i>
            <p className="text-sm">No trades executed yet</p>
          </div>
        ) : (
          trades.map((trade) => (
            <div key={trade.id} className="p-3 bg-white/5 rounded-lg border border-white/5 hover:border-white/10 transition-colors group">
              <div className="flex justify-between items-start mb-1">
                <span className={`text-[10px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded ${
                  trade.type === 'BUY' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                }`}>
                  {trade.type}
                </span>
                <span className="text-[10px] text-gray-500 mono">
                  {trade.timestamp.toLocaleTimeString()}
                </span>
              </div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-semibold text-gray-200">{trade.asset}</span>
                <span className="text-xs font-mono text-gray-400">${trade.price.toLocaleString()}</span>
              </div>
              <div className="text-[10px] text-gray-500 leading-tight bg-black/30 p-2 rounded group-hover:bg-black/50 transition-colors">
                <p className="font-medium text-gray-400 mb-1">AI Reasoning:</p>
                {trade.reason}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default TradeHistory;
