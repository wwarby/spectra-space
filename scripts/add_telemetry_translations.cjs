const fs = require('fs');

const telemetryTranslations = {
  en: {
    about_telemetry_desc: "Telemetry: We capture anonymous system information (macOS version, device, screen resolution) and scan metrics via Sentry to improve performance and stability. Zero personally identifiable information (no names, emails, IPs, file paths, or folder content) is ever collected.",
    about_privacy_link: "Privacy Policy & Telemetry Details"
  },
  zh: {
    about_telemetry_desc: "遥测：我们通过 Sentry 收集匿名系统信息（macOS 版本、设备、屏幕分辨率）和扫描指标，以提高性能和稳定性。绝对不会收集任何个人身份信息（不收集姓名、电子邮件、IP 地址、文件路径或文件夹内容）。",
    about_privacy_link: "隐私政策与遥测细节"
  },
  ja: {
    about_telemetry_desc: "テレメトリ：パフォーマンスと安定性の向上のため、Sentryを介して匿名のシステム情報（macOSバージョン、デバイス、画面解像度）およびスキャンメトリクスを収集します。個人を特定できる情報（名前、メールアドレス、IP、ファイルパス、またはフォルダの内容）は一切収集されません。",
    about_privacy_link: "プライバシーポリシーとテレメトリの詳細"
  },
  de: {
    about_telemetry_desc: "Telemetrie: Wir erfassen anonyme Systeminformationen (macOS-Version, Gerät, Bildschirmauflösung) und Scan-Metriken über Sentry, um Leistung und Stabilität zu verbessern. Es werden keinerlei personenbezogene Daten (keine Namen, E-Mails, IPs, Dateipfade oder Ordnerinhalte) erhoben.",
    about_privacy_link: "Datenschutzerklärung & Telemetrie-Details"
  },
  fr: {
    about_telemetry_desc: "Télémétrie : nous collectons des informations système anonymes (version macOS, appareil, résolution d'écran) et des mesures d'analyse via Sentry pour améliorer les performances et la stabilité. Aucune information personnellement identifiable (pas de nom, d'e-mail, d'IP, de chemin de fichier ou de contenu de dossier) n'est collectée.",
    about_privacy_link: "Politique de confidentialité et détails de télémétrie"
  },
  ko: {
    about_telemetry_desc: "원격 측정: 성능 및 안정성을 개선하기 위해 Sentry를 통해 익명의 시스템 정보(macOS 버전, 장치, 화면 해상도) 및 스캔 메트릭을 수집합니다. 개인 식별 정보(이름, 이메일, IP, 파일 경로 또는 폴더 내용 없음)는 전혀 수집되지 않습니다.",
    about_privacy_link: "개인정보 처리방침 및 원격 측정 세부 정보"
  },
  es: {
    about_telemetry_desc: "Telemetría: recopilamos información de sistema anónima (versión de macOS, dispositivo, resolución de pantalla) y métricas de escaneo a través de Sentry para mejorar el rendimiento y la estabilidad. No se recopila información de identificación personal (sin nombres, correos electrónicos, direcciones IP, rutas de archivos o contenido de carpetas).",
    about_privacy_link: "Política de privacidad y detalles de telemetría"
  },
  it: {
    about_telemetry_desc: "Telemetria: raccogliamo informazioni di sistema anonime (versione macOS, dispositivo, risoluzione dello schermo) e metriche di scansione tramite Sentry per migliorare le prestazioni e la stabilità. Non viene raccolta alcuna informazione di identificazione personale (nessun nome, e-mail, IP, percorso del file o contenuto della cartella).",
    about_privacy_link: "Informativa sulla privacy e dettagli di telemetria"
  },
  pt: {
    about_telemetry_desc: "Telemetria: coletamos informações anônimas do sistema (versão do macOS, dispositivo, resolução da tela) e métricas de varredura por meio do Sentry para melhorar o desempenho e a estabilidade. Nenhuma informação de identificação pessoal (sem nomes, e-mails, IPs, caminhos de arquivo ou conteúdo de pasta) é coletada.",
    about_privacy_link: "Política de privacidade e detalhes de telemetria"
  },
  ru: {
    about_telemetry_desc: "Телеметрия: мы собираем анонимную системную информацию (версию macOS, устройство, разрешение экрана) и показатели сканирования через Sentry для улучшения производительности и стабильности. Личная информация (имена, адреса электронной почты, IP-адреса, пути к файлам или содержимое папок) никогда не собирается.",
    about_privacy_link: "Политика конфиденциальности и сведения о телеметрии"
  },
  nl: {
    about_telemetry_desc: "Telemetrie: we verzamelen anonieme systeeminformatie (macOS-versie, apparaat, schermresolutie) en scanstatistieken via Sentry om de prestaties en stabiliteit te verbeteren. Er worden nooit persoonlijk identificeerbare gegevens (geen namen, e-mails, IP's, bestandspaden of mapinhoud) verzameld.",
    about_privacy_link: "Privacybeleid & Telemetrie details"
  }
};

const i18nPath = '/Users/wwarby/GIT/spectra-space/src/i18n.js';
let content = fs.readFileSync(i18nPath, 'utf8');

// Parse to get all language codes defined in translations
const vm = require('vm');
const codeToEval = content.replace(/export\s+function[\s\S]*$/, '') + '\ntranslations;';
const translations = vm.runInNewContext(codeToEval);
const languages = Object.keys(translations);

console.log(`Modifying ${languages.length} languages...`);

for (const lang of languages) {
  // Get translation or fall back to English
  const dict = telemetryTranslations[lang] || telemetryTranslations.en;
  
  // Find the quick_view line and append new keys
  const regex = new RegExp(`("${lang}"|${lang}):\\s*\\{[\\s\\S]*?\\s*"(quick_view|reveal_in_finder|open)"\\s*:\\s*"[^"]*?"\\s*\\}`, 'g');
  
  // Find match
  const match = content.match(regex);
  if (match) {
    const block = match[0];
    // We want to replace the closing `}` with:
    // `,\n    "about_telemetry_desc": "...",\n    "about_privacy_link": "..."\n  }`
    const escapedDesc = dict.about_telemetry_desc.replace(/"/g, '\\"');
    const escapedLink = dict.about_privacy_link.replace(/"/g, '\\"');
    
    const replacement = block.replace(/\s*\}\s*$/, `,\n    "about_telemetry_desc": "${escapedDesc}",\n    "about_privacy_link": "${escapedLink}"\n  }`);
    content = content.replace(block, replacement);
  } else {
    console.error(`[-] Failed to match block for language: ${lang}`);
  }
}

fs.writeFileSync(i18nPath, content, 'utf8');
console.log("[+] Success: All languages updated!");
