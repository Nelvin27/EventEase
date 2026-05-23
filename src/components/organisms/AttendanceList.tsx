import React, { useState } from "react";
import { Search, UserCheck, Users, X, HelpCircle, AlertCircle, Camera, QrCode } from "lucide-react";
import { Event, Registration } from "../../types";
import { AttendanceItem } from "../molecules/AttendanceItem";
import { Badge } from "../atoms/Badge";
import { Button } from "../atoms/Button";

interface AttendanceListProps {
  event: Event;
  registrations: Registration[];
  onCheckIn: (regId: string) => void;
  onClose: () => void;
  onEventComplete?: (eventId: string) => Promise<void>;
  isCompletingEvent?: boolean;
  checkingInId: string | null;
}

export const AttendanceList: React.FC<AttendanceListProps> = ({
  event,
  registrations,
  onCheckIn,
  onClose,
  onEventComplete,
  isCompletingEvent = false,
  checkingInId,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "checked" | "pending">("all");
  
  // QR Scanner Integration State handles
  const [showScanner, setShowScanner] = useState(false);
  const [scannedCode, setScannedCode] = useState("");
  const [scanError, setScanError] = useState("");
  const [scanSuccess, setScanSuccess] = useState("");

  const totalRegistered = registrations.length;
  const totalCheckedIn = registrations.filter((r) => r.attended).length;
  const attendanceRate = totalRegistered
    ? Math.round((totalCheckedIn / totalRegistered) * 100)
    : 0;

  // Handles manual paste or submitted codes in scan panel
  const handleScanSubmit = () => {
    const code = scannedCode.trim();
    if (!code) {
      setScanError("Please provide a valid ticket code first");
      setScanSuccess("");
      return;
    }

    const reg = registrations.find((r) => r.id === code);
    if (!reg) {
      setScanError("Invalid ticket code: No matching RSVP on record");
      setScanSuccess("");
      return;
    }

    if (reg.attended) {
      setScanError(`${reg.studentName} has already checked in`);
      setScanSuccess("");
      return;
    }

    onCheckIn(reg.id);
    setScanSuccess(`Checked In: ${reg.studentName} (Success!)`);
    setScanError("");
    setScannedCode("");
  };

  const simulateScanCode = (code: string, name: string) => {
    onCheckIn(code);
    setScanSuccess(`Checked In: ${name} (Success!)`);
    setScanError("");
    setScannedCode("");
  };

  // Filter logic
  const filteredRegistrations = registrations.filter((reg) => {
    const matchesSearch =
      reg.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      reg.studentEmail.toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;

    if (activeTab === "checked") return reg.attended;
    if (activeTab === "pending") return !reg.attended;
    return true;
  });

  return (
    <div
      id={`attendance_manager_${event.id}`}
      className="bg-white dark:bg-zinc-900 border-2 border-zinc-200 dark:border-zinc-805 rounded-3xl overflow-hidden shadow-md flex flex-col h-full animate-fadeIn"
    >
      {/* Header Panel */}
      <div className="p-6 border-b-2 border-zinc-100 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-900/50">
        <div>
          <span className="text-[10px] font-mono tracking-widest font-bold text-indigo-600 uppercase">
            {event.organization}
          </span>
          <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 mt-1 truncate max-w-sm md:max-w-md">
            {event.title}
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Roster checklist & guest check-in dashboard
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setShowScanner(!showScanner);
              setScanError("");
              setScanSuccess("");
            }}
            className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-xs font-bold border-2 transition-all cursor-pointer select-none ${
              showScanner
                ? "bg-emerald-50 border-emerald-200 text-emerald-600 dark:bg-emerald-950/20 dark:border-emerald-900/40 dark:text-emerald-400"
                : "bg-white border-zinc-200 text-zinc-650 hover:border-indigo-500 dark:bg-zinc-950 dark:border-zinc-800 dark:text-zinc-300 hover:text-indigo-600 dark:hover:text-[#6dbef7]"
            }`}
          >
            <QrCode size={13} className={showScanner ? "animate-pulse" : ""} />
            <span>{showScanner ? "Close Scanner" : "Scan ticket"}</span>
          </button>
          
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-850 transition-colors cursor-pointer"
            title="Close Panel"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Stats Summary Bento panel */}
      <div className="p-6 grid grid-cols-3 gap-4 border-b-2 border-zinc-100 dark:border-zinc-800">
        <div className="bg-zinc-50 dark:bg-zinc-950/40 p-3 rounded-2xl text-center border-2 border-zinc-200/50 dark:border-zinc-800/60">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
            RSVPs
          </span>
          <span className="text-xl font-black text-zinc-800 dark:text-zinc-100 font-mono mt-1 block">
            {totalRegistered}
          </span>
        </div>
        <div className="bg-zinc-50 dark:bg-zinc-950/40 p-3 rounded-2xl text-center border-2 border-zinc-200/50 dark:border-zinc-800/60">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
            Checked-In
          </span>
          <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono mt-1 block">
            {totalCheckedIn}
          </span>
        </div>
        <div className="bg-zinc-50 dark:bg-zinc-950/40 p-3 rounded-2xl text-center border-2 border-zinc-200/50 dark:border-zinc-800/60">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
            Show Rate
          </span>
          <span className="text-xl font-black text-indigo-600 dark:text-indigo-400 font-mono mt-1 block">
            {attendanceRate}%
          </span>
        </div>
      </div>

      {/* Slide-Down Interactive QR Scanning Panel */}
      {showScanner && (
        <div className="bg-zinc-950 text-white p-6 border-b-2 border-zinc-900 space-y-4 font-sans animate-slideDown relative overflow-hidden shrink-0">
          {/* Grid pattern background */}
          <div className="absolute inset-0 bg-[radial-gradient(#ffffff04_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none"></div>

          <div className="relative z-10 flex flex-col md:flex-row gap-5 items-stretch">
            
            {/* Aspect Viewfinder Graphic */}
            <div className="w-full md:w-5/12 aspect-video bg-zinc-900 border-2 border-dashed border-zinc-800 rounded-2xl relative overflow-hidden flex flex-col items-center justify-center shrink-0">
              {/* Green Laser line */}
              <div className="absolute left-0 right-0 h-0.5 bg-emerald-500 shadow-[0_0_10px_#10b981] animate-pulse top-1/2"></div>

              {/* Angle Brackets */}
              <div className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-emerald-500"></div>
              <div className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-emerald-500"></div>
              <div className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-emerald-500"></div>
              <div className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-emerald-500"></div>

              <div className="text-center p-3 space-y-1">
                <Camera size={20} className="mx-auto text-zinc-600 animate-pulse" />
                <span className="text-[9px] uppercase font-mono font-bold tracking-widest text-zinc-550 block">
                  Interactive Scanner Active
                </span>
              </div>
            </div>

            {/* Simulated verification controls */}
            <div className="flex-1 flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono font-bold text-zinc-450 uppercase tracking-wider block">
                  Verify Digital Ticket
                </span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter registration ID (eventId_userId)..."
                    value={scannedCode}
                    onChange={(e) => {
                      setScannedCode(e.target.value);
                      setScanError("");
                      setScanSuccess("");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleScanSubmit();
                    }}
                    className="flex-1 bg-zinc-900 text-white border border-zinc-800 rounded-xl px-3 py-1.5 text-xs font-mono outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                  />
                  <Button
                    variant="primary"
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold h-8 cursor-pointer text-xs shrink-0"
                    onClick={handleScanSubmit}
                    isLoading={checkingInId === scannedCode && checkingInId !== null}
                  >
                    Check In
                  </Button>
                </div>
                
                {/* Visual Scanning feedbacks */}
                {scanError && (
                  <div className="text-rose-400 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 font-mono">
                    <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-ping"></span>
                    {scanError}
                  </div>
                )}
                {scanSuccess && (
                  <div className="text-emerald-400 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 font-mono transition-all">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
                    {scanSuccess}
                  </div>
                )}
              </div>

              {/* Quick simulation helper bar */}
              <div className="bg-zinc-900/60 p-2.5 rounded-xl border border-zinc-800/80">
                <span className="text-[8px] font-mono font-bold text-zinc-550 uppercase tracking-widest block mb-1.5">
                  Simulation Dock: Quick Scan Pending Guests
                </span>
                <div className="max-h-[60px] overflow-y-auto space-y-1 pr-1">
                  {registrations.filter((r) => !r.attended).length > 0 ? (
                    registrations
                      .filter((r) => !r.attended)
                      .slice(0, 4) // Limit visual clutter
                      .map((reg) => (
                        <div
                          key={reg.id}
                          className="flex items-center justify-between bg-zinc-950/50 px-2 py-1 rounded-lg border border-zinc-800/40 hover:border-zinc-750 transition-all text-[11px]"
                        >
                          <span className="font-semibold text-zinc-300 truncate max-w-[124px]">
                            {reg.studentName}
                          </span>
                          <button
                            onClick={() => simulateScanCode(reg.id, reg.studentName)}
                            className="px-1.5 py-0.5 bg-emerald-950/60 text-emerald-400 font-bold border border-emerald-900/35 rounded text-[8px] uppercase tracking-wider cursor-pointer hover:bg-emerald-900/35"
                          >
                            Simulate Scan
                          </button>
                        </div>
                      ))
                  ) : (
                    <span className="text-[10px] text-zinc-550 italic block text-center">
                      No pending attendees for this event.
                    </span>
                  )}
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      <div className="p-6 flex-1 flex flex-col min-h-0">
        {/* Search controls */}
        <div className="relative mb-4">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            placeholder="Search attendees by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 text-xs bg-zinc-50 dark:bg-zinc-950/30 border-2 border-zinc-200 dark:border-zinc-800 rounded-xl outline-none focus:border-indigo-505 font-sans text-zinc-800 dark:text-zinc-100"
          />
        </div>

        {/* Filter sub-navigation tabs */}
        <div className="flex border-b border-zinc-100 dark:border-zinc-800 mb-4 text-xs font-bold">
          <button
            onClick={() => setActiveTab("all")}
            className={`flex-1 pb-2 border-b-2 text-center transition-colors ${
              activeTab === "all"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-zinc-400 hover:text-zinc-600"
            }`}
          >
            All Guests ({totalRegistered})
          </button>
          <button
            onClick={() => setActiveTab("checked")}
            className={`flex-1 pb-2 border-b-2 text-center transition-colors ${
              activeTab === "checked"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-zinc-400 hover:text-zinc-600"
            }`}
          >
            Checked ({totalCheckedIn})
          </button>
          <button
            onClick={() => setActiveTab("pending")}
            className={`flex-1 pb-2 border-b-2 text-center transition-colors ${
              activeTab === "pending"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-zinc-400 hover:text-zinc-600"
            }`}
          >
            Pending ({totalRegistered - totalCheckedIn})
          </button>
        </div>

        {/* Scrollable list roster */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1 max-h-[300px]">
          {filteredRegistrations.length > 0 ? (
            filteredRegistrations.map((reg) => (
              <AttendanceItem
                key={reg.id}
                registration={reg}
                onCheckIn={onCheckIn}
                isLoading={checkingInId === reg.id}
              />
            ))
          ) : (
            <div className="text-center py-12 text-zinc-400 space-y-2">
              <Users size={28} className="mx-auto text-zinc-300 dark:text-zinc-750" />
              <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">No matching guests</p>
              <p className="text-xs">Try clearing search phrases or checking filters.</p>
            </div>
          )}
        </div>

        {/* Close Event Action Banner */}
        {event.status === "active" && onEventComplete && (
          <div className="mt-6 pt-4 border-t-2 border-zinc-100 dark:border-zinc-800">
            <div className="bg-indigo-50/50 dark:bg-indigo-950/10 p-4 rounded-2xl border-2 border-indigo-100/50 dark:border-indigo-950/40 flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Conclude Event?</span>
                <p className="text-[10px] text-zinc-450 leading-normal">
                  Mark as complete to close registrations/check-ins.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                isLoading={isCompletingEvent}
                className="bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 border-2 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 font-sans"
                onClick={() => onEventComplete(event.id)}
                id={`btn_complete_${event.id}`}
              >
                Conclude
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
