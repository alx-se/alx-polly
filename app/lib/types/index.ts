// User types
export interface User {
  id: string;
  name: string;
  email: string;
  image?: string;
  createdAt: string; // ISO string only
  updatedAt: Date;
}

// Poll types
export interface PollOption {
  id: string;
  text: string;
  votes: number;
}

export interface Poll {
  id: string;
  title: string;
  description?: string;
  options: PollOption[];
  createdBy: string; // User ID
  createdAt: string; // ISO string only
  updatedAt: Date;
  endDate?: Date;
  settings: PollSettings;
}

export interface PollSettings {
  allowMultipleVotes: boolean;
  requireAuthentication: boolean;
}

// Vote types
export interface Vote {
  id: string;
  pollId: string;
  optionId: string;
  userId?: string; // Optional if anonymous voting is allowed
  createdAt: string; // ISO string only
}

// Form types
export interface CreatePollFormData {
  title: string;
  description?: string;
  options: string[];
  settings: PollSettings;
  endDate?: string;
}

// Login and Register form types are now defined in /validations/auth.ts
// and generated from Zod schemas for better type safety and validation