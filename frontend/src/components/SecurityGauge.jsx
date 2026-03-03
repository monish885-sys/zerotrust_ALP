import React from 'react';
import { Shield, ShieldCheck, ShieldAlert, Wifi, Monitor, Globe } from 'lucide-react';

function GaugeArc({ score }) {
  const clamped = Math.max(0, Math.min(100, score));
  const deg = (clamped / 100) * 180;
  const color = clamped >= 80 ? 'stroke-fin-success' : clamped >= 60 ? 'stroke-fin-warn' : 'stroke-fin-danger';
  return (
    <svg viewBox="0 0 120 70" className="w-full max-w-[240px] h-[120px]">
      <path
        d="M 10 60 A 50 50 0 0 1 110 60"
        fill="none"
        stroke="currentColor"
        strokeWidth="12"
        className="text-fin-card"
      />
      <path
        d="M 10 60 A 50 50 0 0 1 110 60"
        fill="none"
        strokeWidth="12"
        strokeLinecap="round"
        className={color}
        strokeDasharray={`${(deg / 180) * 157} 157`}
        transform="rotate(180 60 60)"
        style={{ transformOrigin: '60px 60px' }}
      />
    </svg>
  );
}

export default function SecurityGauge({ trustScore = 0, trustDetails = {} }) {
  const details = trustDetails || {};
  const items = [
    { key: 'ip', label: 'IP Address', verified: details.ip?.verified !== false, Icon: Globe },
    { key: 'device', label: 'Device / Fingerprint', verified: details.device?.verified !== false, Icon: Monitor },
    { key: 'browser', label: 'Browser', verified: details.browser?.verified !== false, Icon: Wifi },
  ];
  const Icon = trustScore >= 80 ? ShieldCheck : trustScore >= 60 ? ShieldAlert : Shield;

  return (
    <div className="rounded-xl bg-fin-card border border-fin-border p-6">
      <div className="flex items-center gap-2 mb-4">
        <Icon className="w-5 h-5 text-fin-accent" />
        <h3 className="font-semibold text-slate-200">Trust Score</h3>
      </div>
      <div className="flex flex-col items-center">
        <GaugeArc score={trustScore} />
        <div className="flex items-baseline gap-1 -mt-4">
          <span className="text-3xl font-bold text-slate-100">{trustScore}</span>
          <span className="text-slate-400 text-sm">/ 100</span>
        </div>
      </div>
      <ul className="mt-6 space-y-2">
        {items.map(({ key, label, verified, Icon: I }) => (
          <li key={key} className="flex items-center gap-2 text-sm">
            <I className={`w-4 h-4 ${verified ? 'text-fin-success' : 'text-fin-danger'}`} />
            <span className={verified ? 'text-slate-300' : 'text-fin-danger'}>{label}</span>
            <span className="ml-auto text-slate-500">
              {verified ? 'Verified' : (details[key]?.message || 'Failed')}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-slate-500 border-t border-fin-border pt-3">
        Transfers require trust score ≥ 80.
      </p>
    </div>
  );
}
