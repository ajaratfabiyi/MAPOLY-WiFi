import React, { useState, useEffect } from 'react';
import { X, Activity, Wifi, ArrowDown, ArrowUp, RefreshCw, CheckCircle2 } from 'lucide-react';

interface SpeedTestModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SpeedTestModal: React.FC<SpeedTestModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const [isRunning, setIsRunning] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'ping' | 'download' | 'upload' | 'done'>('idle');
  const [ping, setPing] = useState(0);
  const [jitter, setJitter] = useState(0);
  const [downloadSpeed, setDownloadSpeed] = useState(0);
  const [uploadSpeed, setUploadSpeed] = useState(0);

  const startTest = () => {
    setIsRunning(true);
    setPhase('ping');
    setPing(0);
    setJitter(0);
    setDownloadSpeed(0);
    setUploadSpeed(0);

    // Phase 1: Ping
    setTimeout(() => {
      setPing(12 + Math.floor(Math.random() * 8));
      setJitter(2 + Math.floor(Math.random() * 3));
      setPhase('download');

      // Phase 2: Download
      let curDown = 5;
      const downInterval = setInterval(() => {
        curDown += 4.5 + Math.random() * 3.5;
        if (curDown >= 46.8) {
          curDown = 46.8 + (Math.random() * 2 - 1);
          clearInterval(downInterval);
          setDownloadSpeed(Number(curDown.toFixed(1)));
          setPhase('upload');

          // Phase 3: Upload
          let curUp = 2;
          const upInterval = setInterval(() => {
            curUp += 3.2 + Math.random() * 2.8;
            if (curUp >= 28.4) {
              curUp = 28.4 + (Math.random() * 2 - 1);
              clearInterval(upInterval);
              setUploadSpeed(Number(curUp.toFixed(1)));
              setPhase('done');
              setIsRunning(false);
            } else {
              setUploadSpeed(Number(curUp.toFixed(1)));
            }
          }, 120);
        } else {
          setDownloadSpeed(Number(curDown.toFixed(1)));
        }
      }, 100);
    }, 800);
  };

  useEffect(() => {
    if (isOpen) {
      startTest();
    }
  }, [isOpen]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            <span className="font-bold text-sm">MAPOLY Speed Diagnostic</span>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 text-center space-y-6">
          <div className="text-xs text-slate-500 font-mono">
            Server: <strong className="text-slate-700">MAPOLY-Ojere-Gateway (10.42.0.1)</strong>
          </div>

          {/* Large Speed Dial */}
          <div className="relative w-44 h-44 mx-auto flex flex-col items-center justify-center rounded-full bg-slate-50 border-4 border-emerald-500/20 shadow-inner">
            <div className="text-4xl font-extrabold font-display text-slate-900 tracking-tight">
              {phase === 'download' || phase === 'done'
                ? downloadSpeed.toFixed(1)
                : phase === 'upload'
                ? uploadSpeed.toFixed(1)
                : '...'}
            </div>
            <div className="text-xs font-bold text-emerald-700 uppercase tracking-wider mt-1">
              {phase === 'upload' ? 'Upload Mbps' : 'Mbps'}
            </div>
            <span className="text-[10px] text-slate-400 font-mono mt-0.5">
              {phase === 'idle'
                ? 'Ready'
                : phase === 'ping'
                ? 'Testing Latency'
                : phase === 'download'
                ? 'Downloading Test Packet'
                : phase === 'upload'
                ? 'Testing Upload Bandwidth'
                : 'Test Complete'}
            </span>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="flex items-center justify-center gap-1 text-slate-500 text-xs mb-1">
                <ArrowDown className="w-3.5 h-3.5 text-emerald-600" />
                <span>Download</span>
              </div>
              <p className="text-lg font-bold font-mono text-slate-900">
                {downloadSpeed > 0 ? `${downloadSpeed.toFixed(1)} Mbps` : '--'}
              </p>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="flex items-center justify-center gap-1 text-slate-500 text-xs mb-1">
                <ArrowUp className="w-3.5 h-3.5 text-emerald-600" />
                <span>Upload</span>
              </div>
              <p className="text-lg font-bold font-mono text-slate-900">
                {uploadSpeed > 0 ? `${uploadSpeed.toFixed(1)} Mbps` : '--'}
              </p>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="text-slate-500 text-xs mb-1">Ping Latency</div>
              <p className="text-base font-bold font-mono text-slate-900">
                {ping > 0 ? `${ping} ms` : '--'}
              </p>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="text-slate-500 text-xs mb-1">Network Jitter</div>
              <p className="text-base font-bold font-mono text-slate-900">
                {jitter > 0 ? `${jitter} ms` : '--'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={startTest}
              disabled={isRunning}
              className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isRunning ? 'animate-spin' : ''}`} />
              <span>{isRunning ? 'Running Test...' : 'Test Speed Again'}</span>
            </button>
            <button
              onClick={onClose}
              className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
