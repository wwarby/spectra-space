import { use } from "react";
import { ModalContext } from "./ModalProvider";

export default function useModal() {
  const ctx = use(ModalContext);
  if (!ctx) {
    throw new Error("useModal must be used within a ModalProvider");
  }
  return ctx;
}
