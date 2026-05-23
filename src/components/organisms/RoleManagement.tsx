import React, { useState } from "react";
import { Users, Search, Award, Shield, User, CornerDownRight, Check, AlertCircle } from "lucide-react";
import { UserProfile, UserRole } from "../../types";

interface RoleManagementProps {
  users: UserProfile[];
  currentUserId: string;
  onUpdateRole: (uid: string, newRole: UserRole) => Promise<void>;
}

export const RoleManagement: React.FC<RoleManagementProps> = ({
  users,
  currentUserId,
  onUpdateRole,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [tempRole, setTempRole] = useState<UserRole>("student");
  
  // Status loading indicators
  const [loadingUid, setLoadingUid] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const handleRoleChangeSubmit = async (uid: string) => {
    setLoadingUid(uid);
    setFeedbackMsg("");
    setErrorMsg("");

    try {
      await onUpdateRole(uid, tempRole);
      setFeedbackMsg(`Successfully promoted role of user to "${tempRole}"!`);
      setEditingUid(null);
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Failed to change user role. Confirm Firestore deployment permissions.");
    } finally {
      setLoadingUid(null);
    }
  };

  const getRoleBadgeColor = (role: UserRole) => {
    switch (role) {
      case "master":
        return "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/30";
      case "officer":
        return "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/20 dark:text-indigo-400 dark:border-indigo-900/30";
      default:
        return "bg-zinc-100 text-zinc-700 border-zinc-250 dark:bg-zinc-800/40 dark:text-zinc-300 dark:border-zinc-700";
    }
  };

  const getRoleIcon = (role: UserRole) => {
    switch (role) {
      case "master":
        return <Shield size={13} className="text-rose-500" />;
      case "officer":
        return <Award size={13} className="text-indigo-505" />;
      default:
        return <User size={13} className="text-zinc-405" />;
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-900 border-2 border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm space-y-5">
      <div className="border-b-2 border-zinc-100 dark:border-zinc-800/60 pb-3 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 tracking-tight flex items-center gap-1.5">
            <Users size={18} className="text-rose-500" />
            Global Role Management
          </h3>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            Authorize permissions and toggle user access roles
          </p>
        </div>
        <span className="px-2 py-0.5 bg-rose-50 dark:bg-rose-950/30 text-rose-600 text-[9px] font-bold rounded border border-rose-200 dark:border-rose-900 uppercase font-mono">
          Master Panel Only
        </span>
      </div>

      {feedbackMsg && (
        <div className="bg-emerald-50 dark:bg-emerald-950/25 p-3 rounded-xl border border-emerald-100 dark:border-emerald-900/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
          <Check size={14} className="shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 dark:bg-rose-950/25 p-3 rounded-xl border border-rose-100 dark:border-rose-900/20 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
          <AlertCircle size={14} className="shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Roster database Search row */}
      <div className="relative">
        <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
        <input
          type="text"
          placeholder="Search by name or email account..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-9 pr-4 py-2 text-xs bg-zinc-50 dark:bg-zinc-950 border-2 border-zinc-200 dark:border-zinc-800 rounded-xl outline-none focus:border-rose-400 transition-all font-sans"
        />
      </div>

      <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
        {filteredUsers.length > 0 ? (
          filteredUsers.map((u) => {
            const isEditing = editingUid === u.uid;
            const isSelf = u.uid === currentUserId;

            return (
              <div
                key={u.uid}
                className={`p-3.5 rounded-2xl border-2 transition-all space-y-2.5 ${
                  isEditing
                    ? "border-rose-450 bg-rose-50/15 dark:bg-rose-950/10"
                    : "border-zinc-100 dark:border-zinc-805 bg-zinc-50/50 dark:bg-zinc-950/20 hover:border-zinc-200 dark:hover:border-zinc-800"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5 truncate text-left">
                    <span className="text-xs font-bold text-zinc-905 dark:text-zinc-100 truncate flex items-center gap-1.5 leading-none">
                      {u.name}
                      {isSelf && (
                        <span className="text-[8.5px] bg-rose-500 text-white font-bold py-0.5 px-1 rounded uppercase tracking-wider scale-90 block">
                          You
                        </span>
                      )}
                    </span>
                    <span className="text-[10px] text-zinc-400 font-medium truncate block">
                      {u.email}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <span
                      className={`px-2 py-0.5 text-[9px] font-bold border rounded flex items-center gap-1 select-none capitalize ${getRoleBadgeColor(
                        u.role
                      )}`}
                    >
                      {getRoleIcon(u.role)}
                      {u.role}
                    </span>
                  </div>
                </div>

                {isEditing ? (
                  <div className="p-3 border-t border-rose-100 dark:border-rose-950/20 flex flex-col md:flex-row md:items-center gap-3 animate-fadeIn">
                    <div className="flex items-center gap-1.5 flex-1 select-none">
                      <CornerDownRight size={14} className="text-rose-505" />
                      <span className="text-[10.5px] font-bold text-zinc-500">Pick Target Role:</span>
                      <select
                        value={tempRole}
                        onChange={(e) => setTempRole(e.target.value as UserRole)}
                        className="py-1 px-2.5 bg-white dark:bg-zinc-900 border-2 border-rose-200 dark:border-rose-900/40 rounded-lg text-xs font-bold scale-95 outline-none cursor-pointer"
                      >
                        <option value="student">student</option>
                        <option value="officer">officer</option>
                        <option value="master">master</option>
                      </select>
                    </div>

                    <div className="flex gap-2 shrink-0 justify-end scale-95 origin-right">
                      <button
                        onClick={() => setEditingUid(null)}
                        className="px-2.5 py-1 text-xs font-bold text-zinc-500 hover:text-zinc-700 bg-transparent rounded-lg cursor-pointer transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleRoleChangeSubmit(u.uid)}
                        disabled={loadingUid === u.uid}
                        className="px-3.5 py-1 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-lg cursor-pointer shadow-sm transition-all flex items-center gap-1"
                      >
                        {loadingUid === u.uid ? "Updating..." : "Save Role"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-end pt-1.5 border-t border-zinc-100 dark:border-zinc-800/40">
                    <button
                      onClick={() => {
                        setEditingUid(u.uid);
                        setTempRole(u.role);
                        setErrorMsg("");
                        setFeedbackMsg("");
                      }}
                      className="text-[10px] text-rose-500 hover:text-rose-600 dark:text-[#f87171] font-black cursor-pointer font-sans uppercase tracking-wide leading-tight hover:underline"
                    >
                      Change Account Role
                    </button>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="text-center py-6 text-zinc-400 text-xs italic">
            No organization user accounts found matching query.
          </div>
        )}
      </div>
    </div>
  );
};
