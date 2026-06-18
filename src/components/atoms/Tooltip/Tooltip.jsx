import React from "react";
import styles from "./Tooltip.module.css";

export default function Tooltip({ children, content, className = "", disabled = false }) {
  if (!content || disabled) {
    return <>{children}</>;
  }

  return (
    <div className={`${styles.tooltipContainer} ${className}`}>
      {children}
      <div className={styles.tooltipBubble} role="tooltip">
        {content}
      </div>
    </div>
  );
}
