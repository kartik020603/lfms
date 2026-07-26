"use client";
import React, { useEffect, useState } from 'react';

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null);
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://lfms-api.vercel.app';

  const fetchData = async () => {
    try {
      const statsRes = await fetch(`${API_URL}/api/dashboard/stats`);
      const statsData = await statsRes.json();
      setStats(statsData);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="p-8 flex flex-col gap-8 relative">
      {/* Header */}
      <header className="flex justify-between items-center pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Dashboard Overview</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Live overview of your finance portfolio.</p>
        </div>
      </header>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
          <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Customers</h3>
          <span className="text-3xl font-bold text-slate-900 dark:text-white mt-2 block">{stats?.totalCustomers || 0}</span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
          <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Devices</h3>
          <span className="text-3xl font-bold text-slate-900 dark:text-white mt-2 block">{stats?.totalDevices || 0}</span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
          <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">Active Finance</h3>
          <span className="text-3xl font-bold text-slate-900 dark:text-white mt-2 block">{stats?.activeLoans || 0}</span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
          <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Outstanding</h3>
          <span className="text-3xl font-bold text-slate-900 dark:text-white mt-2 block">₹{stats?.totalOutstanding?.toLocaleString() || 0}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-4">
        {/* Device Status */}
        <div className="col-span-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm h-fit">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-6">Device Status</h2>
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <span className="text-slate-600 dark:text-slate-300 font-medium">Devices Online</span>
              <span className="text-2xl font-bold text-green-500">{stats?.devicesOnline || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600 dark:text-slate-300 font-medium">Devices Offline</span>
              <span className="text-2xl font-bold text-gray-500">{stats?.devicesOffline || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600 dark:text-slate-300 font-medium">Restricted</span>
              <span className="text-2xl font-bold text-red-500">{stats?.devicesRestricted || 0}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
