import React, { useState, useEffect } from "react";
import {
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  setDoc,
  query,
  where,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Award,
  LogOut,
  User,
  Zap,
  CheckCircle,
  TrendingUp,
  Sliders,
  Sparkles,
  Search,
  BookOpen,
  Filter,
  CheckCircle2,
  Lock,
  Sun,
  Moon,
  ShieldCheck,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { auth, db, googleProvider, handleFirestoreError, OperationType } from "./lib/firebase";
import { UserRole, UserProfile, Event, Registration } from "./types";
import { Button } from "./components/atoms/Button";
import { Badge } from "./components/atoms/Badge";
import { Input } from "./components/atoms/Input";
import { Logo } from "./components/atoms/Logo";
import { EventCard } from "./components/molecules/EventCard";
import { AttendanceList } from "./components/organisms/AttendanceList";
import { EventCreationForm } from "./components/organisms/EventCreationForm";
import { StudentQRScanner } from "./components/organisms/StudentQRScanner";
import { RoleManagement } from "./components/organisms/RoleManagement";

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

export default function App() {
  // Theme state
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);

  // Authentication states
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [isOnboarding, setIsOnboarding] = useState<boolean>(false);
  const [onboardRole, setOnboardRole] = useState<UserRole>("student");
  const [onboardName, setOnboardName] = useState<string>("");

  // Email login fields
  const [emailInput, setEmailInput] = useState("");
  const [passInput, setPassInput] = useState("");
  const [authError, setAuthError] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);

  // Application database states
  const [events, setEvents] = useState<Event[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [activeManagerEvent, setActiveManagerEvent] = useState<Event | null>(null);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [dbLoading, setDbLoading] = useState<boolean>(true);

  // Search/Filter states
  const [eventSearch, setEventSearch] = useState<string>("");
  const [selectedOrgFilter, setSelectedOrgFilter] = useState<string>("All");

  // Loading indicator maps
  const [rsvpLoadingEventId, setRsvpLoadingEventId] = useState<string | null>(null);
  const [eventCreateLoading, setEventCreateLoading] = useState<boolean>(false);
  const [checkingInId, setCheckingInId] = useState<string | null>(null);
  const [completingEventId, setCompletingEventId] = useState<string | null>(null);

  // 1. Initial Theme and Auth State Listeners
  useEffect(() => {
    // Media Query Theme checking
    const baseDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    setIsDarkMode(baseDark);
    if (baseDark) document.documentElement.classList.add("dark");

    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      setAuthLoading(true);
      setAuthError("");
      if (currentUser) {
        setUser(currentUser);
        // Fetch User Profile Role configuration
        try {
          const profileRef = doc(db, "users", currentUser.uid);
          const profileSnap = await getDoc(profileRef);

          if (profileSnap.exists()) {
            setProfile(profileSnap.data() as UserProfile);
            setIsOnboarding(false);
          } else {
            const email = currentUser.email || `${currentUser.uid}@demo.eventease.com`;
            const lowerEmail = email.toLowerCase();
            
            let targetRole: UserRole = "student";
            let displayName = currentUser.displayName || currentUser.email?.split("@")[0] || "Student";
            
            if (lowerEmail === "master@eventease.com" || lowerEmail === "master") {
              targetRole = "master";
              displayName = "Default Master";
            } else if (lowerEmail === "officer@eventease.com") {
              targetRole = "officer";
              displayName = "Demo Officer";
            } else if (lowerEmail === "student@eventease.com") {
              targetRole = "student";
              displayName = "Demo Student";
            }

            const autoProfile: UserProfile = {
              uid: currentUser.uid,
              name: displayName,
              email: email,
              role: targetRole,
              createdAt: serverTimestamp(),
            };
            await setDoc(doc(db, "users", currentUser.uid), autoProfile);
            setProfile(autoProfile);
            setIsOnboarding(false);
          }
        } catch (err) {
          console.error("Profile fetching failed: ", err);
          // Set incomplete profile if offline or restricted
          setIsOnboarding(true);
        }
      } else {
        setUser(null);
        setProfile(null);
        setIsOnboarding(false);
      }
      setAuthLoading(false);
    });

    return () => unsubscribeAuth();
  }, []);

  // 2. Real-time Firestore Listeners
  useEffect(() => {
    if (!user || !profile || isOnboarding) {
      setEvents([]);
      setRegistrations([]);
      setDbLoading(false);
      return;
    }

    setDbLoading(true);
    let eventsLoaded = false;
    let regsLoaded = false;

    const checkLoaded = () => {
      if (eventsLoaded && regsLoaded) {
        setDbLoading(false);
      }
    };

    // A. Realtime stream for Events
    const eventsQuery = collection(db, "events");
    const unsubEvents = onSnapshot(
      eventsQuery,
      (snapshot) => {
        const eventsList: Event[] = [];
        snapshot.forEach((docSnap) => {
          eventsList.push({
            id: docSnap.id,
            ...docSnap.data(),
          } as Event);
        });
        // Sort events chronologically (newest date first)
        eventsList.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setEvents(eventsList);
        eventsLoaded = true;
        checkLoaded();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, "events");
        setDbLoading(false);
      }
    );

    // B. Realtime stream for Registrations (Query-Enforced based on role to satisfy security rules!)
    let rsvpQuery;
    if (profile?.role === "student") {
      // Students can only query their own registrations to satisfy security "allow list" rule
      rsvpQuery = query(collection(db, "registrations"), where("userId", "==", user.uid));
    } else {
      // Officers can query all registrations to view metrics across events
      rsvpQuery = collection(db, "registrations");
    }

    const unsubRegistrations = onSnapshot(
      rsvpQuery,
      (snapshot) => {
        const rsvpList: Registration[] = [];
        snapshot.forEach((docSnap) => {
          rsvpList.push({
            id: docSnap.id,
            ...docSnap.data(),
          } as Registration);
        });
        setRegistrations(rsvpList);
        regsLoaded = true;
        checkLoaded();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, "registrations");
        setDbLoading(false);
      }
    );

    return () => {
      unsubEvents();
      unsubRegistrations();
    };
  }, [user, profile, isOnboarding]);

  // C. Realtime stream for Users directory (Exclusively for master account view)
  useEffect(() => {
    if (!user || profile?.role !== "master" || isOnboarding) {
      setAllUsers([]);
      return;
    }

    const unsubUsers = onSnapshot(
      collection(db, "users"),
      (snapshot) => {
        const uList: UserProfile[] = [];
        snapshot.forEach((docSnap) => {
          uList.push({
            uid: docSnap.id,
            ...docSnap.data(),
          } as UserProfile);
        });
        setAllUsers(uList);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, "users");
      }
    );

    return () => {
      unsubUsers();
    };
  }, [user, profile, isOnboarding]);

  // Handle active event registrations syncing
  useEffect(() => {
    if (!activeManagerEvent) return;
    // Keep activeManagerEvent state updated in real-time when list has changes
    const updated = events.find((e) => e.id === activeManagerEvent.id);
    if (updated) {
      setActiveManagerEvent(updated);
    }
  }, [events]);

  // Toggle dark/light theme
  const toggleTheme = () => {
    setIsDarkMode((prev) => {
      const newVal = !prev;
      if (newVal) {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
      return newVal;
    });
  };

  // Google Sign In Wrapper
  const handleGoogleSignIn = async () => {
    setAuthError("");
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      console.warn("Google popup blocked/failed, routing to email sign-in helper.", err);
      setAuthError(
        "Google Sign-In is blocked in embedded iframe. Please use the sandbox credentials or sign up via email form."
      );
    }
  };

  // Email Credentials Authenticator
  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    if (!emailInput.trim() || !passInput) {
      setAuthError("Email and Password are required");
      return;
    }

    let resolvedEmail = emailInput.trim();
    let isMaster = false;
    
    if (resolvedEmail.toLowerCase() === "master") {
      resolvedEmail = "master@eventease.com";
      isMaster = true;
    } else if (resolvedEmail.toLowerCase() === "master@eventease.com") {
      isMaster = true;
    }

    setAuthLoading(true);
    try {
      if (isRegistering) {
        if (isMaster) {
          throw new Error("The master account is a reserved system credential.");
        }
        await createUserWithEmailAndPassword(auth, resolvedEmail, passInput);
      } else {
        try {
          const passToUse = isMaster ? "password" : passInput;
          await signInWithEmailAndPassword(auth, resolvedEmail, passToUse);
        } catch (signInErr: any) {
          // Fallback check for demo accounts to auto-create on login
          const isDemoEmail = resolvedEmail === "officer@eventease.com" || resolvedEmail === "student@eventease.com";
          if (isDemoEmail && (signInErr.code === "auth/user-not-found" || signInErr.code === "auth/invalid-credential")) {
            await createUserWithEmailAndPassword(auth, resolvedEmail, passInput);
          } else if (isMaster && (signInErr.code === "auth/user-not-found" || signInErr.code === "auth/invalid-credential")) {
            await createUserWithEmailAndPassword(auth, resolvedEmail, "password");
          } else {
            throw signInErr;
          }
        }
      }
    } catch (err: any) {
      console.error(err);
      setAuthError(err.message || "Failed to authenticate.");
    } finally {
      setAuthLoading(false);
    }
  };

  // Onboarding: Profile Customizer
  const handleOnboardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!onboardName.trim()) {
      alert("Name is required");
      return;
    }

    setAuthLoading(true);
    try {
      const newProfile: UserProfile = {
        uid: user.uid,
        name: onboardName,
        email: user.email || `${user.uid}@demo.eventease.com`,
        role: onboardRole,
        createdAt: serverTimestamp(),
      };

      // Write User Profile to cloud database (Secured via create: if profile.uid == request.auth.uid)
      await setDoc(doc(db, "users", user.uid), newProfile);
      setProfile(newProfile);
      setIsOnboarding(false);
    } catch (err) {
      console.error("Failed to write profile: ", err);
      setAuthError("Could not save profile details to database. Ensure permissions are set.");
    } finally {
      setAuthLoading(false);
    }
  };

  // Log Out Handler
  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setProfile(null);
      setUser(null);
      setActiveManagerEvent(null);
    } catch (err) {
      console.error("Error signing out: ", err);
    }
  };

  // Master Action: Change user role in cloud Firestore
  const handleUpdateRole = async (targetUid: string, newRole: UserRole) => {
    try {
      const userRef = doc(db, "users", targetUid);
      await updateDoc(userRef, { role: newRole });
      
      if (user && targetUid === user.uid && profile) {
        setProfile({
          ...profile,
          role: newRole,
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
    }
  };

  // Student Action: RSVP Register or Cancel
  const handleRsvpChange = async (eventId: string, isRsvp: boolean) => {
    if (!user || !profile) return;
    setRsvpLoadingEventId(eventId);

    const registrationId = `${eventId}_${user.uid}`;
    const targetPath = `registrations/${registrationId}`;

    try {
      if (isRsvp) {
        const alreadyRegistered = registrations.some((r) => r.id === registrationId);
        if (alreadyRegistered) {
          throw new Error("ALREADY_RSVP");
        }

        // Enforce maximum capacity checking beforehand
        const count = registrations.filter((r) => r.eventId === eventId).length;
        const targetEvent = events.find((e) => e.id === eventId);
        if (targetEvent && count >= targetEvent.capacity) {
          throw new Error("This event has reached maximum capacity!");
        }

        // Add RSVP Record (Conforming strictly to Firestore Registrations Rules schema)
        const newRecord: Registration = {
          id: registrationId,
          eventId,
          userId: user.uid,
          studentName: profile.name,
          studentEmail: profile.email,
          rsvpedAt: new Date(), // Local fallback, server-time rule applies
          attended: false,
          attendedAt: null,
        };

        // Write to Firestore with setDoc
        await setDoc(doc(db, "registrations", registrationId), {
          ...newRecord,
          rsvpedAt: serverTimestamp(), // Write safe server timestamp for security integrity check
        });
      } else {
        // Cancel RSVP: Delete the registration document
        await deleteDoc(doc(db, "registrations", registrationId));
      }
    } catch (error: any) {
      if (error instanceof Error && (error.message === "ALREADY_RSVP" || error.message.includes("capacity"))) {
        throw error;
      }
      handleFirestoreError(error, isRsvp ? OperationType.CREATE : OperationType.DELETE, targetPath);
    } finally {
      setRsvpLoadingEventId(null);
    }
  };

  // Officer Action: Deploy Event
  const handleCreateEvent = async (formData: {
    title: string;
    description: string;
    date: string;
    time: string;
    venue: string;
    organization: string;
    capacity: number;
  }) => {
    if (!user || profile?.role !== "officer") return;
    setEventCreateLoading(true);

    const path = "events";

    try {
      const newEvent = {
        title: formData.title,
        description: formData.description,
        date: formData.date,
        time: formData.time,
        venue: formData.venue,
        organization: formData.organization,
        capacity: formData.capacity,
        status: "active",
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      // Create new event auto ID
      await addDoc(collection(db, "events"), newEvent);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setEventCreateLoading(false);
    }
  };

  // Officer Action: Check-in Student RSVP
  const handleCheckIn = async (regId: string) => {
    if (profile?.role !== "officer") return;
    setCheckingInId(regId);

    const targetPath = `registrations/${regId}`;

    try {
      const regRef = doc(db, "registrations", regId);
      // Update check in status only (Conforming strictly to officer affected keys check-in rule)
      await updateDoc(regRef, {
        attended: true,
        attendedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, targetPath);
    } finally {
      setCheckingInId(null);
    }
  };

  // Officer Action: Conclude / Finalize Event
  const handleConcludeEvent = async (eventId: string) => {
    if (profile?.role !== "officer") return;
    setCompletingEventId(eventId);

    const targetPath = `events/${eventId}`;

    try {
      const eventRef = doc(db, "events", eventId);
      await updateDoc(eventRef, {
        status: "completed",
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, targetPath);
    } finally {
      setCompletingEventId(null);
    }
  };

  // Fast Auto Seed Hackathon Database
  const handleMasterDemoAutofill = async () => {
    setEmailInput("master");
    setPassInput("password");
    setIsRegistering(false);

    setAuthLoading(true);
    setAuthError("");
    try {
      try {
        await signInWithEmailAndPassword(auth, "master@eventease.com", "password");
      } catch (err: any) {
        if (err.code === "auth/user-not-found" || err.code === "auth/invalid-credential") {
          await createUserWithEmailAndPassword(auth, "master@eventease.com", "password");
        } else {
          throw err;
        }
      }
    } catch (err: any) {
      console.error(err);
      setAuthError("Failed to auto-sign in to master admin sandbox.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleDemoAutofill = async (type: "officer" | "student") => {
    const email = type === "officer" ? "officer@eventease.com" : "student@eventease.com";
    const pass = type === "officer" ? "officer123" : "student123";

    setEmailInput(email);
    setPassInput(pass);
    setIsRegistering(false);

    setAuthLoading(true);
    setAuthError("");
    try {
      try {
        await signInWithEmailAndPassword(auth, email, pass);
      } catch (err: any) {
        // If the demo user has not been created yet in auth registry, seamlessly create it!
        if (err.code === "auth/user-not-found" || err.code === "auth/invalid-credential") {
          await createUserWithEmailAndPassword(auth, email, pass);
        } else {
          throw err;
        }
      }
    } catch (err: any) {
      console.error(err);
      setAuthError("Failed to auto-sign in to demo. Please try creating another account or checking your internet connection.");
    } finally {
      setAuthLoading(false);
    }
  };

  // Render Loading / Authenticating or DB Fetching state
  if (authLoading || (user && profile && !isOnboarding && dbLoading)) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex flex-col items-center justify-center p-6 transition-all font-sans">
        <div className="text-center space-y-4 font-sans">
          <div className="relative flex items-center justify-center">
            <div className="w-14 h-14 border-4 border-zinc-200 dark:border-zinc-800 border-t-indigo-600 dark:border-t-indigo-500 rounded-full animate-spin"></div>
            <div className="absolute w-8 h-8 bg-indigo-105/30 dark:bg-indigo-950/20 rounded-full animate-ping"></div>
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-black text-zinc-900 dark:text-zinc-50 tracking-tight flex items-center justify-center gap-2">
              <Zap size={14} className="text-indigo-600" />
              Loading EventEase Database
            </h3>
            <p className="text-[11px] font-bold font-mono text-zinc-400 uppercase tracking-widest leading-none mt-1">
              Securing connection...
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Render Onboarding Screen to configure user profile roles
  if (user && isOnboarding) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center p-6 transition-all font-sans">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-white dark:bg-zinc-900 rounded-3xl p-8 border-2 border-zinc-200 dark:border-zinc-800 shadow-sm"
        >
          <div className="text-center mb-6">
            <span className="p-3 bg-indigo-50 dark:bg-indigo-950/20 rounded-2xl inline-block mb-3 border border-indigo-100 dark:border-indigo-900/10">
              <Sparkles size={28} className="text-indigo-600 dark:text-indigo-400" />
            </span>
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 tracking-tight">
              Build Your Profile
            </h2>
            <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
              Select your role as EventEase is configured into customized experiences.
            </p>
          </div>

          <form onSubmit={handleOnboardSubmit} className="space-y-6">
            <Input
              label="What's your full name?"
              placeholder="E.g., Tyler Durden"
              value={onboardName}
              onChange={(e) => setOnboardName(e.target.value)}
              required
              id="onboard_name_input"
            />

            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400 font-mono">
                Select Your Access Role
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setOnboardRole("student")}
                  className={`p-4 rounded-2xl border-2 text-left flex flex-col justify-between h-28 transition-all duration-200 cursor-pointer ${
                    onboardRole === "student"
                      ? "border-indigo-600 bg-indigo-50/20 dark:bg-indigo-950/20 ring-4 ring-indigo-500/10"
                      : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 bg-transparent"
                  }`}
                >
                  <User size={18} className={onboardRole === "student" ? "text-indigo-600" : "text-zinc-400"} />
                  <div>
                    <span className="text-sm font-bold block text-zinc-900 dark:text-zinc-50">
                      Student
                    </span>
                    <span className="text-[10px] text-zinc-400">
                      View and RSVP for events
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setOnboardRole("officer")}
                  className={`p-4 rounded-2xl border-2 text-left flex flex-col justify-between h-28 transition-all duration-200 cursor-pointer ${
                    onboardRole === "officer"
                      ? "border-indigo-600 bg-indigo-50/20 dark:bg-indigo-950/20 ring-4 ring-indigo-500/10"
                      : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 bg-transparent"
                  }`}
                >
                  <Award size={18} className={onboardRole === "officer" ? "text-indigo-600" : "text-zinc-400"} />
                  <div>
                    <span className="text-sm font-bold block text-zinc-900 dark:text-zinc-50">
                      Officer
                    </span>
                    <span className="text-[10px] text-zinc-400">
                      Create events & check in
                    </span>
                  </div>
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full py-2.5 font-bold" id="onboard_submit">
              Complete Account Signup
            </Button>
          </form>
        </motion.div>
      </div>
    );
  }

  // Render Login page
  if (!user && !authLoading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-805 dark:text-zinc-100 flex flex-col items-center justify-center p-6 relative overflow-hidden transition-all">
        {/* Aesthetic background mesh rings */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-indigo-500/10 dark:bg-indigo-500/5 rounded-full blur-3xl pointer-events-none animate-accent-ring"></div>
        <div className="absolute bottom-1/4 left-1/3 -translate-y-1/2 w-[350px] h-[350px] bg-indigo-600/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white dark:bg-zinc-900 rounded-3xl p-6 lg:p-12 border-2 border-zinc-200 dark:border-zinc-800/80 shadow-sm relative z-10">
          
          {/* Brand/Pitch Section */}
          <div className="lg:col-span-6 space-y-6 pr-0 lg:pr-6">
            <div className="flex items-center gap-3">
              <Logo size="lg" />
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl lg:text-4xl font-black tracking-tight text-zinc-900 dark:text-white leading-tight">
                Empower your student campus organizations.
              </h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Replace manual checklists, spreadsheet rosters, and messy attendance forms with a single integrated portal for organization officers and students.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="bg-zinc-50/80 dark:bg-zinc-950/30 p-4 rounded-2xl border-2 border-zinc-200/50 dark:border-zinc-800/50">
                <span className="font-bold text-sm block dark:text-white text-zinc-900">Live Registers</span>
                <span className="text-[10px] text-zinc-400 font-medium">Seat limits & active counters</span>
              </div>
              <div className="bg-zinc-50/80 dark:bg-zinc-950/30 p-4 rounded-2xl border-2 border-zinc-200/50 dark:border-zinc-800/50">
                <span className="font-bold text-sm block dark:text-white text-zinc-900">QR & Codes Ready</span>
                <span className="text-[10px] text-zinc-400 font-medium">Automated officer check-ins</span>
              </div>
            </div>
          </div>

          {/* Form / Direct Sign in section */}
          <div className="lg:col-span-6 space-y-5 bg-zinc-50 dark:bg-zinc-950/50 p-6 rounded-2xl border-2 border-zinc-200 dark:border-zinc-800/50">
            <div className="text-center pb-2 border-b border-zinc-200 dark:border-zinc-800/60">
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest font-mono">
                {isRegistering ? "Create New Portal Access" : "Secure Account Gateway"}
              </span>
            </div>

            {authError && (
              <div className="bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 p-3 rounded-xl text-xs flex items-start gap-2 border border-rose-100 dark:border-rose-900/30 animate-shake">
                <Lock size={14} className="shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleEmailAuth} className="space-y-4">
              <Input
                type="email"
                label="Organization Email"
                placeholder="you@university.edu"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                required
                id="login_email_input"
              />

              <Input
                type="password"
                label="Passphrase"
                placeholder="••••••••"
                value={passInput}
                onChange={(e) => setPassInput(e.target.value)}
                required
                id="login_pass_input"
              />

              <Button type="submit" className="w-full py-2.5 font-bold" id="login_submit_btn">
                {isRegistering ? "Generate My Account" : "Access Console"}
              </Button>
            </form>

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t-2 border-zinc-200 dark:border-zinc-800"></div>
              <span className="flex-shrink mx-4 text-[10px] text-zinc-400 font-bold uppercase font-mono tracking-wider">
                Or
              </span>
              <div className="flex-grow border-t-2 border-zinc-200 dark:border-zinc-800"></div>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-white dark:bg-zinc-900 border-2 border-zinc-200 dark:border-zinc-850 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 transition-all font-bold text-xs cursor-pointer shadow-sm"
              id="google_signin_btn"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  style={{ fill: "#4285F4" }}
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  style={{ fill: "#34A853" }}
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  style={{ fill: "#FBBC05" }}
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  style={{ fill: "#EA4335" }}
                />
              </svg>
              Continue with Google
            </button>

            <div className="text-center text-xs">
              <button
                type="button"
                onClick={() => setIsRegistering(!isRegistering)}
                className="text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 font-bold cursor-pointer"
              >
                {isRegistering
                  ? "Already have an account? Gateways In"
                  : "Need campus access? Register with email"}
              </button>
            </div>

            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t-2 border-zinc-200 dark:border-zinc-800"></div>
              <span className="flex-shrink mx-4 text-[10px] text-zinc-400 font-bold uppercase font-mono tracking-wider">
                Hackathon Sandboxes
              </span>
              <div className="flex-grow border-t-2 border-zinc-200 dark:border-zinc-800"></div>
            </div>

            {/* Smart Demo Bypass Seeding Buttons */}
            <div className="space-y-2">
              <p className="text-[10px] text-center text-zinc-400 leading-relaxed">
                Instantly fill valid roles to test inside sandbox iframe contexts:
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleDemoAutofill("officer")}
                  className="px-3 py-2 text-xs font-semibold bg-white dark:bg-zinc-900 border-2 border-zinc-200 dark:border-zinc-800 rounded-xl hover:border-indigo-500 text-zinc-750 dark:text-zinc-300 transition-colors cursor-pointer text-left flex items-center justify-between"
                >
                  <div>
                    <span className="block font-bold">Officer Demo</span>
                    <span className="text-[9px] text-zinc-400 font-medium">Full Creator Powers</span>
                  </div>
                  <ShieldCheck size={14} className="text-indigo-600" />
                </button>

                <button
                  type="button"
                  onClick={() => handleDemoAutofill("student")}
                  className="px-3 py-2 text-xs font-semibold bg-white dark:bg-zinc-900 border-2 border-zinc-200 dark:border-zinc-800 rounded-xl hover:border-indigo-505 text-zinc-750 dark:text-zinc-300 transition-colors cursor-pointer text-left flex items-center justify-between"
                >
                  <div>
                    <span className="block font-bold">Student Demo</span>
                    <span className="text-[9px] text-zinc-400 font-medium">Viewer & Registrant</span>
                  </div>
                  <User size={14} className="text-emerald-500" />
                </button>

                <button
                  type="button"
                  onClick={handleMasterDemoAutofill}
                  className="px-3 py-2 text-xs font-semibold bg-white dark:bg-zinc-900 border-2 border-zinc-200 dark:border-zinc-800 rounded-xl hover:border-rose-500 text-zinc-750 dark:text-zinc-300 transition-colors cursor-pointer text-left flex items-center justify-between col-span-2"
                >
                  <div>
                    <span className="block font-bold text-rose-650 dark:text-rose-400">Master Admin System Bypass</span>
                    <span className="text-[9px] text-zinc-400 font-medium">Manage User Account Roles (Username: master, Pass: password)</span>
                  </div>
                  <ShieldCheck size={14} className="text-rose-500" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Build list of unique hosting organizations for filter list
  const activeOrgs = Array.from(new Set(events.map((e) => e.organization)));

  // Filter events based on Search and Org Filter dropdown
  const filteredEvents = events.filter((ev) => {
    const matchesSearch =
      ev.title.toLowerCase().includes(eventSearch.toLowerCase()) ||
      ev.description.toLowerCase().includes(eventSearch.toLowerCase()) ||
      ev.venue.toLowerCase().includes(eventSearch.toLowerCase());
    
    const matchesOrg = selectedOrgFilter === "All" || ev.organization === selectedOrgFilter;

    return matchesSearch && matchesOrg;
  });

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 transition-all font-sans pb-12">
      {/* 1. Global Navigation Bar styled as Bento Nav */}
      <header className="sticky top-0 z-50 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border-b-2 border-zinc-200/80 dark:border-zinc-800/80 px-8 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Logo size="md" />
          </div>

          <div className="flex items-center gap-3">
            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all font-sans"
              title="Toggle Scheme"
            >
              {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {/* Profile Brief Badge */}
            {profile && (
              <div className="hidden sm:flex items-center gap-2 bg-zinc-100/80 dark:bg-zinc-800/40 p-1.5 pr-3.5 rounded-full border border-zinc-200 dark:border-zinc-700">
                <div className="w-7 h-7 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center text-xs shrink-0 font-mono">
                  {profile.name[0]?.toUpperCase() || "O"}
                </div>
                <div className="text-left font-sans">
                  <span className="block text-xs font-bold leading-none select-none max-w-[120px] truncate text-zinc-800 dark:text-zinc-200">
                    {profile.name}
                  </span>
                  <span className="text-[9px] font-bold text-zinc-400 uppercase capitalize inline-block leading-none mt-0.5">
                    {profile.role} Console
                  </span>
                </div>
              </div>
            )}

            {/* Log Out Button */}
            <Button
              variant="outline"
              size="sm"
              className="py-1.5 px-3.5 rounded-xl text-zinc-700 dark:text-zinc-300 border-2 hover:text-rose-600 hover:border-rose-100"
              onClick={handleSignOut}
              id="header_logout_btn"
            >
              <LogOut size={13} className="mr-1.5 inline" /> Log Out
            </Button>
          </div>
        </div>
      </header>

      {/* 2. Main Coordinator Screen Wrapper */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Main Dashboard Columns */}
          <div className="lg:col-span-8 space-y-8">
            
            {/* Welcoming Stats Dashboard Card as Premium Bento */}
            <div className="bg-zinc-900 text-white rounded-3xl p-6 md:p-8 relative overflow-hidden shadow-sm border-2 border-zinc-800">
              {/* Abs mesh glow effect */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>

              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <Badge variant="primary" className="bg-white/10 text-white capitalize border-white/20">
                    {profile?.role === "master" ? "System Master Terminal" : profile?.role === "officer" ? "Organization Officer Hub" : "Student Register Base"}
                  </Badge>
                  <h2 className="text-2xl md:text-3xl font-black tracking-tight leading-tight">
                    Welcome back, {profile?.name || "Student"}!
                  </h2>
                  <p className="text-xs text-zinc-300 leading-relaxed max-w-sm">
                    {profile?.role === "master"
                      ? "Manage platform membership, authorize administrative profiles, and monitor system activities."
                      : profile?.role === "officer"
                      ? "Create events for your student org, filter registers, and perform dynamic digital check-ins."
                      : "Scan event flyers or physical posters via QR to instantly reserve a spot. No manual bookings allowed."}
                  </p>
                </div>

                {/* Live Fast Statistics Indicators */}
                <div className="flex gap-4 group">
                  <div className="bg-white/5 border border-white/10 backdrop-blur-xs p-4 rounded-2xl text-center min-w-[110px]">
                    <span className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest block font-mono">
                      {profile?.role === "officer" ? "My Events" : "RSVPs"}
                    </span>
                    <span className="text-3xl font-black block mt-1 font-mono">
                      {profile?.role === "officer"
                        ? events.filter((e) => e.createdBy === user?.uid).length
                        : registrations.length}
                    </span>
                  </div>
                  <div className="bg-white/5 border border-white/10 backdrop-blur-xs p-4 rounded-2xl text-center min-w-[110px]">
                    <span className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest block font-mono">
                      {profile?.role === "officer" ? "All Board" : "Checked-In"}
                    </span>
                    <span className="text-3xl font-black block mt-1 font-mono">
                      {profile?.role === "officer"
                        ? events.length
                        : registrations.filter((r) => r.attended).length}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Event Browsing and Searching Panel */}
            {profile?.role !== "student" ? (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 tracking-tight flex items-center gap-2">
                      <BookOpen size={20} className="text-indigo-600" />
                      Campus Events Database
                    </h3>
                    <p className="text-xs text-zinc-400 mt-1 leading-relaxed">Explore listed meetings, projects, or seminars.</p>
                  </div>

                  {/* Filter Controls row */}
                  <div className="flex items-center gap-3">
                    <div className="relative shrink-0">
                      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-455" />
                      <input
                        type="text"
                        placeholder="Title or location..."
                        value={eventSearch}
                        onChange={(e) => setEventSearch(e.target.value)}
                        className="pl-9 pr-3.5 py-1.5 text-xs bg-white dark:bg-zinc-900 border-2 border-zinc-200 dark:border-zinc-805 rounded-xl outline-none focus:border-indigo-505 font-sans"
                      />
                    </div>

                    <select
                      value={selectedOrgFilter}
                      onChange={(e) => setSelectedOrgFilter(e.target.value)}
                      className="px-3.5 py-1.5 text-xs bg-white dark:bg-zinc-900 border-2 border-zinc-200 dark:border-zinc-805 rounded-xl outline-none text-zinc-700 dark:text-zinc-300 font-sans cursor-pointer font-bold"
                    >
                      <option value="All">All Organizations</option>
                      {activeOrgs.map((org) => (
                        <option key={org} value={org}>
                          {org}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Event Cards Grid */}
                {filteredEvents.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {filteredEvents.map((ev) => {
                      const rsvpRecord = registrations.find((r) => r.eventId === ev.id);
                      const isRsvped = rsvpRecord !== undefined;
                      // Count registrations for this event by parsing full registrations list
                      // (Real-time synced correctly of either student or officer)
                      const count = registrations.filter((r) => r.eventId === ev.id).length;

                      return (
                        <EventCard
                          key={ev.id}
                          event={ev}
                          userRole={profile?.role || "student"}
                          isRsvped={isRsvped}
                          registrationCount={count}
                          onRsvpChange={handleRsvpChange}
                          onManageClick={(selectedEvent) => setActiveManagerEvent(selectedEvent)}
                          isLoading={rsvpLoadingEventId === ev.id}
                          studentInfo={
                            isRsvped && profile
                              ? {
                                  name: profile.name,
                                  email: profile.email,
                                  registrationId: rsvpRecord?.id || `${ev.id}_${profile.uid}`,
                                }
                              : undefined
                          }
                        />
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-12 text-center border-2 border-dashed border-zinc-250 dark:border-zinc-800 rounded-3xl bg-white dark:bg-zinc-900/50 space-y-4">
                    <Calendar size={36} className="mx-auto text-zinc-300 dark:text-zinc-700" />
                    <p className="text-base font-bold text-zinc-700 dark:text-zinc-300">
                      No active events listed yet
                    </p>
                    <p className="text-xs text-zinc-400 max-w-sm mx-auto leading-relaxed">
                      {profile?.role === "officer"
                        ? "Create a new event using the creator panel on the right sidebar to start recruiting registrations."
                        : "Check back later! Organization officers deploy events dynamically onto this calendar matrix."}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              // For students, display only the StudentQRScanner as the primary centerpiece of the main panel!
              <div className="space-y-6">
                <StudentQRScanner
                  events={events}
                  onScanRegister={async (eid) => {
                    await handleRsvpChange(eid, true);
                    const found = events.find(e => e.id === eid);
                    if (!found) throw new Error("Event not found");
                    return found;
                  }}
                />
              </div>
            )}
          </div>

          {/* Right Sidebar Columns */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Dynamic context-aware actions based on User Role */}
            {profile?.role === "master" ? (
              <RoleManagement
                users={allUsers}
                currentUserId={user?.uid || ""}
                onUpdateRole={handleUpdateRole}
              />
            ) : profile?.role === "officer" ? (
              <div className="space-y-6">
                {/* 1. Collapsible Event Creator Form */}
                <EventCreationForm onSubmit={handleCreateEvent} isLoading={eventCreateLoading} />

                {/* 2. Live attendance checklist portal */}
                {activeManagerEvent && (
                  <AttendanceList
                    event={activeManagerEvent}
                    registrations={registrations.filter((r) => r.eventId === activeManagerEvent.id)}
                    onCheckIn={handleCheckIn}
                    onClose={() => setActiveManagerEvent(null)}
                    onEventComplete={handleConcludeEvent}
                    isCompletingEvent={completingEventId === activeManagerEvent.id}
                    checkingInId={checkingInId}
                  />
                )}
              </div>
            ) : (
              <div className="space-y-6">
                {/* 1. Student Status: RSVP Summary Column */}
                <div className="bg-white dark:bg-zinc-900 border-2 border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 shadow-sm">
                  <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-100 mb-3 border-b-2 border-zinc-100 dark:border-zinc-800/60 pb-2 flex items-center justify-between">
                    <span>My Registrations Status</span>
                    <span className="text-[10px] bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 px-2 py-0.5 rounded font-bold">Ticket Passes</span>
                  </h4>
                  <p className="text-xs text-zinc-400 mb-4 leading-relaxed">
                    Active registers with hosting student organizations:
                  </p>

                  <div className="space-y-3 max-h-[350px] overflow-y-auto">
                    {registrations.length > 0 ? (
                      registrations.map((reg) => {
                        const relatedEvent = events.find((e) => e.id === reg.eventId);
                        if (!relatedEvent) return null;

                        return (
                          <div
                            key={reg.id}
                            className="bg-zinc-50 dark:bg-zinc-950/40 p-3.5 rounded-2xl border-2 border-zinc-200/55 dark:border-zinc-805/50 flex flex-col gap-2 hover:border-indigo-150 dark:hover:border-indigo-900/30 transition-all"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 truncate">
                                {relatedEvent.title}
                              </span>
                              {reg.attended ? (
                                <Badge variant="success">Attended</Badge>
                              ) : (
                                <Badge variant="primary">RSVP</Badge>
                              )}
                            </div>
                            <div className="flex items-center justify-between text-[10px] text-zinc-450 font-bold font-mono uppercase tracking-wider">
                              <span>{relatedEvent.date} @ {formatTime12Hour(relatedEvent.time)}</span>
                              <button
                                onClick={() => handleRsvpChange(relatedEvent.id, false)}
                                className="text-rose-500 hover:text-rose-600 transition-colors font-bold cursor-pointer uppercase"
                                disabled={rsvpLoadingEventId === relatedEvent.id}
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="text-center py-8 text-zinc-455 space-y-2.5">
                        <CheckCircle size={22} className="mx-auto text-zinc-300 dark:text-zinc-700" />
                        <span className="text-xs font-bold block text-zinc-700 dark:text-zinc-300">No registered events yet</span>
                        <p className="text-[10px] leading-relaxed max-w-[200px] mx-auto">
                          Scan official event flyer QR codes using the device scanner to register your ticket pass instantly!
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
