import { use } from "react";
import { ProStatusContext } from "./ProStatusContext";

export default function useProStatus() {
  const ctx = use(ProStatusContext);
  if (!ctx) {
    throw new Error("useProStatus must be used within a ProStatusProvider");
  }
  return ctx;
}
