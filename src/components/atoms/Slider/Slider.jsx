import React from "react";
import styles from "./Slider.module.css";

/** Labelled range input. */
export default function Slider({
  min = 0,
  max,
  value,
  onChange,
  label,
  className = ""
}) {
  return (
    <div className={`${styles.sliderContainer} ${className}`}>
      {label && <span className={styles.sliderLabel}>{label}</span>}
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={onChange}
        className={styles.sizeSlider}
      />
    </div>
  );
}
