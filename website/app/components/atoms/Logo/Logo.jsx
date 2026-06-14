"use client";

import styles from './Logo.module.css';

export default function Logo() {
  return (
    <div className={styles['app-logo']} aria-hidden="true">
      <div className={`${styles.ring} ${styles['ring-outer']}`}></div>
      <div className={`${styles.ring} ${styles['ring-inner']}`}></div>
    </div>
  );
}
