import React, { useState } from 'react';
import {
  BookOpen,
  Smartphone,
  Apple,
  Monitor,
  Laptop,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  ChevronRight,
  Copy,
  Check,
  HelpCircle,
  Shield,
  Wifi,
} from 'lucide-react';
import { DOCUMENTATION_GUIDES } from '../data/mockData';

interface DocumentationSectionProps {
  initialActiveGuide?: string;
}

export const DocumentationSection: React.FC<DocumentationSectionProps> = ({
  initialActiveGuide = 'android',
}) => {
  const [activeGuideId, setActiveGuideId] = useState(initialActiveGuide);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const currentGuide =
    DOCUMENTATION_GUIDES.find((g) => g.id === activeGuideId) || DOCUMENTATION_GUIDES[0];

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <section id="docs-section" className="py-16 sm:py-24 bg-white border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 mb-3">
            <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
            <span>Campus Wi-Fi Documentation</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold font-display text-slate-900 tracking-tight">
            Step-by-Step Device Setup Guides
          </h2>
          <p className="text-base text-slate-600 mt-3 max-w-2xl mx-auto">
            Clear instructions for connecting your smartphone, tablet, or laptop to the MAPOLY campus enterprise network.
          </p>
        </div>

        {/* Global Network Parameters Bar */}
        <div className="bg-slate-900 text-white rounded-2xl p-6 mb-10 shadow-lg border border-slate-800">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                <Wifi className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-white">MAPOLY Official Network Specifications</h3>
                <p className="text-xs text-slate-400">Use these standard parameters for manual network configuration</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">Emergency Captive Trigger:</span>
              <a
                href="http://1.1.1.1"
                target="_blank"
                rel="noreferrer"
                className="text-xs font-mono font-bold text-emerald-400 hover:text-emerald-300 underline"
              >
                http://1.1.1.1
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 text-xs font-mono">
            <div className="flex items-center justify-between p-2.5 bg-slate-800/60 rounded-xl">
              <div>
                <span className="text-slate-400 text-[10px] uppercase block">Broadcast SSID</span>
                <span className="text-white font-bold">MAPOLY_STUDENT_WIFI</span>
              </div>
              <button
                onClick={() => handleCopy('MAPOLY_STUDENT_WIFI', 'ssid')}
                className="text-slate-400 hover:text-emerald-400"
              >
                {copiedKey === 'ssid' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>

            <div className="flex items-center justify-between p-2.5 bg-slate-800/60 rounded-xl">
              <div>
                <span className="text-slate-400 text-[10px] uppercase block">Security Protocol</span>
                <span className="text-white font-bold">WPA2-Enterprise</span>
              </div>
            </div>

            <div className="flex items-center justify-between p-2.5 bg-slate-800/60 rounded-xl">
              <div>
                <span className="text-slate-400 text-[10px] uppercase block">Authentication</span>
                <span className="text-white font-bold">PEAP / MSCHAPv2</span>
              </div>
            </div>

            <div className="flex items-center justify-between p-2.5 bg-slate-800/60 rounded-xl">
              <div>
                <span className="text-slate-400 text-[10px] uppercase block">Domain Name</span>
                <span className="text-white font-bold">wifi.mapoly.edu.ng</span>
              </div>
              <button
                onClick={() => handleCopy('wifi.mapoly.edu.ng', 'domain')}
                className="text-slate-400 hover:text-emerald-400"
              >
                {copiedKey === 'domain' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Operating System Tab Controls */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
          {DOCUMENTATION_GUIDES.map((guide) => (
            <button
              key={guide.id}
              onClick={() => setActiveGuideId(guide.id)}
              className={`flex items-center gap-2 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeGuideId === guide.id
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {guide.id === 'android' && <Smartphone className="w-4 h-4" />}
              {guide.id === 'ios' && <Apple className="w-4 h-4" />}
              {guide.id === 'windows' && <Monitor className="w-4 h-4" />}
              {guide.id === 'macos' && <Laptop className="w-4 h-4" />}
              <span>{guide.osName}</span>
            </button>
          ))}
        </div>

        {/* Selected OS Guide Body */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Steps Column */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8">
              <div className="mb-6">
                <h3 className="text-xl font-bold font-display text-slate-900">
                  {currentGuide.osName} Instructions
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">{currentGuide.summary}</p>
              </div>

              {/* Step by Step List */}
              <div className="space-y-6">
                {currentGuide.steps.map((step) => (
                  <div key={step.stepNumber} className="flex items-start gap-4">
                    <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
                      {step.stepNumber}
                    </div>
                    <div className="flex-1">
                      <h4 className="text-sm font-bold text-slate-900">{step.title}</h4>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                        {step.instruction}
                      </p>
                      {step.tip && (
                        <div className="mt-2 text-xs bg-emerald-50 text-emerald-800 p-2.5 rounded-lg border border-emerald-200 font-medium">
                          💡 <strong>Pro-Tip:</strong> {step.tip}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar Column: Settings Summary & Troubleshooting */}
          <div className="space-y-6">
            {/* Recommended Config Box */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-4 flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-600" />
                <span>Required Settings for {currentGuide.id.toUpperCase()}</span>
              </h4>
              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-slate-500 block text-[11px]">Wi-Fi Network Name</span>
                  <span className="font-mono font-bold text-slate-800">
                    {currentGuide.recommendedSettings.ssid}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Security</span>
                  <span className="font-mono text-slate-800">{currentGuide.recommendedSettings.security}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">EAP Method</span>
                  <span className="font-mono text-slate-800">{currentGuide.recommendedSettings.eapMethod}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">Phase 2 Authentication</span>
                  <span className="font-mono text-slate-800">{currentGuide.recommendedSettings.phase2Auth}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">CA Certificate</span>
                  <span className="font-mono text-slate-800">{currentGuide.recommendedSettings.caCert}</span>
                </div>
              </div>
            </div>

            {/* Troubleshooting Tips */}
            <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-6">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900 mb-3 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-700" />
                <span>Troubleshooting {currentGuide.id.toUpperCase()}</span>
              </h4>
              <ul className="space-y-2.5 text-xs text-amber-900">
                {currentGuide.troubleshootingTips.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-amber-600 font-bold">•</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
