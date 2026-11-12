import React, { useState } from 'react';
import {
  X,
  Smartphone,
  Cpu,
  Wifi,
  Radio,
  CheckCircle2,
  Copy,
  Check,
  ShieldCheck,
  AlertTriangle,
  Info,
  ExternalLink,
} from 'lucide-react';
import { getCapturedDeviceInfo } from '../utils/deviceInfo';

interface DeviceMacModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentMac: string;
  onUpdateMac?: (newMac: string) => void;
}

export const DeviceMacModal: React.FC<DeviceMacModalProps> = ({
  isOpen,
  onClose,
  currentMac,
  onUpdateMac,
}) => {
  if (!isOpen) return null;

  const capturedInfo = getCapturedDeviceInfo();
  const [copied, setCopied] = useState(false);
  const [customMacInput, setCustomMacInput] = useState(currentMac);
  const [isEditing, setIsEditing] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(currentMac);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveCustomMac = (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = customMacInput.trim().toUpperCase();
    if (formatted.length >= 11) {
      try {
        localStorage.setItem('mapoly_device_hardware_mac', formatted);
        localStorage.setItem('mapoly_mac_source', 'manual_test');
      } catch {}
      if (onUpdateMac) onUpdateMac(formatted);
      setSaveSuccess(true);
      setIsEditing(false);
      setTimeout(() => setSaveSuccess(false), 2500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-emerald-950/80 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto border border-emerald-300 my-auto transition-all relative">
        {/* Header */}
        <div className="bg-emerald-900 text-white px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between border-b border-emerald-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
              <Cpu className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Device MAC Address Capture</h3>
              <p className="text-[11px] text-emerald-200">Hardware Layer-2 Identity Verification</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-emerald-950">
          {/* Active MAC Display Card */}
          <div className="p-4 bg-emerald-950 text-white rounded-xl space-y-3 border border-emerald-800">
            <div className="flex items-center justify-between text-xs text-emerald-200">
              <span className="flex items-center gap-1.5 uppercase font-semibold text-[10px] tracking-wider text-white">
                <Radio className="w-3.5 h-3.5" />
                Hardware MAC Address on this Device
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-800 text-white text-[10px] font-mono border border-emerald-700">
                Active & Bound
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 bg-emerald-900/90 p-3 rounded-lg border border-emerald-700">
              <span className="font-mono font-extrabold text-lg sm:text-xl text-white tracking-wider">
                {currentMac}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="p-2 hover:bg-emerald-800 rounded-lg text-emerald-200 hover:text-white transition-colors cursor-pointer"
                title="Copy MAC Address"
              >
                {copied ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-1 text-emerald-200">
              <div>
                <span className="text-emerald-300 text-[10px] block">Detected Device:</span>
                <span className="font-semibold text-white">{capturedInfo.deviceName}</span>
              </div>
              <div>
                <span className="text-emerald-300 text-[10px] block">Client IP:</span>
                <span className="font-mono font-semibold text-white">{capturedInfo.ipAddress}</span>
              </div>
            </div>
          </div>

          {/* Educational / Explanatory Section */}
          <div className="space-y-3 text-xs text-emerald-900 leading-relaxed bg-emerald-50/70 p-4 rounded-xl border border-emerald-200">
            <h4 className="font-bold text-emerald-950 flex items-center gap-1.5 text-xs">
              <Info className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>How Does MAPOLY WiFi Capture Your MAC Address?</span>
            </h4>
            <p>
              Standard web browsers prevent websites from directly querying your physical network card for privacy reasons. However, when connecting to a campus Wi-Fi hotspot:
            </p>
            <ol className="list-decimal pl-4 space-y-1.5 text-[11px] text-emerald-900">
              <li>
                <strong>Physical Wi-Fi Radio:</strong> When your device connects to <code className="bg-white border border-emerald-200 px-1 py-0.5 rounded font-mono text-emerald-950">MAPOLY_STUDENT_WIFI</code>, the campus router (MikroTik / Cisco) registers your hardware MAC in its ARP table.
              </li>
              <li>
                <strong>Gateway Redirection:</strong> The router intercepts your browser and appends your MAC directly to the portal URL (e.g., <code className="bg-white border border-emerald-200 px-1 py-0.5 rounded font-mono text-emerald-950">?mac=A4:C3:F0:88:91:2E</code>).
              </li>
              <li>
                <strong>Device Binding:</strong> When you purchase a 2-Day, Weekly, Bi-Weekly, or Monthly pass, the subscription is locked to this exact physical MAC. No other device can consume your time.
              </li>
            </ol>
          </div>

          {/* Test Router Injection Mode */}
          <div className="pt-2 border-t border-emerald-200">
            {!isEditing ? (
              <div className="flex items-center justify-between text-xs">
                <span className="text-emerald-800">Testing different devices or routers?</span>
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="font-bold text-emerald-700 hover:text-emerald-900 hover:underline cursor-pointer"
                >
                  Change / Simulate MAC
                </button>
              </div>
            ) : (
              <form onSubmit={handleSaveCustomMac} className="space-y-2">
                <label className="block text-xs font-bold text-emerald-950">
                  Enter Custom Router MAC to Simulate:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customMacInput}
                    onChange={(e) => setCustomMacInput(e.target.value)}
                    placeholder="e.g. 58:91:CF:3A:42:10"
                    className="flex-1 px-3 py-1.5 bg-white border border-emerald-300 rounded-lg text-xs font-mono uppercase text-emerald-950 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer"
                  >
                    Apply
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-2.5 py-1.5 bg-white hover:bg-emerald-50 text-emerald-900 border border-emerald-300 text-xs rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {saveSuccess && (
              <p className="text-[11px] text-emerald-800 font-semibold mt-2 flex items-center gap-1">
                <Check className="w-3.5 h-3.5 text-emerald-600" /> Hardware MAC updated for this device session.
              </p>
            )}
          </div>

          <button
            onClick={onClose}
            className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer shadow-sm"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
