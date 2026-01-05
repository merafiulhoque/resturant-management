import React, { useState, useRef } from 'react';
import QRCode from 'qrcode';
import { Download, Copy, RefreshCw } from 'lucide-react';

export default function DynamicUPIQR() {
  const [payeeId, setPayeeId] = useState('merchant@upi');
  const [payeeName, setPayeeName] = useState('Merchant Name');
  const [amount, setAmount] = useState('100');
  const [transactionId, setTransactionId] = useState('TXN001');
  const [qrCode, setQrCode] = useState('');
  const canvasRef = useRef(null);

  // Generate UPI string according to NPCI standards
  const generateUPIString = () => {
    let upiString = `upi://pay?pa=${encodeURIComponent(payeeId)}`;
    
    if (payeeName) {
      upiString += `&pn=${encodeURIComponent(payeeName)}`;
    }
    
    if (amount) {
      upiString += `&am=${amount}`;
    }
    
    if (transactionId) {
      upiString += `&tn=${encodeURIComponent(transactionId)}`;
    }
    
    // Add timestamp for uniqueness
    upiString += `&tr=${Date.now()}`;
    
    return upiString;
  };

  const generateQR = async () => {
    try {
      const upiString = generateUPIString();
      
      const canvas = canvasRef.current;
      if (!canvas) return;
      
      await QRCode.toCanvas(canvas, upiString, {
        errorCorrectionLevel: 'H',
        type: 'image/png',
        quality: 0.95,
        margin: 1,
        width: 300,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });
      
      setQrCode(upiString);
    } catch (err) {
      console.error('Error generating QR code:', err);
    }
  };

  const downloadQR = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `UPI_QR_${Date.now()}.png`;
    link.click();
  };

  const copyUPIString = () => {
    navigator.clipboard.writeText(generateUPIString());
    alert('UPI string copied to clipboard!');
  };

  const generateRandomTxn = () => {
    setTransactionId(`TXN${Math.floor(Math.random() * 1000000)}`);
  };

  React.useEffect(() => {
    generateQR();
  }, []);

  return (
    <div className="min-h-screen bg-linear-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-linear-to-r from-blue-600 to-indigo-600 p-8 text-white">
            <h1 className="text-4xl font-bold mb-2">Dynamic UPI QR Code</h1>
            <p className="text-blue-100">Generate QR codes for UPI payments with automatic detection</p>
          </div>

          {/* Main Content */}
          <div className="p-8">
            <div className="grid md:grid-cols-2 gap-8">
              {/* Form Section */}
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-gray-800 mb-4">Payment Details</h2>
                
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    UPI ID (Payee)
                  </label>
                  <input
                    type="text"
                    value={payeeId}
                    onChange={(e) => setPayeeId(e.target.value)}
                    onBlur={generateQR}
                    placeholder="merchant@upi"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:outline-none transition"
                  />
                  <p className="text-xs text-gray-500 mt-1">Example: yourname@upi, yourname@okhdfcbank</p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Payee Name
                  </label>
                  <input
                    type="text"
                    value={payeeName}
                    onChange={(e) => setPayeeName(e.target.value)}
                    onBlur={generateQR}
                    placeholder="Enter name"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    onBlur={generateQR}
                    placeholder="100"
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:outline-none transition"
                  />
                  <p className="text-xs text-gray-500 mt-1">Leave empty for open amount</p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Transaction ID
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                      onBlur={generateQR}
                      placeholder="TXN001"
                      className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:outline-none transition"
                    />
                    <button
                      onClick={() => { generateRandomTxn(); generateQR(); }}
                      className="px-4 py-3 bg-gray-200 hover:bg-gray-300 rounded-lg transition"
                      title="Generate random transaction ID"
                    >
                      <RefreshCw size={20} className="text-gray-700" />
                    </button>
                  </div>
                </div>

                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <p className="text-sm font-semibold text-gray-700 mb-2">Generated UPI String:</p>
                  <p className="text-xs break-all font-mono text-gray-600 bg-white p-3 rounded border border-blue-100 max-h-20 overflow-y-auto">
                    {generateUPIString()}
                  </p>
                  <button
                    onClick={copyUPIString}
                    className="mt-3 w-full px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-semibold flex items-center justify-center gap-2 transition"
                  >
                    <Copy size={18} /> Copy UPI String
                  </button>
                </div>
              </div>

              {/* QR Code Section */}
              <div className="flex flex-col items-center justify-center">
                <div className="bg-gray-50 p-6 rounded-xl border-2 border-dashed border-gray-300">
                  <canvas
                    ref={canvasRef}
                    className="border-4 border-white shadow-lg"
                  />
                </div>
                
                <button
                  onClick={downloadQR}
                  className="mt-6 w-full px-6 py-3 bg-green-500 hover:bg-green-600 text-white rounded-lg font-semibold flex items-center justify-center gap-2 transition"
                >
                  <Download size={20} /> Download QR Code
                </button>

                <div className="mt-6 text-center text-sm text-gray-600">
                  <p className="font-semibold mb-2">How it works:</p>
                  <p>When users scan this QR code with any UPI app, it automatically:</p>
                  <ul className="mt-2 space-y-1 text-left">
                    <li>✓ Detects the payee UPI ID</li>
                    <li>✓ Fills in the payee name</li>
                    <li>✓ Pre-fills the amount (if set)</li>
                    <li>✓ Sets transaction reference</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Info Section */}
            <div className="mt-8 bg-indigo-50 p-6 rounded-lg border border-indigo-200">
              <h3 className="font-bold text-gray-800 mb-3">Key Features:</h3>
              <div className="grid md:grid-cols-2 gap-4 text-sm text-gray-700">
                <div>
                  <strong>Dynamic:</strong> Update details instantly and QR regenerates
                </div>
                <div>
                  <strong>NPCI Compliant:</strong> Follows official UPI string standards
                </div>
                <div>
                  <strong>Unique Transactions:</strong> Timestamp prevents duplicate tracking
                </div>
                <div>
                  <strong>Auto-Detection:</strong> UPI apps automatically parse all parameters
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}