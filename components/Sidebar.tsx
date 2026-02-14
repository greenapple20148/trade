
import React from 'react';

interface SidebarProps {
  isPublicLoggedIn: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  onOpenMarkets: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isPublicLoggedIn, onConnect, onDisconnect, onOpenMarkets }) => {
  const links = [
    { icon: 'fa-chart-pie', label: 'Dashboard', active: true },
    { icon: 'fa-bolt', label: 'Strategies' },
    { icon: 'fa-microchip', label: 'AI Models' },
    { icon: 'fa-gear', label: 'Settings' }
  ];

  return (
    <aside className="w-16 md:w-64 border-r border-white/5 flex flex-col bg-[#0a0a0c] hidden md:flex">
      <div className="p-6">
        <div className="flex items-center gap-3 text-blue-500 mb-8">
          <div className="w-8 h-8 rounded-lg bg-blue-600/20 flex items-center justify-center">
            <i className="fa-solid fa-terminal text-sm"></i>
          </div>
          <span className="font-bold text-xl tracking-tighter text-white">GeminiQuant</span>
        </div>
        
        <nav className="space-y-1">
          {links.map((link, idx) => (
            <button 
              key={idx}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${
                link.active 
                  ? 'bg-blue-600/10 text-blue-400 font-medium' 
                  : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
              }`}
            >
              <i className={`fa-solid ${link.icon} w-5 text-center`}></i>
              <span className="text-sm">{link.label}</span>
            </button>
          ))}
          <button 
            onClick={onOpenMarkets}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-white/5 transition-all"
          >
            <i className="fa-solid fa-layer-group w-5 text-center"></i>
            <span className="text-sm">Markets</span>
          </button>
        </nav>
      </div>

      <div className="px-6 mb-6">
        <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Connectors</span>
            {isPublicLoggedIn && (
              <span className="flex h-2 w-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]"></span>
            )}
          </div>
          
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-300">Public.com</span>
              <span className={`text-[9px] font-bold ${isPublicLoggedIn ? 'text-green-500' : 'text-gray-600'}`}>
                {isPublicLoggedIn ? 'CONNECTED' : 'DISCONNECTED'}
              </span>
            </div>
            
            {isPublicLoggedIn ? (
              <button 
                onClick={onDisconnect}
                className="w-full py-1.5 rounded-lg text-[10px] font-bold bg-white/5 text-gray-400 hover:bg-red-500/10 hover:text-red-400 transition-all border border-transparent hover:border-red-500/20"
              >
                LOGOUT
              </button>
            ) : (
              <button 
                onClick={onConnect}
                className="w-full py-1.5 rounded-lg text-[10px] font-bold bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 transition-all border border-blue-500/30"
              >
                LOGIN TO API
              </button>
            )}
          </div>
        </div>
      </div>
      
      <div className="mt-auto p-6">
        <div className="bg-gradient-to-br from-blue-600/20 to-purple-600/20 p-4 rounded-xl border border-white/5">
          <p className="text-xs font-medium text-blue-400 mb-1 uppercase tracking-tight">Pro License</p>
          <p className="text-[10px] text-gray-400 leading-tight mb-3">AI Engine & Grounding Active.</p>
          <div className="h-1.5 w-full bg-black/40 rounded-full overflow-hidden">
            <div className="h-full bg-blue-500 w-3/4 shadow-[0_0_8px_rgba(59,130,246,0.5)]"></div>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
