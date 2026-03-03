import React from 'react';
import { Activity, CheckCircle, XCircle } from 'lucide-react';
import { useLog } from '../context/LogContext';

export default function RequestLogFeed() {
  const { logs } = useLog();

  return (
    <div className="rounded-xl bg-fin-card border border-fin-border overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-fin-border bg-fin-dark/50">
        <Activity className="w-4 h-4 text-fin-accent" />
        <h3 className="font-semibold text-slate-200">Request log</h3>
      </div>
      <div className="max-h-[220px] overflow-y-auto p-2">
        {logs.length === 0 ? (
          <p className="text-slate-500 text-sm px-3 py-4">No API requests yet.</p>
        ) : (
          <ul className="space-y-1.5">
            {logs.map((log) => (
              <li
                key={log.id}
                className="text-xs font-mono px-3 py-2 rounded-lg bg-fin-dark/60 border border-fin-border"
              >
                <div className="flex items-center gap-2">
                  {log.blocked ? (
                    <XCircle className="w-3.5 h-3.5 text-fin-danger shrink-0" />
                  ) : (
                    <CheckCircle className="w-3.5 h-3.5 text-fin-success shrink-0" />
                  )}
                  <span className="text-slate-400">
                    {log.method} {log.path}
                  </span>
                  <span className={log.blocked ? 'text-fin-danger' : 'text-fin-success'}>
                    {log.blocked ? 'Blocked' : 'OK'}
                  </span>
                </div>
                {log.reason && (
                  <div className="mt-1 text-slate-500 pl-5">
                    {log.reason}
                  </div>
                )}
                <div className="mt-0.5 text-slate-600 pl-5">{log.time}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
