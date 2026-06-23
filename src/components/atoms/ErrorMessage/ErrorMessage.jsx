import React from "react";
import { AlertCircle } from "lucide-react";
import s from "./ErrorMessage.module.css";

export default function ErrorMessage({ message, className = "" }) {
  if (!message) return null;

  return (
    <div className={`${s.errorBox} ${className}`} role="alert">
      <AlertCircle size={14} className={s.icon} aria-hidden="true" />
      <span className={s.text}>{message}</span>
    </div>
  );
}
