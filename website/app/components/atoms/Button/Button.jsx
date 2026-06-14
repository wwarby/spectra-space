"use client";

import Link from 'next/link';
import styles from './Button.module.css';

export default function Button({ children, href, variant = 'primary', size, className = '', ...props }) {
  const buttonClass = `${styles.btn} ${styles[`btn-${variant}`]} ${size ? styles[`btn-${size}`] : ''} ${className}`.trim();

  if (href) {
    const isInternal = href.startsWith('/') || href.startsWith('#');
    if (isInternal) {
      return (
        <Link href={href} className={buttonClass} {...props}>
          {children}
        </Link>
      );
    }
    return (
      <a href={href} className={buttonClass} target="_blank" rel="noopener noreferrer" {...props}>
        {children}
      </a>
    );
  }

  return (
    <button className={buttonClass} {...props}>
      {children}
    </button>
  );
}
