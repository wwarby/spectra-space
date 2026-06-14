"use client";

import styles from './Badge.module.css';

export default function Badge({ children, className = '', variant = 'primary' }) {
  const badgeClass = variant === 'featured' ? styles['badge-featured'] : styles['badge-primary'];
  return (
    <span className={`${badgeClass} ${className}`}>
      {children}
    </span>
  );
}
