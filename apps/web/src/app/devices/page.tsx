'use client';

import { useState, useEffect } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://lfms-api.vercel.app';

export default function DevicesPage() {
  const [devices, setDevices] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<any>(null);
  const [selectedCustomer, setSelectedCustomer] = useState('');

  const fetchUnassignedDevices = async () => {
    try {
      const res = await fetch(`${API_URL}/api/devices/unassigned`);
      const data = await res.json();
      setDevices(data);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchCustomers = async () => {
    try {
      const res = await fetch(`${API_URL}/api/customers`);
      const data = await res.json();
      setCustomers(data);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchUnassignedDevices();
  }, []);

  const openAssignModal = (device: any) => {
    setSelectedDevice(device);
    fetchCustomers();
    setIsModalOpen(true);
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return alert("Please select a customer");

    try {
      await fetch(`${API_URL}/api/devices/${selectedDevice.id}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerId: selectedCustomer })
      });
      setIsModalOpen(false);
      setSelectedCustomer('');
      fetchUnassignedDevices();
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Unassigned Devices</h1>
      <p className="text-gray-500 mb-8">
        These devices have pinged the server but are not linked to any customer profile.
      </p>

      <div className="overflow-x-auto bg-white dark:bg-slate-800 rounded-xl shadow">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b dark:border-slate-700">
              <th className="p-4 font-semibold">Serial Number</th>
              <th className="p-4 font-semibold">First Seen</th>
              <th className="p-4 font-semibold">Status</th>
              <th className="p-4 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {devices.map((d: any) => (
              <tr key={d.id} className="border-b dark:border-slate-700">
                <td className="p-4 font-mono">{d.serialNumber}</td>
                <td className="p-4">{new Date(d.createdAt).toLocaleDateString()}</td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded text-xs font-bold ${
                    d.status === 'ONLINE' ? 'bg-green-100 text-green-700' : 
                    d.status === 'RESTRICTED' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'
                  }`}>
                    {d.status}
                  </span>
                </td>
                <td className="p-4">
                  <button 
                    onClick={() => openAssignModal(d)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1 rounded"
                  >
                    Assign to Customer
                  </button>
                </td>
              </tr>
            ))}
            {devices.length === 0 && (
              <tr>
                <td colSpan={4} className="p-8 text-center text-gray-500">
                  No unassigned devices found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-xl w-full max-w-md">
            <h2 className="text-2xl font-bold mb-4">Assign Device</h2>
            <p className="mb-4 text-sm text-gray-500">Serial: {selectedDevice?.serialNumber}</p>
            <form onSubmit={handleAssign} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Select Customer</label>
                <select 
                  className="w-full border p-2 rounded dark:bg-slate-700" 
                  value={selectedCustomer}
                  onChange={(e) => setSelectedCustomer(e.target.value)}
                  required
                >
                  <option value="">-- Choose a Customer --</option>
                  {customers.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.name} ({c.mobileNumber})</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end space-x-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border rounded">Cancel</button>
                <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">Assign Device</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
