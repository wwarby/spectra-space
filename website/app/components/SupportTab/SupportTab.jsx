"use client";

import { useState, useEffect } from 'react';
import { FolderOpen, ShieldCheck, Lock, Send, CheckCircle, AlertCircle, X } from 'lucide-react';
import styles from './SupportTab.module.css';

export default function SupportTab({ t }) {
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formSubject, setFormSubject] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const [formStatus, setFormStatus] = useState('idle'); // idle | loading | success | error
  const [createdIssue, setCreatedIssue] = useState(null);
  const [attachments, setAttachments] = useState([]); // Array of { name, data (base64) }
  const [isDragging, setIsDragging] = useState(false);

  // Telemetry gathered automatically
  const [telemetry, setTelemetry] = useState({
    os: 'Detecting...',
    userAgent: '',
    language: '',
    screenSize: '',
    arch: 'Detecting...'
  });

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

    setTelemetry({
      os, userAgent, language, screenSize, arch
    });
  }, []);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files) {
      handleFiles(e.target.files);
    }
  };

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

  const removeAttachment = (index) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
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
  };

  return (
    <section className={styles['support-section']}>
      <div className={styles['support-header']}>
        <h1>{t('support_title')}</h1>
        <p>{t('support_subtitle')}</p>
      </div>

      <div className={styles['support-grid']}>
        <div className={`${styles['support-card']} ${styles['glass-panel']}`}>
          {formStatus === 'success' ? (
            <div className={`${styles['status-container']} ${styles['success-msg']}`}>
              <CheckCircle className={styles['status-icon']} size={48} />
              <h2>{t('form_success_title')}</h2>
              <p>{t('form_success')}</p>
              <button 
                className="btn btn-secondary btn-sm" 
                onClick={() => setFormStatus('idle')} 
                style={{ marginTop: '10px' }}
              >
                {t('form_success_btn')}
              </button>
            </div>
          ) : (
            <form onSubmit={handleFormSubmit} className={styles['support-form']}>
              <div className={styles['form-group']}>
                <label htmlFor="name">{t('form_name')}</label>
                <input 
                  type="text" 
                  id="name" 
                  value={formName} 
                  onChange={(e) => setFormName(e.target.value)} 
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
                  onChange={(e) => setFormEmail(e.target.value)} 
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
                  onChange={(e) => setFormSubject(e.target.value)} 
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
                  onChange={(e) => setFormMessage(e.target.value)} 
                  placeholder={t('placeholder_message')}
                />
              </div>

              <div className={styles['form-group']}>
                <label>{t('form_attachments')}</label>
                <div 
                  className={`${styles['drag-drop-zone']} ${isDragging ? styles.dragging : ''}`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => document.getElementById('file-input').click()}
                >
                  <FolderOpen size={24} />
                  <span>{t('drag_drop_text')}</span>
                  <input 
                    type="file" 
                    id="file-input" 
                    multiple 
                    accept="image/*,video/*,text/*,.log,.json" 
                    style={{ display: 'none' }} 
                    onChange={handleFileChange}
                  />
                </div>
                
                {attachments.length > 0 && (
                  <div className={styles['attachments-list']}>
                    {attachments.map((att, idx) => (
                      <div key={idx} className={styles['attachment-item']}>
                        <span className={styles['attachment-name']}>{att.name}</span>
                        <button 
                          type="button" 
                          className={styles['remove-att-btn']} 
                          onClick={() => removeAttachment(idx)}
                          aria-label="Remove attachment"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {formStatus === 'error' && (
                <div className={`${styles['status-container']} ${styles['error-msg']}`}>
                  <AlertCircle className={styles['status-icon']} size={20} />
                  <span>{t('form_error')}</span>
                </div>
              )}

              <button 
                type="submit" 
                className="btn btn-primary" 
                style={{ width: '100%' }}
                disabled={formStatus === 'loading'}
              >
                <Send size={16} />
                {formStatus === 'loading' ? t('form_submitting') : t('form_submit')}
              </button>
            </form>
          )}
        </div>

        <div className={`${styles['telemetry-info-card']} ${styles['glass-panel']}`}>
          <div className={styles['card-header']}>
            <ShieldCheck size={24} color="#10b981" />
            <h3>{t('telemetry_title')}</h3>
          </div>
          <p>{t('telemetry_desc')}</p>
          
          <div className={styles['telemetry-grid']}>
            <div className={styles['telemetry-row']}>
              <span className={styles['telemetry-label']}>{t('tel_os')}</span>
              <span className={styles['telemetry-value']}>{telemetry.os}</span>
            </div>
            <div className={styles['telemetry-row']}>
              <span className={styles['telemetry-label']}>{t('tel_arch')}</span>
              <span className={styles['telemetry-value']}>{telemetry.arch}</span>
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
            <Lock size={16} />
            <span><strong>{t('telemetry_guarantee_title')}</strong> {t('telemetry_guarantee_body')}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
