import React, { useState } from "react";
import { QrCode, Camera, Check, AlertTriangle, HelpCircle } from "lucide-react";
import { Event } from "../../types";
import { Button } from "../atoms/Button";

interface StudentQRScannerProps {
  events: Event[];
  onScanRegister: (eventId: string) => Promise<Event>;
}

export const StudentQRScanner: React.FC<StudentQRScannerProps> = ({
  events,
  onScanRegister,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [scannedCode, setScannedCode] = useState("");
  const [selectedSimEvent, setSelectedSimEvent] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isScanning, setIsScanning] = useState(false);

  // Filter active events that have space
  const activeEvents = events.filter((e) => e.status === "active");

  const handleScanSubmit = async (code: string) => {
    if (!code.trim()) {
      setErrorMsg("Please select or scan an event QR first.");
      setSuccessMsg("");
      return;
    }

    setIsScanning(true);
    setErrorMsg("");
    setSuccessMsg("");

    // Artificially wait 800ms for that high-tech feedback feel
    setTimeout(async () => {
      try {
        let cleanId = code.trim();
        // Extract ID if a URL is provided
        if (cleanId.includes("/events/")) {
          const parts = cleanId.split("/events/");
          if (parts.length > 1) {
            cleanId = parts[1].split("?")[0];
          }
        }

        const registeredEvent = await onScanRegister(cleanId);
        setSuccessMsg(`Spot successfully reserved for "${registeredEvent.title}"!`);
        setErrorMsg("");
        setScannedCode("");
        setSelectedSimEvent("");
      } catch (err: any) {
        console.error(err);
        const errMsg = err.message || "";
        if (errMsg.includes("ALREADY_RSVP")) {
          setErrorMsg("You are already registered for this event.");
        } else {
          setErrorMsg("Unable to reserve: Invalid QR payload or event is full.");
        }
        setSuccessMsg("");
      } finally {
        setIsScanning(false);
      }
    }, 850);
  };

  return (
    <div className="bg-white dark:bg-zinc-900 border-2 border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm space-y-4">
      <div className="flex items-center gap-2.5">
        <span className="p-2 bg-indigo-50 dark:bg-indigo-950/25 rounded-2xl border border-indigo-100 dark:border-indigo-900/20 text-indigo-600 dark:text-indigo-400">
          <QrCode size={18} />
        </span>
        <div>
          <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-100 leading-tight">
            Reserve Spot via QR
          </h4>
          <p className="text-[10.5px] text-zinc-400 leading-tight">
            Scan an event poster QR code with your device
          </p>
        </div>
      </div>

      <button
        onClick={() => {
          setIsOpen(!isOpen);
          setErrorMsg("");
          setSuccessMsg("");
        }}
        className="w-full flex items-center justify-center gap-2 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-2xl text-xs transition-all cursor-pointer shadow-sm shadow-indigo-600/10"
      >
        <Camera size={14} />
        <span>{isOpen ? "Close Scanner Viewfinder" : "Launch QR Scanner"}</span>
      </button>

      {isOpen && (
        <div className="space-y-4 pt-2 border-t border-zinc-100 dark:border-zinc-800/60 animate-fadeIn">
          {/* Virtual view finder camera overlay */}
          <div className="w-full aspect-video bg-zinc-950 dark:bg-black border-2 border-zinc-800 rounded-2xl relative overflow-hidden flex flex-col items-center justify-center">
            {/* Ambient scanner grid */}
            <div className="absolute inset-0 bg-[radial-gradient(#ffffff03_1px,transparent_1px)] [background-size:14px_14px]"></div>
            
            {/* Pulsing red lasers */}
            <div className="absolute top-[20%] left-0 right-0 h-0.5 bg-rose-500 shadow-[0_0_12px_#ef4444] opacity-50 animate-pulse"></div>
            <div className="absolute bottom-[20%] left-0 right-0 h-0.5 bg-indigo-500 shadow-[0_0_12px_#6366f1] opacity-50 animate-pulse"></div>

            {/* Corner brackets simulating professional scanner lens */}
            <div className="absolute top-4 left-4 w-5 h-5 border-t-3 border-l-3 border-indigo-500 rounded-tl-md"></div>
            <div className="absolute top-4 right-4 w-5 h-5 border-t-3 border-r-3 border-indigo-500 rounded-tr-md"></div>
            <div className="absolute bottom-4 left-4 w-5 h-5 border-b-3 border-l-3 border-indigo-500 rounded-bl-md"></div>
            <div className="absolute bottom-4 right-4 w-5 h-5 border-b-3 border-r-3 border-indigo-500 rounded-br-md"></div>

            <div className="text-center z-10 p-4 space-y-1">
              <Camera size={24} className="mx-auto text-zinc-650 animate-bounce" />
              <span className="text-[9px] uppercase font-mono font-black tracking-widest text-zinc-500 block">
                Scanning Active...
              </span>
              <p className="text-[8.5px] text-zinc-400 max-w-[200px] leading-tight mx-auto">
                Place event flyer QR within view range to verify spot reservation instantly.
              </p>
            </div>
          </div>

          {/* Interactive Simulation Panel */}
          <div className="space-y-3 bg-zinc-50 dark:bg-zinc-950/40 p-4 rounded-2xl border-2 border-zinc-200/50 dark:border-zinc-800/50">
            <span className="text-[9px] font-mono font-bold text-zinc-500 uppercase tracking-widest block mb-1">
              Simulation Console
            </span>

            {/* Dropdown with active events to simulate scanning with click */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 font-sans block">
                Option A: Simulate Scanning Active Event
              </label>
              <div className="flex gap-2">
                <select
                  value={selectedSimEvent}
                  onChange={(e) => {
                    setSelectedSimEvent(e.target.value);
                    setScannedCode("");
                    setErrorMsg("");
                    setSuccessMsg("");
                  }}
                  className="flex-1 px-3 py-1.5 text-xs bg-white dark:bg-zinc-900 border-2 border-zinc-200 dark:border-zinc-800 rounded-xl outline-none text-zinc-700 dark:text-zinc-300 font-bold"
                >
                  <option value="">-- Choose Event Poster --</option>
                  {activeEvents.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title} (by {ev.organization})
                    </option>
                  ))}
                </select>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!selectedSimEvent || isScanning}
                  onClick={() => handleScanSubmit(selectedSimEvent)}
                  className="rounded-xl h-8 text-xs font-bold shrink-0 cursor-pointer"
                >
                  Confirm Scan
                </Button>
              </div>
            </div>

            <div className="relative flex py-1.5 items-center">
              <div className="flex-grow border-t border-zinc-200 dark:border-zinc-800"></div>
              <span className="flex-shrink mx-3 text-[8.5px] text-zinc-400 font-bold uppercase font-mono tracking-wider">
                Or
              </span>
              <div className="flex-grow border-t border-zinc-200 dark:border-zinc-800"></div>
            </div>

            {/* Paste / Manual Text scan code simulation */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 font-sans block">
                Option B: Paste QR Payload Link
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Paste eventease.com/events/..."
                  value={scannedCode}
                  onChange={(e) => {
                    setScannedCode(e.target.value);
                    setSelectedSimEvent("");
                    setErrorMsg("");
                    setSuccessMsg("");
                  }}
                  className="flex-1 bg-white dark:bg-zinc-900 border-2 border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-1.5 text-xs font-mono outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!scannedCode.trim() || isScanning}
                  onClick={() => handleScanSubmit(scannedCode)}
                  className="rounded-xl h-8 text-xs font-bold shrink-0 cursor-pointer"
                >
                  Type Scan
                </Button>
              </div>
            </div>

            {/* Results feedback indicators */}
            {isScanning && (
              <div className="text-indigo-600 dark:text-indigo-400 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 font-mono animate-pulse">
                <span className="w-1.5 h-1.5 bg-indigo-505 rounded-full animate-ping"></span>
                Validating QR Frame...
              </div>
            )}
            {errorMsg && (
              <div className="text-rose-500 text-[10.5px] font-semibold flex items-center gap-1 leading-snug">
                <AlertTriangle size={13} className="shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
            {successMsg && (
              <div className="text-emerald-500 text-[10.5px] font-bold flex items-center gap-1.5 leading-snug">
                <Check size={14} className="shrink-0 text-emerald-500" />
                <span>{successMsg}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
