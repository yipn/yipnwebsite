'use client';

import React, { useEffect, useState, useRef, use } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { CheckCircle, XCircle, AlertTriangle, Scan, RefreshCcw, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function EventScannerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [scanResult, setScanResult] = useState<any>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState('');
  const scannerRef = useRef<Html5Qrcode | null>(null);

  useEffect(() => {
    const initScanner = async () => {
      scannerRef.current = new Html5Qrcode("qr-reader");
    };
    initScanner();
    return () => {
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current.stop().catch(console.error);
      }
    };
  }, []);

  const startScanner = async () => {
    if (!scannerRef.current) return;
    try {
      setIsScanning(true);
      setError('');
      setScanResult(null);
      await scannerRef.current.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText: string) => {
           handleScan(decodedText);
        },
        (errorMessage: string) => {
           // Ignore parse errors
        }
      );
    } catch (err) {
      console.error(err);
      setError('Camera access denied or unavailable. Ensure you are on HTTPS.');
      setIsScanning(false);
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      await scannerRef.current.stop();
      setIsScanning(false);
    }
  };

  const handleScan = async (data: string) => {
    try {
      stopScanner();
      
      let ticketId = data;
      try {
        const parsed = JSON.parse(data);
        if (parsed.ticketId) ticketId = parsed.ticketId;
      } catch(e) {}
      
      const res = await fetch('/api/tickets/verify', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ ticketId, expectedEventId: id })
      });
      const result = await res.json();
      setScanResult(result);
    } catch (err) {
      setError('Failed to verify ticket.');
    }
  };

  return (
    <div className="max-w-md mx-auto py-10 px-4 animate-in fade-in duration-500">
       <div className="mb-6 flex items-center gap-4">
         <Link href={`/admin/events/${id}`} className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center text-[var(--color-dark)] hover:bg-[var(--color-pale)] transition-colors">
           <ArrowLeft size={18} />
         </Link>
         <h1 className="text-2xl font-bold text-[var(--color-dark)] m-0">Event Scanner</h1>
       </div>
       
       {!isScanning && !scanResult && (
         <div className="text-center bg-white p-8 rounded-2xl shadow-sm border border-[var(--color-pale)]">
           <Scan size={48} className="mx-auto text-[var(--color-muted)] mb-4" />
           <p className="text-sm text-[var(--color-muted)] mb-6">Ready to scan tickets for this event.</p>
           <button onClick={startScanner} className="w-full py-4 bg-[var(--color-tan)] text-white font-bold rounded-xl shadow-lg hover:bg-[var(--color-dark)] transition-colors">
             Start Camera
           </button>
         </div>
       )}

       {isScanning && (
         <div className="bg-[var(--color-dark)] rounded-2xl overflow-hidden relative shadow-xl">
           <div id="qr-reader" className="w-full h-[400px]"></div>
           <button onClick={stopScanner} className="absolute bottom-4 left-1/2 -translate-x-1/2 px-6 py-2 bg-white/20 backdrop-blur text-white font-bold rounded-full text-sm hover:bg-white/30 transition-colors">
             Cancel
           </button>
         </div>
       )}

       {scanResult && (
         <div className="bg-white p-8 rounded-2xl shadow-xl border border-[var(--color-pale)] text-center animate-in fade-in zoom-in duration-300">
           {scanResult.status === 'valid' && (
             <>
               <CheckCircle size={64} className="mx-auto text-[var(--color-accent)] mb-4" />
               <h2 className="text-2xl font-bold text-[var(--color-dark)] mb-2">Valid Ticket</h2>
               <p className="text-lg text-[var(--color-muted)] font-bold mb-6">{scanResult.attendeeName}</p>
             </>
           )}
           {scanResult.status === 'used' && (
             <>
               <AlertTriangle size={64} className="mx-auto text-amber-500 mb-4" />
               <h2 className="text-2xl font-bold text-[var(--color-dark)] mb-2">Already Checked In</h2>
               <p className="text-lg text-[var(--color-muted)] font-medium mb-6">{scanResult.attendeeName}</p>
             </>
           )}
           {scanResult.status === 'wrong_event' && (
             <>
               <XCircle size={64} className="mx-auto text-red-500 mb-4" />
               <h2 className="text-2xl font-bold text-red-600 mb-2">Wrong Event!</h2>
               <p className="text-gray-600 font-bold mb-2">{scanResult.attendeeName}</p>
               <p className="text-sm text-gray-500 mb-6">{scanResult.message}</p>
             </>
           )}
           {scanResult.status === 'invalid' && (
             <>
               <XCircle size={64} className="mx-auto text-gray-500 mb-4" />
               <h2 className="text-2xl font-bold text-[var(--color-dark)] mb-2">Invalid Ticket</h2>
               <p className="text-[var(--color-muted)] mb-6">QR code not recognized.</p>
             </>
           )}
           
           <button onClick={() => { setScanResult(null); startScanner(); }} className="w-full py-4 bg-[var(--color-dark)] text-white font-bold rounded-xl shadow-lg flex items-center justify-center gap-2 hover:bg-[var(--color-tan)] transition-colors">
             <RefreshCcw size={18} /> Scan Next Ticket
           </button>
         </div>
       )}
       
       {error && (
         <div className="mt-4 p-4 bg-red-50 text-red-600 rounded-xl text-sm text-center font-medium">
           {error}
         </div>
       )}
    </div>
  );
}
