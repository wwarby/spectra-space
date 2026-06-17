import { use } from "react";
import { ProStatusContext } from "./ProStatusProvider";

export default function useProStatus() {
  const ctx = use(ProStatusContext);
  if (!ctx) {
    throw new Error("useProStatus must be used within a ProStatusProvider");
  }
  return ctx;
}
