"use client";

import { useState, useEffect, useRef } from 'react';
import { ShieldCheck, Lock } from 'lucide-react';
import styles from './TelemetryCard.module.css';

export default function TelemetryCard({ t, onTelemetryReady }) {
  // Telemetry gathered automatically
  const [telemetry, setTelemetry] = useState({
    os: 'Detecting...',
    userAgent: '',
    language: '',
    screenSize: '',
    arch: 'Detecting...'
  });

  const onTelemetryReadyRef = useRef(onTelemetryReady);

  useEffect(() => {
    onTelemetryReadyRef.current = onTelemetryReady;
  }, [onTelemetryReady]);

  useEffect(() => {
    const userAgent = navigator.userAgent;
    const language = navigator.language;
    const screenSize = `${window.screen.width}x${window.screen.height}`;
    
    let os = 'macOS (Likely)';
    if (userAgent.indexOf('Win') !== -1) os = 'Windows';
    if (userAgent.indexOf('Linux') !== -1) os = 'Linux';
    if (userAgent.indexOf('Android') !== -1) os = 'Android';
    if (userAgent.indexOf('iPhone') !== -1 || userAgent.indexOf('iPad') !== -1) os = 'iOS';

    let arch = 'Unknown';
    if (userAgent.indexOf('Intel') !== -1) arch = 'Intel x86_64';
    if (userAgent.indexOf('Apple') !== -1 || userAgent.indexOf('ARM') !== -1) arch = 'Apple Silicon (ARM64)';

    const telemetryData = { os, userAgent, language, screenSize, arch };
    setTelemetry(telemetryData);
    if (onTelemetryReadyRef.current) {
      onTelemetryReadyRef.current(telemetryData);
    }
  }, []);

  const getLocalizedOs = (osVal) => {
    if (osVal === 'Detecting...') return t('telemetry_detecting');
    if (osVal === 'macOS (Likely)') return t('telemetry_os_macos_likely');
    if (osVal === 'Windows') return t('telemetry_os_windows');
    if (osVal === 'Linux') return t('telemetry_os_linux');
    if (osVal === 'Android') return t('telemetry_os_android');
    if (osVal === 'iOS') return t('telemetry_os_ios');
    return osVal;
  };

  const getLocalizedArch = (archVal) => {
    if (archVal === 'Detecting...') return t('telemetry_detecting');
    if (archVal === 'Unknown') return t('telemetry_arch_unknown');
    if (archVal === 'Apple Silicon (ARM64)') return t('telemetry_arch_apple_silicon');
    if (archVal === 'Intel x86_64') return t('telemetry_arch_intel');
    return archVal;
  };

  return (
    <div className={`${styles['telemetry-info-card']} ${styles['glass-panel']}`} data-nosnippet>
      <div className={styles['card-header']}>
        <ShieldCheck size={28} className={styles['header-icon']} aria-hidden="true" />
        <h2>{t('telemetry_title')}</h2>
      </div>
      <p>{t('telemetry_desc')}</p>
      
      <div className={styles['telemetry-grid']}>
        <div className={styles['telemetry-row']}>
          <span className={styles['telemetry-label']}>{t('tel_os')}</span>
          <span className={styles['telemetry-value']}>{getLocalizedOs(telemetry.os)}</span>
        </div>
        <div className={styles['telemetry-row']}>
          <span className={styles['telemetry-label']}>{t('tel_arch')}</span>
          <span className={styles['telemetry-value']}>{getLocalizedArch(telemetry.arch)}</span>
        </div>
        <div className={styles['telemetry-row']}>
          <span className={styles['telemetry-label']}>{t('tel_locale')}</span>
          <span className={styles['telemetry-value']}>{telemetry.language}</span>
        </div>
        <div className={styles['telemetry-row']}>
          <span className={styles['telemetry-label']}>{t('tel_resolution')}</span>
          <span className={styles['telemetry-value']}>{telemetry.screenSize}</span>
        </div>
      </div>

      <div className={styles['security-guarantee']}>
        <Lock size={20} className={styles['guarantee-icon']} aria-hidden="true" />
        <span><strong>{t('telemetry_guarantee_title')}</strong> {t('telemetry_guarantee_body')}</span>
      </div>
    </div>
  );
}
