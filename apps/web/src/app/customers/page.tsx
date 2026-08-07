"use client";
import React, { useEffect, useState } from 'react';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [currentCustomer, setCurrentCustomer] = useState<any>(null);

  const [formData, setFormData] = useState({
    name: '', mobileNumber: '', aadhaarNumber: '', address: '',
    deviceBrand: '', deviceModel: '', deviceSerial: '', outstandingAmount: ''
  });

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://lfms-api.vercel.app';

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
    fetchCustomers();
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this customer? This will permanently uninstall the Agent from their laptops!")) return;
    try {
      await fetch(`${API_URL}/api/customers/${id}`, { method: 'DELETE' });
      fetchCustomers();
    } catch (error) {
      console.error(error);
    }
  };

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch(`${API_URL}/api/customers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      setIsAddModalOpen(false);
      setFormData({ name: '', mobileNumber: '', aadhaarNumber: '', address: '', deviceBrand: '', deviceModel: '', deviceSerial: '', outstandingAmount: '' });
      fetchCustomers();
    } catch (e) {
      console.error(e);
    }
  };

  const handleEditCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch(`${API_URL}/api/customers/${currentCustomer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          mobileNumber: formData.mobileNumber,
          aadhaarNumber: formData.aadhaarNumber,
          address: formData.address,
        })
      });
      setIsEditModalOpen(false);
      setCurrentCustomer(null);
      fetchCustomers();
    } catch (e) {
      console.error(e);
    }
  };

  const openEditModal = (c: any) => {
    setCurrentCustomer(c);
    setFormData({
      ...formData,
      name: c.name, mobileNumber: c.mobileNumber, aadhaarNumber: c.aadhaarNumber, address: c.address
    });
    setIsEditModalOpen(true);
  };

  const handleLockUnlock = async (deviceId: string, isRestricted: boolean) => {
    try {
      const action = isRestricted ? 'unlock' : 'lock';
      await fetch(`${API_URL}/api/devices/${deviceId}/${action}`, {
        method: 'POST'
      });
      fetchCustomers();
    } catch (e) {
      console.error(e);
    }
  };

  // Filter and Paginate
  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.mobileNumber.includes(searchQuery)
  );

  const totalPages = Math.ceil(filteredCustomers.length / itemsPerPage);
  const paginatedCustomers = filteredCustomers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="p-8 flex flex-col gap-8 relative h-full">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center pb-6 border-b border-slate-200 dark:border-slate-800 gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Customers</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Manage your customer database and active devices.</p>
        </div>
        <div className="flex gap-4 items-center">
          <input 
            type="text" 
            placeholder="Search name or mobile no..." 
            value={searchQuery}
            onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1); }}
            className="w-full md:w-64 pl-3 pr-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white"
          />
          <button onClick={() => setIsAddModalOpen(true)} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg shadow-sm transition-colors whitespace-nowrap">
            + New Customer
          </button>
        </div>
      </header>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm flex flex-col flex-1">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 dark:text-slate-400 uppercase bg-slate-50 dark:bg-slate-800/50">
              <tr>
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4">Mobile</th>
                <th className="px-6 py-4">Device & Status</th>
                <th className="px-6 py-4">Pending Amount</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {paginatedCustomers.flatMap((c: any) => {
                const loans = c.loans?.[0];
                const devices = c.devices && c.devices.length > 0 ? c.devices : [null];

                return devices.map((device: any, index: number) => {
                  const isRestricted = device?.status === 'RESTRICTED';
                  
                  return (
                    <tr key={`${c.id}-${device?.id || index}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="px-6 py-4 font-medium text-slate-900 dark:text-white">
                        {index === 0 ? c.name : <span className="text-slate-400">↳ {c.name}</span>}
                      </td>
                      <td className="px-6 py-4 text-slate-600 dark:text-slate-300">{index === 0 ? c.mobileNumber : ''}</td>
                      <td className="px-6 py-4 text-slate-600 dark:text-slate-300">
                        {device ? (
                          <div className="flex flex-col gap-1">
                            <span className="font-mono text-xs">{device.serialNumber}</span>
                            <span>{device.brand} {device.model}</span>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold w-fit ${
                              device.status === 'ONLINE' ? 'bg-green-100 text-green-700' :
                              device.status === 'OFFLINE' ? 'bg-gray-100 text-gray-700' :
                              'bg-red-100 text-red-700'
                            }`}>{device.status}</span>
                            {device.status === 'OFFLINE' && device.lastSeen && (
                              <span className="text-[10px] text-slate-500 font-medium mt-0.5">
                                Last online: {new Date(device.lastSeen).toLocaleString()}
                              </span>
                            )}
                          </div>
                        ) : 'No Device'}
                      </td>
                      <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">
                        {index === 0 && loans ? `₹${loans.outstandingAmount.toLocaleString()}` : ''}
                      </td>
                      <td className="px-6 py-4 text-right flex justify-end gap-2 items-center h-full pt-6">
                        {index === 0 && (
                          <button onClick={() => openEditModal(c)} className="text-xs px-3 py-1 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 rounded-md font-medium transition-colors">
                            Edit
                          </button>
                        )}
                        {index === 0 && (
                          <button onClick={() => handleDelete(c.id)} className="text-xs px-3 py-1 bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400 rounded-md font-medium transition-colors">
                            Delete
                          </button>
                        )}
                        {device && (
                          <button 
                            onClick={() => handleLockUnlock(device.id, isRestricted)}
                            className={`text-xs px-3 py-1 rounded-md font-medium transition-colors ${
                              isRestricted 
                              ? 'bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400' 
                              : 'bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400'
                            }`}
                          >
                            {isRestricted ? 'Unlock Device' : 'Lock Device'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                });
              })}
            </tbody>
          </table>
        </div>
        
        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 rounded-b-xl">
            <span className="text-sm text-slate-600 dark:text-slate-400">
              Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredCustomers.length)} of {filteredCustomers.length} customers
            </span>
            <div className="flex gap-2">
              <button 
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => p - 1)}
                className="px-3 py-1 text-sm bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md disabled:opacity-50"
              >
                Prev
              </button>
              <button 
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(p => p + 1)}
                className="px-3 py-1 text-sm bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ADD/EDIT MODALS */}
      {(isAddModalOpen || isEditModalOpen) && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-xl p-6 shadow-xl">
            <h2 className="text-xl font-bold mb-4 text-slate-900 dark:text-white">
              {isAddModalOpen ? 'Add New Customer' : 'Edit Customer'}
            </h2>
            <form onSubmit={isAddModalOpen ? handleAddCustomer : handleEditCustomer} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Name</label>
                <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm dark:text-white focus:outline-none focus:border-blue-500" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Mobile</label>
                  <input required type="text" value={formData.mobileNumber} onChange={e => setFormData({...formData, mobileNumber: e.target.value})} className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm dark:text-white focus:outline-none focus:border-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Aadhaar</label>
                  <input required type="text" value={formData.aadhaarNumber} onChange={e => setFormData({...formData, aadhaarNumber: e.target.value})} className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm dark:text-white focus:outline-none focus:border-blue-500" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Address</label>
                <input required type="text" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm dark:text-white focus:outline-none focus:border-blue-500" />
              </div>

              {isAddModalOpen && (
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                  <h3 className="text-sm font-bold mb-3 text-slate-900 dark:text-white">Device & Finance details</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Brand</label>
                      <input required type="text" value={formData.deviceBrand} onChange={e => setFormData({...formData, deviceBrand: e.target.value})} className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm dark:text-white focus:outline-none focus:border-blue-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Model</label>
                      <input required type="text" value={formData.deviceModel} onChange={e => setFormData({...formData, deviceModel: e.target.value})} className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm dark:text-white focus:outline-none focus:border-blue-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Serial Num</label>
                      <input required type="text" value={formData.deviceSerial} onChange={e => setFormData({...formData, deviceSerial: e.target.value})} className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm dark:text-white focus:outline-none focus:border-blue-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Pending (₹)</label>
                      <input required type="number" value={formData.outstandingAmount} onChange={e => setFormData({...formData, outstandingAmount: e.target.value})} className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm dark:text-white focus:outline-none focus:border-blue-500" />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); }} className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md">Save Customer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
