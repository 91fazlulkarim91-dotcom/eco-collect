"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchActiveCategories,
  type WasteCategory,
} from "@/services/categories";

type CategoryState =
  | { status: "loading"; categories: WasteCategory[] }
  | { status: "error"; categories: WasteCategory[] }
  | { status: "success"; categories: WasteCategory[] };

function useWasteCategories() {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<CategoryState>({
    status: "loading",
    categories: [],
  });

  useEffect(() => {
    const controller = new AbortController();

    fetchActiveCategories(controller.signal)
      .then((categories) => {
        setState({ status: "success", categories });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setState({ status: "error", categories: [] });
        }
      });

    return () => controller.abort();
  }, [attempt]);

  const retry = useCallback(() => {
    setState((current) => ({ ...current, status: "loading" }));
    setAttempt((value) => value + 1);
  }, []);

  return { ...state, retry };
}

export { useWasteCategories };
