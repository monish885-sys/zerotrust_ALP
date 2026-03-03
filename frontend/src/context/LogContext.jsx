import React, { createContext, useContext, useState, useCallback } from 'react';

const LogContext = createContext(null);

export function LogProvider({ children }) {
  const [logs, setLogs] = useState([]);
  const maxLogs = 50;

  const addLog = useCallback((entry) => {
    setLogs((prev) => [
      { id: Date.now() + Math.random(), ...entry, time: new Date().toLocaleTimeString() },
      ...prev.slice(0, maxLogs - 1),
    ]);
  }, []);

  return (
    <LogContext.Provider value={{ logs, addLog }}>
      {children}
    </LogContext.Provider>
  );
}

export function useLog() {
  const ctx = useContext(LogContext);
  if (!ctx) return { logs: [], addLog: () => {} };
  return ctx;
}
