import type { Request, Response } from "express";

import { AuthService } from "./auth.service";
import { AuthValidation } from "./auth.validation";

// Handle user registration
const signup = async (
  req: Request,
  res: Response
): Promise<void> => {
  const payload = AuthValidation.validateSignup(req.body);

  const user = await AuthService.signup(payload);

  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: user,
  });
};

// Handle user login
const login = async (
  req: Request,
  res: Response
): Promise<void> => {
  const payload = AuthValidation.validateLogin(req.body);

  const result = await AuthService.login(payload);

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: result,
  });
};

export const AuthController = {
  signup,
  login,
};