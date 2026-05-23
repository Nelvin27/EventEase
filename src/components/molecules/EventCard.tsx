import React, { useState } from "react";
import { Calendar, Clock, MapPin, Users, Award, CheckCircle2, QrCode } from "lucide-react";
import { Event, UserRole } from "../../types";
import { Badge } from "../atoms/Badge";
import { Button } from "../atoms/Button";
import { QRModal } from "./QRModal";

interface EventCardProps {
  event: Event;
  userRole: UserRole;
  isRsvped: boolean;
  registrationCount: number;
  onRsvpChange?: (eventId: string, isRsvp: boolean) => void;
  onManageClick?: (event: Event) => void;
  isLoading?: boolean;
  studentInfo?: {
    name: string;
    email: string;
    registrationId: string;
  };
}

// Helper to format time to 12-hour format with AM/PM
const formatTime12Hour = (timeStr: string): string => {
  if (!timeStr) return "";
  const lower = timeStr.toLowerCase();
  if (lower.includes("am") || lower.includes("pm")) {
    return timeStr;
  }
  const parts = timeStr.split(":");
  if (parts.length >= 2) {
    let hours = parseInt(parts[0], 10);
    const minutes = parts[1];
    if (isNaN(hours)) return timeStr;
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    hours = hours ? hours : 12; // '0' should be '12'
    return `${hours}:${minutes} ${ampm}`;
  }
  return timeStr;
};

export const EventCard: React.FC<EventCardProps> = ({
  event,
  userRole,
  isRsvped,
  registrationCount,
  onRsvpChange,
  onManageClick,
  isLoading = false,
  studentInfo,
}) => {
  const [isQrOpen, setIsQrOpen] = useState(false);
  const isFull = registrationCount >= event.capacity;
  const isCompleted = event.status === "completed";

  // Progress percentage
  const fillPercentage = Math.min(100, Math.round((registrationCount / event.capacity) * 100));

  return (
    <div
      id={`event_card_${event.id}`}
      className="bg-white dark:bg-zinc-900 border-2 border-zinc-200 dark:border-zinc-805 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 flex flex-col h-full relative"
    >
      {/* Visual Header Grid Accent */}
      <div className="h-1.5 bg-indigo-600"></div>

      <div className="p-6 flex-1 flex flex-col">
        {/* Core Metadata */}
        <div className="flex items-center justify-between gap-2 mb-3 pr-1">
          <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 font-mono">
            {event.organization}
          </span>
          <div className="flex gap-1.5">
            {isCompleted ? (
              <Badge variant="neutral">Completed</Badge>
            ) : isFull ? (
              <Badge variant="warning">Full</Badge>
            ) : (
              <Badge variant="success">Active</Badge>
            )}
            {userRole === "student" && isRsvped && (
              <Badge variant="primary" className="gap-1">
                <CheckCircle2 size={10} className="inline-block" /> RSVP'ed
              </Badge>
            )}
          </div>
        </div>

        {/* Title & Desc */}
        <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 tracking-tight leading-tight mb-2 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
          {event.title}
        </h3>
        
        <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2 mb-5 flex-1 leading-relaxed">
          {event.description}
        </p>

        {/* Venue, Date and Time Info Grid styled like a sub bento slot */}
        <div className="p-3 bg-zinc-50 dark:bg-zinc-950/50 rounded-2xl border border-zinc-100 dark:border-zinc-800/40 space-y-2 mb-5 text-zinc-600 dark:text-zinc-400 text-xs">
          <div className="flex items-center gap-2">
            <Calendar size={13} className="text-zinc-400 shrink-0" />
            <span className="font-sans font-semibold">{event.date}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock size={13} className="text-zinc-400 shrink-0" />
            <span className="font-sans font-semibold">{formatTime12Hour(event.time)}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin size={13} className="text-zinc-400 shrink-0" />
            <span className="font-sans font-semibold truncate" title={event.venue}>
              {event.venue}
            </span>
          </div>
        </div>

        {/* Spot Indicator Progress */}
        <div className="space-y-1.5 mb-5 bg-zinc-50/50 dark:bg-zinc-900/30 p-3 rounded-2xl border border-zinc-100/50 dark:border-zinc-800/30">
          <div className="flex items-center justify-between text-[10px] font-mono font-bold text-zinc-500 uppercase tracking-wider">
            <span className="flex items-center gap-1">
              <Users size={12} className="text-zinc-400" />
              {registrationCount} / {event.capacity} Spots
            </span>
            <span>{fillPercentage}%</span>
          </div>
          <div className="w-full h-2 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isCompleted
                  ? "bg-zinc-400"
                  : isFull
                  ? "bg-amber-500"
                  : "bg-indigo-600"
              }`}
              style={{ width: `${fillPercentage}%` }}
            ></div>
          </div>
        </div>

        {/* Dynamic Action Buttons based on Role */}
        <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/60 flex items-center gap-2">
          {userRole === "officer" ? (
            <>
              <Button
                variant="outline"
                className="flex-1 text-center flex items-center gap-2 justify-center py-2"
                onClick={() => onManageClick && onManageClick(event)}
                id={`btn_manage_${event.id}`}
              >
                <Award size={14} />
                Manage RSVP & Check-In
              </Button>
              <button
                onClick={() => setIsQrOpen(true)}
                className="p-2.5 border-2 border-zinc-200 dark:border-zinc-800 hover:border-indigo-500 rounded-xl text-zinc-500 hover:text-indigo-600 dark:hover:text-[#6dbef7] transition-colors flex items-center justify-center cursor-pointer shadow-sm shrink-0"
                title="Show Event QR Code Master"
              >
                <QrCode size={15} />
              </button>
            </>
          ) : (
            <div className="w-full">
              {isCompleted ? (
                <Button variant="ghost" className="w-full" disabled id={`btn_comp_${event.id}`}>
                  Event Concluded
                </Button>
              ) : isRsvped ? (
                <Button
                  variant="danger"
                  className="w-full"
                  isLoading={isLoading}
                  onClick={() => onRsvpChange && onRsvpChange(event.id, false)}
                  id={`btn_cancel_${event.id}`}
                >
                  Cancel RSVP
                </Button>
              ) : (
                <Button
                  variant="primary"
                  className="w-full"
                  disabled={isFull}
                  isLoading={isLoading}
                  onClick={() => onRsvpChange && onRsvpChange(event.id, true)}
                  id={`btn_rsvp_${event.id}`}
                >
                  {isFull ? "Event is Full" : "Reserve Spot"}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Elegant rendering of QR Dialog modal */}
      <QRModal
        isOpen={isQrOpen}
        onClose={() => setIsQrOpen(false)}
        event={event}
        ticketMode={userRole === "student" && isRsvped}
        studentInfo={
          userRole === "student" && isRsvped && studentInfo
            ? studentInfo
            : undefined
        }
      />
    </div>
  );
};
