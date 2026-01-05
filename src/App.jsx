import React, { useState, useEffect, useCallback } from 'react';
import { Trash2, Plus, X, Download, CreditCard, Banknote } from 'lucide-react';

export default function RestaurantApp() {
  const [mode, setMode] = useState('menu');
  const [menus, setMenus] = useState([]);
  const [bills, setBills] = useState({});
  const [completedBills, setCompletedBills] = useState([]);
  const [showDailySummary, setShowDailySummary] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [currentTable, setCurrentTable] = useState('');
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [menuForm, setMenuForm] = useState({ name: '', description: '', price: '' });
  const [orderForm, setOrderForm] = useState({ itemId: '', quantity: '' });
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [pendingBillAmount, setPendingBillAmount] = useState(0);

  const getTodayDate = useCallback(() => {
    return new Date().toISOString().split('T')[0];
  }, []);

  useEffect(() => {
    const savedMenus = localStorage.getItem('menus');
    const savedBills = localStorage.getItem('bills');
    const todayDate = getTodayDate();
    const savedCompletedBills = localStorage.getItem(`completedBills_${todayDate}`);
    if (savedMenus) setMenus(JSON.parse(savedMenus));
    if (savedBills) setBills(JSON.parse(savedBills));
    if (savedCompletedBills) setCompletedBills(JSON.parse(savedCompletedBills));
  }, [getTodayDate]);

  useEffect(() => {
    localStorage.setItem('menus', JSON.stringify(menus));
  }, [menus]);

  useEffect(() => {
    localStorage.setItem('bills', JSON.stringify(bills));
  }, [bills]);

  useEffect(() => {
    const todayDate = getTodayDate();
    localStorage.setItem(`completedBills_${todayDate}`, JSON.stringify(completedBills));
  }, [completedBills, getTodayDate]);

  const handleAddMenu = () => {
    if (menuForm.name && menuForm.price) {
      const newMenu = {
        id: Date.now(),
        name: menuForm.name,
        description: menuForm.description,
        price: parseFloat(menuForm.price),
      };
      setMenus([...menus, newMenu]);
      setMenuForm({ name: '', description: '', price: '' });
      setShowAddMenu(false);
    }
  };

  const handleDeleteMenu = (id) => {
    setMenus(menus.filter(item => item.id !== id));
  };

  const handleAddOrder = () => {
    if (orderForm.itemId && orderForm.quantity && currentTable) {
      const menuItem = menus.find(m => m.id === parseInt(orderForm.itemId));
      if (menuItem) {
        const tableKey = `table_${currentTable}`;
        const newOrder = {
          id: Date.now(),
          menuId: menuItem.id,
          menuName: menuItem.name,
          price: menuItem.price,
          quantity: parseInt(orderForm.quantity),
          timestamp: new Date().toLocaleTimeString(),
        };
        
        if (!bills[tableKey]) {
          bills[tableKey] = {
            tableNo: currentTable,
            orders: [],
            discount: 0,
            createdAt: new Date().toLocaleTimeString(),
          };
        }
        
        bills[tableKey].orders.push(newOrder);
        setBills({ ...bills });
        setOrderForm({ itemId: '', quantity: '' });
      }
    }
  };

  const generateUPIQR = (amount) => {
    const upiString = `upi://pay?pa=me.rafi.@ybl&pn=Rafiul%20Hoque&am=${amount}&tn=Restaurant%20Bill`;
    const encodedUPI = encodeURIComponent(upiString);
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodedUPI}`;
    return qrUrl;
  };

  const handlePaymentMethod = (method) => {
    if (!currentTable) return;

    const tableKey = `table_${currentTable}`;
    const tableBill = bills[tableKey];
    const tableSubtotal = tableBill.orders.reduce((sum, order) => sum + order.price * order.quantity, 0);
    const discountAmount = (tableSubtotal * tableBill.discount) / 100;
    const finalTotal = tableSubtotal - discountAmount;

    if (method === 'upi') {
      const qrUrl = generateUPIQR(finalTotal);
      setQrCodeUrl(qrUrl);
      setPendingBillAmount(finalTotal);
      setShowPaymentModal(false);
      setShowQRModal(true);
    } else if (method === 'cash') {
      completeBill(finalTotal, 'cash');
    }
  };

  const completeBill = (amount, paymentMethod) => {
    if (currentTable) {
      const tableKey = `table_${currentTable}`;
      const tableBill = bills[tableKey];
      const tableSubtotal = tableBill.orders.reduce((sum, order) => sum + order.price * order.quantity, 0);
      const discountAmount = (tableSubtotal * tableBill.discount) / 100;
      const finalTotal = tableSubtotal - discountAmount;

      const completedBill = {
        id: Date.now(),
        tableNo: currentTable,
        subtotal: tableSubtotal,
        discount: tableBill.discount,
        discountAmount: discountAmount,
        finalTotal: finalTotal,
        paymentMethod: paymentMethod,
        orders: tableBill.orders,
        completedAt: new Date().toLocaleString(),
      };

      setCompletedBills([...completedBills, completedBill]);
      delete bills[tableKey];
      setBills({ ...bills });
      setCurrentTable('');
      setShowPaymentModal(false);
      setShowQRModal(false);
    }
  };

  const currentBill = currentTable ? bills[`table_${currentTable}`] : null;
  const subtotal = currentBill 
    ? currentBill.orders.reduce((sum, order) => sum + order.price * order.quantity, 0)
    : 0;
  const discountAmount = (subtotal * (currentBill?.discount || 0)) / 100;
  const total = subtotal - discountAmount;

  const cashBills = completedBills.filter(b => b.paymentMethod === 'cash');
  const upiEBills = completedBills.filter(b => b.paymentMethod === 'upi');
  const totalCash = cashBills.reduce((sum, b) => sum + b.finalTotal, 0);
  const totalUPI = upiEBills.reduce((sum, b) => sum + b.finalTotal, 0);

  const generatePDF = () => {
    const todayDate = getTodayDate();
    const totalRevenue = completedBills.reduce((sum, bill) => sum + bill.finalTotal, 0).toFixed(2);
    const totalSubtotal = completedBills.reduce((sum, bill) => sum + bill.subtotal, 0).toFixed(2);
    const totalDiscount = completedBills.reduce((sum, bill) => sum + bill.discountAmount, 0).toFixed(2);

    let content = `
===========================================
        YUMMY RESTAURANT 
          DAILY REPORT
===========================================
Date: ${todayDate}
Generated: ${new Date().toLocaleString()}

===========================================
            PAYMENT SUMMARY
===========================================
Total Bills: ${completedBills.length}
  - Cash Payments: ${cashBills.length} bills = ₹${totalCash.toFixed(2)}
  - UPI Payments: ${upiEBills.length} bills = ₹${totalUPI.toFixed(2)}

Total Revenue: ₹${totalRevenue}
Total Subtotal: ₹${totalSubtotal}
Total Discounts: ₹${totalDiscount}

===========================================
            DETAILED BILLS
===========================================
`;

    completedBills.forEach((bill, index) => {
      content += `
Bill #${index + 1}
Table: ${bill.tableNo}
Payment Method: ${bill.paymentMethod.toUpperCase()}
Time: ${bill.completedAt}
Items: ${bill.orders.length}
-------------------------------------------`;
      
      bill.orders.forEach(order => {
        content += `
  ${order.menuName}
    Qty: ${order.quantity} x ₹${order.price.toFixed(2)} = ₹${(order.quantity * order.price).toFixed(2)}`;
      });

      content += `
-------------------------------------------
Subtotal: ₹${bill.subtotal.toFixed(2)}`;
      
      if (bill.discount > 0) {
        content += `
Discount (${bill.discount}%): -₹${bill.discountAmount.toFixed(2)}`;
      }

      content += `
TOTAL: ₹${bill.finalTotal.toFixed(2)}

`;
    });

    content += `
===========================================
                   END OF REPORT
===========================================`;

    // Create HTML for PDF
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Restaurant Report ${todayDate}</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            margin: 20px;
            color: #333;
        }
        .header {
            text-align: center;
            border-bottom: 3px solid #2c3e50;
            padding-bottom: 20px;
            margin-bottom: 20px;
        }
        h1 {
            color: #2c3e50;
            margin: 0;
        }
        .date {
            color: #7f8c8d;
            font-size: 14px;
        }
        .summary {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 15px;
            margin-bottom: 30px;
        }
        .summary-box {
            border: 2px solid #3498db;
            padding: 15px;
            border-radius: 5px;
            background-color: #ecf0f1;
        }
        .summary-box.cash {
            border-color: #f39c12;
            background-color: #fef5e7;
        }
        .summary-box.upi {
            border-color: #9b59b6;
            background-color: #f4ecf7;
        }
        .summary-label {
            font-size: 12px;
            color: #7f8c8d;
            text-transform: uppercase;
            margin-bottom: 5px;
        }
        .summary-value {
            font-size: 28px;
            font-weight: bold;
            color: #2c3e50;
        }
        .summary-value.cash {
            color: #f39c12;
        }
        .summary-value.upi {
            color: #9b59b6;
        }
        .bills-section {
            margin-top: 30px;
        }
        .bills-section h2 {
            color: #2c3e50;
            border-bottom: 2px solid #3498db;
            padding-bottom: 10px;
            margin-bottom: 20px;
        }
        .bill {
            border: 1px solid #bdc3c7;
            margin-bottom: 15px;
            padding: 15px;
            border-radius: 5px;
            background-color: #f8f9fa;
        }
        .bill-header {
            display: flex;
            justify-content: space-between;
            margin-bottom: 10px;
            border-bottom: 1px solid #ddd;
            padding-bottom: 10px;
        }
        .bill-info {
            flex: 1;
        }
        .bill-table {
            font-weight: bold;
            color: #2c3e50;
            font-size: 16px;
        }
        .bill-time {
            font-size: 12px;
            color: #7f8c8d;
            margin-top: 3px;
        }
        .bill-method {
            font-size: 12px;
            font-weight: bold;
            padding: 3px 8px;
            border-radius: 3px;
            display: inline-block;
            margin-top: 5px;
        }
        .bill-method.cash {
            background-color: #fef5e7;
            color: #f39c12;
        }
        .bill-method.upi {
            background-color: #f4ecf7;
            color: #9b59b6;
        }
        .bill-amount {
            text-align: right;
        }
        .bill-total {
            font-size: 24px;
            font-weight: bold;
            color: #27ae60;
        }
        .bill-items {
            margin-top: 10px;
            font-size: 13px;
        }
        .bill-item {
            display: flex;
            justify-content: space-between;
            padding: 5px 0;
            color: #555;
        }
        .bill-summary {
            margin-top: 10px;
            padding-top: 10px;
            border-top: 1px solid #ddd;
            font-size: 12px;
            color: #555;
        }
        .footer {
            text-align: center;
            margin-top: 40px;
            padding-top: 20px;
            border-top: 2px solid #2c3e50;
            color: #7f8c8d;
            font-size: 12px;
        }
        @media print {
            body { margin: 0; padding: 10px; }
            .header { page-break-after: avoid; }
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>🍽️ Restaurant Daily Report</h1>
        <p class="date">Date: ${todayDate}</p>
        <p class="date">Generated: ${new Date().toLocaleString()}</p>
    </div>

    <div class="summary">
        <div class="summary-box">
            <div class="summary-label">Total Bills</div>
            <div class="summary-value">${completedBills.length}</div>
        </div>
        <div class="summary-box">
            <div class="summary-label">Total Revenue</div>
            <div class="summary-value">₹${(totalCash + totalUPI).toFixed(2)}</div>
        </div>
        <div class="summary-box cash">
            <div class="summary-label">💵 Cash Payments</div>
            <div class="summary-value cash">₹${totalCash.toFixed(2)}</div>
            <div class="summary-label" style="margin-top: 8px;">${cashBills.length} Bills</div>
        </div>
        <div class="summary-box upi">
            <div class="summary-label">📱 UPI Payments</div>
            <div class="summary-value upi">₹${totalUPI.toFixed(2)}</div>
            <div class="summary-label" style="margin-top: 8px;">${upiEBills.length} Bills</div>
        </div>
    </div>

    <div class="bills-section">
        <h2>Detailed Bills</h2>
        ${completedBills.map((bill, index) => `
        <div class="bill">
            <div class="bill-header">
                <div class="bill-info">
                    <div class="bill-table">Bill #${index + 1} - Table ${bill.tableNo}</div>
                    <div class="bill-time">${bill.completedAt}</div>
                    <div class="bill-method ${bill.paymentMethod}">
                        ${bill.paymentMethod === 'cash' ? '💵 CASH' : '📱 UPI'}
                    </div>
                </div>
                <div class="bill-amount">
                    <div class="bill-total">₹${bill.finalTotal.toFixed(2)}</div>
                </div>
            </div>
            <div class="bill-items">
                ${bill.orders.map(order => `
                <div class="bill-item">
                    <span>${order.menuName} (Qty: ${order.quantity})</span>
                    <span>₹${(order.quantity * order.price).toFixed(2)}</span>
                </div>
                `).join('')}
            </div>
            <div class="bill-summary">
                <div class="bill-item">
                    <span><strong>Subtotal</strong></span>
                    <span><strong>₹${bill.subtotal.toFixed(2)}</strong></span>
                </div>
                ${bill.discount > 0 ? `
                <div class="bill-item" style="color: #e74c3c;">
                    <span><strong>Discount (${bill.discount}%)</strong></span>
                    <span><strong>-₹${bill.discountAmount.toFixed(2)}</strong></span>
                </div>
                ` : ''}
            </div>
        </div>
        `).join('')}
    </div>

    <div class="footer">
        <p>This is an automatically generated report from Restaurant Management System</p>
        <p>Thank you for using our service!</p>
    </div>
</body>
</html>
    `;

    // Create and download PDF using html2pdf approach
    const element = document.createElement('div');
    element.innerHTML = htmlContent;
    
    // For better PDF generation, we'll use a simpler approach
    const printWindow = window.open('', '', 'height=600,width=800');
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="max-w-6xl mx-auto">
        <div className="bg-linear-to-r from-orange-500 via-red-500 to-pink-500 text-white p-8 rounded-xl shadow-2xl mb-8 border-t-4 border-yellow-300">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-black tracking-tight mb-2">
                🍽️ Yummy Restaurant
              </h1>
              <p className="text-orange-50 text-lg font-medium mb-3">
                Premium Culinary Excellence at Your Fingertips
              </p>
              <p className="text-yellow-100 text-sm flex items-center gap-2">
                <span className="inline-block w-2 h-2 bg-yellow-300 rounded-full"></span>
                Seamless dining management • Secure local storage • Instant synchronization
              </p>
            </div>
            <div className="text-6xl opacity-80 animate-bounce">👨‍🍳</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 mb-6">
          <button
            onClick={() => setMode('menu')}
            className={`px-6 py-3 rounded-lg font-semibold transition ${
              mode === 'menu'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-800 hover:bg-gray-50'
            }`}
          >
            Manage Menu
          </button>
          <button
            onClick={() => setMode('orders')}
            className={`px-6 py-3 rounded-lg font-semibold transition ${
              mode === 'orders'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-800 hover:bg-gray-50'
            }`}
          >
            Take Orders
          </button>
          <button
            onClick={() => setShowDailySummary(true)}
            className="px-6 py-3 rounded-lg font-semibold transition bg-green-600 text-white hover:bg-green-700"
          >
            📊 End of Day
          </button>
        </div>

        {mode === 'menu' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-800">Menu Items</h2>
              <button
                onClick={() => setShowAddMenu(!showAddMenu)}
                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 flex items-center gap-2"
              >
                <Plus size={20} /> Add Item
              </button>
            </div>

            {showAddMenu && (
              <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="space-y-4">
                  <div>
                    <label className="block text-gray-700 font-semibold mb-2">Item Name *</label>
                    <input
                      type="text"
                      value={menuForm.name}
                      onChange={(e) => setMenuForm({ ...menuForm, name: e.target.value })}
                      placeholder="e.g., Chicken Biryani"
                      className="w-full border border-gray-300 px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-2">Description</label>
                    <input
                      type="text"
                      value={menuForm.description}
                      onChange={(e) => setMenuForm({ ...menuForm, description: e.target.value })}
                      placeholder="e.g., Spiced basmati rice with chicken"
                      className="w-full border border-gray-300 px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 font-semibold mb-2">Price *</label>
                    <input
                      type="number"
                      value={menuForm.price}
                      onChange={(e) => setMenuForm({ ...menuForm, price: e.target.value })}
                      placeholder="e.g., 250"
                      step="0.01"
                      className="w-full border border-gray-300 px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={handleAddMenu}
                      className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
                    >
                      Save Item
                    </button>
                    <button
                      onClick={() => setShowAddMenu(false)}
                      className="bg-gray-300 text-gray-800 px-6 py-2 rounded-lg hover:bg-gray-400"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {menus.map((item) => (
                <div key={item.id} className="bg-white p-4 rounded-lg shadow-md hover:shadow-lg transition">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-gray-800">{item.name}</h3>
                      <p className="text-gray-600 text-sm mt-1">{item.description}</p>
                      <p className="text-blue-600 font-bold text-lg mt-2">₹{item.price.toFixed(2)}</p>
                    </div>
                    <button
                      onClick={() => handleDeleteMenu(item.id)}
                      className="text-red-600 hover:text-red-800 ml-2"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {menus.length === 0 && (
              <div className="bg-white p-8 rounded-lg text-center text-gray-600">
                <p className="text-lg">No menu items yet. Add your first item!</p>
              </div>
            )}
          </div>
        )}

        {mode === 'orders' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
              <div className="bg-white p-6 rounded-lg shadow-md">
                <h2 className="text-xl font-bold text-gray-800 mb-4">Add Order</h2>

                <div className="mb-4 p-4 bg-green-50 rounded-lg border-2 border-green-300">
                  <label className="block text-gray-700 font-semibold mb-2">Table Number</label>
                  <input
                    type="number"
                    value={currentTable}
                    onChange={(e) => setCurrentTable(e.target.value)}
                    placeholder="e.g., 1, 2, 3"
                    min="1"
                    className="w-full border border-green-300 px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-lg font-semibold"
                  />
                  {currentTable && (
                    <p className="text-green-700 font-semibold mt-2 text-lg">Table {currentTable}</p>
                  )}
                </div>

                {!currentTable ? (
                  <p className="text-red-600 p-4 bg-red-50 rounded font-semibold">Please select table number first</p>
                ) : menus.length === 0 ? (
                  <p className="text-gray-600 p-4 bg-yellow-50 rounded">Please add menu items first</p>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-gray-700 font-semibold mb-2">Select Item</label>
                      <select
                        value={orderForm.itemId}
                        onChange={(e) => setOrderForm({ ...orderForm, itemId: e.target.value })}
                        className="w-full border border-gray-300 px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Choose an item...</option>
                        {menus.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name} - ₹{item.price.toFixed(2)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-gray-700 font-semibold mb-2">Quantity</label>
                      <input
                        type="number"
                        value={orderForm.quantity}
                        onChange={(e) => setOrderForm({ ...orderForm, quantity: e.target.value })}
                        placeholder="e.g., 2"
                        min="1"
                        className="w-full border border-gray-300 px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <button
                      onClick={handleAddOrder}
                      className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 font-semibold flex items-center justify-center gap-2"
                    >
                      <Plus size={20} /> Add to Bill
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-2">
              <div className="bg-white p-6 rounded-lg shadow-md">
                {!currentTable ? (
                  <div className="text-center py-12">
                    <p className="text-gray-600 text-lg font-semibold">Select a table number to view or create a bill</p>
                  </div>
                ) : !currentBill || currentBill.orders.length === 0 ? (
                  <div className="text-center py-12">
                    <h2 className="text-2xl font-bold text-blue-600 mb-2">Table {currentTable}</h2>
                    <p className="text-gray-600">No orders for this table yet</p>
                  </div>
                ) : (
                  <>
                    <h2 className="text-xl font-bold text-gray-800 mb-2">Table {currentTable} - Bill</h2>
                    <p className="text-gray-500 text-sm mb-4">Created at: {currentBill.createdAt}</p>

                    <div className="overflow-x-auto mb-6">
                      <table className="w-full">
                        <thead className="bg-gray-100 border-b-2 border-gray-300">
                          <tr>
                            <th className="text-left px-4 py-2">Item</th>
                            <th className="text-center px-4 py-2">Qty</th>
                            <th className="text-right px-4 py-2">Price</th>
                            <th className="text-right px-4 py-2">Total</th>
                            <th className="text-center px-4 py-2">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {currentBill.orders.map((order) => (
                            <tr key={order.id} className="border-b border-gray-200 hover:bg-gray-50">
                              <td className="px-4 py-3 text-gray-800">{order.menuName}</td>
                              <td className="px-4 py-3 text-center text-gray-800">{order.quantity}</td>
                              <td className="px-4 py-3 text-right text-gray-800">₹{order.price.toFixed(2)}</td>
                              <td className="px-4 py-3 text-right font-semibold text-gray-800">
                                ₹{(order.price * order.quantity).toFixed(2)}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <button
                                  onClick={() => {
                                    const tableKey = `table_${currentTable}`;
                                    bills[tableKey].orders = bills[tableKey].orders.filter(o => o.id !== order.id);
                                    setBills({ ...bills });
                                  }}
                                  className="text-red-600 hover:text-red-800"
                                >
                                  <X size={18} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="space-y-3 border-t-2 border-gray-300 pt-4">
                      <div className="flex justify-between text-gray-800">
                        <span>Subtotal:</span>
                        <span className="font-semibold">₹{subtotal.toFixed(2)}</span>
                      </div>

                      <div className="bg-blue-50 p-4 rounded-lg">
                        <label className="block text-gray-700 font-semibold mb-2">Discount (%)</label>
                        <input
                          type="number"
                          value={currentBill.discount}
                          onChange={(e) => {
                            const tableKey = `table_${currentTable}`;
                            bills[tableKey].discount = parseFloat(e.target.value) || 0;
                            setBills({ ...bills });
                          }}
                          min="0"
                          max="100"
                          step="0.5"
                          className="w-full border border-blue-300 px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      {currentBill.discount > 0 && (
                        <div className="flex justify-between text-red-600">
                          <span>Discount ({currentBill.discount}%):</span>
                          <span className="font-semibold">-₹{discountAmount.toFixed(2)}</span>
                        </div>
                      )}

                      <div className="flex justify-between text-xl font-bold text-blue-600 bg-blue-50 p-4 rounded-lg">
                        <span>Final Total:</span>
                        <span>₹{total.toFixed(2)}</span>
                      </div>

                      <button
                        onClick={() => setShowPaymentModal(true)}
                        className="w-full bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 font-semibold mt-4"
                      >
                        Proceed to Payment
                      </button>
                    </div>
                  </>
                )}
              </div>

              {Object.keys(bills).length > 0 && (
                <div className="bg-white p-6 rounded-lg shadow-md mt-6">
                  <h3 className="text-lg font-bold text-gray-800 mb-4">Active Tables</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {Object.keys(bills).map((tableKey) => {
                      const tableNum = bills[tableKey].tableNo;
                      const tableBill = bills[tableKey];
                      const tableSubtotal = tableBill.orders.reduce((sum, order) => sum + order.price * order.quantity, 0);
                      return (
                        <button
                          key={tableKey}
                          onClick={() => setCurrentTable(tableNum)}
                          className={`p-3 rounded-lg font-bold text-center transition ${
                            currentTable === tableNum
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                          }`}
                        >
                          <p>Table {tableNum}</p>
                          <p className={`text-sm mt-1 ${currentTable === tableNum ? 'text-blue-100' : 'text-gray-600'}`}>
                            ₹{tableSubtotal.toFixed(2)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {showPaymentModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-2xl w-full max-w-md">
              <div className="bg-purple-600 text-white p-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-bold">Select Payment Method</h2>
                  <button
                    onClick={() => setShowPaymentModal(false)}
                    className="text-2xl font-bold cursor-pointer hover:text-purple-100"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div className="p-8 space-y-4">
                <div className="bg-gray-100 p-4 rounded-lg">
                  <p className="text-gray-600">Total Amount Due</p>
                  <p className="text-4xl font-bold text-blue-600">₹{total.toFixed(2)}</p>
                </div>

                <button
                  onClick={() => handlePaymentMethod('cash')}
                  className="w-full bg-green-600 text-white py-4 rounded-lg hover:bg-green-700 font-bold text-lg flex items-center justify-center gap-3"
                >
                  <Banknote size={24} /> Cash Payment
                </button>

                <button
                  onClick={() => handlePaymentMethod('upi')}
                  className="w-full bg-blue-600 text-white py-4 rounded-lg hover:bg-blue-700 font-bold text-lg flex items-center justify-center gap-3"
                >
                  <CreditCard size={24} /> UPI Payment
                </button>

                <button
                  onClick={() => setShowPaymentModal(false)}
                  className="w-full bg-gray-300 text-gray-800 py-2 rounded-lg hover:bg-gray-400 font-semibold"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {showQRModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-2xl w-full max-w-md">
              <div className="bg-blue-600 text-white p-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-bold">UPI Payment QR</h2>
                  <button
                    onClick={() => setShowQRModal(false)}
                    className="text-2xl font-bold cursor-pointer hover:text-blue-100"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div className="p-8 space-y-4">
                <div className="bg-gray-100 p-4 rounded-lg text-center">
                  <p className="text-gray-600 mb-2">Amount</p>
                  <p className="text-3xl font-bold text-green-600">₹{pendingBillAmount.toFixed(2)}</p>
                </div>

                {qrCodeUrl && (
                  <div className="flex justify-center bg-white p-4 rounded-lg border-2 border-gray-300">
                    <img src={qrCodeUrl} alt="UPI QR Code" className="w-64 h-64" />
                  </div>
                )}

                <div className="bg-blue-50 p-4 rounded-lg text-center">
                  <p className="text-sm text-gray-600">Payee Name</p>
                  <p className="font-bold text-gray-800">Rafiul Hoque</p>
                  <p className="text-sm text-gray-600 mt-2">UPI ID</p>
                  <p className="font-bold text-blue-600">me.rafi.@ybl</p>
                </div>

                <button
                  onClick={() => completeBill(pendingBillAmount, 'upi')}
                  className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 font-bold"
                >
                  Confirm Payment Done
                </button>

                <button
                  onClick={() => setShowQRModal(false)}
                  className="w-full bg-gray-300 text-gray-800 py-2 rounded-lg hover:bg-gray-400 font-semibold"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {showDailySummary && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="bg-green-600 text-white p-6 sticky top-0">
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-bold">📊 End of Day Report</h2>
                  <button
                    onClick={() => setShowDailySummary(false)}
                    className="text-2xl font-bold cursor-pointer hover:text-green-100"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6">
                {completedBills.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-gray-600 text-lg font-semibold">No completed bills yet</p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-blue-50 p-4 rounded-lg border-2 border-blue-300">
                        <p className="text-gray-600 text-sm">Total Bills</p>
                        <p className="text-3xl font-bold text-blue-600">{completedBills.length}</p>
                      </div>
                      <div className="bg-green-50 p-4 rounded-lg border-2 border-green-300">
                        <p className="text-gray-600 text-sm">Total Revenue</p>
                        <p className="text-2xl font-bold text-green-600">
                          ₹{(totalCash + totalUPI).toFixed(2)}
                        </p>
                      </div>
                      <div className="bg-yellow-50 p-4 rounded-lg border-2 border-yellow-300">
                        <p className="text-gray-600 text-sm">💵 Cash Total</p>
                        <p className="text-2xl font-bold text-yellow-600">
                          ₹{totalCash.toFixed(2)}
                        </p>
                        <p className="text-xs text-gray-600 mt-1">{cashBills.length} bills</p>
                      </div>
                      <div className="bg-purple-50 p-4 rounded-lg border-2 border-purple-300">
                        <p className="text-gray-600 text-sm">📱 UPI Total</p>
                        <p className="text-2xl font-bold text-purple-600">
                          ₹{totalUPI.toFixed(2)}
                        </p>
                        <p className="text-xs text-gray-600 mt-1">{upiEBills.length} bills</p>
                      </div>
                    </div>

                    <div className="border-t-2 border-gray-300 pt-4">
                      <h3 className="text-lg font-bold text-gray-800 mb-3">Completed Bills</h3>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {completedBills.map((bill) => (
                          <div key={bill.id} className="bg-gray-50 p-3 rounded border border-gray-200">
                            <div className="flex justify-between items-center">
                              <div className="flex-1">
                                <p className="font-bold text-gray-800">Table {bill.tableNo}</p>
                                <p className="text-xs text-gray-500">{bill.completedAt}</p>
                                <p className={`text-xs font-bold mt-1 ${bill.paymentMethod === 'cash' ? 'text-yellow-600' : 'text-purple-600'}`}>
                                  {bill.paymentMethod === 'cash' ? '💵 CASH' : '📱 UPI'}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="font-bold text-green-600 text-lg">₹{bill.finalTotal.toFixed(2)}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 border-t-2 border-gray-300 pt-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => setShowDailySummary(false)}
                          className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 font-semibold"
                        >
                          Close
                        </button>
                        <button
                          onClick={() => {
                            alert(`DAILY SUMMARY\n\nTotal Bills: ${completedBills.length}\n\nCash Payments:\n  Bills: ${cashBills.length}\n  Amount: ₹${totalCash.toFixed(2)}\n\nUPI Payments:\n  Bills: ${upiEBills.length}\n  Amount: ₹${totalUPI.toFixed(2)}\n\nTOTAL REVENUE: ₹${(totalCash + totalUPI).toFixed(2)}`);
                          }}
                          className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 font-semibold"
                        >
                          Print
                        </button>
                      </div>
                      <button
                        onClick={generatePDF}
                        className="w-full bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700 font-semibold flex items-center justify-center gap-2"
                      >
                        <Download size={20} /> Export Report
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm('Reset all data for a new day?')) {
                            setCompletedBills([]);
                            setBills({});
                            setCurrentTable('');
                            setShowDailySummary(false);
                          }
                        }}
                        className="w-full bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 font-semibold"
                      >
                        Reset for New Day
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}