
export type UserRole = "attendee" | "organizer";

export interface IUser {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export interface ISignup {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
}

export interface ILogin {
  email: string;
  password: string;
}

export interface IJwtPayload {
  id: number;
  role: UserRole;
}

export type IPublicUser = Omit<IUser, "password">;
