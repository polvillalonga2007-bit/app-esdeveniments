import Login from "@/components/Login";
import Studio from "@/components/Studio";
import { isLoggedIn, passwordConfigured } from "@/lib/server/auth";
import { hfToken } from "@/lib/server/hf";

export const dynamic = "force-dynamic";

export default async function Home() {
  if (!passwordConfigured() || !(await isLoggedIn()))
    return <Login configurada={passwordConfigured()} />;
  return <Studio configurat={!!hfToken()} />;
}
