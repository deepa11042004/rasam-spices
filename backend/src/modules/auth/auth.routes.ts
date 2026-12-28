import { Router } from "express";
import { handler } from "@/lib/async-handler";
import { bearerToken, requireAdmin } from "@/middleware/auth";
import { getAdminByToken, login, logout } from "./auth.service";
import { changePassword } from "./password.service";

export const authRouter = Router();

/** POST /api/auth/login  { username, password } -> { ok, token, expiresAt } */
authRouter.post(
  "/login",
  handler(async (req, res) => {
    const result = await login(req.body?.username, req.body?.password);
    if (!result) {
      res.status(401).json({ ok: false, message: "Invalid credentials" });
      return;
    }
    res.json({ ok: true, token: result.token, expiresAt: result.expiresAt });
  }),
);

/** POST /api/auth/logout  (Bearer) */
authRouter.post(
  "/logout",
  handler(async (req, res) => {
    await logout(bearerToken(req));
    res.json({ ok: true });
  }),
);

/**
 * POST /api/auth/password  (Bearer)  { currentPassword, newPassword, confirmPassword }
 * On success every earlier session ends and a replacement token is returned.
 */
authRouter.post(
  "/password",
  requireAdmin,
  handler(async (req, res) => {
    res.set("Cache-Control", "no-store");
    const result = await changePassword(req.admin!, req.body);
    if (!result.ok) {
      res.status(result.status).json({ ok: false, message: result.message, field: result.field });
      return;
    }
    res.json({ ok: true, token: result.token, expiresAt: result.expiresAt });
  }),
);

/** GET /api/auth/me  (Bearer) -> { ok, admin } */
authRouter.get(
  "/me",
  handler(async (req, res) => {
    const admin = await getAdminByToken(bearerToken(req));
    if (!admin) {
      res.status(401).json({ ok: false, message: "Unauthorized" });
      return;
    }
    res.json({ ok: true, admin });
  }),
);
