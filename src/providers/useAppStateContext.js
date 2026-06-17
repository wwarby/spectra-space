import { use } from "react";
import { AppStateContext } from "./AppStateProvider";

export default function useAppStateContext() {
  const ctx = use(AppStateContext);
  if (!ctx) {
    throw new Error("useAppStateContext must be used within an AppStateProvider");
  }
  return ctx;
}
