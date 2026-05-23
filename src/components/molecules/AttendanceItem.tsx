import React from "react";
import { Check, Clock, UserCheck } from "lucide-react";
import { Registration } from "../../types";
import { Badge } from "../atoms/Badge";
import { Button } from "../atoms/Button";

interface AttendanceItemProps {
  registration: Registration;
  onCheckIn: (regId: string) => void;
  isLoading?: boolean;
}

export const AttendanceItem: React.FC<AttendanceItemProps> = ({
  registration,
  onCheckIn,
  isLoading = false,
}) => {
  // Extract initials for user profile placeholder
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  };

  const formattedDate = registration.rsvpedAt
    ? new Date(
        registration.rsvpedAt.seconds
          ? registration.rsvpedAt.seconds * 1000
          : registration.rsvpedAt
      ).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Recently";

  const checkInTime = registration.attendedAt
    ? new Date(
        registration.attendedAt.seconds
          ? registration.attendedAt.seconds * 1000
          : registration.attendedAt
      ).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <div
      id={`attendance_item_${registration.id}`}
      className="p-4 bg-zinc-50 dark:bg-zinc-900/30 border-2 border-zinc-200/60 dark:border-zinc-800/60 rounded-2xl flex items-center justify-between gap-4 hover:border-indigo-100 dark:hover:border-indigo-900/20 transition-all"
    >
      <div className="flex items-center gap-3 min-w-0">
        {/* Initials Avatar */}
        <div className="w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 flex items-center justify-center text-xs font-bold shrink-0 font-mono border border-indigo-150 dark:border-indigo-900/20">
          {getInitials(registration.studentName || "S")}
        </div>

        <div className="min-w-0">
          <h4 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100 truncate">
            {registration.studentName}
          </h4>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
            {registration.studentEmail}
          </p>
          <div className="flex items-center gap-1 mt-1 text-[10px] text-zinc-400 font-bold font-mono uppercase tracking-wider">
            <Clock size={10} />
            RSVP: {formattedDate}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {registration.attended ? (
          <div className="text-right flex flex-col items-end">
            <Badge variant="success" className="gap-1 animate-fadeIn">
              <Check size={10} className="inline" /> Attended
            </Badge>
            {checkInTime && (
              <span className="text-[10px] text-zinc-400 font-mono mt-0.5 font-bold uppercase tracking-wider">
                at {checkInTime}
              </span>
            )}
          </div>
        ) : (
          <Button
            variant="outline"
            size="sm"
            isLoading={isLoading}
            onClick={() => onCheckIn(registration.id)}
            className="text-xs border-2 border-indigo-100 hover:bg-indigo-50/50 dark:border-indigo-900/40 dark:hover:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400"
            id={`btn_check_${registration.id}`}
          >
            <UserCheck size={12} className="mr-1 inline" /> Check In
          </Button>
        )}
      </div>
    </div>
  );
};
