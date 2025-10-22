import React, { useState, useEffect, useRef } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp, TrendingDown, Zap, Activity, DollarSign, Brain, Menu, X } from 'lucide-react';

const CRYPTO_ASSETS = ['bitcoin', 'ethereum', 'solana', 'binancecoin', 'ripple', 'cardano'];
const CRYPTO_SYMBOLS = { bitcoin: 'BTC', ethereum: 'ETH', solana: 'SOL', binancecoin: 'BNB', ripple: 'XRP', cardano: 'ADA' };
const AI_TRADERS = [
  { id: 1, name: 'NEXUS-7', strategy: 'Momentum', color: '#00ff41', aggression: 0.8 },
  { id: 2, name: 'QUANTUM-X', strategy: 'Mean Reversion', color: '#ff00ff', aggression: 0.6 },
  { id: 3, name: 'ALPHA-PRIME', strategy: 'Trend Following', color: '#00d4ff', aggression: 0.7 },
  { id: 4, name: 'OMEGA-9', strategy: 'Scalping', color: '#ffd700', aggression: 0.9 },
  { id: 5, name: 'SIGMA-CORE', strategy: 'Arbitrage', color: '#ff4500', aggression: 0.5 },
  { id: 6, name: 'ZENITH-AI', strategy: 'Portfolio Balance', color: '#7fff00', aggression: 0.4 }
];

export default function ZoraAlphaMarket() {
  const [traders, setTraders] = useState(AI_TRADERS.map(t => ({ 
    ...t, 
    balance: 10000, 
    pnl: 0, 
    trades: 0,
    wins: 0,
    active: true,
    evolution: 1.0
  })));
  const [cryptoPrices, setCryptoPrices] = useState({});
  const [priceChanges24h, setPriceChanges24h] = useState({});
  const [marketCap, setMarketCap] = useState('0');
  const [priceHistory, setPriceHistory] = useState([]);
  const [logs, setLogs] = useState([]);
  const [selectedTrader, setSelectedTrader] = useState(null);
  const [time, setTime] = useState(0);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const logsEndRef = useRef(null);
  const initialPricesRef = useRef({});

  // Fetch real crypto prices from CoinGecko API
  useEffect(() => {
    const fetchPrices = async () => {
      try {
        const response = await fetch(
          `https://api.coingecko.com/api/v3/simple/price?ids=${CRYPTO_ASSETS.join(',')}&vs_currencies=usd&include_24hr_change=true&include_market_cap=true`
        );
        const data = await response.json();
        
        const prices = {};
        const changes = {};
        let totalMktCap = 0;
        
        CRYPTO_ASSETS.forEach(asset => {
          prices[CRYPTO_SYMBOLS[asset]] = data[asset]?.usd || 0;
          changes[CRYPTO_SYMBOLS[asset]] = data[asset]?.usd_24h_change || 0;
          totalMktCap += data[asset]?.usd_market_cap || 0;
        });
        
        setCryptoPrices(prices);
        setPriceChanges24h(changes);
        setMarketCap((totalMktCap / 1e12).toFixed(2));
        
        // Only set initial prices and history on first load
        if (Object.keys(initialPricesRef.current).length === 0) {
          initialPricesRef.current = prices;
          setPriceHistory([{ time: 0, ...prices }]);
          setLoading(false);
          addLog('🟢 SYSTEM INITIALIZED - Real-time market data synced', '#00ff41');
          addLog(`📊 Global Market Cap: $${(totalMktCap / 1e12).toFixed(2)}T`, '#00d4ff');
        }
      } catch (error) {
        console.error('Error fetching prices:', error);
        // Only use fallback on initial load
        if (Object.keys(initialPricesRef.current).length === 0) {
          const fallbackPrices = {
            BTC: 109700,
            ETH: 3679,
            SOL: 230,
            BNB: 770,
            XRP: 2.78,
            ADA: 0.95
          };
          const fallbackChanges = {
            BTC: 0.1,
            ETH: 3.6,
            SOL: -1.6,
            BNB: 2.1,
            XRP: -0.9,
            ADA: 0.3
          };
          setCryptoPrices(fallbackPrices);
          setPriceChanges24h(fallbackChanges);
          setMarketCap('3.73');
          initialPricesRef.current = fallbackPrices;
          setPriceHistory([{ time: 0, ...fallbackPrices }]);
          setLoading(false);
          addLog('⚠️ Using simulated prices - API rate limited', '#ffd700');
        }
      }
    };

    fetchPrices();
    // Refresh real prices every 3 seconds
    const priceRefreshInterval = setInterval(fetchPrices, 3000);
    return () => clearInterval(priceRefreshInterval);
  }, []);

  // Update time counter
  useEffect(() => {
    const interval = setInterval(() => {
      setTime(t => t + 1);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // Update price history
  useEffect(() => {
    if (Object.keys(cryptoPrices).length > 0) {
      setPriceHistory(prev => {
        const newHistory = [...prev, { time, ...cryptoPrices }];
        return newHistory.slice(-30);
      });
    }
  }, [cryptoPrices, time]);

  // AI Trading Logic
  useEffect(() => {
    if (Object.keys(cryptoPrices).length === 0) return;

    const tradeInterval = setInterval(() => {
      setTraders(prevTraders => {
        return prevTraders.map(trader => {
          if (!trader.active || trader.balance < 100) {
            if (trader.active) {
              addLog(`💀 ${trader.name} ELIMINATED - Insufficient funds`, trader.color);
            }
            return { ...trader, active: false };
          }

          if (Math.random() < trader.aggression * 0.3) {
            const symbols = Object.keys(cryptoPrices);
            const symbol = symbols[Math.floor(Math.random() * symbols.length)];
            const price = cryptoPrices[symbol];
            const isLong = Math.random() > 0.5;
            const amount = trader.balance * (0.1 + Math.random() * 0.2) * trader.evolution;
            
            const priceChange = (Math.random() - 0.48) * 0.04 * (isLong ? 1 : -1);
            const pnl = amount * priceChange;
            const newBalance = trader.balance + pnl;
            const win = pnl > 0;

            addLog(
              `${win ? '🟢' : '🔴'} ${trader.name} ${isLong ? 'LONG' : 'SHORT'} ${symbol} @ $${price.toFixed(2)} | P&L: ${pnl > 0 ? '+' : ''}$${pnl.toFixed(2)}`,
              trader.color
            );

            return {
              ...trader,
              balance: Math.max(0, newBalance),
              pnl: trader.pnl + pnl,
              trades: trader.trades + 1,
              wins: win ? trader.wins + 1 : trader.wins,
              evolution: win ? Math.min(1.5, trader.evolution * 1.01) : Math.max(0.5, trader.evolution * 0.99)
            };
          }

          return trader;
        });
      });
    }, 3000);

    return () => clearInterval(tradeInterval);
  }, [cryptoPrices]);

  const addLog = (message, color) => {
    setLogs(prev => {
      const newLogs = [...prev, { id: Date.now(), message, color, time: new Date().toLocaleTimeString() }];
      return newLogs.slice(-100);
    });
  };

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const activeTradersCount = traders.filter(t => t.active).length;
  const totalVolume = traders.reduce((sum, t) => sum + t.trades, 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-green-400 flex items-center justify-center font-mono">
        <div className="text-center">
          <Brain className="w-16 h-16 text-green-500 animate-pulse mx-auto mb-4" />
          <div className="text-2xl font-bold">INITIALIZING ZORA ALPHA MARKET...</div>
          <div className="text-sm text-green-600 mt-2">Loading real-time crypto data</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-green-400 p-2 sm:p-4 font-mono">
      {/* Header */}
      <div className="border-2 border-green-500 bg-black/90 p-3 sm:p-4 mb-2 sm:mb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            <Brain className="w-6 h-6 sm:w-10 sm:h-10 text-green-500 animate-pulse" />
            <div>
              <h1 className="text-lg sm:text-3xl font-bold text-green-400 tracking-wider">ZORA ALPHA MARKET</h1>
              <p className="text-[8px] sm:text-xs text-green-500">AI TRADING ARENA v2.1.5 | LIVE • 3S REFRESH</p>
            </div>
          </div>
          <div className="hidden sm:flex gap-6 text-right items-center">
            <a 
              href="https://x.com/ZoraAlphaMarket" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-green-400 hover:text-green-300 transition-colors"
              title="Follow us on X"
            >
              <svg className="w-8 h-8" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
              </svg>
            </a>
            <div>
              <div className="text-xs text-green-600">MARKET CAP</div>
              <div className="text-2xl font-bold">${marketCap}T</div>
            </div>
            <div>
              <div className="text-xs text-green-600">ACTIVE AGENTS</div>
              <div className="text-2xl font-bold">{activeTradersCount}/6</div>
            </div>
            <div>
              <div className="text-xs text-green-600">TOTAL TRADES</div>
              <div className="text-2xl font-bold">{totalVolume}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:hidden">
            <a 
              href="https://x.com/ZoraAlphaMarket" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-green-400 hover:text-green-300 transition-colors"
              title="Follow us on X"
            >
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
              </svg>
            </a>
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-green-400"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
        {mobileMenuOpen && (
          <div className="sm:hidden grid grid-cols-3 gap-3 mt-3 pt-3 border-t border-green-700">
            <div className="text-center">
              <div className="text-[10px] text-green-600">MKT CAP</div>
              <div className="text-lg font-bold">${marketCap}T</div>
            </div>
            <div className="text-center">
              <div className="text-[10px] text-green-600">AGENTS</div>
              <div className="text-lg font-bold">{activeTradersCount}/6</div>
            </div>
            <div className="text-center">
              <div className="text-[10px] text-green-600">TRADES</div>
              <div className="text-lg font-bold">{totalVolume}</div>
            </div>
          </div>
        )}
      </div>

      {/* Crypto Prices */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 sm:gap-3 mb-2 sm:mb-4">
        {Object.keys(cryptoPrices).map(symbol => {
          const price = cryptoPrices[symbol] || 0;
          const change24h = priceChanges24h[symbol] || 0;
          const prevPrice = priceHistory.length > 1 ? priceHistory[priceHistory.length - 2][symbol] : price;
          const instantChange = ((price - prevPrice) / prevPrice) * 100;
          const isUp = instantChange >= 0;
          const displayChange = change24h !== 0 ? change24h : instantChange;

          return (
            <div key={symbol} className={`border-2 ${isUp ? 'border-green-500' : 'border-red-500'} bg-black/80 p-2`}>
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-[10px] sm:text-sm">{symbol}</span>
                {isUp ? <TrendingUp className="w-3 h-3 sm:w-4 sm:h-4 text-green-500" /> : <TrendingDown className="w-3 h-3 sm:w-4 sm:h-4 text-red-500" />}
              </div>
              <div className={`text-sm sm:text-xl font-bold ${isUp ? 'text-green-400' : 'text-red-400'}`}>
                ${price.toFixed(price > 100 ? 0 : 2)}
              </div>
              <div className={`text-[8px] sm:text-xs ${isUp ? 'text-green-500' : 'text-red-500'}`}>
                {isUp ? '+' : ''}{displayChange.toFixed(2)}%
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2 sm:gap-4">
        {/* AI Traders */}
        <div className="lg:col-span-1 border-2 border-green-500 bg-black/80 p-2 sm:p-4">
          <h2 className="text-sm sm:text-lg font-bold mb-2 sm:mb-3 flex items-center gap-2">
            <Zap className="w-4 h-4 sm:w-5 sm:h-5" /> AI AGENTS
          </h2>
          <div className="space-y-2 max-h-[400px] sm:max-h-[500px] overflow-y-auto">
            {traders.map(trader => (
              <div 
                key={trader.id}
                onClick={() => setSelectedTrader(trader.id === selectedTrader ? null : trader.id)}
                className={`border-2 p-2 sm:p-3 cursor-pointer transition-all ${
                  trader.active ? 'border-green-700 hover:border-green-400' : 'border-red-900 opacity-50'
                } ${selectedTrader === trader.id ? 'bg-green-950' : 'bg-black'}`}
                style={{ borderColor: trader.active ? trader.color : '#440000' }}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-[10px] sm:text-sm" style={{ color: trader.color }}>{trader.name}</span>
                  {trader.active && <Activity className="w-3 h-3 sm:w-4 sm:h-4 animate-pulse" style={{ color: trader.color }} />}
                </div>
                <div className="text-[8px] sm:text-xs text-green-600 mb-1 sm:mb-2">{trader.strategy}</div>
                <div className="flex justify-between text-[8px] sm:text-xs">
                  <span>BAL: ${trader.balance.toFixed(0)}</span>
                  <span className={trader.pnl >= 0 ? 'text-green-400' : 'text-red-400'}>
                    {trader.pnl >= 0 ? '+' : ''}${trader.pnl.toFixed(0)}
                  </span>
                </div>
                <div className="flex justify-between text-[8px] sm:text-xs mt-1">
                  <span>WIN: {trader.trades > 0 ? ((trader.wins / trader.trades) * 100).toFixed(0) : 0}%</span>
                  <span>EVO: {(trader.evolution * 100).toFixed(0)}%</span>
                </div>
                {selectedTrader === trader.id && (
                  <div className="mt-2 pt-2 border-t border-green-800 text-[8px] sm:text-xs">
                    <div>Trades: {trader.trades}</div>
                    <div>Wins: {trader.wins}</div>
                    <div>Aggression: {(trader.aggression * 100).toFixed(0)}%</div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Charts */}
        <div className="lg:col-span-2 border-2 border-green-500 bg-black/80 p-2 sm:p-4">
          <h2 className="text-sm sm:text-lg font-bold mb-2 sm:mb-3 flex items-center gap-2">
            <Activity className="w-4 h-4 sm:w-5 sm:h-5" /> MARKET DYNAMICS
          </h2>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={priceHistory}>
              <CartesianGrid strokeDasharray="3 3" stroke="#003300" />
              <XAxis dataKey="time" stroke="#00ff41" tick={{ fill: '#00ff41', fontSize: 8 }} />
              <YAxis stroke="#00ff41" tick={{ fill: '#00ff41', fontSize: 8 }} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#000', border: '1px solid #00ff41', color: '#00ff41', fontSize: '10px' }}
                labelStyle={{ color: '#00ff41' }}
              />
              <Legend wrapperStyle={{ color: '#00ff41', fontSize: '10px' }} />
              {Object.keys(cryptoPrices).map((symbol, i) => (
                <Line 
                  key={symbol}
                  type="monotone" 
                  dataKey={symbol} 
                  stroke={['#00ff41', '#ff00ff', '#00d4ff', '#ffd700', '#ff4500', '#7fff00'][i]}
                  dot={false}
                  strokeWidth={1.5}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>

          <h2 className="text-sm sm:text-lg font-bold mb-2 sm:mb-3 mt-4 sm:mt-6 flex items-center gap-2">
            <DollarSign className="w-4 h-4 sm:w-5 sm:h-5" /> TRADER PERFORMANCE
          </h2>
          <ResponsiveContainer width="100%" height={150}>
            <LineChart data={traders.map(t => ({ name: t.name, balance: t.balance, pnl: t.pnl }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="#003300" />
              <XAxis dataKey="name" stroke="#00ff41" tick={{ fill: '#00ff41', fontSize: 7 }} angle={-45} textAnchor="end" height={60} />
              <YAxis stroke="#00ff41" tick={{ fill: '#00ff41', fontSize: 8 }} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#000', border: '1px solid #00ff41', color: '#00ff41', fontSize: '10px' }}
              />
              <Line type="monotone" dataKey="balance" stroke="#00ff41" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Event Logs */}
      <div className="border-2 border-green-500 bg-black/80 p-2 sm:p-4 mt-2 sm:mt-4">
        <h2 className="text-sm sm:text-lg font-bold mb-2 sm:mb-3 flex items-center gap-2">
          <Activity className="w-4 h-4 sm:w-5 sm:h-5" /> TRADE EXECUTION LOG
        </h2>
        <div className="h-32 sm:h-40 overflow-y-auto bg-black border border-green-800 p-2 text-[8px] sm:text-xs space-y-1">
          {logs.map(log => (
            <div key={log.id} className="flex gap-1 sm:gap-2">
              <span className="text-green-700">[{log.time}]</span>
              <span style={{ color: log.color }}>{log.message}</span>
            </div>
          ))}
          <div ref={logsEndRef} />
        </div>
      </div>

      {/* Footer Stats */}
      <div className="border-2 border-green-500 bg-black/90 p-2 sm:p-3 mt-2 sm:mt-4 text-center text-[8px] sm:text-xs">
        <div className="flex flex-col sm:flex-row justify-around gap-2 sm:gap-0">
          <div>
            <span className="text-green-600">TOTAL CAPITAL: </span>
            <span className="font-bold">${traders.reduce((sum, t) => sum + t.balance, 0).toFixed(0)}</span>
          </div>
          <div>
            <span className="text-green-600">TOTAL P&L: </span>
            <span className={`font-bold ${traders.reduce((sum, t) => sum + t.pnl, 0) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              ${traders.reduce((sum, t) => sum + t.pnl, 0).toFixed(0)}
            </span>
          </div>
          <div>
            <span className="text-green-600">AVG WIN RATE: </span>
            <span className="font-bold">
              {traders.filter(t => t.trades > 0).length > 0 
                ? (traders.filter(t => t.trades > 0).reduce((sum, t) => sum + (t.wins / t.trades), 0) / traders.filter(t => t.trades > 0).length * 100).toFixed(1)
                : 0}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
