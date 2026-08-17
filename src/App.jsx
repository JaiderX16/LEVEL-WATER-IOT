import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, set } from 'firebase/database';
import { Droplets, Zap, Wifi, WifiOff, Settings, AlertTriangle } from 'lucide-react';

const firebaseConfig = {
  apiKey: "AIzaSyBZKtpVjXlppG_57s_gqGeyE-yzfziOaMM",
  authDomain: "my-water-level.firebaseapp.com",
  databaseURL: "https://my-water-level-default-rtdb.firebaseio.com",
  projectId: "my-water-level",
  storageBucket: "my-water-level.firebasestorage.app",
  messagingSenderId: "946939541838",
  appId: "1:946939541838:web:697bafd7c1548d7feac61f"
};

const isDemoMode = firebaseConfig.apiKey === "TU_API_KEY";

let database;
if (!isDemoMode) {
  const app = initializeApp(firebaseConfig);
  database = getDatabase(app);
}

export default function App() {
  const [level, setLevel] = useState(0);
  const [pumpStatus, setPumpStatus] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState("Sincronizando...");
  const [showConfigAlert, setShowConfigAlert] = useState(isDemoMode);

  useEffect(() => {
    if (isDemoMode) {
      setIsConnected(true);
      setLastUpdate(new Date().toLocaleTimeString());
      const demoInterval = setInterval(() => {
        if (pumpStatus) {
          setLevel(prev => Math.min(100, prev + 5));
        }
      }, 1000);
      return () => clearInterval(demoInterval);
    }

    const tanqueRef = ref(database, 'tanques/planta4');
    const unsubscribe = onValue(tanqueRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setLevel(data.nivel || 0);
        setPumpStatus(data.bomba || false);
        setLastUpdate(new Date().toLocaleTimeString());
        setIsConnected(true);
      } else {
        set(tanqueRef, { nivel: 0, bomba: false });
      }
    }, (error) => {
      console.error("Firebase Error:", error);
      setIsConnected(false);
      setLastUpdate("Error de conexión");
    });

    return () => unsubscribe();
  }, [pumpStatus]);

  const handleTogglePump = () => {
    const newState = !pumpStatus;
    if (isDemoMode) {
      setPumpStatus(newState);
    } else {
      set(ref(database, 'tanques/planta4/bomba'), newState);
    }
  };

  let liquidGradient = "from-emerald-600 via-teal-500 to-cyan-400";
  let batteryBorder = "border-cyan-400/50";
  let statusText = "Nivel Óptimo";
  let statusColor = "text-cyan-300 bg-cyan-500/20";

  if (level <= 20) {
    liquidGradient = "from-rose-600 via-red-500 to-amber-500";
    batteryBorder = "border-rose-500/60";
    statusText = "Nivel Crítico";
    statusColor = "text-rose-300 bg-rose-500/20";
  } else if (level <= 45) {
    liquidGradient = "from-amber-600 via-yellow-500 to-amber-400";
    batteryBorder = "border-amber-500/60";
    statusText = "Nivel Medio";
    statusColor = "text-amber-300 bg-amber-500/20";
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans flex flex-col items-center justify-center p-5 selection:bg-cyan-500 relative overflow-hidden">

      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute -top-32 -left-32 w-[28rem] h-[30rem] bg-cyan-500/10 rounded-full blur-[100px]" />
        <div className="absolute -bottom-32 -right-32 w-[28rem] h-[30rem] bg-blue-600/10 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 w-full max-w-md space-y-8">

        {showConfigAlert && (
          <div className="p-3 mb-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex gap-3 text-xs text-amber-200">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-400" />
            <p><strong>Modo Simulación:</strong> Pon tus credenciales de Firebase en el código para conectar con el tanque real.</p>
          </div>
        )}

        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-full bg-gradient-to-tr from-cyan-400 to-blue-500 text-slate-950 shadow-lg shadow-cyan-500/20">
              <Droplets size={20} className="fill-slate-950" />
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight leading-none">Tanque Casa</h1>
              <p className="text-[11px] text-slate-400 font-medium">Conexión Cloud - Vercel</p>
            </div>
          </div>

          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[10px] font-mono font-bold transition-colors ${
            isConnected && !isDemoMode ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' :
            isDemoMode ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' :
            'bg-rose-500/10 border-rose-500/30 text-rose-400 animate-pulse'
          }`}>
            {isConnected && !isDemoMode ? <Wifi size={12} /> : isDemoMode ? <Settings size={12} /> : <WifiOff size={12} />}
            <span>{isDemoMode ? 'DEMO' : isConnected ? 'ONLINE' : 'OFFLINE'}</span>
          </div>
        </header>

        <main className="flex flex-col items-center space-y-5">
          <div className="text-center space-y-1">
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusColor}`}>
              {statusText}
            </span>
            <h2 className="text-7xl font-black tracking-tighter drop-shadow-md">{level}%</h2>
          </div>

          <div className="relative flex flex-col items-center w-full max-w-[14rem]">
            <div className="w-12 h-3 bg-gradient-to-r from-slate-600 to-slate-500 rounded-t-lg z-10"></div>
            <div className={`relative w-full h-64 rounded-[2rem] border-4 ${batteryBorder} bg-slate-900/60 backdrop-blur-xl p-1.5 shadow-2xl overflow-hidden flex flex-col justify-end`}>

              <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 opacity-25">
                {[100, 75, 50, 25, 0].map(val => (
                  <div key={val} className="border-b border-white/60 w-full text-[10px] text-white font-mono flex justify-end">{val}%</div>
                ))}
              </div>

              <div
                className={`w-full rounded-b-[1.5rem] bg-gradient-to-t ${liquidGradient} transition-all duration-700 relative`}
                style={{ height: `${Math.max(8, level)}%` }}
              >
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-white/40 animate-pulse"></div>
                {pumpStatus && (
                  <div className="absolute inset-0 flex justify-around items-end overflow-hidden pb-2 opacity-60">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-bounce delay-75"></span>
                    <span className="w-2 h-2 rounded-full bg-white animate-ping delay-150"></span>
                    <span className="w-1 h-1 rounded-full bg-white animate-bounce delay-300"></span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>

        <div className="p-5 rounded-[2rem] bg-white/5 border border-white/10 backdrop-blur-xl shadow-xl">
          <div className="flex justify-between items-center mb-5">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-full transition-colors ${pumpStatus ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-800 text-slate-400'}`}>
                <Zap size={18} className={pumpStatus ? 'animate-pulse' : ''} />
              </div>
              <div>
                <p className="text-sm font-bold text-white">Bomba de Agua</p>
                <p className="text-[10px] text-slate-400">Motor Principal</p>
              </div>
            </div>
            <div className="text-right">
              <span className={`text-[10px] px-2 py-0.5 rounded-full border ${pumpStatus ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30' : 'bg-white/5 text-slate-400 border-white/10'}`}>
                {pumpStatus ? 'ENCENDIDA' : 'APAGADA'}
              </span>
              <p className="text-[9px] text-slate-500 mt-1">Sincronizado: {lastUpdate}</p>
            </div>
          </div>

          <button
            onClick={handleTogglePump}
            className={`w-full py-4 rounded-full font-bold text-xs tracking-wide transition-all duration-300 shadow-xl active:scale-[0.98] ${
              pumpStatus
                ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-900/50'
                : 'bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 shadow-cyan-900/20'
            }`}
          >
            {pumpStatus ? 'APAGAR SISTEMA AHORA' : 'ENCENDER BOMBA MANUALMENTE'}
          </button>
        </div>

      </div>
    </div>
  );
}
