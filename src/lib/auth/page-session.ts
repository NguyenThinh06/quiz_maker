import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { evaluateRouteAccess } from "./access-control";

// React cache is scoped to the current server render, never shared across users.
const getSession = cache(async () => auth());

export async function getPageSession(pathname: string) {
  const session = await getSession();
  const decision = evaluateRouteAccess(pathname, session?.user);
  if (!decision.allow) redirect(decision.redirect);
  return session;
}
