import React, { useState, useEffect, useCallback } from 'react';
import { Wallet, Send, AlertTriangle, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLog } from '../context/LogContext';
import { apiRequest } from '../lib/api';
import SecurityGauge from './SecurityGauge';
import RequestLogFeed from './RequestLogFeed';
import DataCollectedCard from './DataCollectedCard';

function useApiWithLog(method, path, body = null, options = {}) {
  const { addLog } = useLog();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const run = useCallback(async () => {
    setLoading(true);
    setResult(null);
    const res = await apiRequest(method, path, body, options);
    const pathDisplay = path.startsWith('/api') ? path : '/api' + path;
    const blocked = !res.ok && res.status === 403;
    const reason = res.data?.message || (blocked ? `Trust Score ${res.data?.trustScore ?? '?'} (below required)` : res.data?.error || '');
    addLog({
      method,
      path: pathDisplay,
      blocked,
      reason: reason || (res.ok ? undefined : `Status ${res.status}`),
    });
    setResult(res);
    setLoading(false);
    return res;
  }, [method, path, body, options, addLog]);

  return { run, result, loading };
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const { addLog } = useLog();
  const [balance, setBalance] = useState(null);
  const [trustScore, setTrustScore] = useState(100);
  const [trustDetails, setTrustDetails] = useState({});
  const [requestContext, setRequestContext] = useState({});
  const [transferTo, setTransferTo] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferError, setTransferError] = useState('');
  const [transferSuccess, setTransferSuccess] = useState('');
  const [attackModeActive, setAttackModeActive] = useState(() => localStorage.getItem('simulateAttackActive') === 'true');

  const balanceWithLog = useApiWithLog('GET', '/balance');
  useEffect(() => {
    if (balanceWithLog.result?.ok) {
      setBalance(balanceWithLog.result.data.balance);
      setTrustScore(balanceWithLog.result.data.trustScore ?? 100);
      if (balanceWithLog.result.data.trustDetails) setTrustDetails(balanceWithLog.result.data.trustDetails);
      if (balanceWithLog.result.data.requestContext) setRequestContext(balanceWithLog.result.data.requestContext);
    } else if (balanceWithLog.result?.data?.trustScore !== undefined) {
      setTrustScore(balanceWithLog.result.data.trustScore);
      if (balanceWithLog.result.data.trustDetails) setTrustDetails(balanceWithLog.result.data.trustDetails);
    }
  }, [balanceWithLog.result]);

  useEffect(() => {
    balanceWithLog.run();
  }, []);

  const refreshBalance = () => balanceWithLog.run();

  const handleTransfer = async (e) => {
    e.preventDefault();
    setTransferError('');
    setTransferSuccess('');
    const amount = Number(transferAmount);
    if (!amount || amount <= 0) {
      setTransferError('Enter a valid amount');
      return;
    }
    const res = await apiRequest('POST', '/transfer-funds', { amount, toEmail: transferTo });
    const blocked = !res.ok && res.status === 403;
    addLog({
      method: 'POST',
      path: '/api/transfer-funds',
      blocked,
      reason: res.data?.message || (blocked ? `Trust Score ${res.data?.trustScore ?? '?'} (New Device / Context Mismatch)` : res.data?.error),
    });
    if (res.ok) {
      setBalance(res.data.newBalance);
      setTransferSuccess(`Transferred $${amount} to ${transferTo}`);
      setTransferAmount('');
      setTransferTo('');
    } else {
      setTransferError(res.data?.message || res.data?.error || 'Transfer failed');
      if (res.data?.trustScore !== undefined) setTrustScore(res.data.trustScore);
      if (res.data?.trustDetails) setTrustDetails(res.data.trustDetails);
    }
  };

  const simulateAttack = async () => {
    const fakeDeviceId = 'fake-fingerprint-attack-' + Date.now();
    localStorage.setItem('simulateAttackActive', 'true');
    localStorage.setItem('simulateAttackDeviceId', fakeDeviceId);
    setAttackModeActive(true);
    const token = localStorage.getItem('token');
    const headers = {
      'Content-Type': 'application/json',
      'X-Device-Id': fakeDeviceId,
      'X-Screen-Resolution': '',
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await apiRequest('POST', '/transfer-funds', {
      amount: 1,
      toEmail: user?.email || 'test@test.com',
    }, { headers });
    const blocked = !res.ok && res.status === 403;
    addLog({
      method: 'POST',
      path: '/api/transfer-funds (Simulate Attack)',
      blocked,
      reason: res.data?.message || (blocked ? `Trust Score ${res.data?.trustScore ?? '?'} (New Device Detected)` : ''),
    });
    if (res.data?.trustScore !== undefined) setTrustScore(res.data.trustScore);
    if (res.data?.trustDetails) setTrustDetails(res.data.trustDetails);
  };

  const resetAttackMode = () => {
    localStorage.removeItem('simulateAttackActive');
    localStorage.removeItem('simulateAttackDeviceId');
    setAttackModeActive(false);
    balanceWithLog.run();
  };

  return (
    <div className="min-h-screen p-6">
      {attackModeActive && (
        <div className="mb-6 rounded-xl bg-fin-danger/20 border border-fin-danger p-4 flex items-center justify-between gap-4">
          <p className="text-fin-danger text-sm font-medium">
            Demo: Simulated attack active — all requests use fake device. Transfers are blocked until you reset.
          </p>
          <button
            type="button"
            onClick={resetAttackMode}
            className="shrink-0 px-4 py-2 rounded-lg bg-fin-card border border-fin-border text-slate-200 hover:bg-fin-accent hover:text-white transition text-sm"
          >
            Reset context (use my device again)
          </button>
        </div>
      )}
      <header className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-slate-100">ZeroTrust Banking</h1>
        <div className="flex items-center gap-4">
          <span className="text-slate-400">{user?.email}</span>
          <button
            onClick={logout}
            className="px-4 py-2 rounded-lg bg-fin-border text-slate-300 hover:bg-fin-accent hover:text-white transition"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl bg-fin-card border border-fin-border p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-200 flex items-center gap-2">
                <Wallet className="w-5 h-5 text-fin-accent" />
                Balance
              </h2>
              <button
                onClick={refreshBalance}
                className="p-2 rounded-lg hover:bg-fin-border text-slate-400"
                title="Refresh"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
            <p className="text-3xl font-bold text-fin-accent">
              ${balance != null ? Number(balance).toLocaleString() : '—'}
            </p>
            <p className="text-slate-500 text-sm mt-1">USD</p>
          </div>

          <div className="rounded-xl bg-fin-card border border-fin-border p-6">
            <h2 className="font-semibold text-slate-200 flex items-center gap-2 mb-4">
              <Send className="w-5 h-5 text-fin-accent" />
              Transfer funds
            </h2>
            <form onSubmit={handleTransfer} className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">Recipient email</label>
                <input
                  type="email"
                  value={transferTo}
                  onChange={(e) => setTransferTo(e.target.value)}
                  className="w-full px-4 py-2 rounded-lg bg-fin-dark border border-fin-border text-slate-200 focus:ring-2 focus:ring-fin-accent"
                  placeholder="recipient@example.com"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">Amount ($)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                  className="w-full px-4 py-2 rounded-lg bg-fin-dark border border-fin-border text-slate-200 focus:ring-2 focus:ring-fin-accent"
                  placeholder="0.00"
                />
              </div>
              {transferError && (
                <p className="text-fin-danger text-sm flex items-center gap-1">
                  <AlertTriangle className="w-4 h-4" /> {transferError}
                </p>
              )}
              {transferSuccess && (
                <p className="text-fin-success text-sm">{transferSuccess}</p>
              )}
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-fin-accent hover:bg-fin-accentHover text-white font-medium transition"
              >
                Transfer
              </button>
            </form>
            <button
              type="button"
              onClick={simulateAttack}
              className="mt-4 w-full py-2 rounded-lg border border-fin-danger text-fin-danger hover:bg-fin-danger/10 transition flex items-center justify-center gap-2"
            >
              <AlertTriangle className="w-4 h-4" /> Simulate Attack (modified fingerprint)
            </button>
          </div>
        </div>
        <div className="space-y-6">
          <SecurityGauge trustScore={trustScore} trustDetails={trustDetails} />
          <DataCollectedCard requestContext={requestContext} />
        </div>
      </div>

      <RequestLogFeed />
    </div>
  );
}
