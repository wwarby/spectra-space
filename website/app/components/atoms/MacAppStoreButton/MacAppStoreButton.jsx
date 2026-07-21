import styles from './MacAppStoreButton.module.css';

export default function MacAppStoreButton({ lang = 'en', className = '', height = 40, dict, ...props }) {
  const badgeUrl = `/badges/app-store/${lang}.svg`;
  const label = dict?.['btn_get_app_store'] || 'Get SpectraSpace on App Store';

  return (
    <a
      href="https://apps.apple.com/app/id6779937344"
      target="_blank"
      rel="noopener noreferrer"
      className={`${styles.appStoreLink} ${className}`.trim()}
      style={{ height: `${height}px` }}
      aria-label={label}
      {...props}
    >
      <img
        src={badgeUrl}
        alt={label}
        width={Math.round(height * 3.9)}
        height={height}
        style={{ height: '100%', width: 'auto', display: 'block' }}
      />
    </a>
  );
}
