import { Router } from "express";

import { AuthController } from "./auth.controller";

const router = Router();

// Public authentication routes
router.post("/signup", AuthController.signup);
router.post("/login", AuthController.login);

export const AuthRoutes = router;