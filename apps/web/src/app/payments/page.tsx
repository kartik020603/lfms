"use client";
import React, { useEffect, useState } from 'react';

export default function PaymentsPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [isProcessing, setIsProcessing] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://lfms-api.vercel.app';

  const fetchData = async () => {
    try {
      const custRes = await fetch(`${API_URL}/api/customers`);
      const custData = await custRes.json();
      setCustomers(custData);
      
      // Update selected customer if it exists
      if (selectedCustomer) {
        const updated = custData.find((c: any) => c.id === selectedCustomer.id);
        if (updated) setSelectedCustomer(updated);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleProcessPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !selectedCustomer.loans?.[0]) return;
    
    setIsProcessing(true);
    try {
      const res = await fetch(`${API_URL}/api/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          loanId: selectedCustomer.loans[0].id,
          amount: Number(paymentAmount),
          paymentMethod
        })
      });
      
      if (res.ok) {
        setSuccessMsg(`Successfully processed payment of ₹${paymentAmount} for ${selectedCustomer.name}`);
        setPaymentAmount('');
        await fetchData();
        setTimeout(() => setSuccessMsg(''), 5000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsProcessing(false);
    }
  };

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.mobileNumber.includes(searchQuery)
  );

  return (
    <div className="p-8 flex flex-col lg:flex-row gap-8 relative h-full">
      {/* Left Column: Select Customer */}
      <div className="w-full lg:w-1/2 flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Receive Payment</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Search and select a customer to process an EMI payment.</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm flex flex-col gap-4">
          <input 
            type="text" 
            placeholder="Search by name or mobile no..." 
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-3 pr-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white"
          />
          
          <div className="overflow-y-auto max-h-96 border border-slate-200 dark:border-slate-700 rounded-lg">
            {filteredCustomers.length === 0 ? (
              <div className="p-4 text-sm text-slate-500 text-center">No customers found</div>
            ) : (
              filteredCustomers.map(c => {
                const loan = c.loans?.[0];
                return (
                  <div 
                    key={c.id} 
                    onClick={() => setSelectedCustomer(c)}
                    className={`p-4 border-b border-slate-200 dark:border-slate-700 cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 ${selectedCustomer?.id === c.id ? 'bg-blue-50 dark:bg-blue-900/20 border-l-4 border-l-blue-600' : ''}`}
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="font-semibold text-slate-900 dark:text-white">{c.name}</h4>
                        <p className="text-xs text-slate-500">{c.mobileNumber}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-slate-500">Pending Amount</p>
                        <p className="font-bold text-red-500">₹{loan?.outstandingAmount?.toLocaleString() || 0}</p>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Right Column: Payment Form */}
      <div className="w-full lg:w-1/2 flex flex-col gap-6">
        {selectedCustomer ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm sticky top-8">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6">Process Payment</h2>
            
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg mb-6 flex justify-between items-center">
              <div>
                <p className="text-sm text-slate-500">Selected Customer</p>
                <p className="font-semibold text-slate-900 dark:text-white">{selectedCustomer.name}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-slate-500">Current Outstanding</p>
                <p className="font-bold text-xl text-red-500">₹{selectedCustomer.loans?.[0]?.outstandingAmount?.toLocaleString() || 0}</p>
              </div>
            </div>

            <form onSubmit={handleProcessPayment} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Payment Amount (₹)</label>
                <input 
                  required 
                  type="number" 
                  min="1"
                  max={selectedCustomer.loans?.[0]?.outstandingAmount || 9999999}
                  value={paymentAmount} 
                  onChange={e => setPaymentAmount(e.target.value)} 
                  className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-3 text-lg font-bold dark:text-white focus:outline-none focus:border-blue-500" 
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Payment Method</label>
                <select 
                  value={paymentMethod} 
                  onChange={e => setPaymentMethod(e.target.value)} 
                  className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-3 text-sm dark:text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="CHEQUE">Cheque</option>
                  <option value="CARD">Card</option>
                </select>
              </div>

              <button 
                type="submit" 
                disabled={isProcessing || !paymentAmount}
                className="w-full mt-4 px-4 py-3 text-sm font-bold text-white bg-green-600 hover:bg-green-700 disabled:bg-slate-400 disabled:cursor-not-allowed rounded-lg shadow-sm transition-colors"
              >
                {isProcessing ? 'Processing...' : `Confirm Payment of ₹${paymentAmount || '0'}`}
              </button>
            </form>

            {successMsg && (
              <div className="mt-4 p-4 bg-green-50 text-green-700 border border-green-200 rounded-lg text-sm font-medium">
                {successMsg}
              </div>
            )}
          </div>
        ) : (
          <div className="h-full flex items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-12 text-center">
            <p className="text-slate-500 dark:text-slate-400">Please select a customer from the list to process a payment.</p>
          </div>
        )}
      </div>
    </div>
  );
}
