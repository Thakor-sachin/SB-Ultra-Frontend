"use client";

import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";
import type { DeviceCategory } from "@/types/device";

export type CategoryFilter = "all" | DeviceCategory;

interface CatalogSearchContextValue {
  category: CategoryFilter;
  query: string;
  setCategory: (category: CategoryFilter, options?: { syncUrl?: boolean }) => void;
  setQuery: (query: string, options?: { syncUrl?: boolean }) => void;
  clearFilters: (options?: { syncUrl?: boolean }) => void;
  syncUrlNow: (category: CategoryFilter, query: string, hash?: string) => void;
}

const CatalogSearchContext = createContext<CatalogSearchContextValue | null>(null);

function buildHomeUrl(
  category: CategoryFilter,
  query: string,
  hash?: string
): { url: string; search: string } {
  const params = new URLSearchParams();
  if (category !== "all") {
    params.set("category", category);
  }
  const trimmed = query.trim();
  if (trimmed) {
    params.set("q", trimmed);
  }
  const search = params.toString();
  const normalizedHash = hash ? (hash.startsWith("#") ? hash : `#${hash}`) : "";
  const url = `${search ? `/?${search}` : "/"}${normalizedHash}`;
  return { url, search };
}

function SearchParamsSync({
  onRouteSync,
  lastWrittenSearchRef,
}: {
  onRouteSync: (category: CategoryFilter, query: string) => void;
  lastWrittenSearchRef: React.MutableRefObject<string | null>;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchString = searchParams.toString();
  const routeKey = `${pathname}?${searchString}`;
  const prevRouteKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (prevRouteKeyRef.current === routeKey) return;
    prevRouteKeyRef.current = routeKey;

    if (pathname !== "/") return;

    // Ignore URL updates initiated by our own history.replaceState calls
    // so rapid typing never gets overwritten by a slightly delayed URL value.
    if (
      lastWrittenSearchRef.current !== null &&
      searchString === lastWrittenSearchRef.current
    ) {
      lastWrittenSearchRef.current = null;
      return;
    }

    const rawCategory = searchParams.get("category");
    const category: CategoryFilter =
      rawCategory === "smartphone" || rawCategory === "laptop"
        ? rawCategory
        : "all";
    const query = searchParams.get("q") ?? "";

    onRouteSync(category, query);
  }, [routeKey, pathname, searchParams, searchString, onRouteSync, lastWrittenSearchRef]);

  return null;
}

export function CatalogSearchProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [category, setCategoryState] = useState<CategoryFilter>("all");
  const [query, setQueryState] = useState("");

  const categoryRef = useRef<CategoryFilter>("all");
  const queryRef = useRef("");
  const pathnameRef = useRef(pathname);
  const lastWrittenSearchRef = useRef<string | null>(null);
  const urlTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  categoryRef.current = category;
  queryRef.current = query;
  pathnameRef.current = pathname;

  useEffect(() => {
    return () => {
      if (urlTimerRef.current) {
        clearTimeout(urlTimerRef.current);
      }
    };
  }, []);

  const syncUrlNow = useCallback(
    (nextCategory: CategoryFilter, nextQuery: string, hash?: string) => {
      if (urlTimerRef.current) {
        clearTimeout(urlTimerRef.current);
        urlTimerRef.current = null;
      }
      if (typeof window === "undefined" || pathnameRef.current !== "/") return;

      const { url, search } = buildHomeUrl(nextCategory, nextQuery, hash);
      lastWrittenSearchRef.current = search;
      window.history.replaceState(null, "", url);
    },
    []
  );

  const scheduleUrlSync = useCallback(
    (nextCategory: CategoryFilter, nextQuery: string, hash?: string) => {
      if (urlTimerRef.current) {
        clearTimeout(urlTimerRef.current);
      }
      urlTimerRef.current = setTimeout(() => {
        syncUrlNow(nextCategory, nextQuery, hash);
      }, 220);
    },
    [syncUrlNow]
  );

  const handleRouteSync = useCallback(
    (nextCategory: CategoryFilter, nextQuery: string) => {
      setCategoryState(nextCategory);
      setQueryState(nextQuery);
    },
    []
  );

  const setCategory = useCallback(
    (nextCategory: CategoryFilter, options?: { syncUrl?: boolean }) => {
      setCategoryState(nextCategory);
      categoryRef.current = nextCategory;
      if (options?.syncUrl && pathnameRef.current === "/") {
        syncUrlNow(
          nextCategory,
          queryRef.current,
          nextCategory !== "all" || queryRef.current.trim() ? "#catalog" : undefined
        );
      }
    },
    [syncUrlNow]
  );

  const setQuery = useCallback(
    (nextQuery: string, options?: { syncUrl?: boolean }) => {
      setQueryState(nextQuery);
      queryRef.current = nextQuery;
      if (options?.syncUrl && pathnameRef.current === "/") {
        const hasFilters = categoryRef.current !== "all" || nextQuery.trim().length > 0;
        scheduleUrlSync(
          categoryRef.current,
          nextQuery,
          hasFilters ? "#catalog" : undefined
        );
      }
    },
    [scheduleUrlSync]
  );

  const clearFilters = useCallback(
    (options?: { syncUrl?: boolean }) => {
      setCategoryState("all");
      setQueryState("");
      categoryRef.current = "all";
      queryRef.current = "";
      if (options?.syncUrl && pathnameRef.current === "/") {
        syncUrlNow("all", "");
      }
    },
    [syncUrlNow]
  );

  const value = useMemo<CatalogSearchContextValue>(
    () => ({
      category,
      query,
      setCategory,
      setQuery,
      clearFilters,
      syncUrlNow,
    }),
    [category, query, setCategory, setQuery, clearFilters, syncUrlNow]
  );

  return (
    <CatalogSearchContext.Provider value={value}>
      <Suspense fallback={null}>
        <SearchParamsSync
          onRouteSync={handleRouteSync}
          lastWrittenSearchRef={lastWrittenSearchRef}
        />
      </Suspense>
      {children}
    </CatalogSearchContext.Provider>
  );
}

export function useCatalogSearch() {
  const ctx = useContext(CatalogSearchContext);
  if (!ctx) {
    throw new Error("useCatalogSearch must be used within a CatalogSearchProvider");
  }
  return ctx;
}
