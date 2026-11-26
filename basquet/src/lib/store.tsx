"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { rpc } from "./supabase";
import { session } from "./session";
import type { Item, Kind, LibEntry, Match, Player, Report, Training } from "./types";
import { LIBRARY } from "./library";

type Coach = { name: string; email: string };

type Store = {
  ready: boolean;
  coach: Coach | null;
  items: Item[];
  save: <T>(kind: Kind, data: T, id?: string) => Promise<Item<T>>;
  remove: (id: string) => Promise<void>;
  logout: () => Promise<void>;
  reload: () => Promise<void>;
};

const Ctx = createContext<Store | null>(null);

const PUBLIC = ["/entrar"];

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [coach, setCoach] = useState<Coach | null>(null);
  const [items, setItems] = useState<Item[]>([]);

  const reload = useCallback(async () => {
    const token = session.get();
    if (!token) {
      setCoach(null);
      setItems([]);
      setReady(true);
      return;
    }
    try {
      const r = await rpc<{ coach: Coach; items: Item[] }>("bq_all", { p_token: token });
      setCoach(r.coach);
      setItems(r.items);
    } catch (e) {
      if (String((e as { message?: string })?.message).includes("SESSIO_INVALIDA")) session.clear();
      setCoach(null);
      setItems([]);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    if (ready && !coach && !PUBLIC.includes(pathname)) router.replace("/entrar");
  }, [ready, coach, pathname, router]);

  const save = useCallback(async <T,>(kind: Kind, data: T, id?: string) => {
    const r = await rpc<Item<T>>("bq_save", { p_token: session.get(), p_kind: kind, p_id: id ?? null, p_data: data });
    setItems((prev) => {
      const i = prev.findIndex((x) => x.id === r.id);
      if (i === -1) return [...prev, r as Item];
      const next = prev.slice();
      next[i] = r as Item;
      return next;
    });
    return r;
  }, []);

  const remove = useCallback(async (id: string) => {
    await rpc("bq_delete", { p_token: session.get(), p_id: id });
    setItems((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const logout = useCallback(async () => {
    const t = session.get();
    session.clear();
    setCoach(null);
    setItems([]);
    if (t) await rpc("bq_logout", { p_token: t }).catch(() => {});
    router.replace("/entrar");
  }, [router]);

  const value = useMemo(() => ({ ready, coach, items, save, remove, logout, reload }), [ready, coach, items, save, remove, logout, reload]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("StoreProvider missing");
  return s;
}

function byKind<T>(items: Item[], kind: Kind) {
  return items.filter((i) => i.kind === kind) as unknown as Item<T>[];
}

export function useTeam() {
  const { items } = useStore();
  return useMemo(() => {
    const players = byKind<Player>(items, "player").sort((a, b) => (Number(a.data.number) || 99) - (Number(b.data.number) || 99) || a.data.name.localeCompare(b.data.name));
    const reports = byKind<Report>(items, "report").sort((a, b) => b.data.date.localeCompare(a.data.date));
    const allMatches = byKind<Match>(items, "match").sort((a, b) => b.data.date.localeCompare(a.data.date));
    const matches = allMatches.filter((m) => !m.data.scoutOf);
    const scouting = allMatches.filter((m) => m.data.scoutOf);
    const trainings = byKind<Training>(items, "training").sort((a, b) => b.data.date.localeCompare(a.data.date));
    const own = byKind<LibEntry>(items, "drill").map((i) => ({ ...i.data, id: i.id, own: true }));
    const library: LibEntry[] = [...own, ...LIBRARY];
    return { players, reports, matches, scouting, trainings, library };
  }, [items]);
}
