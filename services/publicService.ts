
export interface PublicQuote {
  ticker: string;
  last_price: number;
  change_percent: number;
  volume: number;
  timestamp: string;
}

export interface PublicBalance {
  currency: string;
  amount: number;
  buying_power: number;
}

export interface PublicPosition {
  asset_ticker: string;
  quantity: number;
  average_price: number;
  current_price: number;
}

export interface PublicOrder {
  order_id: string;
  asset_ticker: string;
  side: 'buy' | 'sell';
  status: string;
  quantity: string;
  filled_quantity: string;
  limit_price: string;
  created_at: string;
}

/**
 * Supabase Edge Function URL.
 * Replace [PROJECT_REF] with your actual Supabase project reference if deploying.
 * For local development/demo purposes, we point to the edge function path.
 */
const SUPABASE_PROXY_URL = `https://hefztzguhmiildrmdoqf.supabase.co`;

/**
 * Common fetch wrapper for Public.com API via Supabase Edge Function.
 */
async function publicRequest(path: string, token: string, method: string = 'GET', body?: any) {
  if (!token || token === 'undefined' || token === 'null') {
    throw new Error("MISSING_TOKEN");
  }

  // We append the target Public.com path as a query parameter for our Edge Function
  const proxyUrl = `${SUPABASE_PROXY_URL}?path=${encodeURIComponent(path)}`;
  
  const options: RequestInit = {
    method,
    headers: {
      'Authorization': `Bearer ${token.trim()}`,
      'Content-Type': 'application/json'
    },
    ...(body && { body: JSON.stringify(body) })
  };

  try {
    const response = await fetch(proxyUrl, options);
    
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error("UNAUTHORIZED");
      }
      const errorText = await response.text().catch(() => "Unknown Error");
      throw new Error(`API_ERROR_${response.status}: ${errorText}`);
    }
    
    return await response.json();
  } catch (error: any) {
    console.error("Public.com Proxy Request Failure:", error);
    if (error.name === 'TypeError') {
      throw new Error("EDGE_FUNCTION_UNREACHABLE");
    }
    throw error;
  }
}

export const fetchPublicQuote = async (ticker: string, token: string): Promise<PublicQuote> => {
  const normalized = ticker.split('/')[0].toUpperCase();
  const data = await publicRequest(`/assets/${normalized}/quote`, token);
  return {
    ticker: normalized,
    last_price: parseFloat(data.last_price || 0),
    change_percent: parseFloat(data.change_percent || 0),
    volume: parseFloat(data.volume || 0),
    timestamp: new Date().toISOString()
  };
};

export const fetchAccountBalances = async (token: string): Promise<PublicBalance[]> => {
  const data = await publicRequest('/account/balances', token);
  return (data.balances || []).map((b: any) => ({
    currency: b.currency,
    amount: parseFloat(b.amount || 0),
    buying_power: parseFloat(b.buying_power || 0)
  }));
};

export const fetchAccountPositions = async (token: string): Promise<PublicPosition[]> => {
  const data = await publicRequest('/account/positions', token);
  return (data.positions || []).map((p: any) => ({
    asset_ticker: p.asset_ticker,
    quantity: parseFloat(p.quantity || 0),
    average_price: parseFloat(p.average_price || 0),
    current_price: parseFloat(p.current_price || 0)
  }));
};

export const fetchOrderHistory = async (token: string): Promise<PublicOrder[]> => {
  const data = await publicRequest('/orders', token);
  return data.orders || [];
};

export const fetchAssetHistory = async (ticker: string, token: string, interval: string = '1h'): Promise<any[]> => {
  const normalized = ticker.split('/')[0].toUpperCase();
  const data = await publicRequest(`/assets/${normalized}/history?interval=${interval}`, token);
  return (data.history || []).map((h: any) => ({
    time: new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    price: parseFloat(h.price || 0),
    volume: parseFloat(h.volume || 0)
  }));
};

export const placePublicOrder = async (params: {
  ticker: string;
  side: 'BUY' | 'SELL';
  price: number;
  quantity: number;
  token: string;
}): Promise<any> => {
  const normalized = params.ticker.split('/')[0].toUpperCase();
  return publicRequest('/orders', params.token, 'POST', {
    asset_ticker: normalized,
    side: params.side.toLowerCase(),
    order_type: 'limit',
    limit_price: params.price.toString(),
    quantity: params.quantity.toString()
  });
};

export const searchAssets = async (query: string, token: string): Promise<any[]> => {
  if (!query || query.length < 2) return [];
  const data = await publicRequest(`/assets/search?q=${encodeURIComponent(query)}`, token);
  return data.assets || [];
};
