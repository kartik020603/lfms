'use client';

import { useState, useEffect } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://lfms-api.vercel.app';

export default function DevicesPage() {
  const [devices, setDevices] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<any>(null);
  const [selectedCustomer, setSelectedCustomer] = useState('');
  
  // New Customer Form State
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [newCustomerData, setNewCustomerData] = useState({
    name: '', mobileNumber: '', aadhaarNumber: '', address: '',
    deviceBrand: '', deviceModel: '', outstandingAmount: ''
  });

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

  const handleCreateAndAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...newCustomerData,
        deviceSerial: selectedDevice.serialNumber
      };
      await fetch(`${API_URL}/api/customers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      setIsModalOpen(false);
      setIsCreatingNew(false);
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
              <th className="p-4 font-semibold">Brand / Model</th>
              <th className="p-4 font-semibold">First Seen</th>
              <th className="p-4 font-semibold">Status</th>
              <th className="p-4 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {devices.map((d: any) => (
              <tr key={d.id} className="border-b dark:border-slate-700">
                <td className="p-4 font-mono">{d.serialNumber}</td>
                <td className="p-4">{d.brand} {d.model}</td>
                <td className="p-4">{new Date(d.createdAt).toLocaleDateString()}</td>
                <td className="p-4">
                  <div className="flex flex-col gap-1 items-start">
                    <span className={`px-2 py-1 rounded text-xs font-bold ${
                      d.status === 'ONLINE' ? 'bg-green-100 text-green-700' : 
                      d.status === 'RESTRICTED' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'
                    }`}>
                      {d.status}
                    </span>
                    {d.status === 'OFFLINE' && d.lastSeen && (
                      <span className="text-[10px] text-slate-500 font-medium">
                        Last online: {new Date(d.lastSeen).toLocaleString()}
                      </span>
                    )}
                  </div>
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
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold mb-4">Assign Device</h2>
            <p className="mb-4 text-sm text-gray-500">Serial: {selectedDevice?.serialNumber}</p>
            
            {!isCreatingNew ? (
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
                <div className="pt-2">
                  <button type="button" onClick={() => setIsCreatingNew(true)} className="text-blue-600 text-sm hover:underline">
                    + Or create a new customer
                  </button>
                </div>
                <div className="flex justify-end space-x-2 pt-4">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border rounded">Cancel</button>
                  <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">Assign Device</button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleCreateAndAssign} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Name</label>
                    <input required type="text" className="w-full border p-2 rounded dark:bg-slate-700" value={newCustomerData.name} onChange={e => setNewCustomerData({...newCustomerData, name: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Mobile</label>
                    <input required type="text" className="w-full border p-2 rounded dark:bg-slate-700" value={newCustomerData.mobileNumber} onChange={e => setNewCustomerData({...newCustomerData, mobileNumber: e.target.value})} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Aadhaar</label>
                    <input required type="text" className="w-full border p-2 rounded dark:bg-slate-700" value={newCustomerData.aadhaarNumber} onChange={e => setNewCustomerData({...newCustomerData, aadhaarNumber: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Loan Amount</label>
                    <input required type="number" className="w-full border p-2 rounded dark:bg-slate-700" value={newCustomerData.outstandingAmount} onChange={e => setNewCustomerData({...newCustomerData, outstandingAmount: e.target.value})} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Address</label>
                  <input required type="text" className="w-full border p-2 rounded dark:bg-slate-700" value={newCustomerData.address} onChange={e => setNewCustomerData({...newCustomerData, address: e.target.value})} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Brand</label>
                    <input type="text" placeholder="e.g. Dell" className="w-full border p-2 rounded dark:bg-slate-700" value={newCustomerData.deviceBrand} onChange={e => setNewCustomerData({...newCustomerData, deviceBrand: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Model</label>
                    <input type="text" placeholder="e.g. XPS 13" className="w-full border p-2 rounded dark:bg-slate-700" value={newCustomerData.deviceModel} onChange={e => setNewCustomerData({...newCustomerData, deviceModel: e.target.value})} />
                  </div>
                </div>
                <div className="flex justify-end space-x-2 pt-4">
                  <button type="button" onClick={() => setIsCreatingNew(false)} className="px-4 py-2 border rounded">Back</button>
                  <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">Create & Assign</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
