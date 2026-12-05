"use client";

import { createAuthClient } from "@neon/auth/next";

/** Browser auth client; talks to our same-origin /api/auth proxy. */
export const authClient = createAuthClient();
