import React, { useState, useEffect, useCallback } from 'react';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, set } from 'firebase/database';
import {
  Droplets,
  Zap,
  Sun,
  Moon,
  Activity,
  SlidersHorizontal,
  X,
  AlertOctagon,
  Gauge,
  Thermometer,
  Waves,
  Power,
  Plus,
  Minus,
  Cpu,
  Clock,
  ShieldCheck
} from 'lucide-react';
import { useTheme } from './useTheme';

// Shorthands adhering strictly to Memoria Spot UI text floor and contrast tokens
const T1 = 'text-neutral-900 dark:text-white';
const T2 = 'text-neutral-800 dark:text-white/85';
const T3 = 'text-[#46464b] dark:text-white/85';
const INSET = 'bg-black/[0.04] dark:bg-black/[0.20]';
const HAIR = 'border-black/[0.06] dark:border-white/[0.14]';
const RING = 'outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent focus-visible:ring-sky-700 dark:focus-visible:ring-sky-200';

const DOT = {
  ideal: 'bg-emerald-700 shadow-[0_0_0_3px_rgba(16,185,129,0.18)] dark:bg-emerald-300 dark:shadow-[0_0_10px_rgba(110,231,183,0.55)]',
  ok: 'bg-sky-700 dark:bg-sky-300',
  safe: 'bg-emerald-700 dark:bg-emerald-300',
  warn: 'bg-amber-800 dark:bg-amber-300',
  danger: 'bg-red-700 dark:bg-red-200',
  unknown: 'bg-neutral-400 dark:bg-white/40',
};

const TEXT = {
  ideal: 'text-emerald-900 dark:text-emerald-100',
  safe: 'text-emerald-900 dark:text-emerald-100',
  ok: 'text-sky-900 dark:text-sky-100',
  warn: 'text-amber-900 dark:text-amber-200',
  danger: 'text-red-900 dark:text-red-100',
  unknown: T3,
};

const firebaseConfig = {
  apiKey: "AIzaSyBZKtpVjXlppG_57s_gqGeyE-yzfziOaMM",
  authDomain: "my-water-level.firebaseapp.com",
  databaseURL: "https://my-water-level-default-rtdb.firebaseio.com",
  projectId: "my-water-level",
  storageBucket: "my-water-level.firebasestorage.app",
  messagingSenderId: "946939541838",
  appId: "1:946939541838:web:697bafd7c1548d7feac61f"
};

const isHardcodedDemoKey = firebaseConfig.apiKey === "TU_API_KEY";

let database;
if (!isHardcodedDemoKey) {
  try {
    const app = initializeApp(firebaseConfig);
    database = getDatabase(app);
  } catch (err) {
    console.warn("Firebase initialization notice:", err);
  }
}

export default function App() {
  const { theme, toggleTheme } = useTheme();

  // Core telemetry state
  const [level, setLevel] = useState(68);
  const [pumpStatus, setPumpStatus] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState("Sincronizando...");
  const [isDemoMode, setIsDemoMode] = useState(isHardcodedDemoKey);

  // Settings & Navigation
  const [selectedTank, setSelectedTank] = useState('planta4');
  const [autoRefill, setAutoRefill] = useState(true);
  const [autoThreshold, setAutoThreshold] = useState(30);

  // Status Toast
  const [toast, setToast] = useState({
    visible: true,
    message: "Sistema telemétrico activo",
    signal: "ok"
  });

  // Recent events log
  const [logs, setLogs] = useState([
    { id: 1, text: "Sistema telemétrico iniciado", time: "18:50", signal: "ok" },
    { id: 2, text: "Conexión a nodo tanques/planta4 establecida", time: "18:51", signal: "safe" }
  ]);

  const showToast = useCallback((message, signal = 'ok') => {
    setToast({ visible: true, message, signal });
    setLogs((prev) => [
      { id: Date.now(), text: message, time: new Date().toLocaleTimeString().slice(0, 5), signal },
      ...prev.slice(0, 5)
    ]);
  }, []);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast.visible) return;
    const timer = setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 3500);
    return () => clearTimeout(timer);
  }, [toast.visible]);

  // Pump toggle action
  const handleTogglePump = useCallback((forcedState) => {
    setPumpStatus((prev) => {
      const newState = typeof forcedState === 'boolean' ? forcedState : !prev;

      if (newState) {
        showToast("Bomba encendida · Flujo activo", "ideal");
      } else {
        showToast("Bomba apagada · Standby", "ok");
      }

      if (!isDemoMode && database) {
        set(ref(database, 'tanques/planta4/bomba'), newState);
      }
      return newState;
    });
  }, [isDemoMode, showToast]);

  // Emergency Stop action
  const handleEmergencyStop = useCallback(() => {
    handleTogglePump(false);
    showToast("PARADA DE EMERGENCIA EJECUTADA", "danger");
  }, [handleTogglePump, showToast]);

  // Firebase Realtime Database Listener
  useEffect(() => {
    if (isDemoMode || !database) {
      setIsConnected(true);
      setLastUpdate(new Date().toLocaleTimeString());
      return;
    }

    const tanqueRef = ref(database, 'tanques/planta4');
    const unsubscribe = onValue(
      tanqueRef,
      (snapshot) => {
        const data = snapshot.val();
        if (data) {
          const newLevel = typeof data.nivel === 'number' ? data.nivel : 0;
          const newPump = Boolean(data.bomba);
          setLevel(newLevel);
          setPumpStatus(newPump);
          setLastUpdate(new Date().toLocaleTimeString());
          setIsConnected(true);
        } else {
          set(tanqueRef, { nivel: 65, bomba: false });
        }
      },
      (error) => {
        console.error("Firebase Error:", error);
        setIsConnected(false);
        setLastUpdate("Error de conexión");
        showToast("Error de conexión Firebase RTDB", "danger");
      }
    );

    return () => unsubscribe();
  }, [isDemoMode, showToast]);

  // Simulation mode loop & auto-refill logic
  useEffect(() => {
    const interval = setInterval(() => {
      if (pumpStatus) {
        setLevel((prev) => {
          const next = Math.min(100, prev + 2);
          if (next >= 98 && autoRefill) {
            handleTogglePump(false);
            showToast("Tanque lleno · Bomba detenida automáticamente", "ideal");
          }
          return next;
        });
        setLastUpdate(new Date().toLocaleTimeString());
      } else if (autoRefill && level <= autoThreshold && !pumpStatus) {
        handleTogglePump(true);
        showToast("Umbral bajo alcanzado · Auto-llenado iniciado", "warn");
      }
    }, 1200);

    return () => clearInterval(interval);
  }, [pumpStatus, level, autoRefill, autoThreshold, handleTogglePump, showToast]);

  // Determine overall status according to Memoria Spot signals
  let overall = 'ideal';
  let overallLabel = 'Nivel Óptimo';
  if (level <= 20) {
    overall = 'danger';
    overallLabel = 'Nivel Crítico';
  } else if (level <= 45) {
    overall = 'warn';
    overallLabel = 'Nivel Medio';
  }

  // Derived telemetry metrics
  const totalCapacityLiters = 5000;
  const currentLiters = Math.round((level / 100) * totalCapacityLiters);
  const pressureBar = ((level / 100) * 1.85).toFixed(2);
  const waterHeightMeters = ((level / 100) * 2.2).toFixed(2);
  const flowRateLpm = pumpStatus ? 42.5 : 0.0;
  const waterTempC = 21.8;

  const tanks = [
    { id: 'planta4', name: 'Tanque Planta 4', node: 'ESP32 #01', live: true },
    { id: 'cisterna', name: 'Cisterna Subterránea', node: 'ESP32 #02', live: false },
    { id: 'pluvial', name: 'Tanque Pluvial', node: 'ESP32 #03', live: false }
  ];

  return (
    <div className="min-h-screen w-full bg-[#c8c8cd] dark:bg-[#0a0a0c] text-neutral-900 dark:text-white relative overflow-y-auto overflow-x-hidden p-3 sm:p-6 lg:p-8 flex flex-col justify-between">


      {/* Ambient background blur orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-1/4 -left-20 w-[36rem] h-[36rem] rounded-full bg-white/40 dark:bg-white/[0.04] blur-3xl" />
        <div className="absolute -bottom-24 right-1/4 w-[40rem] h-[40rem] rounded-full bg-white/40 dark:bg-white/[0.03] blur-3xl" />
      </div>

      {/* 2. Top Navigation Bar (Header Dashboard Layout) */}
      {/* pad 8 + 48px/44px controls = concentric rounded-full */}
      <header className="relative z-30 max-w-7xl mx-auto w-full glass rounded-full px-3 py-2 sm:px-6 sm:py-2.5 flex items-center justify-between shadow-lg mb-6">
        {/* Brand identity & Tank Selector */}
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="w-10 h-10 rounded-full bg-black/[0.06] dark:bg-black/[0.20] flex items-center justify-center shrink-0">
            {/* 10px brand dot: canonical logo mark */}
            <div className="w-2.5 h-2.5 rounded-full bg-gradient-to-br from-sky-500 to-fuchsia-500" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm tracking-wider uppercase">AQUA IOT</span>
              <span className={`w-2 h-2 rounded-full ${isConnected ? DOT.safe : DOT.danger}`} />
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-mono">
              <span className={T3}>{isDemoMode ? 'SIMULACIÓN LOCAL' : 'RTDB EN VIVO'}</span>
              <span className="opacity-40">·</span>
              <span className={T3}>{lastUpdate}</span>
            </div>
          </div>

          {/* Tank Switcher Pills in Header */}
          <div className="hidden md:flex items-center gap-1 ml-4 pl-4 border-l border-black/[0.08] dark:border-white/[0.14]">
            {tanks.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setSelectedTank(t.id);
                  showToast(`Seleccionado: ${t.name}`, "ok");
                }}
                aria-pressed={selectedTank === t.id}
                className="pill"
              >
                {t.name}
              </button>
            ))}
          </div>
        </div>

        {/* Right Action Controls: 48px on mobile, 44px on desktop */}
        <div className="flex items-center gap-1 sm:gap-2">
          {/* Simulation mode switch */}
          <button
            onClick={() => {
              const next = !isDemoMode;
              setIsDemoMode(next);
              showToast(next ? "Modo simulación activado" : "Conectado a Firebase RTDB", "ok");
            }}
            className="pill hidden sm:inline-flex"
            aria-pressed={isDemoMode}
            title="Alternar modo simulación"
          >
            {isDemoMode ? 'SIMULADOR' : 'FIREBASE'}
          </button>

          {/* Theme toggle: standalone 48px/44px button without wrapper padding */}
          <button
            onClick={toggleTheme}
            className="glass pill-btn"
            aria-label={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
            title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Emergency Stop Button */}
          <button
            onClick={handleEmergencyStop}
            className="glass pill-btn pill-btn--danger"
            aria-label="Parada de emergencia"
            title="Parada de emergencia"
          >
            <AlertOctagon className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* 3. Main IoT Telemetry Grid Dashboard (2-Column Balanced Architecture) */}
      <main className="relative z-10 max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 items-start">

        {/* Left Column: Visual Digital Twin & Interactive Tank Card */}
        {/* pad 16 + inner r26 = 42 */}
        <div className="lg:col-span-5 glass rounded-[42px] p-5 sm:p-7 flex flex-col items-center justify-between shadow-xl">

          {/* Card Top Title & Quick Tank Badge */}
          <div className="w-full flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Droplets className="w-4 h-4 text-sky-900 dark:text-sky-100" />
              <h2 className={`text-sm font-semibold tracking-wide uppercase ${T1}`}>
                Digital Twin · Tanque
              </h2>
            </div>
            <span className={`rounded-full border ${HAIR} bg-black/[0.05] dark:bg-black/[0.20] px-3 py-1 text-[11px] font-semibold ${TEXT[overall]}`}>
              {overallLabel}
            </span>
          </div>

          {/* Main Water Level Percentage Header */}
          <div className="text-center my-1">
            <div className="flex items-baseline justify-center gap-1">
              <span className="text-6xl sm:text-7xl font-extrabold tracking-tighter font-mono tabular-nums">
                {level}
              </span>
              <span className="text-2xl font-bold font-mono opacity-60">%</span>
            </div>
            <p className={`text-xs font-mono tabular-nums mt-0.5 ${T3}`}>
              {currentLiters.toLocaleString()} L de {totalCapacityLiters.toLocaleString()} L
            </p>
          </div>

          {/* Physical Water Tank Chamber (pad 10 + inner r26 = 36) */}
          <div className="relative w-60 sm:w-68 h-[340px] sm:h-[370px] rounded-[36px] border border-black/[0.08] dark:border-white/[0.14] bg-white/[0.04] dark:bg-white/[0.02] backdrop-blur-md p-2.5 my-4 flex flex-col justify-end shadow-2xl">
            {/* Top Fitting Cap */}
            <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-12 h-2.5 rounded-t-lg bg-black/[0.08] dark:bg-white/[0.10] border-t border-x border-black/[0.06] dark:border-white/[0.12]" />

            {/* Tick measurement marks */}
            <div className="absolute inset-x-3 inset-y-4 pointer-events-none z-20 flex flex-col justify-between">
              {[100, 75, 50, 25, 0].map((tick) => (
                <div key={tick} className="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08] pb-0.5">
                  <span className="text-[10px] font-mono tabular-nums opacity-60">{tick}%</span>
                  <span className="text-[9px] font-mono tabular-nums opacity-40">
                    {Math.round((tick / 100) * totalCapacityLiters)} L
                  </span>
                </div>
              ))}
            </div>

            {/* Inner fluid volume (r26) - Clean crystal without black filter */}
            <div className="relative w-full h-full rounded-[26px] overflow-hidden flex flex-col justify-end bg-transparent">
              <div
                className="w-full relative transition-[height] duration-700 ease-out"
                style={{
                  height: `${Math.max(6, level)}%`,
                  background:
                    overall === 'danger'
                      ? 'linear-gradient(180deg, #f87171 0%, #ef4444 35%, #b91c1c 100%)'
                      : overall === 'warn'
                      ? 'linear-gradient(180deg, #fbbf24 0%, #f59e0b 35%, #d97706 100%)'
                      : 'linear-gradient(180deg, #38bdf8 0%, #0ea5e9 35%, #0284c7 100%)'
                }}
              >
                {/* Animated Organic Liquid Waves - Vibrant and clear */}
                <div className="absolute -top-3 left-0 w-full overflow-hidden h-3.5 pointer-events-none">
                  {/* Back Wave */}
                  <svg
                    className={`absolute top-0 left-0 w-[200%] h-full animate-wave-drift opacity-60 ${
                      overall === 'danger'
                        ? 'text-red-400'
                        : overall === 'warn'
                        ? 'text-amber-300'
                        : 'text-sky-300'
                    }`}
                    viewBox="0 0 1200 30"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M0,15 C150,0 300,30 450,15 C600,0 750,30 900,15 C1050,0 1200,30 1200,15 L1200,30 L0,30 Z"
                      fill="currentColor"
                    />
                  </svg>
                  {/* Front Wave */}
                  <svg
                    className={`absolute top-0.5 left-0 w-[200%] h-full animate-wave-drift-fast opacity-95 ${
                      overall === 'danger'
                        ? 'text-red-500'
                        : overall === 'warn'
                        ? 'text-amber-400'
                        : 'text-sky-400'
                    }`}
                    viewBox="0 0 1200 30"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M0,15 C150,28 300,2 450,15 C600,28 750,2 900,15 C1050,28 1200,2 1200,15 L1200,30 L0,30 Z"
                      fill="currentColor"
                    />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* Level adjustment steppers */}
          <div className="flex items-center gap-1.5 my-2">
            <button
              onClick={() => setLevel((prev) => Math.max(0, prev - 5))}
              className="pill"
              title="Reducir nivel -5%"
            >
              <Minus className="w-3.5 h-3.5" /> -5%
            </button>
            <button onClick={() => setLevel(15)} className="pill">15%</button>
            <button onClick={() => setLevel(50)} className="pill">50%</button>
            <button onClick={() => setLevel(95)} className="pill">95%</button>
            <button
              onClick={() => setLevel((prev) => Math.min(100, prev + 5))}
              className="pill"
              title="Aumentar nivel +5%"
            >
              <Plus className="w-3.5 h-3.5" /> +5%
            </button>
          </div>

          {/* Primary Action Button (The ONE solid extended button) */}
          <button
            onClick={() => handleTogglePump()}
            className={`w-full flex items-center justify-center gap-2 h-12 rounded-full mt-3 bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-white dark:text-black/85 dark:hover:bg-white/90 active:scale-[0.98] transition-all duration-150 ${RING}`}
          >
            <Power className="w-4 h-4" />
            <span className="text-xs font-semibold tracking-wider uppercase">
              {pumpStatus ? 'DETENER BOMBA DE AGUA' : 'ENCENDER BOMBA MANUALMENTE'}
            </span>
          </button>
        </div>

        {/* Right Column: Telemetry Cards, Controls & Event Logs */}
        <div className="lg:col-span-7 flex flex-col gap-5">

          {/* Card A: Telemetry Sensor Matrix (pad 12 + inset r16 = 28) */}
          <section className="glass rounded-[28px] p-4 sm:p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-sky-900 dark:text-sky-100" />
                <h3 className={`text-sm font-semibold tracking-wide uppercase ${T1}`}>
                  Telemetría de Sensores
                </h3>
              </div>
              <span className={`text-xs font-mono ${TEXT.ok}`}>ESP32 #01 Online</span>
            </div>

            {/* Inset grid of sensors: pad 8 + chip r8 = 16 */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {/* Presión */}
              <div className={`panel-chip ${INSET} p-3 flex flex-col justify-between`}>
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-semibold uppercase tracking-wider ${T3}`}>Presión</span>
                  <Gauge className="w-3.5 h-3.5 text-sky-900 dark:text-sky-100" />
                </div>
                <div className="mt-2">
                  <div className={`text-lg font-mono font-bold tabular-nums ${T1}`}>{pressureBar}</div>
                  <div className={`text-[10px] font-mono ${T3}`}>bar hidrostático</div>
                </div>
              </div>

              {/* Caudal */}
              <div className={`panel-chip ${INSET} p-3 flex flex-col justify-between`}>
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-semibold uppercase tracking-wider ${T3}`}>Caudal</span>
                  <Waves className={`w-3.5 h-3.5 ${pumpStatus ? 'text-emerald-900 dark:text-emerald-100' : T3}`} />
                </div>
                <div className="mt-2">
                  <div className={`text-lg font-mono font-bold tabular-nums ${pumpStatus ? TEXT.ideal : T1}`}>
                    {flowRateLpm}
                  </div>
                  <div className={`text-[10px] font-mono ${T3}`}>L / minuto</div>
                </div>
              </div>

              {/* Temperatura */}
              <div className={`panel-chip ${INSET} p-3 flex flex-col justify-between`}>
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-semibold uppercase tracking-wider ${T3}`}>Temp Agua</span>
                  <Thermometer className="w-3.5 h-3.5 text-sky-900 dark:text-sky-100" />
                </div>
                <div className="mt-2">
                  <div className={`text-lg font-mono font-bold tabular-nums ${T1}`}>{waterTempC}°</div>
                  <div className={`text-[10px] font-mono ${T3}`}>Celsius estable</div>
                </div>
              </div>

              {/* Altura Columna */}
              <div className={`panel-chip ${INSET} p-3 flex flex-col justify-between`}>
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-semibold uppercase tracking-wider ${T3}`}>Altura</span>
                  <Activity className="w-3.5 h-3.5 text-sky-900 dark:text-sky-100" />
                </div>
                <div className="mt-2">
                  <div className={`text-lg font-mono font-bold tabular-nums ${T1}`}>{waterHeightMeters}</div>
                  <div className={`text-[10px] font-mono ${T3}`}>metros (de 2.20 m)</div>
                </div>
              </div>
            </div>
          </section>

          {/* Card B: Automation & Pump Thresholds (pad 12 + inset r16 = 28) */}
          <section className="glass rounded-[28px] p-4 sm:p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-sky-900 dark:text-sky-100" />
                <h3 className={`text-sm font-semibold tracking-wide uppercase ${T1}`}>
                  Control Automático y Hardware
                </h3>
              </div>
              <button
                onClick={() => {
                  const next = !autoRefill;
                  setAutoRefill(next);
                  showToast(next ? "Auto-llenado activado" : "Control manual activado", "ok");
                }}
                className="pill"
                aria-pressed={autoRefill}
                title="Alternar modo automático o manual"
              >
                <span className={`w-1.5 h-1.5 rounded-full ${autoRefill ? DOT.ideal : DOT.unknown}`} />
                <span>{autoRefill ? 'AUTO ACTIVO' : 'MANUAL'}</span>
              </button>
            </div>

            {/* Inset group: pad 8 + chip r8 = 16 */}
            <div className={`panel-inner ${INSET} p-3 sm:p-4 space-y-4`}>
              {/* Slider Row */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <span className={`text-xs font-semibold ${T1}`}>Umbral de Auto-Llenado</span>
                    <p className={`text-[11px] ${T3}`}>La bomba arranca si el nivel cae por debajo de este valor</p>
                  </div>
                  <span className={`font-mono text-base font-bold tabular-nums ${T1}`}>{autoThreshold}%</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="60"
                  step="5"
                  value={autoThreshold}
                  onChange={(e) => setAutoThreshold(Number(e.target.value))}
                  className="w-full accent-neutral-900 dark:accent-white cursor-pointer h-2 bg-black/[0.10] dark:bg-white/[0.20] rounded-full"
                />
              </div>

              <div className={`border-t ${HAIR}`} />

              {/* Hardware Status Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <Cpu className="w-3.5 h-3.5 text-sky-900 dark:text-sky-100 shrink-0" />
                  <div className="truncate">
                    <div className={T3}>Sensor Ultrasónico</div>
                    <div className={`font-mono font-medium ${TEXT.safe}`}>JSN-SR04T (OK)</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Zap className="w-3.5 h-3.5 text-sky-900 dark:text-sky-100 shrink-0" />
                  <div className="truncate">
                    <div className={T3}>Relé de Potencia</div>
                    <div className={`font-mono font-medium ${pumpStatus ? TEXT.ideal : T2}`}>
                      {pumpStatus ? 'Activo (12V)' : 'Abierto (0V)'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-900 dark:text-sky-100 shrink-0" />
                  <div className="truncate">
                    <div className={T3}>Seguridad Seco</div>
                    <div className={`font-mono font-medium ${TEXT.safe}`}>Protegido</div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Card C: Activity & Telemetry Event Log (pad 12 + inset r16 = 28) */}
          <section className="glass rounded-[28px] p-4 sm:p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-sky-900 dark:text-sky-100" />
                <h3 className={`text-sm font-semibold tracking-wide uppercase ${T1}`}>
                  Registro de Eventos en Tiempo Real
                </h3>
              </div>
              <span className={`text-[11px] font-mono ${T3}`}>{logs.length} registros</span>
            </div>

            {/* Inset log list */}
            <div className={`panel-inner ${INSET} p-2 space-y-1.5`}>
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between text-xs px-2 py-1.5 rounded-full hover:bg-black/[0.04] dark:hover:bg-black/[0.14] transition-colors"
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${DOT[log.signal] || DOT.ok}`} />
                    <span className={`truncate ${T2}`}>{log.text}</span>
                  </div>
                  <span className={`font-mono text-[11px] tabular-nums shrink-0 ml-2 ${T3}`}>
                    {log.time}
                  </span>
                </div>
              ))}
            </div>
          </section>

        </div>
      </main>

      {/* 4. Bottom Footer Meta */}
      <footer className="relative z-10 max-w-7xl mx-auto w-full mt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono px-2">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${isConnected ? DOT.safe : DOT.danger}`} />
          <span className={T3}>
            {isConnected ? 'Nodo Conectado a Firebase RTDB (tanques/planta4)' : 'Desconectado del servidor'}
          </span>
        </div>
        <div className={T3}>
          Memoria Spot UI · Telemetría IoT en Tiempo Real
        </div>
      </footer>

      {/* 5. Notification Toast (Floating 48px pill centered at bottom) */}
      {toast.visible && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-0 bottom-6 z-50 flex justify-center pointer-events-none"
        >
          {/* 48px pill */}
          <div className="glass flex items-center gap-3 h-12 pl-4 pr-5 rounded-full pointer-events-auto min-w-[280px] max-w-[90vw] shadow-2xl">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                toast.signal === 'danger'
                  ? DOT.danger
                  : toast.signal === 'warn'
                  ? DOT.warn
                  : toast.signal === 'ideal'
                  ? DOT.ideal
                  : DOT.ok
              }`}
            />
            <span className={`text-xs font-medium truncate ${T1}`}>
              {toast.message}
            </span>
            <button
              onClick={() => setToast((prev) => ({ ...prev, visible: false }))}
              aria-label="Cerrar notificación"
              className={`ml-auto -mr-2 h-7 w-7 inline-flex items-center justify-center rounded-full ${T3} hover:text-neutral-900 dark:hover:text-white ${RING}`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
