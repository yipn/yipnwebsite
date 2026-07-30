'use client';

import React, { useEffect, useState, useRef, use } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { CheckCircle, XCircle, AlertTriangle, RefreshCcw, ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { getEvents } from '@/lib/admin/actions/events';
import { YIPNEvent } from '@/types/firestore';

export default function EventScannerPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [eventId, setEventId] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<any>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState('');
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    async function loadEvent() {
      try {
        const events = await getEvents();
        const found = (events as YIPNEvent[]).find(i => i.slug === slug || i.id === slug);
        if (found) {
          setEventId(found.id);
        } else {
          setError('Event not found.');
          setIsInitializing(false);
        }
      } catch (err) {
        setError('Failed to load event details.');
        setIsInitializing(false);
      }
    }
    loadEvent();
  }, [slug]);

  const handleScan = async (data: string) => {
    try {
      if (scannerRef.current && scannerRef.current.isScanning) {
        await scannerRef.current.stop();
        setIsScanning(false);
      }

      let ticketId = data;
      try {
        const parsed = JSON.parse(data);
        if (parsed.ticketId) ticketId = parsed.ticketId;
      } catch (e) { }

      const res = await fetch('/api/tickets/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticketId, expectedEventId: eventId })
      });
      const result = await res.json();
      setScanResult(result);
    } catch (err) {
      setError('Failed to verify ticket.');
    }
  };

  const startScanner = async () => {
    if (!scannerRef.current || !eventId) return;
    try {
      setIsScanning(true);
      setError('');
      setScanResult(null);

      await scannerRef.current.start(
        { facingMode: "environment" },
        { fps: 15 },
        (decodedText: string) => {
          handleScan(decodedText);
        },
        (errorMessage: string) => {
          // Ignore background scan errors
        }
      );
    } catch (err) {
      console.error(err);
      setError('Camera access denied. Ensure you are on a secure HTTPS connection and have granted camera permissions.');
      setIsScanning(false);
    } finally {
      setIsInitializing(false);
    }
  };

  useEffect(() => {
    if (!eventId) return;
    const timer = setTimeout(() => {
      scannerRef.current = new Html5Qrcode("qr-reader");
      startScanner();
    }, 200);

    return () => {
      clearTimeout(timer);
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current.stop().catch(console.error);
      }
    };
  }, [eventId]);

  return (
    <div className="max-w-md mx-auto py-10 px-4 animate-in fade-in duration-500">
      <style dangerouslySetInnerHTML={{
        __html: `
         #qr-reader { border: none !important; }
         #qr-reader video { 
           width: 100% !important; 
           height: 100% !important; 
           object-fit: cover !important; 
         }
         @keyframes scanline {
           0% { transform: translateY(0); opacity: 0; }
           10% { opacity: 1; }
           90% { opacity: 1; }
           100% { transform: translateY(240px); opacity: 0; }
         }
         .animate-scanline {
           animation: scanline 2s ease-in-out infinite;
         }
       `}} />

      <div className="mb-6 flex items-center gap-4">
        <Link href={`/admin/events/${slug}`} className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center text-[var(--color-dark)] hover:bg-[var(--color-pale)] transition-colors">
          <ArrowLeft size={18} />
        </Link>
        <h1 className="text-2xl font-bold text-[var(--color-dark)] m-0">Event Scanner</h1>
      </div>

      {isInitializing && !error && (
        <div className="text-center bg-white p-12 rounded-2xl shadow-sm border border-[var(--color-pale)] flex flex-col items-center">
          <Loader2 className="animate-spin text-[var(--color-accent)] mb-4" size={40} />
          <p className="text-[var(--color-muted)] font-medium">Starting camera...</p>
        </div>
      )}

      {/* WhatsApp / Google Lens Style Scanner UI */}
      <div className={`relative w-full h-[60vh] max-h-[500px] bg-black rounded-3xl overflow-hidden shadow-xl ${scanResult || error || isInitializing ? 'hidden' : 'block'}`}>

        <div id="qr-reader" className="absolute inset-0 w-full h-full"></div>

        {/* Custom Overlay */}
        <div className="absolute inset-0 pointer-events-none z-10 flex items-center justify-center overflow-hidden">
          {/* The transparent cutout with dark shadow around it */}
          <div className="relative w-64 h-64 rounded-2xl shadow-[0_0_0_4000px_rgba(0,0,0,0.55)] border border-white/10">

            {/* Animated Scanning Line */}
            <div className="absolute top-0 left-0 w-full h-1 bg-green-400 shadow-[0_0_12px_3px_rgba(74,222,128,0.6)] animate-scanline"></div>

            {/* Corner brackets */}
            <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-white rounded-tl-xl opacity-80"></div>
            <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-white rounded-tr-xl opacity-80"></div>
            <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-white rounded-bl-xl opacity-80"></div>
            <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-white rounded-br-xl opacity-80"></div>
          </div>
        </div>

        <div className="absolute bottom-8 left-0 right-0 text-center z-20">
          <p className="text-white font-medium tracking-wide drop-shadow-md bg-black/30 inline-block px-4 py-2 rounded-full backdrop-blur-sm text-sm">
            Align QR code within frame
          </p>
        </div>
      </div>

      {scanResult && (
        <div className="bg-white p-8 rounded-2xl shadow-xl border border-[var(--color-pale)] text-center animate-in zoom-in-95 duration-300">
          {scanResult.status === 'valid' && (
            <>
              <CheckCircle size={64} className="mx-auto text-[#7ACC7A] mb-4" />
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
        <div className="text-center bg-white p-8 rounded-2xl shadow-sm border border-red-200">
          <AlertTriangle size={48} className="mx-auto text-red-500 mb-4" />
          <p className="text-red-600 font-medium mb-6">{error}</p>
          <button onClick={() => window.location.reload()} className="px-6 py-3 bg-[var(--color-dark)] text-white font-bold rounded-xl hover:bg-[var(--color-tan)] transition-colors">
            Retry Camera
          </button>
        </div>
      )}
    </div>
  );
}
