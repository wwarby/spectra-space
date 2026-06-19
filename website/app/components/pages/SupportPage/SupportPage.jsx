"use client";

import { useState, useRef, useEffect } from 'react';
import { FolderOpen, Send, CheckCircle, AlertCircle, X, LifeBuoy } from 'lucide-react';
import TelemetryCard from '../../molecules/TelemetryCard/TelemetryCard';
import Button from '../../atoms/Button/Button';
import styles from './SupportPage.module.css';

export default function SupportPage({ dict }) {
  const t = (key) => dict?.[key] || key;
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formSubject, setFormSubject] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const [formStatus, setFormStatus] = useState('idle'); // idle | loading | success | error
  const [createdIssue, setCreatedIssue] = useState(null);
  const [attachments, setAttachments] = useState([]); // Array of { name, data (base64) }
  const [isDragging, setIsDragging] = useState(false);
  const [telemetry, setTelemetry] = useState(null);
  const [honeypot, setHoneypot] = useState('');
  const mountTimeRef = useRef(0);

  useEffect(() => {
    mountTimeRef.current = Date.now();
  }, []);

  const handleFiles = (files) => {
    const allowedTypes = ['image/', 'video/', 'text/', 'application/json'];
    Array.from(files).forEach(file => {
      const isAllowed = allowedTypes.some(type => file.type.startsWith(type) || file.name.endsWith('.log'));
      if (!isAllowed) {
        alert(t('attachment_error_type_not_allowed') || "Only image, video, log, and text files are allowed.");
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (event) => {
        setAttachments(prev => [
          ...prev,
          { 
            name: file.name, 
            type: file.type || 'text/plain',
            data: event.target.result.split(',')[1] 
          }
        ]);
      };
      reader.readAsDataURL(file);
    });
  };

  const handle = {
    dragOver(e) {
      e.preventDefault();
      setIsDragging(true);
    },
    dragLeave(e) {
      e.preventDefault();
      setIsDragging(false);
    },
    drop(e) {
      e.preventDefault();
      setIsDragging(false);
      if (e.dataTransfer.files) {
        handleFiles(e.dataTransfer.files);
      }
    },
    fileChange(e) {
      if (e.target.files) {
        handleFiles(e.target.files);
      }
    },
    removeAttachment(index) {
      setAttachments(prev => prev.filter((_, i) => i !== index));
    },
    async submit(e) {
      e.preventDefault();
      if (honeypot) {
        setFormStatus('success');
        setFormName('');
        setFormEmail('');
        setFormSubject('');
        setFormMessage('');
        setAttachments([]);
        setHoneypot('');
        return;
      }

      // Check submission speed: reject if submitted in less than 2 seconds (typical of spam bots)
      const timeElapsed = Date.now() - mountTimeRef.current;
      if (timeElapsed < 2000) {
        setFormStatus('success');
        setFormName('');
        setFormEmail('');
        setFormSubject('');
        setFormMessage('');
        setAttachments([]);
        return;
      }
      setFormStatus('loading');

      try {
        const response = await fetch('/api/submit-issue', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: formName,
            email: formEmail,
            subject: formSubject,
            message: formMessage,
            telemetry,
            attachments
          })
        });

        const data = await response.json();

        if (response.ok && data.success) {
          setFormStatus('success');
          setCreatedIssue(data);
          setFormName('');
          setFormEmail('');
          setFormSubject('');
          setFormMessage('');
          setAttachments([]);
        } else {
          setFormStatus('error');
        }
      } catch (err) {
        console.error(err);
        setFormStatus('error');
      }
    },
    resetStatus() {
      setFormStatus('idle');
    },
    nameChange(e) {
      setFormName(e.target.value);
    },
    emailChange(e) {
      setFormEmail(e.target.value);
    },
    subjectChange(e) {
      setFormSubject(e.target.value);
    },
    messageChange(e) {
      setFormMessage(e.target.value);
    },
    triggerFileInput() {
      const fileInput = document.getElementById('file-input');
      if (fileInput) {
        fileInput.click();
      }
    },
    telemetryReady(data) {
      setTelemetry(data);
    },
    dragDropKeyDown(e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handle.triggerFileInput();
      }
    }
  };

  const attachmentElements = attachments.map((att, idx) => (
    <div key={idx} className={styles['attachment-item']}>
      <span className={styles['attachment-name']}>{att.name}</span>
      <button 
        type="button" 
        className={styles['remove-att-btn']} 
        onClick={() => handle.removeAttachment(idx)}
        aria-label={t('aria_remove_attachment')}
      >
        <X size={14} />
      </button>
    </div>
  ));

  return (
    <section className={styles['support-section']}>
      <div className={styles['support-header']}>
        <LifeBuoy className={`${styles['support-icon']} ${styles['icon-blue']}`} size={48} aria-hidden="true" />
        <h1>{t('support_title')}</h1>
        <p>{t('support_subtitle')}</p>
      </div>

      <div className={styles['support-grid']}>
        <div className={`${styles['support-card']} ${styles['glass-panel']}`} data-nosnippet>
          {formStatus === 'success' ? (
            <div className={`${styles['status-container']} ${styles['success-msg']}`}>
              <CheckCircle className={styles['status-icon']} size={48} aria-hidden="true" />
              <h2>{t('form_success_title')}</h2>
              <p>{t('form_success')}</p>
              <Button 
                variant="secondary" 
                size="sm" 
                className={styles['success-reset-btn']} 
                onClick={handle.resetStatus}
              >
                {t('form_success_btn')}
              </Button>
            </div>
          ) : (
            <form onSubmit={handle.submit} className={styles['support-form']}>
              {/* Honeypot field for spam prevention */}
              <div className={styles['hidden-honeypot']} aria-hidden="true">
                <label htmlFor="website_url">Website URL</label>
                <input 
                  type="text" 
                  id="website_url" 
                  tabIndex="-1" 
                  value={honeypot} 
                  onChange={(e) => setHoneypot(e.target.value)} 
                  autoComplete="off" 
                />
              </div>

              <div className={styles['form-group']}>
                <label htmlFor="name">{t('form_name')}</label>
                <input 
                  type="text" 
                  id="name" 
                  value={formName} 
                  onChange={handle.nameChange} 
                  placeholder={t('placeholder_name')}
                />
              </div>
              <div className={styles['form-group']}>
                <label htmlFor="email">{t('form_email')} *</label>
                <input 
                  type="email" 
                  id="email" 
                  required 
                  value={formEmail} 
                  onChange={handle.emailChange} 
                  placeholder={t('placeholder_email')}
                />
              </div>
              <div className={styles['form-group']}>
                <label htmlFor="subject">{t('form_subject')} *</label>
                <input 
                  type="text" 
                  id="subject" 
                  required 
                  value={formSubject} 
                  onChange={handle.subjectChange} 
                  placeholder={t('placeholder_subject')}
                />
              </div>
              <div className={styles['form-group']}>
                <label htmlFor="message">{t('form_message')} *</label>
                <textarea 
                  id="message" 
                  required 
                  rows={6}
                  value={formMessage} 
                  onChange={handle.messageChange} 
                  placeholder={t('placeholder_message')}
                />
              </div>

              <div className={styles['form-group']}>
                <label>{t('form_attachments')}</label>
                <div 
                  className={`${styles['drag-drop-zone']} ${isDragging ? styles.dragging : ''}`}
                  onDragOver={handle.dragOver}
                  onDragLeave={handle.dragLeave}
                  onDrop={handle.drop}
                  onClick={handle.triggerFileInput}
                  role="button"
                  tabIndex={0}
                  onKeyDown={handle.dragDropKeyDown}
                  aria-label={t('drag_drop_text')}
                >
                  <FolderOpen size={24} aria-hidden="true" />
                  <span>{t('drag_drop_text')}</span>
                  <input 
                    type="file" 
                    id="file-input" 
                    multiple 
                    accept="image/*,video/*,text/*,.log,.json" 
                    style={{ display: 'none' }} 
                    onChange={handle.fileChange}
                  />
                </div>
                
                {attachments.length > 0 && (
                  <div className={styles['attachments-list']}>
                    {attachmentElements}
                  </div>
                )}
              </div>

              {formStatus === 'error' && (
                <div className={`${styles['status-container']} ${styles['error-msg']}`}>
                  <AlertCircle className={styles['status-icon']} size={20} aria-hidden="true" />
                  <span>{t('form_error')}</span>
                </div>
              )}

              <Button 
                type="submit" 
                variant="primary" 
                className={styles['submit-btn']} 
                disabled={formStatus === 'loading'}
              >
                <Send size={16} aria-hidden="true" />
                {formStatus === 'loading' ? t('form_submitting') : t('form_submit')}
              </Button>
            </form>
          )}
        </div>

        <TelemetryCard t={t} onTelemetryReady={handle.telemetryReady} />
      </div>
    </section>
  );
}
