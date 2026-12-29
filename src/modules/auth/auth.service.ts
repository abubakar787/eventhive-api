import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import type { SignOptions } from "jsonwebtoken";

import { pool } from "../../config/db";
import config from "../../config/env";
import AppError from "../../errors/AppError";

import type {
  ISignup,
  ILogin,
  IUser,
  IPublicUser,
  IJwtPayload,
} from "./auth.interface";

// Register a new user
const signup = async (
  payload: ISignup
): Promise<IPublicUser> => {
  const { name, email, password } = payload;
  const role = payload.role ?? "attendee";

  const existingUser = await pool.query(
    "SELECT id FROM users WHERE email = $1",
    [email]
  );

  if (existingUser.rows.length > 0) {
    throw new AppError(409, "Email already exists");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    const result = await pool.query<IPublicUser>(
      `
      INSERT INTO users (name, email, password, role)
      VALUES ($1, $2, $3, $4)
      RETURNING
        id, name, email, role, created_at, updated_at
      `,
      [name, email, hashedPassword, role]
    );

    const user = result.rows[0];

    if (!user) {
      throw new AppError(500, "Failed to create user");
    }

    return user;
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new AppError(409, "Email already exists");
    }

    throw error;
  }
};

// Login an existing user
const login = async (payload: ILogin) => {
  const { email, password } = payload;

  const result = await pool.query<IUser>(
    "SELECT * FROM users WHERE email = $1",
    [email]
  );

  const user = result.rows[0];

  if (!user) {
    throw new AppError(401, "Invalid credentials");
  }

  const isPasswordValid = await bcrypt.compare(
    password,
    user.password
  );

  if (!isPasswordValid) {
    throw new AppError(401, "Invalid credentials");
  }

  if (!config.jwtSecret) {
    throw new AppError(500, "JWT configuration is missing");
  }

  const jwtPayload: IJwtPayload = {
    id: user.id,
    role: user.role,
  };

  const signOptions: SignOptions = {
  algorithm: "HS256",
  expiresIn: config.jwtExpiresIn as NonNullable<
    SignOptions["expiresIn"]
  >,
};

const token = jwt.sign(
  jwtPayload,
  config.jwtSecret,
  signOptions
);
  const publicUser: IPublicUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    created_at: user.created_at,
    updated_at: user.updated_at,
  };

  return {
    token,
    user: publicUser,
  };
};

export const AuthService = {
  signup,
  login,
};