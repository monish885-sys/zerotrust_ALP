import React from 'react';
import { Database, Globe, Monitor, Smartphone, Type } from 'lucide-react';

const fieldConfig = [
  { key: 'ip', label: 'IP address', Icon: Globe },
  { key: 'deviceId', label: 'Device / fingerprint ID', Icon: Monitor },
  { key: 'userAgent', label: 'User-Agent (browser)', Icon: Type },
  { key: 'screenResolution', label: 'Screen resolution', Icon: Smartphone },
];

export default function DataCollectedCard({ requestContext = {} }) {
  const hasData = Object.keys(requestContext).length > 0;

  return (
    <div className="rounded-xl bg-fin-card border border-fin-border p-6">
      <div className="flex items-center gap-2 mb-4">
        <Database className="w-5 h-5 text-fin-accent" />
        <h3 className="font-semibold text-slate-200">Data collected from your device</h3>
      </div>
      <p className="text-slate-400 text-sm mb-4">
        Context we use for trust scoring (from this request):
      </p>
      {!hasData ? (
        <p className="text-slate-500 text-sm">Load balance to see current context.</p>
      ) : (
        <ul className="space-y-3">
          {fieldConfig.map(({ key, label, Icon: I }) => {
            const value = requestContext[key];
            const display = value != null && String(value).trim() !== '' ? String(value) : '—';
            return (
              <li key={key} className="flex gap-3 text-sm">
                <I className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <span className="text-slate-500 block">{label}</span>
                  <span className="text-slate-200 font-mono text-xs break-all">{display}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
