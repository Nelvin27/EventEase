export type UserRole = "student" | "officer" | "master";

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: any; // Firestore Timestamp or Date ISO string
}

export type EventStatus = "active" | "completed";

export interface Event {
  id: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  venue: string;
  organization: string;
  capacity: number;
  status: EventStatus;
  createdBy: string;
  createdAt: any;
  updatedAt: any;
}

export interface Registration {
  id: string; // eventId_userId
  eventId: string;
  userId: string;
  studentName: string;
  studentEmail: string;
  rsvpedAt: any;
  attended: boolean;
  attendedAt: any;
}
