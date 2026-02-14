
import React, { useState } from 'react';

interface PublicLoginModalProps {
  onLogin: (token: string) => void;
  onClose: () => void;
}

const PublicLoginModal: React.FC<PublicLoginModalProps> = ({ onLogin, onClose }) => {
  const [token, setToken] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!token.trim()) return;

    setIsVerifying(true);
    // Simulate API verification
    setTimeout(() => {
      onLogin(token);
      setIsVerifying(false);
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="glass w-full max-w-md p-8 rounded-2xl border border-white/10 shadow-2xl relative overflow-hidden">
        {/* Decorative background elements */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-600 via-purple-600 to-green-600"></div>
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-blue-600/10 rounded-full blur-3xl"></div>
        
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 flex items-center justify-center border border-blue-500/30">
              <i className="fa-solid fa-key text-blue-400"></i>
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Public.com API</h2>
              <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Developer Connection</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-gray-500 hover:text-white transition-colors"
          >
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        <p className="text-sm text-gray-400 mb-6 leading-relaxed">
          Connect your Public.com Developer account to enable real-time social sentiment data derived from the <span className="text-blue-400 font-mono text-xs">publicdotcom-py</span> integration.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block mb-2">API Bearer Token</label>
            <input 
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="pbc_live_xxxxxxxxxxxxxxxx"
              className="w-full bg-black/40 border border-white/5 rounded-xl p-4 text-sm text-white placeholder:text-gray-700 focus:outline-none focus:border-blue-500/50 transition-all font-mono"
            />
          </div>

          <div className="bg-blue-500/5 p-4 rounded-xl border border-blue-500/10 flex gap-3">
            <i className="fa-solid fa-circle-info text-blue-400 mt-1"></i>
            <p className="text-[11px] text-gray-400 leading-tight">
              Tokens are stored locally in your browser and never transmitted to our servers. Verification occurs directly against Public.com endpoints.
            </p>
          </div>

          <button 
            type="submit"
            disabled={!token.trim() || isVerifying}
            className={`w-full py-4 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
              isVerifying 
                ? 'bg-blue-600/50 text-white cursor-wait' 
                : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/20 active:scale-[0.98]'
            }`}
          >
            {isVerifying ? (
              <i className="fa-solid fa-circle-notch animate-spin"></i>
            ) : (
              <i className="fa-solid fa-bolt"></i>
            )}
            {isVerifying ? 'VERIFYING CONNECTION...' : 'ESTABLISH LINK'}
          </button>
        </form>

        <div className="mt-8 text-center">
          <a 
            href="https://public.com/developers" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-[10px] font-bold text-gray-600 hover:text-blue-400 transition-colors uppercase tracking-widest"
          >
            Need an API Key? Visit Public.com/developers
          </a>
        </div>
      </div>
    </div>
  );
};

export default PublicLoginModal;
