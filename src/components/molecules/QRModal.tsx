import React, { useState } from "react";
import { X, Download, Copy, Check, Ticket, Clock, MapPin, Calendar, QrCode } from "lucide-react";
import { Event } from "../../types";

interface QRModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: Event;
  ticketMode?: boolean; // If true, rendering a student RSVP Entry Pass
  studentInfo?: {
    name: string;
    email: string;
    registrationId: string;
  };
}

export const QRModal: React.FC<QRModalProps> = ({
  isOpen,
  onClose,
  event,
  ticketMode = false,
  studentInfo,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  // QR content payload:
  // For ticket mode: registration ID (eventId_userId)
  // For event mode: a simulated deep link / details code
  const qrData = ticketMode && studentInfo
    ? studentInfo.registrationId
    : `https://eventease.com/events/${event.id}`;

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=350x350&data=${encodeURIComponent(qrData)}&color=0e2230&bgcolor=ffffff&qzone=2`;

  const handleCopyText = () => {
    navigator.clipboard.writeText(qrData);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-zinc-950/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-zinc-900 border-2 border-zinc-200 dark:border-zinc-800 rounded-3xl w-full max-w-md overflow-hidden shadow-xl relative animate-scaleUp">
        
        {/* Banner header pattern based on ticket mode */}
        <div className={`p-5 text-white flex items-center justify-between ${
          ticketMode 
            ? "bg-emerald-600 dark:bg-emerald-700 bg-gradient-to-r from-emerald-600 to-emerald-500" 
            : "bg-indigo-600 dark:bg-indigo-700 bg-gradient-to-r from-indigo-600 to-indigo-500"
        }`}>
          <div className="flex items-center gap-2">
            {ticketMode ? <Ticket size={18} /> : <QrCode size={18} />}
            <span className="font-bold text-sm tracking-tight">
              {ticketMode ? "Student Entry Pass" : "Event Gateway QR"}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 flex flex-col items-center">
          {/* Subtitle Event Info */}
          <div className="text-center w-full mb-4">
            <span className="text-[9px] font-mono font-bold tracking-widest text-zinc-400 uppercase block mb-1">
              {event.organization}
            </span>
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50 leading-tight truncate">
              {event.title}
            </h3>
          </div>

          {/* QR Code Container styled with high fidelity framing */}
          <div className="bg-white p-4.5 rounded-2xl border-4 border-zinc-100 dark:border-zinc-800 shadow-inner relative flex flex-col items-center transition-all">
            <img
              src={qrImageUrl}
              alt="Event QR Code"
              className="w-56 h-56 select-none"
              crossOrigin="anonymous"
              referrerPolicy="no-referrer"
            />
            {/* Fine print payload display */}
            <span className="mt-2 text-[9px] font-mono text-zinc-400 max-w-[200px] truncate text-center block">
              {qrData}
            </span>
          </div>

          {ticketMode && studentInfo && (
            <div className="mt-4 w-full bg-emerald-50/50 dark:bg-emerald-950/15 border border-emerald-100 dark:border-emerald-900/30 rounded-2xl p-3 text-center">
              <span className="text-[10px] font-mono font-bold text-emerald-600 uppercase block">
                Issued To
              </span>
              <span className="text-sm font-bold text-zinc-800 dark:text-zinc-100 block mt-0.5">
                {studentInfo.name}
              </span>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium block">
                {studentInfo.email}
              </span>
            </div>
          )}

          {!ticketMode && (
            <div className="mt-4 w-full bg-indigo-50/50 dark:bg-indigo-950/15 border border-indigo-100 dark:border-indigo-900/30 rounded-2xl p-3.5 space-y-1.5 text-xs text-zinc-500">
              <div className="flex items-center gap-2 font-medium">
                <MapPin size={12} className="text-indigo-500 shrink-0" />
                <span className="truncate">{event.venue}</span>
              </div>
              <div className="flex items-center gap-2 font-medium">
                <Calendar size={12} className="text-indigo-500 shrink-0" />
                <span>{event.date}</span>
              </div>
            </div>
          )}

          {/* Helper instructions for target users */}
          <p className="text-[10px] text-zinc-400 dark:text-zinc-550 text-center mt-4 leading-normal max-w-xs">
            {ticketMode
              ? "Present this QR code to the coordinator at the entrance. Scanning confirms your check-in instantly."
              : "Scan this QR code with any mobile device to view event information and access the registration page."}
          </p>

          {/* Double action controls */}
          <div className="grid grid-cols-2 gap-3 w-full mt-5">
            <button
              onClick={handleCopyText}
              className="flex items-center justify-center gap-2 px-3 py-2 border-2 border-zinc-200 dark:border-zinc-850 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-xl text-xs font-bold text-zinc-700 dark:text-zinc-300 transition-all cursor-pointer shadow-sm"
            >
              {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
              <span>{copied ? "Copied!" : "Copy Payload"}</span>
            </button>
            <a
              href={qrImageUrl}
              download={`event-qr-${event.id}.png`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 px-3 py-2 bg-zinc-900 dark:bg-zinc-105 hover:bg-zinc-800 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm"
            >
              <Download size={14} />
              <span>Save Image</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
