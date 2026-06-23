"use client";

import React from 'react';
import { AlertCircle } from 'lucide-react';
import styles from './ErrorMessage.module.css';

export default function ErrorMessage({ message, className = '' }) {
  if (!message) return null;

  return (
    <div className={`${styles.errorBox} ${className}`} role="alert">
      <AlertCircle size={14} className={styles.icon} aria-hidden="true" />
      <span className={styles.text}>{message}</span>
    </div>
  );
}
