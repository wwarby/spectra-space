const fs = require('fs');
const path = require('path');

// 1. In-app translations for the 8 missing languages
const missingInApp = {
  bn: {
    welcome_tagline: "আপনার স্টোরেজ স্পেস কী ব্যবহার করছে তা সন্ধান করুন।",
    select_folder: "একটি ফোল্ডার নির্বাচন করুন এবং স্ক্যান করুন",
    scan_disk: "সম্পূর্ণ হার্ড ড্রাইভ স্ক্যান করুন",
    cancel_scan: "স্ক্যান বাতিল করুন",
    scanning_disk: "ডিস্ক স্পেস স্ক্যান করা হচ্ছে...",
    scanned_folder: "স্ক্যান করা ফোল্ডার:",
    items_processed: "টপ লেভেল আইটেম প্রক্রিয়াজাত করা হয়েছে:",
    files_found: "ফাইল পাওয়া গেছে",
    space_computed: "হিসাবকৃত স্পেস",
    back: "ফিরে যান",
    folder_empty: "ফোল্ডার খালি",
    storage_breakdown: "স্টোরেজ ব্রেকডাউন",
    no_files: "কোনো ফাইল পাওয়া যায়নি।",
    item_details: "আইটেমের বিবরণ",
    selected_items: "নির্বাচিত আইটেম",
    folder: "ফোল্ডার",
    file: "فাইল",
    move_to_trash: "ট্র্যাশে সরান",
    move_items_to_trash: "{count}টি আইটেম ট্র্যাশে সরান",
    disk_free: "ডিস্ক স্পেস:",
    disk_free_bytes: "{total} এর মধ্যে {free} খালি ({percent}% খালি)",
    confirm_trash_title: "ট্র্যাশে সরান",
    confirm_trash_single: "আপনি কি নিশ্চিত যে আপনি \"{name}\" ট্র্যাশে সরাতে চান?",
    confirm_trash_multiple: "আপনি কি নিশ্চিত যে আপনি নির্বাচিত {count}টি আইটেম ট্র্যাশে সরাতে চান?",
    cancel: "বাতিল করুন",
    confirm: "নিশ্চিত করুন",
    about_title: "SpectraSpace সম্পর্কে",
    about_version: "সংস্করণ",
    about_description: "macOS এর জন্য একটি দ্রুত, সুন্দর এবং স্বজ্ঞাত ডিস্ক স্পেস ভিজ্যুয়ালাইজার।",
    about_credits: "Tauri, React এবং Rust দিয়ে তৈরি।",
    items_count: "{count}টি আইটেম",
    item_count: "১টি আইটেম",
    total_size: "মোট সাইজ",
    media: "মিডিয়া",
    document: "নথি",
    archive: "আর্কাইভ",
    code: "কোড",
    system: "সিস্টেম",
    other: "অন্যান্য",
    scan_home: "হোম ডিরেক্টরি স্ক্যান করুন",
    upgrade_to_pro: "প্রো-তে আপগ্রেড করুন",
    pro_badge: "PRO",
    upgrade_desc: "বার্ষিক সাবস্ক্রিপশন সহ কাস্টม ফোল্ডার নির্বাচন এবং সম্পূর্ণ ড্রাইভ স্ক্যানিং আনলক করুন।",
    upgrade_button: "প্রো সাবস্ক্রাইব করুন",
    upgrade_success_title: "প্রো-তে স্বাগতম!",
    upgrade_success_desc: "আপগ্রেড করার জন্য ধন্যবাদ! কাস্টম ফোল্ডার নির্বাচন এবং সম্পূর্ণ ডিস্ক স্ক্যানিং এখন আনলক করা হয়েছে।"
  },
  gu: {
    welcome_tagline: "શોધો કે તમારી સ્ટોરેજ સ્પેસ શું વાપરી રહ્યું છે.",
    select_folder: "ફોલ્ડર પસંદ કરો અને સ્કેન કરો",
    scan_disk: "આખી હાર્ડ ડ્રાઇવ સ્કેન કરો",
    cancel_scan: "સ્કેન રદ કરો",
    scanning_disk: "ડિસ્ક સ્પેસ સ્કેન થઈ રહી છે...",
    scanned_folder: "સ્કેન કરેલ ફોલ્ડર:",
    items_processed: "પ્રોસેસ થયેલ ટોપ લેવલ આઇટમ્સ:",
    files_found: "મળેલ ફાઇલો",
    space_computed: "ગણતરી કરેલ સ્પેસ",
    back: "પાછા જાઓ",
    folder_empty: "ફોલ્ડર ખાલી છે",
    storage_breakdown: "સ્ટોરેજ વિગતો",
    no_files: "કોઈ ફાઇલો મળી નથી.",
    item_details: "આઇટમ વિગતો",
    selected_items: "પસંદ કરેલ આઇટમ્સ",
    folder: "ફોલ્ડર",
    file: "ફાઇલ",
    move_to_trash: "ટ્રેશમાં ખસેડો",
    move_items_to_trash: "{count} આઇટમ્સ ટ્રેશમાં ખસેડો",
    disk_free: "ડિસ્ક સ્પેસ:",
    disk_free_bytes: "{total} માંથી {free} ખાલી ({percent}% ખાલી)",
    confirm_trash_title: "ટ્રેશમાં ખસેડો",
    confirm_trash_single: "શું vanity \"{name}\" ને ટ્રેશમાં ખસેડવા માંગો છો?",
    confirm_trash_multiple: "શું તમે ખરેખર પસંદ કરેલ {count} આઇટમ્સને ટ્રેશમાં ખસેડવા માંગો છો?",
    cancel: "રદ કરો",
    confirm: "પુષ્ટિ કરો",
    about_title: "SpectraSpace વિશે",
    about_version: "સંસ્કરણ",
    about_description: "macOS માટે ઝડપી, સુંદર અને સાહજિક ડિસ્ક સ્પેસ વિઝ્યુઅલાઈઝર.",
    about_credits: "Tauri, React અને Rust વડે બનાવેલ.",
    items_count: "{count} આઇટમ્સ",
    item_count: "૧ આઇટમ",
    total_size: "કુલ કદ",
    media: "મીડિયા",
    document: "દસ્તાવેજ",
    archive: "આર્કાઇવ",
    code: "કોડ",
    system: "સિસ્ટમ",
    other: "અન્ય",
    scan_home: "હોમ ડિરેક્ટરી સ્કેન કરો",
    upgrade_to_pro: "પ્રો પર અપગ્રેડ કરો",
    pro_badge: "PRO",
    upgrade_desc: "વાર્ષિક સબ્સ્ક્રિપ્શન સાથે કસ્ટમ ફોલ્ડર પસંદગી અને આખી ડ્રાઇવ સ્કેનિંગ અનલોક કરો.",
    upgrade_button: "પ્રો સબ્સ્ક્રાઇબ કરો",
    upgrade_success_title: "પ્રોમાં સ્વાગત છે!",
    upgrade_success_desc: "અપગ્રેડ કરવા બદલ આભાર! કસ્ટમ ફોલ્ડર પસંદગી અને આખી ડિસ્ક સ્કેનિંગ હવે અનલોક થઈ ગઈ છે."
  },
  kn: {
    welcome_tagline: "ನಿಮ್ಮ ಶೇಖರಣಾ ಸ್ಥಳವನ್ನು ಯಾವುದು ಬಳಸುತ್ತಿದೆ ಎಂಬುದನ್ನು ಕಂಡುಕೊಳ್ಳಿ.",
    select_folder: "ಫೋಲ್ಡರ್ ಆಯ್ಕೆಮಾಡಿ ಮತ್ತು ಸ್ಕ್ಯಾನ್ ಮಾಡಿ",
    scan_disk: "ಸಂಪೂರ್ಣ ಹಾರ್ಡ್ ಡ್ರೈವ್ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ",
    cancel_scan: "ಸ್ಕ್ಯಾನ್ ರದ್ದುಗೊಳಿಸಿ",
    scanning_disk: "ಡಿಸ್ಕ್ ಸ್ಥಳವನ್ನು ಸ್ಕ್ಯಾನ್ ಮಾಡಲಾಗುತ್ತಿದೆ...",
    scanned_folder: "ಸ್ಕ್ಯಾನ್ ಮಾಡಲಾದ ಫೋಲ್ಡರ್:",
    items_processed: "ಸಂಸ್ಕರಿಸಿದ ಉನ್ನत ಮಟ್ಟದ ಐಟಂಗಳು:",
    files_found: "ಕಂಡುಬಂದ ಫೈಲ್‌ಗಳು",
    space_computed: "ಲೆಕ್ಕಹಾಕಿದ ಸ್ಥಳ",
    back: "ಹಿಂದಕ್ಕೆ",
    folder_empty: "ಫೋಲ್ಡರ್ ಖಾಲಿ ಇದೆ",
    storage_breakdown: "ಶೇಖರಣಾ ವಿಭಜನೆ",
    no_files: "ಯಾವುದೇ ಫೈಲ್‌ಗಳು ಕಂಡುಬಂದಿಲ್ಲ.",
    item_details: "ಐಟಂ ವಿವರಗಳು",
    selected_items: "ಆಯ್ದ ಐಟಂಗಳು",
    folder: "ಫೋಲ್ಡರ್",
    file: "ಫೈಲ್",
    move_to_trash: "ಕಸದ ಬುಟ್ಟಿಗೆ ಸರಿಸಿ",
    move_items_to_trash: "{count} ಐಟಂಗಳನ್ನು ಕಸದ ಬುಟ್ಟಿಗೆ ಸರಿಸಿ",
    disk_free: "ಡಿಸ್ಕ್ ಸ್ಥಳ:",
    disk_free_bytes: "{total} ರಲ್ಲಿ {free} ಮುಕ್ತವಾಗಿದೆ ({percent}% ಮುಕ್ತ)",
    confirm_trash_title: "ಕಸದ ಬುಟ್ಟಿಗೆ ಸರಿಸಿ",
    confirm_trash_single: "ನೀವು ಖಚಿತವಾಗಿ \"{name}\" ಅನ್ನು ಕಸದ ಬುಟ್ಟಿಗೆ ಸರಿಸಲು ಬಯಸುವಿರಾ?",
    confirm_trash_multiple: "ನೀವು ಖಚಿತವಾಗಿ ಆಯ್ದ {count} ಐಟಂಗಳನ್ನು ಕಸದ ಬುಟ್ಟಿಗೆ ಸರಿಸಲು ಬಯಸುವಿರಾ?",
    cancel: "ರದ್ದುಗೊಳಿಸಿ",
    confirm: "ಖಚಿತಪಡಿಸಿ",
    about_title: "SpectraSpace ಕುರಿತು",
    about_version: "ಆವೃತ್ತಿ",
    about_description: "macOS ಗಾಗಿ ವೇಗದ, ಸುಂದರ ಮತ್ತು ಅರ್ಥಗರ್ಭಿತ ಡಿಸ್ಕ್ ಸ್ಥಳ ದೃಶ್ಯೀಕರಣ ಸಾಧನ.",
    about_credits: "Tauri, React ಮತ್ತು Rust ನಿಂದ ನಿರ್ಮಿಸಲಾಗಿದೆ.",
    items_count: "{count} ಐಟಂಗಳು",
    item_count: "೧ ಐಟಂ",
    total_size: "ಒಟ್ಟು ಗಾತ್ರ",
    media: "ಮಾಧ್ಯಮ",
    document: "ದಸ್ತಾವೇಜು",
    archive: "ಆರ್ಕೈವ್",
    code: "ಕೋಡ್",
    system: "ವ್ಯವಸ್ಥೆ",
    other: "ಇತರ",
    scan_home: "ಹೋಮ್ ಡೈರೆಕ್ಟರಿ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ",
    upgrade_to_pro: "ಪ್ರೊಗೆ ಅಪ್‌ಗ್ರೇಡ್ ಮಾಡಿ",
    pro_badge: "PRO",
    upgrade_desc: "ವಾರ್ಷಿಕ ಚಂದಾದಾರಿಕೆಯೊಂದಿಗೆ ಕಸ್ಟಮ್ ಫೋಲ್ಡರ್ ಆಯ್ಕೆ ಮತ್ತು ಸಂಪೂರ್ಣ ಡ್ರೈವ್ ಸ್ಕ್ಯಾನಿಂಗ್ ಅನ್ಲಾಕ್ ಮಾಡಿ.",
    upgrade_button: "ಪ್ರೊಗೆ ಚಂದಾದಾರರಾಗಿ",
    upgrade_success_title: "ಪ್ರೊಗೆ ಸುಸ್ವಾಗತ!",
    upgrade_success_desc: "ಅಪ್‌ಗ್ರೇಡ್ ಮಾಡಿದ್ದಕ್ಕಾಗಿ ಧನ್ಯವಾದಗಳು! ಕಸ್ಟಮ್ ಫೋಲ್ಡರ್ ಆಯ್ಕೆ ಮತ್ತು ಸಂಪೂರ್ಣ ಡಿಸ್ಕ್ ಸ್ಕ್ಯಾನಿಂಗ್ ಈಗ ಅನ್‌ಲಾಕ್ ಆಗಿದೆ."
  },
  ml: {
    welcome_tagline: "നിങ്ങളുടെ സ്റ്റോറേജ് സ്പേസ് എന്തിനാണ് ഉപയോഗിക്കുന്നതെന്ന് കണ്ടെത്തുക.",
    select_folder: "ഒരു ഫോൾഡർ തിരഞ്ഞെടുത്ത് സ്കാൻ ചെയ്യുക",
    scan_disk: "മുഴുവൻ ഹാർഡ് ഡ്രൈവും സ്കാൻ ചെയ്യുക",
    cancel_scan: "സ്കാൻ റദ്ദാക്കുക",
    scanning_disk: "ഡിസ്ക് സ്പേസ് സ്കാൻ ചെയ്യുന്നു...",
    scanned_folder: "സ്കാൻ ചെയ്ത ഫോൾഡർ:",
    items_processed: "പ്രോസസ്സ് ചെയ്ത ഉയർന്ന ലെവൽ ഇനങ്ങൾ:",
    files_found: "കണ്ടെത്തിയ ഫയലുകൾ",
    space_computed: "കണക്കാക്കിയ സ്ഥലം",
    back: "പിന്നോട്ട്",
    folder_empty: "ഫോൾഡർ ശൂന്യമാണ്",
    storage_breakdown: "സ്റ്റോറേജ് വിവരങ്ങൾ",
    no_files: "ഫയലുകളൊന്നും കണ്ടെത്തിയില്ല.",
    item_details: "ഇനത്തിന്റെ വിവരങ്ങൾ",
    selected_items: "തിരഞ്ഞെടുത്ത ഇനങ്ങൾ",
    folder: "ഫോൾഡർ",
    file: "ഫയൽ",
    move_to_trash: "ട്രാഷിലേക്ക് മാറ്റുക",
    move_items_to_trash: "{count} ഇനങ്ങൾ ട്രാഷിലേക്ക് മാറ്റുക",
    disk_free: "ഡിസ്ക് സ്പേസ്:",
    disk_free_bytes: "{total}-ൽ {free} ബാക്കിയുണ്ട് ({percent}% ബാക്കി)",
    confirm_trash_title: "ട്രാഷിലേക്ക് മാറ്റുക",
    confirm_trash_single: "\"{name}\" ട്രാഷിലേക്ക് മാറ്റാൻ നിങ്ങൾക്ക് ഉറപ്പാണോ?",
    confirm_trash_multiple: "തിരഞ്ഞെടുത്ത {count} ഇനങ്ങൾ ട്രാഷിലേക്ക് മാറ്റാൻ നിങ്ങൾക്ക് ഉറപ്പാണോ?",
    cancel: "റദ്ദാക്കുക",
    confirm: "സ്ഥിരീകരിക്കുക",
    about_title: "SpectraSpace-നെ കുറിച്ച്",
    about_version: "പതിപ്പ്",
    about_description: "macOS-നായുള്ള വേഗതയേറിയതും മനോഹരവുമായ ഒരു ഡിസ്ക് സ്പേസ് വിഷ്വലൈസർ.",
    about_credits: "Tauri, React, Rust എന്നിവ ഉപയോഗിച്ച് നിർമ്മിച്ചത്.",
    items_count: "{count} ഇനങ്ങൾ",
    item_count: "1 ഇനം",
    total_size: "മൊത്തം വലിപ്പം",
    media: "മീഡിയ",
    document: "പ്രമാണം",
    archive: "ആർക്കൈവ്",
    code: "കോഡ്",
    system: "സിസ്റ്റം",
    other: "മറ്റുള്ളവ",
    scan_home: "ഹോം ഡയറക്ടറി സ്കാൻ ചെയ്യുക",
    upgrade_to_pro: "പ്രോയിലേക്ക് അപ്‌ഗ്രേഡ് ചെയ്യുക",
    pro_badge: "PRO",
    upgrade_desc: "വാർഷിക സബ്‌സ്‌ക്രിപ്‌ഷനിലൂടെ ഇഷ്‌ടാനുസൃത ഫോൾഡർ തിരഞ്ഞെടുക്കലും മുഴുവൻ ഡ്രൈവ് സ്‌കാനിംഗും അൺലോക്ക് ചെയ്യുക.",
    upgrade_button: "പ്രോ സബ്‌സ്‌ക്രൈബ് ചെയ്യുക",
    upgrade_success_title: "പ്രോയിലേക്ക് സ്വാഗതം!",
    upgrade_success_desc: "അപ്‌ഗ്രേഡ് ചെയ്തതിന് നന്ദി! ഇഷ്‌ടാനുസൃത ഫോൾഡർ തിരഞ്ഞെടുക്കലും മുഴുവൻ ഡിസ്‌ക് സ്‌കാനിംഗും ഇപ്പോൾ അൺലോക്ക് ചെയ്‌തിരിക്കുന്നു."
  },
  mr: {
    welcome_tagline: "तुमची स्टोरेज जागा काय वापरत आहे ते शोधा.",
    select_folder: "फोल्डर निवडा आणि स्कॅन करा",
    scan_disk: "संपूर्ण हार्ड ड्राइव्ह स्कॅन करा",
    cancel_scan: "स्कॅन रद्द करा",
    scanning_disk: "डिसक जागा स्कॅन करत आहे...",
    scanned_folder: "स्कॅन केलेले फोल्डर:",
    items_processed: "प्रक्रिया केलेल्या उच्च-स्तरीय वस्तू:",
    files_found: "सापडलेल्या फायली",
    space_computed: "मोजलेली जागा",
    back: "मागे",
    folder_empty: "फोल्डर रिकामे आहे",
    storage_breakdown: "स्टोरेज तपशील",
    no_files: "कोणत्याही फायली सापडल्या नाहीत.",
    item_details: "आयटम तपशील",
    selected_items: "निवडलेले आयटम",
    folder: "फोल्डर",
    file: "फाइल",
    move_to_trash: "कचरापेटीत टाका",
    move_items_to_trash: "{count} आयटम कचरापेटीत टाका",
    disk_free: "डिसक जागा:",
    disk_free_bytes: "{total} पैकी {free} मोकळी आहे ({percent}% मोकळी)",
    confirm_trash_title: "कचरापेटीत टाका",
    confirm_trash_single: "तुम्हाला नक्की \"{name}\" कचरापेटीत टाकायचे आहे का?",
    confirm_trash_multiple: "तुम्हाला नक्की निवडलेले {count} आयटम कचरापेटीत टाकायचे आहेत का?",
    cancel: "रद्द करा",
    confirm: "नक्की करा",
    about_title: "SpectraSpace बद्दल",
    about_version: "आवृत्ती",
    about_description: "macOS साठी एक जलद, सुंदर आणि अंतर्ज्ञानी डिसक जागा व्हिज्युअलायझर.",
    about_credits: "Tauri, React आणि Rust ने बनवलेले.",
    items_count: "{count} आयटम",
    item_count: "१ आयटम",
    total_size: "एकूण आकार",
    media: "मीडिया",
    document: "दस्तऐवज",
    archive: "आर्काइव्ह",
    code: "कोड",
    system: "सिस्टम",
    other: "इतर",
    scan_home: "होम डिरेक्टरी स्कॅन करा",
    upgrade_to_pro: "प्रो वर अपग्रेड करा",
    pro_badge: "PRO",
    upgrade_desc: "वार्षिक वर्गणीसह सानुकूल फोल्डर निवड आणि संपूर्ण ड्राइव्ह स्कॅनिंग अनलॉक करा.",
    upgrade_button: "प्रोचे सदस्य व्हा",
    upgrade_success_title: "प्रो मध्ये आपले स्वागत आहे!",
    upgrade_success_desc: "अपग्रेड केल्याबद्दल धन्यवाद! सानुकूल फोल्डर निवड आणि संपूर्ण डिस्क स्कॅनिंग आता अनलॉक झाले आहे."
  },
  or: {
    welcome_tagline: "ଆପଣଙ୍କର ଷ୍ଟୋରେଜ୍ ସ୍ପେସ୍ କଣ ବ୍ୟବହାର କରୁଛି ତାହା ସନ୍ଧାନ କରନ୍ତୁ।",
    select_folder: "ଏକ ଫୋଲ୍ଡର୍ ଚୟନ କରନ୍ତୁ ଏବଂ ସ୍କାନ୍ କରନ୍ତୁ",
    scan_disk: "ସମ୍ପୂର୍ଣ୍ଣ ହାର୍ଡ ଡ୍ରାଇଭ୍ ସ୍କାନ୍ କରନ୍ତୁ",
    cancel_scan: "ସ୍କାନ୍ ବାତିଲ୍ କରନ୍ତୁ",
    scanning_disk: "ଡିସ୍କ ସ୍ପେସ୍ ସ୍କାନ୍ କରାଯାଉଛି...",
    scanned_folder: "ସ୍କାନ୍ ହୋଇଥିବା ଫୋଲ୍ଡର୍:",
    items_processed: "ପ୍ରକ୍ରିୟାକୃତ ଶୀର୍ଷ ସ୍ତରର ଆଇଟମ୍:",
    files_found: "ଫାଇଲ୍ ମିଳିଲା",
    space_computed: "ହିସାବ ହୋଇଥିବା ସ୍ପେସ୍",
    back: "ଫେରିଯାଆନ୍ତು",
    folder_empty: "ଫୋଲ୍ଡର୍ ଖାଲି ଅଛି",
    storage_breakdown: "ଷ୍ଟୋରେଜ୍ ବିଭାଜନ",
    no_files: "କୌଣସି ଫାଇଲ୍ ମିଳିଲା ନାହିଁ।",
    item_details: "ଆଇଟମ୍ ବିବରଣୀ",
    selected_items: "ଚୟନିତ ଆଇଟମ୍",
    folder: "ଫୋଲ୍ଡର୍",
    file: "ଫାଇଲ୍",
    move_to_trash: "ଟ୍ରାସକୁ ପଠାନ୍ତୁ",
    move_items_to_trash: "{count} ଆଇଟମକୁ ଟ୍ରାସକୁ ପଠାନ୍ତୁ",
    disk_free: "ଡିସ୍କ ସ୍ପេସ୍:",
    disk_free_bytes: "{total} ରୁ {free} ଖାଲି ଅଛି ({percent}% ଖାଲି)",
    confirm_trash_title: "ଟ୍ରାସକୁ ପଠାନ୍ତୁ",
    confirm_trash_single: "ଆପଣ ନିଶ୍ଚିତ କି \"{name}\" କୁ ଟ୍ରାସକୁ ପଠାଇବାକୁ 차ାହାଁନ୍ତି?",
    confirm_trash_multiple: "ଆପଣ ନିଶ୍ଚିତ କି ଚୟਨିତ {count} ଆଇଟମକୁ ଟ୍ରାସକୁ ପଠାଇବାକୁ ଚାହାଁନ୍ତି?",
    cancel: "ବାତିល୍",
    confirm: "ନିଶ୍ଚିତ କରନ୍ତୁ",
    about_title: "SpectraSpace ବିଷୟରେ",
    about_version: "ସଂସ୍କରଣ",
    about_description: "macOS ପାଇଁ ଏକ ଦ୍ରୁତ, ସୁନ୍ଦર ଏବং ସହଜ ଡିସ୍କ ସ୍ପેସ୍ ଭିଜୁଆଲାଇଜର୍।",
    about_credits: "Tauri, React ଏବଂ Rust ସହିତ ନିର୍ମିତ।",
    items_count: "{count} ଆଇଟମ୍",
    item_count: "୧ ଆଇଟମ୍",
    total_size: "ମୋଟ ସାଇଜ୍",
    media: "ମିଡିଆ",
    document: "ଦଲିଲ",
    archive: "ଆର୍କାଇଭ୍",
    code: "କୋଡ୍",
    system: "ସିଷ୍ଟମ୍",
    other: "ଅନ୍ୟାନ୍ય",
    scan_home: "ହୋମ୍ ଡିରେକ୍ଟୋରୀ ସ୍କାନ୍ କରନ୍ତୁ",
    upgrade_to_pro: "ପ୍ରོ କୁ ଅପଗ୍ରେଡ୍ କରନ୍ତୁ",
    pro_badge: "PRO",
    upgrade_desc: "ବାର୍ଷିକ ସଦସ୍ୟତା ସହିତ କଷ୍ଟମ୍ ଫୋଲ୍ଡର୍ ଚୟନ ଏବଂ ସମ୍ପୂର୍ଣ୍ଣ ଡ୍ରାଇଭ୍ ସ୍କାନିଂ ଅନଲକ୍ କରନ୍ତୁ।",
    upgrade_button: "ପ୍ରୋ ସବସ୍କ୍ରਾਈବ୍ କରନ୍ତୁ",
    upgrade_success_title: "ପ୍ରୋ କୁ ସ୍ଵାଗତ!",
    upgrade_success_desc: "ଅପଗ્રેଡ୍ କରିଥିବାରୁ ଧନ୍ୟବାද! କଷ୍ଟମ୍ ଫୋଲ୍ଡର୍ ଚୟନ ଏବଂ ସମ୍ପୂର୍ଣ୍ଣ ଡିସ୍କ ସ୍କାନିଂ ବର୍ତ୍ତମାନ ଅନଲକ୍ ହୋଇଛି।"
  },
  pa: {
    welcome_tagline: "ਲੱਭੋ ਕਿ ਤੁਹਾਡੀ ਸਟੋਰੇਜ ਸਪੇਸ ਕੌਣ ਵਰਤ ਰਿਹਾ ਹੈ।",
    select_folder: "ਇੱਕ ਫੋਲਡਰ ਚੁਣੋ ਅਤੇ ਸਕੈਨ ਕਰੋ",
    scan_disk: "ਸਾਰੀ ਹਾਰਡ ਡਰਾਈਵ ਸਕੈਨ ਕਰੋ",
    cancel_scan: "ਸਕੈਨ ਰੱਦ ਕਰੋ",
    scanning_disk: "ਡਿਸਕ ਸਪੇਸ ਸਕੈਨ ਕੀਤੀ ਜਾ ਰਹੀ ਹੈ...",
    scanned_folder: "ਸਕੈਨ ਕੀਤਾ ਫੋਲਡਰ:",
    items_processed: "ਪ੍ਰੋਸੈਸ ਕੀਤੀਆਂ ਮੁੱਖ ਚੀਜ਼ਾਂ:",
    files_found: "ਫਾਈਲਾਂ ਮਿਲੀਆਂ",
    space_computed: "ਹਿਸਾਬ ਲਗਾਈ ਸਪੇਸ",
    back: "ਪਿੱਛੇ",
    folder_empty: "ਫੋਲਡਰ ਖਾਲੀ ਹੈ",
    storage_breakdown: "ਸਟੋਰੇਜ ਵੇਰਵਾ",
    no_files: "ਕੋਈ ਫਾਈਲ ਨਹੀਂ ਮਿਲੀ।",
    item_details: "ਚੀਜ਼ ਦੇ ਵੇਰਵੇ",
    selected_items: "ਚੁਣੀਆਂ ਹੋਈਆਂ ਚੀਜ਼ਾਂ",
    folder: "ਫੋਲਡਰ",
    file: "ਫਾਈਲ",
    move_to_trash: "ਰੱਦੀ ਵਿੱਚ ਭੇਜੋ",
    move_items_to_trash: "{count} ਚੀਜ਼ਾਂ ਰੱਦੀ ਵਿੱਚ ਭੇਜੋ",
    disk_free: "ਡਿਸਕ ਸਪੇਸ:",
    disk_free_bytes: "{total} ਵਿੱਚੋਂ {free} ਖਾਲੀ ਹੈ ({percent}% ਖਾਲੀ)",
    confirm_trash_title: "ਰੱਦੀ ਵਿੱਚ ਭੇਜੋ",
    confirm_trash_single: "ਕੀ ਤੁਸੀਂ ਯਕੀਨਨ \"{name}\" ਨੂੰ ਰੱਦੀ ਵਿੱਚ ਭੇਜਣਾ ਚਾਹੁੰਦੇ ਹੋ?",
    confirm_trash_multiple: "ਕੀ ਤੁਸੀਂ ਯਕੀਨਨ ਚੁਣੀਆਂ ਹੋਈਆਂ {count} ਚੀਜ਼ਾਂ ਨੂੰ ਰੱਦੀ ਵਿੱਚ ਭੇਜਣਾ ਚਾਹੁੰਦੇ ਹੋ?",
    cancel: "ਰੱਦ ਕਰੋ",
    confirm: "ਪੁਸ਼ਟੀ ਕਰੋ",
    about_title: "SpectraSpace ਬਾਰੇ",
    about_version: "ਵਰਜ਼ਨ",
    about_description: "macOS ਲਈ ਇੱਕ ਤੇਜ਼, ਸੁੰਦਰ ਅਤੇ ਆਸਾਨ ਡਿਸਕ ਸਪੇਸ ਵਿਜ਼ੂਅਲਾਈਜ਼ਰ।",
    about_credits: "Tauri, React ਅਤੇ Rust ਨਾਲ ਬਣਾਇਆ ਗਿਆ।",
    items_count: "{count} ਚੀਜ਼ਾਂ",
    item_count: "੧ ਚੀਜ਼",
    total_size: "ਕੁੱਲ ਸਾਈਜ਼",
    media: "ਮੀਡੀਆ",
    document: "ਦਸਤਾਵੇਜ਼",
    archive: "ਆਰਕਾਈਵ",
    code: "ਕੋਡ",
    system: "ਸਿਸਟਮ",
    other: "ਹੋਰ",
    scan_home: "ਹੋਮ ਡਾਇਰੈਕਟਰੀ ਸਕੈਨ ਕਰੋ",
    upgrade_to_pro: "ਪ੍ਰੋ ਵਿੱਚ ਅੱਪਗ੍ਰੇਡ ਕਰੋ",
    pro_badge: "PRO",
    upgrade_desc: "ਸਾਲਾਨਾ ਗਾਹਕੀ ਦੇ ਨਾਲ ਕਸਟਮ ਫੋਲਡਰ ਚੋਣ ਅਤੇ ਸਾਰੀ ਡਰਾਈਵ ਸਕੈนਿੰਗ ਅਨਲੌक ਕਰੋ।",
    upgrade_button: "ਪ੍ਰੋ ਦੀ ਗਾਹਕੀ ਲਓ",
    upgrade_success_title: "ਪ੍ਰੋ ਵਿੱਚ ਜੀ ਆਇਆਂ ਨੂੰ!",
    upgrade_success_desc: "ਅੱਪਗ੍ਰੇਡ ਕਰਨ ਲਈ ਧੰਨਵਾਦ! ਕਸਟਮ ਫੋਲਡਰ ਚੋਣ ਅਤੇ ਸਾਰੀ ਡਿਸਕ ਸਕੈਨਿੰਗ ਹੁਣ ਅਨਲੌਕ ਹੋ ਗਈ ਹੈ।"
  },
  ur: {
    welcome_tagline: "دریافت کریں کہ آپ کے ڈسک کی جگہ کیا استعمال کر رہا ہے۔",
    select_folder: "فولڈر منتخب کریں اور اسکین کریں",
    scan_disk: "پوری ہارڈ ڈرائیو اسکین کریں",
    cancel_scan: "اسکین منسوخ کریں",
    scanning_disk: "ڈسک کی جگہ اسکین کی جا رہی ہے...",
    scanned_folder: "اسکین شدہ فولڈر:",
    items_processed: "پروسیس شدہ ٹاپ لیول اشیاء:",
    files_found: "فائلیں ملیں",
    space_computed: "حساب شدہ جگہ",
    back: "پیچھے",
    folder_empty: "فولڈر خالی ہے",
    storage_breakdown: "اسٹوریج کی تفصیلات",
    no_files: "کوئی فائل نہیں ملی۔",
    item_details: "آئٹم کی تفصیلات",
    selected_items: "منتخب کردہ اشیاء",
    folder: "فولڈر",
    file: "فائل",
    move_to_trash: "ردی کی ٹوکری میں منتقل کریں",
    move_items_to_trash: "{count} اشیاء ردی کی ٹوکری میں منتقل کریں",
    disk_free: "ڈسک کی جگہ:",
    disk_free_bytes: "{total} میں سے {free} خالی ہے ({percent}% خالی)",
    confirm_trash_title: "ردی کی ٹوکری میں منتقل کریں",
    confirm_trash_single: "کیا آپ واقعی \"{name}\" کو ردی کی ٹوکری میں منتقل کرنا چاہتے ہیں؟",
    confirm_trash_multiple: "کیا آپ واقعی منتخب کردہ {count} اشیاء کو ردی کی ٹوکری میں منتقل کرنا چاہتے ہیں؟",
    cancel: "منسوخ کریں",
    confirm: "تصدیق کریں",
    about_title: "SpectraSpace کے بارے میں",
    about_version: "ورژن",
    about_description: "macOS کے لیے ایک تیز، خوبصورت اور آسان ڈسک اسپیس وژولائزر۔",
    about_credits: "Tauri، React اور Rust کے ساتھ بنایا گیا ہے۔",
    items_count: "{count} اشیاء",
    item_count: "۱ آئٹم",
    total_size: "کل سائز",
    media: "میڈیا",
    document: "دستاویز",
    archive: "آرکائیو",
    code: "کوڈ",
    system: "سسٹم",
    other: "دیگر",
    scan_home: "ہوم ڈائریکٹری اسکین کریں",
    upgrade_to_pro: "پرو میں اپ گریڈ کریں",
    pro_badge: "PRO",
    upgrade_desc: "سالانہ سبسکرپشن کے ساتھ کسٹم فولڈر کے انتخاب اور پوری ڈرائیو کی اسكيننگ کو غیر مقفل کریں۔",
    upgrade_button: "پرو سبسکرائب کریں",
    upgrade_success_title: "پرو میں خوش آمدید!",
    upgrade_success_desc: "اپ گریڈ کرنے کا شکریہ! کسٹم فولڈر کا انتخاب اور پوری ڈسک کی اسکیننگ اب فعال ہو چکی ہے۔"
  }
};

// 2. Generate JSON containing App Store Version metadata for all 50 locales.
const commonUrls = {
  supportUrl: "https://wwarby.github.io/spectra-space/support.html",
  marketingUrl: "https://wwarby.github.io/spectra-space/index.html",
  privacyPolicyUrl: "https://wwarby.github.io/spectra-space/privacy.html"
};

const versionLocalizations = {
  "en-US": {
    promotionalText: "Clean your drive. Visualize large folders and files instantly with a fast, beautiful, and intuitive disk space visualizer for macOS. Find what's eating your storage.",
    description: "Discover what is eating your storage space with SpectraSpace.\n\nSpectraSpace is a fast, beautiful, and intuitive disk space visualizer designed specifically for macOS. With its premium interface and lightning-fast scanning engine, managing your Mac's storage has never been easier.\n\nKEY FEATURES:\n- Visual Storage Breakdown: View your folders and files as color-coded, interactive column views and charts. See exactly where your largest files are hidden.\n- Categorized Analysis: Instantly see how much space is occupied by Media, Documents, Archives, Code, System files, and others.\n- Scan Home Directory: Scan your home folder in seconds under the secure sandbox environment.\n- Scan Specific Folders (Pro): Drag and drop or choose any specific directory to analyze its contents.\n- Scan Whole Hard Drive (Pro): Fully analyze your entire disk to reclaim gigabytes of space.\n- QuickLook Integration: Preview files natively inside the app before deciding what to do with them.\n- Secure Deletion: Select multiple large files and move them safely to the macOS Trash with a single click.\n- Developer Features: Toggle Pro mode, use simulated demo data, and test across 52 different languages instantly.\n\nReclaim your storage space today with SpectraSpace!",
    keywords: "disk space,storage,cleaner,visualizer,folder size,disk map,analyzer,trash,mac clean,speed up,space"
  }
};

["en-GB", "en-CA", "en-AU"].forEach(loc => {
  versionLocalizations[loc] = { ...versionLocalizations["en-US"] };
});

const translationPool = {
  "ar-SA": {
    promotionalText: "نظف قرصك. اعرض المجلدات والملفات الكبيرة فورًا باستخدام أداة سريعة وجميلة وبديهية لتصور مساحة القرص لنظام macOS. اعرف ما يستهلك مساحة التخزين لديك.",
    description: "اكتشف ما يستهلك مساحة التخزين الخاصة بك مع SpectraSpace.\n\nSpectraSpace هو مصور مساحة قرص سريع وجميل وبديهي مصمم خصيصًا لنظام التشغيل macOS. مع واجهته المتميزة ومحرك الفحص فائق السرعة، لم يكن إدارة مساحة تخزين جهاز Mac الخاص بك أسهل من أي وقت مضى.\n\nالميزات الرئيسية:\n- تحليل التخزين المرئي: اعرض المجلدات والملفات كأعمدة ورسوم بيانية تفاعلية مرمزة بالألوان. تعرف بدقة على مكان اختباء أكبر ملفاتك.\n- تحليل مصنف: تعرف فورًا على المساحة التي تشغلها الوسائط، والمستندات، والأرشيفات، والأكواد، وملفات النظام، وغيرها.\n- فحص المجلد الرئيسي: افحص مجلدك الرئيسي في ثوانٍ تحت بيئة الحماية الآمنة.\n- فحص مجلدات محددة (برو): اسحب وأسقط أو اختر أي دليل محدد لتحليل محتوياته.\n- فحص القرص الصلب بالكامل (برو): حلل قرصك بالكامل لاستعادة غيغابايت من المساحة.\n- تكامل QuickLook: عاين الملفات بشكل أصلي داخل التطبيق قبل اتخاذ قرار بشأنها.\n- حذف آمن: حدد ملفات كبيرة متعددة وانقلها بأمان إلى سلة مهملات macOS بنقرة واحدة.\n- ميزات المطور: قم بتبديل وضع Pro، واستخدم البيانات التجريبية المحاكاة، واختبر عبر 52 لغة مختلفة على الفور.\n\nاستعد مساحة التخزين الخاصة بك اليوم مع SpectraSpace!",
    keywords: "مساحة القرص,تخزين,منظف,محلل,حجم المجلد,مخطط القرص,تنظيف الماك,تسريع,مساحة"
  },
  "el": {
    promotionalText: "Καθαρίστε τον δίσκο σας. Οπτικοποιήστε μεγάλους φακέλους και αρχεία άμεσα με έναν γρήγορο, όμορφο και εύχρηστο οπτικοποιητή χώρου δίσκου για macOS.",
    description: "Ανακαλύψτε τι καταλαμβάνει τον αποθηκευτικό σας χώρο με το SpectraSpace.\n\nΤο SpectraSpace είναι ένας γρήγορος, όμορφος και εύχρηστος οπτικοποιητής χώρου δίσκου, σχεδιασμένος ειδικά για macOS. Με την premium διεπαφή του και την αστραπιαία μηχανή σάρωσης, η διαχείριση του αποθηκευτικού χώρου του Mac σας δεν ήταν ποτέ πιο εύκολη.\n\nΒΑΣΙΚΑ ΧΑΡΑΚΤΗΡΙΣΤΙΚΑ:\n- Οπτική ανάλυση αποθήκευσης: Δείτε τους φακέλους και τα αρχεία σας ως χρωματικά κωδικοποιημένες, διαδραστικές προβολές στηλών και γραφήματα. Δείτε ακριβώς πού κρύβονται τα μεγαλύτερα αρχεία σας.\n- Κατηγοριοποιημένη ανάλυση: Δείτε αμέσως πόσος χώρος καταλαμβάνεται από Πολυμέσα, Έγγραφα, Αρχειοθήκες, Κώδικα, Αρχεία Συστήματος και άλλα.\n- Σάρωση αρχικού καταλόγου: Σαρώστε τον αρχικό σας φάκελο σε δευτερόλεπτα κάτω από το ασφαλές περιβάλλον sandbox.\n- Σάρωση συγκεκριμένων φακέλων (Pro): Σύρετε και αποθέστε ή επιλέξτε οποιονδήποτε συγκεκριμένο κατάλογο για να αναλύσετε τα περιεχόμενά του.\n- Σάρωση ολόκληρου του σκληρού δίσκου (Pro): Αναλύστε πλήρως ολόκληρο τον δίσκο σας για να ανακτήσετε gigabytes χώρου.\n- Ενσωμάτωση QuickLook: Προεπισκοπήστε αρχεία εγγενώς μέσα στην εφαρμογή πριν αποφασίσετε τι θα κάνετε με αυτά.\n- Ασφαλής διαγραφή: Επιλέξτε πολλαπλά μεγάλα αρχεία και μετακινήστε τα με ασφάλεια στα Σκουπίδια του macOS με ένα μόνο κλικ.\n- Λειτουργίες προγραμματιστή: Εναλλάξτε τη λειτουργία Pro, χρησιμοποιήστε προσομοιωμένα δεδομένα επίδειξης και δοκιμάστε άμεσα σε 52 διαφορετικές γλώσσες.\n\nΑνακτήστε τον αποθηκευτικό σας χώρο σήμερα με το SpectraSpace!",
    keywords: "χώρος δίσκου,αποθήκευση,καθαρισμός,οπτικοποίηση,μέγεθος φακέλου,χάρτης δίσκου,αναλυτής,σκουπίδια,mac"
  },
  "fi": {
    promotionalText: "Puhdista levysi. Visualisoi suuret kansiot ja tiedostot heti nopealla, kauniilla ja intuitiivisella macOS-levytilan visualisoijalla. Etsi tallennustilan kuluttajat.",
    description: "Löydä mikä kuluttaa tallennustilaasi SpectraSpace-sovelluksella.\n\nSpectraSpace on nopeasti, kauniisti ja intuitiivisesti suunniteltu levytilan visualisoija erityisesti macOS:lle. Sen premium-käyttöliittymän ja salamannopean skannausmoottorin ansiosta Macin tallennustilan hallinta ei ole koskaan ollut helpompaa.\n\nTÄRKEIMMÄT OMINAISUUDET:\n- Visuaalinen tallennustilan erittely: Tarkastele kansioita ja tiedostoja värikoodattuina, interaktiivisina sarakkeina ja kaavioina. Näe tarkalleen, mihin suurimmat tiedostosi ovat piilotettuina.\n- Luokiteltu analyysi: Näe heti, kuinka paljon tilaa vievät mediatiedostot, asiakirjat, arkistot, koodi, järjestelmätiedostot ja muut.\n- Skannaa kotihakemisto: Skannaa kotikansiosi sekunneissa turvallisessa hiekkalaatikkoympäristössä.\n- Skannaa tietyt kansiot (Pro): Vedä ja pudota tai valitse mikä tahansa kansio analysoidaksesi sen sisällön.\n- Skannaa koko kiintolevy (Pro): Analysoi koko levysi vapauttaaksesi gigatavuja tilaa.\n- QuickLook-integraatio: Esikatsele tiedostoja natiivisti sovelluksen sisällä ennen päätöksen tekemistä.\n- Turvallinen poisto: Valitse useita suuria tiedostoja ja siirrä ne turvallisesti macOS:n roskakoriin yhdellä napsautuksella.\n- Kehittäjäominaisuudet: Ota käyttöön Pro-tila, käytä simuloitua demodataa ja testaa 52 eri kieltä välittömästi.\n\nVapauta tallennustilaasi tänään SpectraSpace-sovelluksella!",
    keywords: "levytila,tallennustila,puhdistaja,visualisoija,kansion koko,levykartta,analysaattori,roskakori,nopeuta"
  },
  "bn": {
    promotionalText: "আপনার ড্রাইভ পরিষ্কার করুন। macOS-এর জন্য একটি দ্রুত, সুন্দর এবং স্বজ্ঞাত ডিস্ক স্পেস ভিজ্যুয়ালাইজারের সাহায্যে তাত্ক্ষণিকভাবে বড় ফোল্ডার এবং ফাইলগুলি দেখুন।",
    description: "SpectraSpace দিয়ে আপনার স্টোরেজ স্পেস কী ব্যবহার করছে তা সন্ধান করুন।\n\nSpectraSpace হল একটি দ্রুত, সুন্দর এবং স্বজ্ঞাত ডিস্ক স্পেস ভিজ্যুয়ালাইজার যা বিশেষ করে macOS এর জন্য ডিজাইন করা হয়েছে। এর প্রিমিয়াম ইন্টারফেস এবং বজ্র-গতিসম্পন্ন স্ক্যানিং ইঞ্জিনের সাহায্যে, আপনার ম্যাকের স্টোরেজ পরিচালনা করা এখন আগের চেয়ে সহজ।\n\nমূল বৈশিষ্ট্য:\n- ভিজ্যুয়াল স্টোরেজ ব্রেকডাউন: আপনার ফোল্ডার এবং ফাইলগুলিকে রঙিন, ইন্টারেক্টিভ কলাম ভিউ এবং চার্ট হিসাবে দেখুন। আপনার সবচেয়ে বড় ফাইলগুলি কোথায় লুকানো আছে তা ঠিক দেখুন。\n- শ্রেণীবদ্ধ বিশ্লেষণ: মিডিয়া, নথি, আর্কাইভ, কোড, سیستم ফাইল এবং অন্যান্য ফাইল দ্বারা কতটুকু জায়গা দখল করা হয়েছে তা তাত্ক্ষণিকভাবে দেখুন।\n- হোম ডিরেক্টরি স্ক্যান করুন: নিরাপদ স্যান্ডবক্স পরিবেশের অধীনে সেকেন্ডের মধ্যে আপনার হোম ফোল্ডার স্ক্যান করুন।\n- নির্দিষ্ট ফোল্ডার স্ক্যান করুন (Pro): যেকোনো নির্দিষ্ট ডিরেক্টরি টেনে আনুন এবং ড্রপ করুন অথবা বিশ্লেষণ করতে সেটি বেছে নিন।\n- সম্পূর্ণ হার্ড ড্রাইভ স্ক্যান করুন (Pro): গিগাবাইট জায়গা পুনরুদ্ধার করতে আপনার সম্পূর্ণ ডিস্ক বিশ্লেষণ করুন।\n- QuickLook ইন্টিগ্রেশন: ফাইলগুলি সরাতে সিদ্ধান্ত নেওয়ার আগে অ্যাপের অভ্যন্তরে নেটিভভাবে ফাইলগুলির প্রিভিউ দেখুন।\n- নিরাপদ মুছে ফেলা: একাধিক বড় ফাইল নির্বাচন করুন এবং এক ক্লিকে নিরাপদে সেগুলিকে macOS ট্র্যাশে সরিয়ে দিন।\n- ডেভেলপার বৈশিষ্ট্য: প্রো মোড টগল করুন, সিমুলেটেড ডেমো ডেটা ব্যবহার করুন এবং তাত্ক্ষণিকভাবে ৫২টি ভাষায় পরীক্ষা করুন।\n\nআজই SpectraSpace দিয়ে আপনার স্টোরেজ স্পেস পুনরুদ্ধার করুন!",
    keywords: "ডিস্ক স্পেস,স্টোরেজ,ক্লিনার,ভিজ্যুয়ালাইজার,ফোল্ডার সাইজ,ডিস্ক ম্যাপ,বিশ্লেষক,ম্যাক ক্লিন,স্পেস"
  },
  "ca": {
    promotionalText: "Neteja el teu disc. Visualitza carpetes i fitxers grans a l'instant amb un visualitzador de l'espai de disc ràpid, bonic i intuïtiu per a macOS. Troba què ocupa espai.",
    description: "Descobreix què està consumint el teu espai d'emmagatzematge amb SpectraSpace.\n\nSpectraSpace és un visualitzador d'espai de disc ràpid, bonic i intuïtiu dissenyat específicament per a macOS. Amb la seva interfície prèmium i el seu motor d'escaneig ultraràpid, gestionar l'emmagatzematge del teu Mac mai ha estat tan fàcil.\n\nCARACTERÍSTIQUES CLAU:\n- Desglossament visual de l'emmagatzematge: visualitza les teves carpetes i fitxers com a gràfics i columnes interactives codificades per colors. Mira exactament on s'amaguen els teus fitxers més grans.\n- Anàlisi categoritzada: consulta a l'instant quant espai ocupen els mitjans, documents, fitxers comprimits, codi, fitxers del sistema i altres.\n- Escaneig del directori d'inici: escaneja la teva carpeta d'inici en segons sota l'entorn segur del sandbox.\n- Escaneig de carpetes específiques (Pro): arrossega i deixa anar o tria qualsevol directori específic per analitzar-ne el contingut.\n- Escaneig del disc dur sencer (Pro): analitza completament tot el teu disc per reclamar gigabytes d'espai.\n- Integració amb QuickLook: previsualitza fitxers de manera nativa dins l'aplicació abans de decidir què fer amb ells.\n- Eliminació segura: selecciona diversos fitxers grans i mou-los de manera segura a la paperera de macOS amb un sol clic.\n- Funcions per a desenvolupadors: activa el mode Pro, utilitza dades de demostració simulades i prova a l'instant en 52 idiomes diferents.\n\nReclama el teu espai d'emmagatzematge avui amb SpectraSpace!",
    keywords: "espai de disc,emmagatzematge,neteja,visualitzador,mida de carpeta,mapa de disc,analitzador,mac"
  },
  "zh-Hans": {
    promotionalText: "清理您的磁盘。使用专为 macOS 设计的快速、美观且直观的磁盘空间可视化工具，瞬间找出占用存储空间的超大文件夹和文件。",
    description: "使用 SpectraSpace 发现是什么占用了您的存储空间。\n\nSpectraSpace 是一款专为 macOS 设计 of 快速、美观且直观的磁盘空间可视化工具。凭借其高级界面和闪电般的扫描引擎，管理 Mac 的存储空间从未如此简单。\n\n主要功能：\n- 可视化存储细分：将您的文件夹和文件显示为彩色编码的、交互式的列视图和图表。准确找出您最大的文件隐藏在哪里。\n- 分类分析：立即可视化媒体、文档、归档、代码、系统文件及其他文件占用的空间。\n- 扫描个人主目录：在安全的沙盒环境下，数秒内扫描您的个人主文件夹。\n- 扫描特定文件夹（专业版）：拖放或选择任何特定目录来分析其内容。\n- 扫描整个硬盘（专业版）：完整分析您的整个磁盘，重新夺回数吉字节的空间。\n- 集成 QuickLook：在决定如何处理文件之前，在应用内原生预览文件。\n- 安全删除：选择多个大文件，一键安全地将它们移至 macOS 废纸篓。\n- 开发者功能：一键切换专业版模式，使用模拟演示数据，并立即跨 52 种不同语言进行测试。\n\n今天就使用 SpectraSpace 夺回您的存储空间！",
    keywords: "磁盘空间,存储,清理,可视化,文件夹大小,磁盘地图,分析器,废纸篓,清理mac,加速,空间"
  },
  "zh-Hant": {
    promotionalText: "清理您的磁碟。使用專為 macOS 設計的快速、美觀且直觀的磁碟空間視覺化工具，瞬間找出佔用儲存空間的超大資料夾和檔案。",
    description: "使用 SpectraSpace 發現是什麼佔用了您的儲存空間。\n\nSpectraSpace 是一款專為 macOS 設計的快速、美觀且直觀的磁碟空間視覺化工具。憑藉其高級介面和創新的掃描引擎，管理 Mac 的儲存空間從未如此簡單。\n\n主要功能：\n- 視覺化儲存細分：將您的資料夾和檔案顯示為彩色編碼的、互動式的列視圖和圖表。準確找出您最大的檔案隱藏在哪里。\n- 分類分析：立即視覺化媒體、文件、封存、程式碼、系統檔案及其他檔案佔用的空間。\n- 掃描個人主目錄：在安全的沙箱環境下，數秒內掃描您的個人主資料夾。\n- 掃描特定資料夾（專業版）：拖放或選擇 any 特定目錄來分析其內容。\n- 掃描整個硬碟（專業版）：完整分析您的整個磁碟，重新奪回數吉位元的空間。\n- 整合 QuickLook：在決定如何處理檔案之前，在應用程式內原生預覽檔案。\n- 安全刪除：選擇多個大檔案，一鍵安全地將它們移至 macOS 垃圾桶。\n- 開發者功能：一鍵切換專業版模式，使用模擬演示數據，並立即跨 52 种不同語言進行測試。\n\n今天就使用 SpectraSpace 奪回您的儲存空間！",
    keywords: "磁碟空間,儲存,清理,視覺化,資料夾大小,磁碟地圖,分析器,垃圾桶,清理mac,加速,空間"
  },
  "hr": {
    promotionalText: "Očistite svoj pogon. Vizualizirajte velike mape i datoteke trenutačno uz brz, lijep i intuitivan vizualizator diskovnog prostora za macOS. Saznajte što troši pohranu.",
    description: "Otkrijte što troši vaš prostor za pohranu uz SpectraSpace.\n\nSpectraSpace je brz, lijep i intuitivan vizualizator diskovnog prostora dizajniran posebno za macOS. Uz njegovo premium sučelje i munjevito brz mehanizam za skeniranje, upravljanje pohranom vašeg Maca nikada nije bilo lakše.\n\nKLJUČNE ZNAČAJKE:\n- Vizualni pregled pohrane: Pregledajte svoje mape i datoteke kao interaktivne stupce i grafikone označene bojama. Pogledajte točno gdje su skrivene vaše najveće datoteke.\n- Kategorizirana analiza: Odmah pogledajte koliko prostora zauzimaju mediji, dokumenti, arhive, kod, sustavne datoteke i ostalo.\n- Skeniranje osobne mape: Skenirajte svoju početnu mapu u nekoliko sekundi u sigurnom sandbox okruženju.\n- Skeniranje specifičnih mapa (Pro): Povucite i ispustite ili odaberite bilo koji određeni direktorij za analizu njegovog sadržaja.\n- Skeniranje cijelog tvrdog diska (Pro): Potpuno analizirajte cijeli disk kako biste oslobodili gigabajte prostora.\n- Integracija QuickLook: Pregledajte datoteke izvorno unutar aplikacije prije nego što odlučite što ćete s njima.\n- Sigurno brisanje: Odaberite više velikih datoteka i premjestite ih sigurno u macOS Smeće jednim klikom.\n- Značajke za razvojne programere: Uključite Pro način rada, koristite simulirane demo podatke i testirajte na 52 različita jezika odmah.\n\nOslobodite svoj prostor za pohranu danas uz SpectraSpace!",
    keywords: "prostor diska,pohrana,čistač,vizualizator,veličina mape,karta diska,analizator,smeće,mac,brzina"
  },
  "cs": {
    promotionalText: "Vyčistěte disk. Vizualizujte velké složky a soubory okamžitě s rychlým, krásným a intuitivním vizualizátorem diskového prostoru pro macOS. Najděte, co zabírá místo.",
    description: "Zjistěte, co vám zabírá úložný prostor, s aplikací SpectraSpace.\n\nSpectraSpace je rychlý, krásný a intuitivní vizualizátor diskového prostoru navržený specificky pro macOS. S jeho prémiovým rozhraním a bleskurychlým skenovacím modulem nebylo spravování úložiště vašeho Macu nikdy snazší.\n\nKLÍČOVÉ VLASTNOSTI:\n- Vizuální rozbor úložiště: Zobrazte své složky a soubory jako barevně kódované interaktivní sloupce a grafy. Podívejte se přesně na to, kde se skrývají vaše největší soubory.\n- Kategorizovaná analýza: Okamžitě uvidíte, kolik místa zabírají média, dokumenty, archivy, kód, systémové soubory a další.\n- Skenování domovského adresáře: Naskenujte svou domovskou složku během několika sekund v zabezpečeném sandboxovém prostředí.\n- Skenování specifických složek (Pro): Přetáhněte nebo vyberte jakýkoli konkrétní adresář k analýze jeho obsahu.\n- Skenování celého pevného disku (Pro): Plně analyzujte celý svůj disk a získejte zpět gigabajty volného místa.\n- Integracija QuickLook: Zobrazte si náhledy souborů nativně přímo v aplikaci předtím, než se rozhodnete, co s nimi uděláte.\n- Bezpečné mazání: Vyberte více velkých souborů a jedním kliknutím je bezpečně přesuňte do macOS koše.\n- Vývojářské funkce: Přepínejte režim Pro, používejte simulovaná demo data a okamžitě testujte v 52 různých jazycích.\n\nZískejte zpět svůj úložný prostor ještě dnes s aplikací SpectraSpace!",
    keywords: "diskový prostor,úložiště,čistič,vizualizátor,velikost složky,mapa disku,analyzátor,koš,mac,zrychlit"
  },
  "da": {
    promotionalText: "Ryd op på dit drev. Visualiser store mapper og filer med det samme med en hurtig, flot og intuitiv diskpladsvisualisering til macOS. Find ud af, hvad der fylder.",
    description: "Opdag, hvad der spiser din lagerplads med SpectraSpace.\n\nSpectraSpace is en hurtig, flot og intuitiv diskpladsvisualisering designet specifikt til macOS. Med sin førsteklasses grænseflade og lynhurtige scanningsmotor har det aldrig været nemmere at administrere din Macs lagerplads.\n\nNØGLEFUNKTIONER:\n- Visuel lageropdeling: Få visar dine mapper og filer som farvekodede, interaktive kolonnevisninger og diagrammer. Se præcis, hvor dine største filer gemmer sig.\n- Kategoriseret analyse: Se med det samme, hvor meget plads der er optaget af medier, dokumenter, arkiver, kode, systemfiler og andre.\n- Scan hjemmemappe: Scan din hjemmemappe på få sekunder under det sikre sandbox-miljø.\n- Scan specifikke mapper (Pro): Træk og slip eller vælg en specifik mappe for at analysere dens indhold.\n- Scan hele harddisken (Pro): Analyser hele din disk fuldstændigt for at frigøre gigabytes af plads.\n- QuickLook-integration: Se forhåndsvisning af filer direkte i appen, før du beslutter dig for, hvad du vil gøre med dem.\n- Sikker sletning: Vælg flere store filer, og flyt dem sikkert til macOS-papirkurven med et enkelt klik.\n- Udviklerfunktioner: Skift til Pro-tilstand, brug simulerede demodata, og test på tværs af 52 different sprog med det samme.\n\nFrigør din lagerplads i dag med SpectraSpace!",
    keywords: "diskplads,lager,oprydning,visualisering,mappestørrelse,diskkort,analysator,papirkurv,mac,rens"
  },
  "nl-NL": {
    promotionalText: "Maak uw schijf schoon. Visualiseer grote mappen en bestanden direct met een snelle, mooie en intuïtieve schijfruimte-visualizer voor macOS. Vind de boosdoeners.",
    description: "Ontdek wat uw opslagruimte in beslag neemt met SpectraSpace.\n\nSpectraSpace is een snelle, mooie en intuïtieve schijfruimte-visualizer die speciaal is ontworpen voor macOS. Met de premium interface en de bliksemsnelle scan-engine is het beheren van de opslag van uw Mac nog nooit zo eenvoudig geweest.\n\nBELANGRIJKSTE KENMERKEN:\n- Visuele opslagverdeling: Bekijk uw mappen en bestanden als kleurgecodeerde, interactieve kolomweergaven en grafieken. Zie precies waar uw grootste bestanden verborgen zijn.\n- Gecategoriseerde analyse: Zie direct hoeveel ruimte in beslag wordt genomen door media, documenten, archieven, code, systeembestanden en andere.\n- Scan thuismap: Scan uw thuismap in enkele seconden binnen de veilige sandbox-omgeving.\n- Scan specifieke mappen (Pro): Sleep mappen naar de app of kies een specifieke map om de inhoud te analyseren.\n- Scan de hele harde schijf (Pro): Analyseer uw hele schijf volledig om gigabytes aan ruimte terug te winnen.\n- QuickLook-integratie: Bekijk bestanden via de ingebouwde voorvertoning voordat u beslist wat u ermee doet.\n- Veilige verwijdering: Selecteer meerdere grote bestanden en verplaats ze met één klik veilig naar de macOS-prullenmand.\n- Ontwikkelaarsfuncties: Schakel over naar de Pro-modus, gebruik gesimuleerde demodata en test direct in 52 verschillende talen.\n\nWin vandaag nog uw opslagruimte terug met SpectraSpace!",
    keywords: "schijfruimte,opslag,opruimen,visualisatie,mapgrootte,schijfkaart,analysator,prullenmand,mac,snel"
  },
  "fr-FR": {
    promotionalText: "Nettoyez votre disque. Visualisez instantanément les dossiers et fichiers volumineux avec un outil rapide, esthétique et intuitif pour macOS. Trouvez ce qui encombre.",
    description: "Découvrez ce qui encombre votre espace de stockage avec SpectraSpace.\n\nSpectraSpace est un visualiseur d'espace disque rapide, beau et intuitif conçu spécifiquement pour macOS. Grâce à son interface premium et son moteur d'analyse ultra-rapide, la gestion du stockage de votre Mac n'a jamais été aussi simple.\n\nFONCTIONNALITÉS CLÉS :\n- Analyse visuelle du stockage : Affichez vos dossiers et fichiers sous forme de colonnes et de graphiques interactifs avec code couleur. Repérez exactement où se cachent vos fichiers les plus volumineux.\n- Analyse par catégorie : Visualisez instantanément l'espace occupé par les médias, documents, archives, code, fichiers système et autres.\n- Analyse du dossier personnel : Analysez votre dossier de départ en quelques secondes dans un environnement de sandbox sécurisé.\n- Analyse de dossiers spécifiques (Pro) : Glissez-déposez ou choisissez n'importe quel dossier spécifique pour analyser son contenu.\n- Analyse du disque entier (Pro) : Analysez complètement l'ensemble de votre disque pour récupérer des gigaoctets d'espace.\n- Intégration QuickLook : Prévisualisez les fichiers nativement dans l'application avant de décider quoi en faire.\n- Suppression sécurisée : Sélectionnez plusieurs fichiers volumineux et déplacez-les en toute sécurité vers la Corbeille de macOS en un seul clic.\n- Outils pour développeurs : Activez le mode Pro, utilisez des données de démonstration simulées et testez instantanément l'application dans 52 langues différentes.\n\nRécupérez votre espace de stockage dès aujourd'hui avec SpectraSpace !",
    keywords: "espace disque,stockage,nettoyage,visualiseur,taille dossier,carte disque,analyseur,corbeille,mac"
  },
  "fr-CA": {
    promotionalText: "Nettoyez votre disque. Visualisez instantanément les dossiers et fichiers volumineux avec un outil rapide, esthétique et intuitif pour macOS. Trouvez ce qui encombre.",
    description: "Découvrez ce qui encombre votre espace de stockage avec SpectraSpace.\n\nSpectraSpace est un visualiseur d'espace disque rapide, beau et intuitif conçu spécifiquement pour macOS. Grâce à son interface de qualité et son moteur d'analyse ultra-rapide, la gestion du stockage de votre Mac n'a jamais été aussi simple.\n\nFONCTIONNALITÉS CLÉS :\n- Analyse visuelle du stockage : Affichez vos dossiers et fichiers sous forme de colonnes et de graphiques interactifs avec code couleur. Repérez exactement où se cachent vos fichiers les plus volumineux.\n- Analyse par catégorie : Visualisez instantanément l'espace occupé par les médias, documents, archives, code, fichiers système et autres.\n- Analyse du dossier personnel : Analysez votre dossier de départ en quelques secondes dans un environnement de sandbox sécurisé.\n- Analyse de dossiers spécifiques (Pro) : Glissez-déposez ou choisissez n'importe quel dossier spécifique pour analyser son contenu.\n- Analyse du disque entier (Pro) : Analysez complètement l'ensemble de votre disque pour récupérer des gigaoctets d'espace.\n- Intégration QuickLook : Prévisualisez les fichiers nativement dans l'application avant de décider quoi en faire.\n- Suppression sécurisée : Sélectionnez plusieurs fichiers volumineux et déplacez-les en toute sécurité vers la Corbeille de macOS en un seul clic.\n- Outils pour développeurs : Activez le mode Pro, utilisez des données de démonstration simulées et testez instantanément l'application dans 52 langues différentes.\n\nRécupérez votre espace de stockage dès aujourd'hui avec SpectraSpace !",
    keywords: "espace disque,stockage,nettoyage,visualiseur,taille dossier,carte disque,analyseur,corbeille,mac"
  },
  "de-DE": {
    promotionalText: "Bereinigen Sie Ihre Festplatte. Visualisieren Sie große Ordner und Dateien sofort mit einem schnellen, schönen und intuitiven macOS-Diskvisualisierer.",
    description: "Finden Sie mit SpectraSpace heraus, was Ihren Speicherplatz belegt.\n\nSpectraSpace ist ein schneller, schöner und intuitiver Festplatten-Visualisierer, der speziell für macOS entwickelt wurde. Mit seiner Premium-Benutzeroberfläche und der blitzschnellen Scan-Engine war die Verwaltung des Speichers Ihres Macs noch nie so einfach.\n\nHAPUTMERKMALE:\n- Visuelle Speicheraufteilung: Zeigen Sie Ihre Ordner und Dateien als farbcodierte, interaktive Spaltenansichten und Diagramme an. Finden Sie genau heraus, wo sich Ihre größten Dateien verstecken.\n- Kategorisierte Analyse: Sehen Sie sofort, wie viel Speicherplatz von Medien, Dokumenten, Archiven, Code, Systemdateien und anderen belegt wird.\n- Benutzerverzeichnis scannen: Scannen Sie Ihren Benutzerordner in Sekundenschnelle in der sicheren Sandbox-Umgebung.\n- Bestimmte Ordner scannen (Pro): Ziehen Sie einen beliebigen Ordner per Drag-and-Drop in die App oder wählen Sie ihn aus, um seinen Inhalt zu analysieren.\n- Ganze Festplatte scannen (Pro): Analysieren Sie Ihre gesamte Festplatte vollständig, um Gigabytes an Speicherplatz freizugeben.\n- QuickLook-Integration: Zeigen Sie eine Vorschau von Dateien direkt in der App an, bevor Sie entscheiden, was Sie damit tun möchten.\n- Sicheres Löschen: Wählen Sie mehrere große Dateien aus und verschieben Sie sie mit einem Klick sicher in den macOS-Papierkorb.\n- Entwickler-Features: Schalten Sie den Pro-Modus um, verwenden Sie simulierte Demodaten und testen Sie die App sofort in 52 verschiedenen Sprachen.\n\nHolen Sie sich noch heute Ihren Speicherplatz zurück mit SpectraSpace!",
    keywords: "speicherplatz,speicher,bereinigen,visualisieren,ordnergröße,speicherkarte,analysieren,papierkorb"
  },
  "gu": {
    promotionalText: "તમારી ડ્રાઇવ સાફ કરો. macOS માટે ઝડપી, સુંદર અને સાહજિક ડિસ્ક સ્પેસ વિઝ્યુઅલાઈઝર સાથે મોટી ફાઇলো અને ફોલ્ડર્સને તરત જ વિઝ્યુઅલાઈઝ કરો.",
    description: "શોધો કે તમારી સ્ટોરેજ સ્પેસ કઈ ફાઇલો રોકી રહી છે SpectraSpace સાથે.\n\nSpectraSpace એ એક ઝડપી, સુંદર અને સાહજિક ડિસ્ક સ્પેસ વિઝ્યુઅલાઈઝર છે જે ખાસ કરીને macOS માટે બનાવવામાં આવ્યું છે. તેની પ્રીમિયમ ઇન્ટરફેસ અને સુપર-ફાસ્ટ સ્કેનિંગ એન્જિન સાથે, તમારા મેકના સ્ટોરેજનું સંચાલન કરવું ક્યારેય આટલું સરળ નહોતું.\n\nમુખ્ય લાક્ષણિકતાઓ:\n- વિઝ્યુઅલ સ્ટોરેજ બ્રેકડાઉન: તમારા ફોલ્ડર્સ आणि ફાઇલોને કલર-કોડેડ, ઇન્ટરેક્ટિવ કૉલમ વ્યુ અને ચાર્ટ તરીકે જુઓ. તમારી સૌથી મોટી ફાઇલો ક્યાં છુપાયેલી છે તે બરાબર શોધો.\n- શ્રેણીબદ્ધ વિશ્લેષણ: મીડિયા, દસ્તાવેજો, આર્કાઇવ્સ, કોડ, સિસ્ટમ ફાઇલો અને અન્ય ફાઇલો દ્વારા કેટલી જગ્યા રોકાયેલી છે તે તરત જ જુઓ.\n- હોમ ડિરેક્ટરી સ્કેન કરો: સુરક્ષિત સેન્ડબોક્સ પર્યાવરણ હેઠળ સેકન્ડોમાં તમારા હોમ ફોલ્ડરને સ્કેન કરો.\n- વિશિષ્ટ ફોલ્ડર્સ સ્કેન કરો (Pro): કોઈપણ ચોક્કસ ડિરેક્ટરીને સ્કેન કરવા માટે તેને ડ્રેગ એન્ડ ડ્રોપ કરો અથવા પસંદ કરો.\n- આખી હાર્ડ ડ્રાઇવ સ્કેન કરો (Pro): ગીગાબાઇટ્સ જગ્યા ખાલી કરવા માટે તમારી આખી ડિસ્કનું સંપૂર્ણ વિશ્લેષણ કરો.\n- QuickLook એકીકરણ: ફાઇলো સાથે શું કરવું તે નક્કી કરતા પહેલા એપ્લિકેશનની અંદર નેટીવલી ફાઇলোનું પૂર્વાવલોકન કરો.\n- સુરક્ષિત કાઢી નાખવું: એક સાથે અનેક મોટી ફાઇલો પસંદ કરો અને તેને એક જ ક્લિકથી સુરक्षित રીતે macOS ટ્રેશમાં خસેડો.\n- ડેવલપર સુવિધાઓ: પ્રો મોડ ટગલ કરો, નકલી ડેમો ડેટાનો ઉપયોગ કરો અને 52 જુદી જુદી ભાષાઓમાં તરત જ પરીક્ષણ કરો.\n\nSpectraSpace સાથે આજે જ તમારી સ્ટોરેજ સ્પેસ ખાલી કરો!",
    keywords: "ડિસ્ક સ્પેસ,સ્ટોરેજ,ક્લીનર,વિઝ્યુઅલાઈઝર,ફોલ્ડર કદ,ડિસ્ક મેપ,એનાલાઈઝર,ટ્રેશ,મેક ક્લીન,સ્પીડ અપ"
  },
  "he": {
    promotionalText: "נקה את הכונן שלך. visualise תיקיות וקבצים גדולים באופן מייدي בעזרת כלי מהיר, יפהפה ואינטואיטיבי להצגת שטח הדיסק עבור macOS. מצא מה תופס מקום.",
    description: "גלה מה תופס את שטח האחסון שלך בעזרת SpectraSpace.\n\nSpectraSpace הוא כלי תצוגה מהיר, יפה ואינטואיטיבי לשטח הדיסק, שעוצב במיוחד עבור macOS. עם הממשק היוקרתי ומנוע הסריקה המהיר כברק שלו, ניהول האחסון של ה-Mac מעולם לא היה קל יותר.\n\nתכונות עיקריות:\n- פירוט אחסון ויזואלי: הצג את התיקיות והקבצים שלך בתצוגת עמודות ותרשימים אינטראקטיביים עם קידود צבעים. ראה בדיוק היכן מסתתרים הקבצים הגדולים ביותר שלך.\n- ניתוح לפי קטגוריות: ראה באופן מיידי כמה שטח תפוס על ידי מדיה, מסمכים, ארכיונים, קוד, קבצי מערכת ואחרים.\n- סריקת תיקיית הבית: סרוק את תיקיית הבית שלך בשניות תחת סביבת ה-Sandbox המאובטחת.\n- סריקת תיקיות ספציפיות (Pro): גרור ושחרר או בחר כל ספרייה ספציפית כדי לנתח את תוכנה.\n- סריקת כונן קשיח שלם (Pro): נתח לחلوטיن את כל הדיסק שלך כדי לפנות גיגה-בייט של שטח.\n- שילوب QuickLook: הצג תצוגה מקديמה של קבצים באופן מקומי בתוך האפליקציה לפני שתחליט מה לעשות איתם.\n- מחיקה מאובטחת: בחר מספר קבצים גדולים והעבר אותם בצורה בטוחה לאשפה של macOS בלחיצה אחת.\n- תכונות מפתח: החלף למצב Pro, השתמש בנתוני הדגמה סימולטיביים, ובדוק ב-52 שפות שונות באופן מייدي.\n\nפנה את שטח האחסון שלך היום עם SpectraSpace!",
    keywords: "שטח דיסק,אחסון,ניקוי,תצוגה ויזואלית,גודל תיקייה,מפת דיסק,אנלייזר,פח אשפה,ניקוי מק,מהירות"
  },
  "hi": {
    promotionalText: "अपनी ड्राइव साफ़ करें। macOS के लिए एक तेज़, सुंदर और सहज डिस्क स्पेस विज़ुअलाइज़र के साथ बड़े फ़ोल्डरों और फ़ाइलों को तुरंत विज़ुअलाइज़ करें। जानें कौन जगह खा रहा है।",
    description: "खोजें कि आपकी स्टोरेज स्पेस कौन सी फाइलें घेर रही हैं SpectraSpace के साथ।\n\nSpectraSpace एक तेज़, सुंदर और सहज डिस्क स्पेस विज़ुअलाइज़र है जिसे विशेष रूप से macOS के लिए डिज़ाइन किया गया है। इसके प्रीमियम इंटरफ़ेस और सूपर-फास्ट स्कैनिंग इंजन के साथ, आपके मैक के स्टोरेज को प्रबंधित करना कभी इतना आसान नहीं रहा।\n\nमुख्य विशेषताएं:\n- विजुअल स्टोरेज ब्रेकडाउन: अपने फ़ोल्डर्स और फ़ाइलों को कलर-कोडेड, इंटरैक्टिव कॉलम वियू और चार्ट के रूप में देखें। देखें कि आपकी सबसे बड़ी फ़ाइलें कहाँ छिपी हैं।\n- वर्गीकृत विश्लेषण: तुरंत देखें कि मीडिया, दस्तावेज़ों, अभिलेखागार, कोड, सिस्टम फ़ाइलों और अन्य द्वारा कितनी जगह घेरी गई है।\n- होम डायरेक्ट्री स्कैन करें: सुरक्षित सैंडबॉक्स वातावरण के तहत सेकंड में अपने होम फ़ोल्डर को स्कैन करें।\n- विशिष्ट फ़ोल्डर्स स्कैन करें (Pro): किसी भी विशिष्ट निर्देशिका को विश्लेषण करने के लिए खींचें और छोड़ें या चुनें।\n- पूरी हार्ड ड्राइव स्कैन करें (Pro): गीगाबाइट स्थान खाली करने के लिए अपने संपूर्ण डिस्क का पूरी तरह से विश्लेषण करें।\n- QuickLook एकीकरण: फ़ाइलों को हटाने का निर्णय लेने से पहले ऐप के अंदर मूल रूप से फ़ाइलों का पूर्वावलोकन करें।\n- सुरक्षित विलोपन: एक साथ कई बड़ी फ़ाइलों का चयन करें और उन्हें एक क्लिक से सुरक्षित रूप से macOS ट्रैश में ले जाएं।\n- डेवलपर विशेषताएं: प्रो मोड टॉगल करें, सिम्युलेटेड डेमो डेटा का उपयोग करें, और 52 विभिन्न भाषाओं में तुरंत परीक्षण करें।\n\nSpectraSpace के साथ आज ही अपना स्टोरेज स्पेस खाली करें!",
    keywords: "डिस्क स्पेस,स्टोरेज,क्लीनर,विज़ुअलाइज़र,फ़ोल्डर का आकार,डिस्क मैप,विश्लेषक,ट्रैश,मैक क्लीन,स्पीड अप"
  },
  "hu": {
    promotionalText: "Tisztítsa meg a meghajtóját. Vizualizálja a nagy mappákat és fájlokat azonnal egy gyors, szép és intuitív macOS lemezterület-vizualizálóval.",
    description: "Fedezze fel, mi foglalja a helyet a merevlemezén a SpectraSpace segítségével.\n\nA SpectraSpace egy gyors, szép és intuitív lemezterület-vizualizáló eszköz, amelyet kifejezetten macOS-re terveztek. Prémium felületével és villámgyors szkennelő motorjával a Mac tárhelyének kezelése még soha nem volt ilyen egyszerű.\n\nFŐBB JELLEMZŐK:\n- Vizuális tárhely-lebontás: Tekintse meg mappáit és fájljait színkódolt, interaktív oszlopnézetekben és diagramokban. Lássa pontosan, hol rejtőznek a legnagyobb fájljai.\n- Kategorizált elemzés: Azonnal láthatja, mennyi helyet foglalnak el a Médiafájlok, Dokumentumok, Archívumok, Kódok, Rendszerfájlok és egyéb fájlok.\n- Saját mappa szkennelése: Szkennelje le a saját mappáját másodpercek alatt a biztonságos sandbox környezetben.\n- Specifikus mappák szkennelése (Pro): Húzza be vagy válassza ki bármelyik mappát a tartalmának elemzéséhez.\n- Teljes merevlemez szkennelése (Pro): Elemezze a teljes lemezt, hogy gigabájtokat szabadítson fel.\n- QuickLook integráció: Tekintsen meg fájlelőnézeteket natívan az alkalmazáson belül, mielőtt döntene a sorsukról.\n- Biztonságos törlés: Jelöljön ki több nagy fájlt, és helyezze őket biztonságosan a macOS Kukába egyetlen kattintással.\n- Fejlesztői funkciók: Váltson Pro módba, használjon szimulált demóadatokat, és tesztelje azonnal 52 különböző nyelven.\n\nSzerezze vissza a tárhelyét még ma a SpectraSpace segítségével!",
    keywords: "lemezterület,tárhely,tisztító,vizualizáló,mappaméret,lemez térkép,elemző,kuka,mac tisztítás,gyorsítás"
  },
  "id": {
    promotionalText: "Bersihkan drive Anda. Visualisasikan folder & file besar secara instan dengan visualisator ruang disk yang cepat, indah, dan intuitif untuk macOS. Temukan masalahnya.",
    description: "Temukan apa yang menghabiskan ruang penyimpanan Anda dengan SpectraSpace.\n\nSpectraSpace adalah visualisator ruang disk yang cepat, indah, dan intuitif yang dirancang khusus untuk macOS. Dengan antarmuka premium dan mesin pemindaian secepat kilat, mengelola penyimpanan Mac Anda tidak pernah semudah ini.\n\nFITUR UTAMA:\n- Rincian Penyimpanan Visual: Lihat folder dan file Anda sebagai tampilan kolom dan bagan interaktif berkode warna. Lihat dengan tepat di mana file terbesar Anda disembunyikan.\n- Analisis Terkategori: Lihat secara instan berapa banyak ruang yang ditempati oleh Media, Dokumen, Arsip, Kode, File sistem, dan lainnya.\n- Pindai Direktori Beranda: Pindai folder beranda Anda dalam hitungan detik di bawah lingkungan sandbox yang aman.\n- Pindai Folder Mapel (Pro): Seret dan lepas atau pilih direktori tertentu untuk menganalisis isinya.\n- Pindai Seluruh Hard Drive (Pro): Analisis disk Anda sepenuhnya untuk mengklaim kembali ruang gigabyte.\n- Integrasi QuickLook: Pratinjau file secara native di dalam aplikasi sebelum memutuskan apa yang harus dilakukan terhadap file tersebut.\n- Penghapusan Aman: Pilih beberapa file besar dan pindahkan dengan aman ke macOS Trash dengan satu clic.\n- Fitur Pengembang: Alihkan mode Pro, gunakan data demo simulasi, dan uji di 52 bahasa berbeda secara instan.\n\nKlaim kembali ruang penyimpanan Anda hari ini dengan SpectraSpace!",
    keywords: "ruang disk,penyimpanan,pembersih,visualisator,ukuran folder,peta disk,analisis,sampah,mac,cepat"
  },
  "it": {
    promotionalText: "Pulisci il tuo disco. Visualizza istantaneamente cartelle e file di grandi dimensioni con un visualizzatore di spazio su disco rapido, bello e intuitivo per macOS.",
    description: "Scopri cosa occupa spazio sul tuo disco con SpectraSpace.\n\nSpectraSpace è un visualizzatore di spazio su disco rapido, bello e intuitivo progettato specificamente per macOS. Con la sua interfaccia premium e un motore di scansione fulmineo, gestire lo spazio di archiviazione del tuo Mac non è mai stato così facile.\n\nCARATTERISTICHE PRINCIPALI:\n- Analisi visiva dello spazio: Visualizza le tue cartelle e i tuoi file sotto forma di colonne e grafici interattivi colorati. Scopri esattamente dove si nascondono i file più grandi.\n- Analisi per categorie: Visualizza istantaneamente lo spazio occupato da file multimediali, documenti, archivi, codice, file di sistema e altro.\n- Scansione della cartella utente: Esegui la scansione della tua cartella Inizio in pochi secondi all'interno dell'ambiente sandbox protetto.\n- Scansione di cartelle specifiche (Pro): Trascina e rilascia o seleziona una cartella specifica per analizzarne il contenuto.\n- Scansione dell'intero disco rigido (Pro): Analizza completamente l'intero disco per recuperare gigabyte di spazio.\n- Integrazione QuickLook: Visualizza l'anteprima dei file nativamente all'interno dell'applicazione prima di decidere cosa fare.\n- Eliminazione sicura: Seleziona più file di grandi dimensioni e spostali in modo sicuro nel Cestino di macOS con un singolo clic.\n- Funzionalità per sviluppatori: Attiva la modalità Pro, utilizza dati demo simulati e prova l'app in 52 lingue diverse all'istante.\n\nRecupera spazio prezioso sul tuo Mac oggi stesso con SpectraSpace!",
    keywords: "spazio disco,archiviazione,pulizia,visualizzatore,dimensione cartella,mappa disco,analizzatore,cestino"
  },
  "ja": {
    promotionalText: "ドライブをクリーニング。macOS用の高速で美しく、直感的なディスク容量ビジュアライザーで、大きなフォルダやファイルを瞬時に可視化します。容量消費の原因を特定。",
    description: "SpectraSpace で、何がストレージ容量を消費しているかを発見しましょう。\n\nSpectraSpace は、macOS 専用に設計された、高速で美しく、直感的なディスク容量ビジュアライザーです。プレミアムなインターフェースと超高速スキャンエンジンにより、Mac のストレージ管理がこれまでになく簡単になります。\n\n主な機能：\n- 視覚的なストレージ分析：フォルダやファイルを色分けされたインタラクティブなカラムビューやチャートで表示。最も大きなファイルがどこに隠れているかを正確に特定できます。\n- カテゴリ別分析：メディア、ドキュメント、アーカイブ、コード、システムファイルなどが占める容量を瞬時に確認。\n- ホームディレクトリのスキャン：安全なサンドボックス環境下で、ホームフォルダを数秒でスキャン。\n- 特定フォルダのスキャン（Pro）：任意のディレクトリをドラッグ＆ドロップまたは選択して、その内容を分析。\n- ハードドライブ全体のスキャン（Pro）：ディスク全体を完全に分析し、数ギガバイトの容量を再利用。\n- QuickLook 連携：処理を決める前に、アプリ内でファイルをネイティブにプレビュー表示。\n- 安全な削除：複数の大きなファイルを選択し、ワンクリックで macOS のゴミ箱に安全に移動。\n- 開発者機能：Pro モードの切り替え、シミュレートされたデモデータの使用、52の異なる言語での即時テスト。\n\nSpectraSpace を使って、今すぐストレージ容量を取り戻しましょう！",
    keywords: "ディスク容量,ストレージ,クリーナー,ビジュアライザー,フォルダサイズ,ディスクマップ,分析,ゴミ箱,マック掃除"
  },
  "kn": {
    promotionalText: "ನಿಮ್ಮ ಡ್ರೈವ್ ಸ್ವಚ್ಛಗೊಳಿಸಿ. macOS ಗಾಗಿ ವೇಗದ, ಸುಂದರ ಮತ್ತು ಅರ್ಥಗರ್ಭಿತ ಡಿಸ್ಕ್ ಸ್ಥಳ ದೃಶ್ಯೀಕರಣ ಸಾಧನದೊಂದಿಗೆ ದೊಡ್ಡ ಫೋಲ್ಡರ್‌ಗಳು ಮತ್ತು ಫೈಲ್‌ಗಳನ್ನು ತಕ್ಷಣವೇ ದೃಶ್ಯೀಕರಿಸಿ.",
    description: "SpectraSpace ಮೂಲಕ ನಿಮ್ಮ ಶೇಖರಣಾ ಸ್ಥಳವನ್ನು ಯಾವ ಫೈಲ್‌ಗಳು ಆಕ್ರಮಿಸಿಕೊಂಡಿವೆ ಎಂಬುದನ್ನು ಕಂಡುಕೊಳ್ಳಿ.\n\nSpectraSpace ಎಂಬುದು macOS ಗಾಗಿ ವಿಶೇಷವಾಗಿ ವಿನ್ಯಾಸಗೊಳಿಸಲಾದ ವೇಗದ, ಸುಂದರ ಮತ್ತು ಅರ್ಥಗರ್ಭಿತ ಡಿಸ್ಕ್ ಸ್ಥಳ ದೃಶ್ಯೀಕರಣ ಸಾಧನವಾಗಿದೆ. ಇದರ ಪ್ರೀಮಿಯಂ ಇಂಟರ್ಫೇಸ್ ಮತ್ತು ಸೂಪರ್-ファースト ಸ್ಕ್ಯಾನಿಂಗ್ ಇಂಜಿನ್‌ನೊಂದಿಗೆ, ನಿಮ್ಮ ಮ್ಯಾಕ್‌ನ ಸಂಗ್ರಹಣೆಯನ್ನು ನಿರ್ವಹಿಸುವುದು ಎಂದಿಗೂ ಇಷ್ಟು ಸುಲಭವಾಗಿರಲಿಲ್ಲ.\n\nಮುಖ್ಯ ಲಕ್ಷಣಗಳು:\n- ದೃಶ್ಯ ಶೇಖರಣಾ ವಿಭಜನೆ: ನಿಮ್ಮ ಫೋಲ್ಡರ್‌ಗಳು ಮತ್ತು ಫೈಲ್‌ಗಳನ್ನು ಬಣ್ಣ-ಕೋಡೆಡ್, ಸಂವಾದಾತ್ಮಕ ಕಾಲಮ್ ವೀಕ್ಷಣೆಗಳು ಮತ್ತು ಚಾರ್ಟ್‌ಗಳಾಗಿ ವೀಕ್ಷಿಸಿ. ನಿಮ್ಮ ಅತಿ ದೊಡ್ಡ ಫೈಲ್‌ಗಳು ಎಲ್ಲಿ ಅಡಗಿಕೊಂಡಿವೆ ಎಂಬುದನ್ನು ನಿಖರವಾಗಿ ಕಂಡುಹಿಡಿಯಿರಿ.\n- ವರ್ಗೀಕೃತ ವಿಶ್ಲೇಷಣೆ: ಮಾಧ್ಯಮ, ದಾಖಲೆಗಳು, ಆರ್ಕೈವ್‌ಗಳು, ಕೋಡ್, ಸಿಸ್ಟಮ್ ಫೈಲ್‌ಗಳು ಮತ್ತು ಇತರವುಗಳಿಂದ ಎಷ್ಟು ಸ್ಥಳಾವಕಾಶವನ್ನು ಆಕ್ರಮಿಸಲಾಗಿದೆ ಎಂಬುದನ್ನು ತಕ್ಷಣ ನೋಡಿ.\n- ಹೋಮ್ ಡೈರೆಕ್ಟರಿ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ: ಸುರಕ್ಷಿತ ಸ್ಯಾಂಡ್‌ಬಾಕ್ಸ್ ಪರಿಸರದ ಅಡಿಯಲ್ಲಿ ಸೆಕೆಂಡುಗಳಲ್ಲಿ ನಿಮ್ಮ ಹೋಮ್ ಫೋಲ್ಡರ್ ಅನ್ನು ಸ್ಕ್ಯಾನ್ ಮಾಡಿ.\n- ನಿರ್ದಿಷ್ಟ ಫೋಲ್ಡರ್‌ಗಳನ್ನು ಸ್ಕ್ಯಾನ್ ಮಾಡಿ (Pro): ಯಾವುದೇ ನಿರ್ದಿಷ್ಟ ಡೈರೆಕ್ಟರಿಯನ್ನು ಸ್ಕ್ಯಾನ್ ಮಾಡಲು ಎಳೆಯಿರಿ ಮತ್ತು ಬಿಡಿ ಅಥವಾ ಆಯ್ಕೆಮಾಡಿ.\n- ಸಂಪೂರ್ಣ ಹಾರ್ಡ್ ಡ್ರೈವ್ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ (Pro): ಗಿಗಾಬೈಟ್‌ಗಳಷ್ಟು ಜಾಗವನ್ನು ಮುಕ್ತಗೊಳಿಸಲು ನಿಮ್ಮ ಸಂಪೂರ್ಣ ಡಿಸ್ಕ್ ಅನ್ನು ಸಂಪೂರ್ಣವಾಗಿ ವಿಶ್ಲೇಷಿಸಿ.\n- QuickLook ಏಕೀಕರಣ: ಫೈಲ್‌ಗಳೊಂದಿಗೆ ಏನು ಮಾಡಬೇಕೆಂದು ನಿರ್ಧರಿಸುವ ಮೊದಲು ಅಪ್ಲಿಕೇಶನ್‌ನಲ್ಲಿ ಫೈಲ್‌ಗಳನ್ನು ಪೂರ್ವವೀಕ್ಷಣೆ ಮಾಡಿ.\n- ಸುರಕ್ಷಿತ ಅಳಿಸುವಿಕೆ: ಏಕಕಾಲದಲ್ಲಿ ಅನೇಕ ದೊಡ್ಡ ಫೈಲ್‌ಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ ಮತ್ತು ಅವುಗಳನ್ನು ಒಂದೇ ಕ್ಲಿಕ್‌ನಲ್ಲಿ ಸುರಕ್ಷಿತವಾಗಿ macOS ಟ್ರ್ಯಾಶ್‌ಗೆ ಸರಿಸಿ.\n- ಡೆವಲಪರ್ ವೈಶಿಷ್ಟ್ಯಗಳು: ಪ್ರೊ ಮೋಡ್ ಅನ್ನು ಟಾಗಲ್ ಮಾಡಿ, ನಕಲಿ ಡೆಮೊ ಡೇಟಾವನ್ನು ಬಳಸಿ ಮತ್ತು 52 ವಿವಿಧ ಭಾಷೆಗಳಲ್ಲಿ ತಕ್ಷಣ ಪರೀಕ್ಷಿಸಿ.\n\nSpectraSpace ನೊಂದಿಗೆ ಇಂದೇ ನಿಮ್ಮ ಶೇಖರಣಾ ಸ್ಥಳವನ್ನು ಮುಕ್ತಗೊಳಿಸಿ!",
    keywords: "ಡಿಸ್ಕ್ ಸ್ಥಳ,ಸ್ಟೋರೇಜ್,ಕ್ಲೀನರ್,ವಿಷುಲೈಸರ್,ಫೋಲ್ಡರ್ ಗಾತ್ರ,ಡಿಸ್ಕ್ ನಕ್ಷೆ,ಅನಾಲೈಜರ್,ಟ್ರ್ಯಾಶ್,ಮ್ಯಾಕ್ ಕ್ಲೀನ್,ಸ್ಪೀಡ್ ಅಪ್"
  },
  "ko": {
    promotionalText: "드라이브를 정리하세요. macOS용 빠르고 아름답고 직관적인 디스크 공간 시각화 도구로 대용량 폴더와 파일을 즉시 확인하고 공간을 확보하세요.",
    description: "SpectraSpace로 어떤 파일이 스토리지 공간을 차지하고 있는지 확인해 보세요.\n\nSpectraSpace는 macOS 전용으로 설계된 빠르고 아름다우며 직관적인 디스크 공간 시각화 도구입니다. 프리미엄 인터페이스와 번개처럼 빠른 스캔 엔진을 탑재하여 Mac 스토리지를 그 어느 때보다 쉽게 관리할 수 있습니다.\n\n주요 기능:\n- 시각적 스토리지 분석: 폴더와 파일을 색상별로 구분된 대화형 열 보기 및 차트로 표시하여 가장 큰 파일이 어디에 숨어 있는지 정확히 찾아냅니다.\n- 카테고리별 분석: 미디어, 문서, 아카이브, 코드, 시스템 파일 등이 차지하는 공간을 즉시 시각적으로 확인합니다.\n- 홈 디렉토리 스캔: 안전한 샌드박스 환경에서 단 몇 초 만에 홈 폴더를 스캔합니다.\n- 특정 폴더 스캔 (Pro): 분석하고 싶은 특정 디렉토리를 드래그 앤 드롭하거나 직접 선택하여 분석합니다.\n- 드라이브 전체 스캔 (Pro): 디스크 전체를 완전히 분석하여 수 기가바이트의 공간을 확보합니다.\n- QuickLook 연동: 파일 처리 방식을 결정하기 전에 앱 내에서 네이티브 파일 미리보기를 제공합니다.\n- 안전한 삭제: 여러 대용량 파일을 선택하고 단 한 번의 클릭으로 macOS 휴지통으로 안전하게 이동시킵니다.\n- 개발자 기능: 클릭 한 번으로 Pro 모드를 활성화하고, 시뮬레이션된 데모 데이터를 테스트하며, 52개 언어를 즉시 전환해 볼 수 있습니다.\n\n지금 바로 SpectraSpace로 Mac 스토리지 공간을 확보하세요!",
    keywords: "디스크 공간,스토리지,클리너,시각화,폴더 크기,디스크 맵,분석기,휴지통,맥 청소,속도 향상,공간"
  },
  "ms": {
    promotionalText: "Bersihkan pemacu anda. Visualisasikan folder & fail besar serta-merta dengan visualisasi ruang cakera yang pantas, cantik dan intuitif untuk macOS. Cari puncanya.",
    description: "Ketahui perkara yang memakan ruang storan anda dengan SpectraSpace.\n\nSpectraSpace ialah visualisasi ruang cakera yang pantas, cantik dan intuitif yang direka khusus untuk macOS. Dengan antara muka premium dan enjin pengimbasan sepantas kilat, mengurus storan Mac anda tidak pernah semudah ini.\n\nCIRI-CIRI UTAMA:\n- Pecahan Storan Visual: Lihat folder dan fail anda sebagai paparan lajur dan carta interaktif berkod warna. Lihat dengan tepat di mana fail terbesar anda disembunyikan.\n- Analisis Dikategorikan: Lihat serta-merta jumlah ruang yang diduduki oleh Media, Dokumen, Arkib, Kod, Fail sistem dan lain-lain.\n- Imbas Direktori Rumah: Imbas folder rumah anda dalam beberapa saat di bawah persekitaran sandbox yang selamat.\n- Imbas Folder Khusus (Pro): Seret dan lepaskan atau pilih mana-mana direktori khusus untuk menganalisis kandungannya.\n- Imbas Seluruh Pemacu Keras (Pro): Analisis cakera anda sepenuhnya untuk menuntut semula ruang gigabait.\n- Integrasi QuickLook: Pratonton fail secara native di dalam aplikasi sebelum memutuskan tindakan seterusnya.\n- Pemadaman Selamat: Pilih beberapa fail besar dan pindahkannya dengan selamat ke macOS Trash dengan satu klik.\n- Ciri Pembangunan: Togol mod Pro, gunakan data demo simulasi, dan uji dalam 52 bahasa berbeza secara langsung.\n\nTuntut semula ruang storan anda hari ini dengan SpectraSpace!",
    keywords: "ruang cakera,storan,pembersih,visualisasi,saiz folder,peta cakera,analisis,sampah,mac,pantas"
  },
  "ml": {
    promotionalText: "നിങ്ങളുടെ ഡ്രൈവ് വൃത്തിയാക്കുക. macOS-നായുള്ള വേഗതയേറിയതും മനോഹരവുമായ ഡിസ്ക് സ്പേസ് വിഷ്വലൈസർ ഉപയോഗിച്ച് വലിയ ഫോൾഡറുകളും ഫയലുകളും തൽക്ഷണം കാണുക.",
    description: "SpectraSpace ഉപയോഗിച്ച് നിങ്ങളുടെ സ്റ്റോറേജ് സ്പേസ് എന്തിനാണ് ഉപയോഗിക്കുന്നതെന്ന് കണ്ടെത്തുക.\n\nmacOS-നായി പ്രത്യേകം രൂപകൽപ്പന ചെയ്ത വേഗതയേറിയതും മനോഹരവുമായ ഒരു ഡിസ്ക് സ്പേസ് വിഷ്വലൈസറാണ് SpectraSpace. ഇതിന്റെ പ്രീമിയം ഇന്റർഫേസും സൂപ്പർ-ഫാസ്റ്റ് സ്കാനിംഗ് എഞ്ചിനും ഉപയോഗിച്ച് നിങ്ങളുടെ മാക് സ്റ്റോറേജ് മാനേജ് ചെയ്യുന്നത് ഇപ്പോൾ വളരെ എളുപ്പമാണ്.\n\nപ്രധാന സവിശേഷതകൾ:\n- വിഷ്വൽ സ്റ്റോറേജ് വിശകലനം: നിങ്ങളുടെ ഫോൾഡറുകളും ഫയലുകളും കളർ കോഡഡ് ആയ കോളം വ്യൂകളിലും ചാർട്ടുകളിലും കാണുക. നിങ്ങളുടെ ഏറ്റവും വലിയ ഫയലുകൾ എവിടെയാണ് മറഞ്ഞിരിക്കുന്നതെന്ന് കണ്ടെത്തുക.\n- കാറ്റഗറൈസ്ഡ് അനാലിസിസ്: മീഡിയ, ഡോക്യുമെന്റുകൾ, ആർക്കൈവുകൾ, കോഡ്, സിസ്റ്റം ഫയലുകൾ തുടങ്ങിയവ എത്രമാത്രം സ്ഥലം ഉപയോഗിക്കുന്നു എന്ന് തൽക്ഷണം കാണുക.\n- ഹോം ഡയറക്ടറി സ്കാൻ ചെയ്യുക: സുരക്ഷിതമായ സാൻഡ്‌ബോക്സ് എൻവയോൺമെന്റിന് കീഴിൽ നിമിഷങ്ങൾക്കകം നിങ്ങളുടെ ഹോം ഫോൾഡർ സ്കാൻ ചെയ്യുക.\n- പ്രത്യേക ഫോൾഡറുകൾ സ്കാൻ ചെയ്യുക (Pro): വിശകലനം ചെയ്യുന്നതിനായി ഏതെങ്കിലും പ്രത്യേക ഫോൾഡർ ഡ്രാഗ് ആൻഡ് ഡ്രോപ്പ് ചെയ്യുകയോ തിരഞ്ഞെടുക്കുകയോ ചെയ്യുക.\n- മുഴുവൻ ഹാർഡ് ഡ്രൈവും സ്കാൻ ചെയ്യുക (Pro): ജിഗാബൈറ്റുകൾ സ്ഥലം വീണ്ടെടുക്കാൻ നിങ്ങളുടെ ഡിസ്ക് മുഴുവനായും വിശകലനം ചെയ്യുക.\n- QuickLook ഇന്റഗ്രേഷൻ: ഫയലുകൾ നീക്കം ചെയ്യുന്നതിന് മുമ്പ് ആപ്പിനുള്ളിൽ തന്നെ ഫയലുകളുടെ പ്രിവ്യൂ കാണുക.\n- സുരക്ഷിതമായി ഡിലീറ്റ് ചെയ്യുക: ഒന്നിലധികം വലിയ ഫയലുകൾ തിരഞ്ഞെടുത്ത് ഒറ്റ ക്ലിക്കിലൂടെ സുരക്ഷിതമായി macOS ട്രാഷിലേക്ക് മാറ്റുക.\n- ഡെവലപ്പർ ഫീച്ചറുകൾ: പ്രോ മോഡ് ടോഗിൾ ചെയ്യുക, സിമുലേറ്റഡ് ഡെമോ ഡാറ്റ ഉപയോഗിക്കുക, 52 വ്യത്യസ്ത ഭാഷകളിൽ തൽക്ഷണം ടെസ്റ്റ് ചെയ്യുക.\n\nSpectraSpace ഉപയോഗിച്ച് ഇന്ന് തന്നെ നിങ്ങളുടെ സ്റ്റോറേജ് സ്പേസ് വീണ്ടെടുക്കൂ!",
    keywords: "ഡിസ്ക് സ്പേസ്,സ്റ്റോറേജ്,ക്ലീനർ,വിഷ്വലൈസർ,ഫോൾഡർ വലിപ്പം,ഡിസ്ക് മാപ്പ്,അനലൈസർ,ട്രാഷ്,മാക് ക്ലീൻ"
  },
  "mr": {
    promotionalText: "तुमची ड्राइव्ह साफ करा. macOS साठी जलद, सुंदर आणि अंतर्ज्ञान डिसक जागा व्हिज्युअलायझरसह मोठ्या फायली आणि फोल्डर्स त्वरित व्हिज्युअलाइझ करा.",
    description: "SpectraSpace सह तुमची स्टोरेज स्पेस कोणत्या फायलींनी व्यापली आहे ते शोधा.\n\nSpectraSpace हा एक जलद, सुंदर आणि अंतर्ज्ञानी डिसक जागा व्हिज्युअलायझर आहे जो विशेषतः macOS साठी डिझाइन केला आहे. याच्या प्रीमियम इंटरफेस आणि सुपर-फास्ट स्कॅनिंग इंजिनमुळे, तुमच्या मॅकचे स्टोरेज व्यवस्थापित करणे कधीही इतके सोपे नव्हते.\n\nप्रमुख वैशिष्ट्ये:\n- व्हिज्युअल स्टोरेज ब्रेकडाउन: तुमचे फोल्डर्स आणि फायली कलर-कोडेड, परस्परसंवादी कॉलम व्ह्यू आणि चार्टच्या स्वरूपात पहा. तुमच्या सर्वात मोठ्या फायली कुठे लपलेल्या आहेत ते नेमके शोधा.\n- वर्गीकृत विश्लेषण: मीडिया, दस्तऐवज, आर्काइव्ह्ज, कोड, सिस्टम फाइल्स आणि इतर फायलींनी किती जागा व्यापली आहे ते त्वरित पहा.\n- होम डिरेक्टरी स्कॅन करा: सुरक्षित सँडबॉक्स वातावरणात सेकंदात तुमचे होम फोल्डर स्कॅन करा.\n- विशिष्ट फोल्डर्स स्कॅन करा (Pro): विश्लेषण करण्यासाठी कोणतीही विशिष्ट डिरेक्टरी ड्रॅग आणि ड्रॉप करा किंवा निवडा.\n- संपूर्ण हार्ड ड्राइव्ह स्कॅन करा (Pro): गिगाबाइट्स जागा मोकळी करण्यासाठी तुमच्या संपूर्ण डिस्कचे पूर्णपणे विश्लेषण करा.\n- QuickLook एकत्रीकरण: फायलींचे काय करायचे हे ठरवण्यापूर्वी अ‍ॅपमध्येच फायलींचे पूर्वावलोकन करा.\n- सुरक्षित हटवणे: एकाच वेळी अनेक मोठ्या फायली निवडा आणि एका क्लिकवर सुरक्षितपणे macOS ट्रॅशमध्ये हलवा.\n- डेव्हलपर वैशिष्ट्ये: प्रो मोड टॉगल करा, सिम्युलेटेड डेमो डेटा वापरा आणि 52 विविध भाषांमध्ये त्वरित चाचणी घ्या.\n\nSpectraSpace सह आजच तुमची स्टोरेज स्पेस मोकळी करा!",
    keywords: "डिसक जागा,स्टोरेज,क्लीनर,व्हिज्युअलायझर,फोल्डर आकार,डिसक मॅप,अ‍ॅनालायझर,ट्रॅश,मॅक क्लीन,स्पीड अप"
  },
  "no": {
    promotionalText: "Rydd opp på disken. Visualiser store mapper og filer umiddelbart med en rask, vakker og intuitiv diskplass-visualisator for macOS. Finn lagringstyvene.",
    description: "Oppdag hva som spiser opp lagringsplassen din med SpectraSpace.\n\nSpectraSpace er en rask, vakker og intuitiv diskplass-visualisator designet spesielt for macOS. Med sitt førsteklasses grensesnitt og lynhurtige scanningsmotor har det aldri vært enklere å administrere lagringsplassen på din Mac.\n\nHovedfunksjoner:\n- Visuell lagringsoversikt: Se mapper og filer som fargekodede, interaktive kolonner og diagrammer. Finn nøyaktig hvor de største filene dine skjuler seg.\n- Kategorisert analyse: Se umiddelbart hvor mye plass som er opptatt av medier, dokumenter, arkiver, kode, systemfiler og annet.\n- Skann hjemmemappe: Skann hjemmemappen din på sekunder under det sikre sandkassemiljøet.\n- Skann spesifikke mapper (Pro): Dra og slipp eller velg en spesifikk mappe for å analysere innholdet.\n- Skann hele harddisken (Pro): Analyser hele disken for å frigjøre gigabytes med plass.\n- QuickLook-integrasjon: Forhåndsvis filer direkte i appen før du bestemmer deg for hva du vil gjøre med dem.\n- Sikker sletting: Velg flere store filer og flytt dem trygt to macOS-papirkurven med ett enkelt klikk.\n- Utviklerfunksjoner: Slå på Pro-modus, bruk simulerte demodata, og test appen på 52 forskjellige språk umiddelbart.\n\nFrigjør lagringsplass i dag med SpectraSpace!",
    keywords: "diskplass,lagring,renser,visualisering,mappestørrelse,diskkart,analysator,papirkurv,mac,hastighet"
  },
  "or": {
    promotionalText: "ଆପଣଙ୍କର ଡ୍ରାଇଭ୍ ସଫା କରନ୍ତୁ। macOS ପାଇଁ ଏକ ଦ୍ରୁତ, ସୁନ୍ଦರ ଏବଂ ସହଜ ଡିସ୍କ ସ୍ପେସ୍ ଭିଜୁଆଲାଇଜର୍ ସହିତ ବଡ଼ ଫୋଲ୍ଡର୍ ଏବଂ ଫାଇଲଗୁଡିକୁ ତୁରନ୍ତ ଦେଖନ୍ତୁ।",
    description: "SpectraSpace ସହିତ ଆପଣଙ୍କର ଷ୍ଟୋରେଜ୍ ସ୍ପେସ୍ କେଉଁ ଫାଇଲଗୁଡ଼ିକ ଅକ୍ତିଆର କରିଛି ତାହା ଖୋଜି ବାହାର କରନ୍ତୁ।\n\nSpectraSpace ହେଉଛି macOS ପାଇଁ ସ୍ୱତନ୍ତ୍ର ଭାବରେ ଡିଜାଇନ୍ ହୋଇଥିବା ଏକ ଦ୍ରୁତ, ସୁନ୍ଦರ ଏବଂ ସହଜ ଡିସ୍କ ସ୍ପេସ୍ ଭିଜუଆଲାଇଜର୍। ଏହାର ପ୍ରିମିୟମ୍ ଇଣ୍ଟरଫେସ୍ ଏବଂ ସୁପର୍-ଫାଷ୍ଟ ସ୍କାନିଂ ଇଞ୍ଜିନ୍ ସହିତ, ଆପଣଙ୍କର ମ୍ୟାକ୍ ର ଷ୍ଟୋਰੇଜ୍ ପରିଚାଳନା କରିବା କେବେବି ଏତେ ସହଜ ନଥିଲା।\n\nମୁଖ୍ୟ ବୈଶିଷ୍ଟ୍ୟଗುଡିକ:\n- ଭିଜୁଆଲ୍ ଷ୍ଟୋରେଜ୍ ବିଭାଜନ: ଆପଣଙ୍କର ଫୋଲ୍ଡର୍ ଏବଂ ଫାଇଲଗୁଡିକୁ ରଙ୍ਗ-କୋଡ୍, ପାରସ୍ପରିକ କଲମ୍ ଭ୍ୟୁ ଏବଂ ଚାର୍ଟ ଭାବରେ ଦେଖନ୍ତୁ। ଆପଣଙ୍କର ସବୁଠାରୁ ବଡ ଫାଇଲଗୁଡିକ କେଉଁଠାରେ ଲୁଚି ରହିଛି ତାହା ଖୋଜନ୍ତୁ।\n- ବର୍ଗୀକୃත ବିଶ୍ଳେଷଣ: ମିଡିଆ, ଦଲିଲ, ଆର୍କਾਈଭ୍, କୋଡ୍, ସିଷ୍ଟମ୍ ଫାଇଲ୍ ଏବଂ ଅନ୍ୟାନ୍ય ଫାଇଲ୍ ଦ୍ୱାରା କେତେ ସ୍ଥାନ ଅଧିକୃତ ହୋଇଛି ତାହା ତୁরନ୍ତ ଦେଖନ୍ତୁ।\n- ହୋମ୍ ଡିରେକ୍ଟୋରୀ ସ୍କାନ୍ କରନ୍ତୁ: ସୁରักษିତ ସ୍ୟାଣ୍ଡବକ୍ସ ପରିବେଶରେ ସେକେଣ୍ଡ ମଧ୍ୟରେ ଆପଣଙ୍କର ହୋମ୍ ଫୋଲ୍ଡରକୁ ସ୍କାନ୍ କରନ୍ତୁ।\n- ନିର୍ද୍ଦિଷ୍տ ଫୋଲ୍ଡର୍ ସ୍କାନ୍ କରନ୍ତୁ (Pro): ବିଶ୍ଳେଷଣ କରିବାକୁ ଯେକୌଣସି ନିର୍ਦ୍ଦିଷ୍տ ଡିରେକ୍ଟୋରୀକୁ ଡ୍ରାଗ୍ ଏବଂ ଡ୍ରପ୍ କରନ୍ତୁ କਿମ୍ବା ବାଛନ୍ତୁ।\n- ସମ୍ਪୂର୍ଣ୍ଣ ହାର୍ដ ଡ୍ରାଇଭ୍ ସ୍କାନ୍ କରନ୍ତୁ (Pro): ଗିଗାବାଇଟ୍ ସ୍ଥାନ ଖାଲି କରିବା ପାଇଁ ଆପଣଙ୍କର ସମ୍ପୂର୍ଣ୍ଣ ଡିସ୍କର ସମ୍ପୂର୍ଣ୍ଣ ବିଶ୍ଳେଷଣ କରନ୍ତୁ।\n- QuickLook ଏକୀକରଣ: ଫାଇଲଗୁଡିକ ସହିତ କଣ କରିବେ ନିଷ୍ପત્ତି ନେବା ପୂର୍ବରୁ ଆପ୍ ମଧ୍ୟରେ ଫାଇଲଗୁଡିକର ପୂର୍ବାବଲୋಕନ କରନ୍ତୁ।\n- ସୁରକ୍ଷିତ ବିଲୋପ: ଏକାସଙ୍ଗେ ଏକାଧିକ ବଡ଼ ଫାଇଲ୍ ଚୟਨ କରନ୍ତୁ ଏବଂ ସେଗੁଡିକୁ ଗୋଟିଏ କ୍ଲିକରେ ସୁରକ୍ଷିତ ଭାବରେ macOS ଟ୍ରାସକୁ ପଠାନ୍ତୁ।\n- ଡେଭଲପର୍ ବୈଶିଷ୍ଟ୍ୟ: ପ୍ରୋ ମୋଡ୍ ଟଗଲ୍ କରନ୍ତୁ, ନକଲି ଡେମୋ ଡାਟા ବ୍ୟવహାର କରନ୍ତୁ ଏବଂ ୫੨ ଟି ଭିନ୍ନ ଭାଷାରେ ତୁରନ୍ତ ପରୀକ୍षा କରନ୍ତୁ।\n\nSpectraSpace ସହିତ ଆଜି ହିଁ ଆପଣଙ୍କର ଷ୍ଟୋਰੇଜ୍ ସ୍ପେସ୍ ଖାଲି କରନ୍ତୁ!",
    keywords: "ଡିସ୍କ ସ୍ପେସ୍,ଷ୍ଟୋରେଜ୍,କ୍ଲିନର୍,ଭିଜୁଆଲାଇଜର୍,ଫୋଲ୍ଡର୍ ସାଇଜ୍,ଡିସ୍କ ମ୍ୟାପ୍,ଟ୍ରାସ୍,ମ୍ୟାକ୍ କ୍ଲିନ୍,ସ୍ପିଡ୍ ଅପ୍"
  },
  "pl": {
    promotionalText: "Oczyść swój dysk. Wizualizuj duże foldery i pliki natychamast dzięki szybkiemu, pięknemu i intuicyjnemu narzędziu do wizualizacji miejsca na macOS. Znajdź zapychacze.",
    description: "Dowiedz się, co zajmuje miejsce na Twoim dysku dzięki SpectraSpace.\n\nSpectraSpace to szybkie, piękne i intuicyjne narzędzie do wizualizacji przestrzeni dyskowej, zaprojektowane specjalnie dla systemu macOS. Dzięki zaawansowanemu interfejsowi i błyskawicznemu silnikowi skanowania zarządzanie pamięcią Maca nigdy nie było prostsze.\n\nKLUCZOWE FUNKCJE:\n- Wizualny podział pamięci: Przeglądaj foldery i pliki w postaci kolorowych, interaktywnych kolumn i wykresów. Zobacz dokładnie, gdzie ukryte są największe pliki.\n- Analiza kategoryzowana: Natychmiast sprawdź, ile miejsca zajmują multimedia, dokumenty, archiwa, kod, pliki systemowe i inne.\n- Skanowanie katalogu domowego: Przeskanuj folder domowy w kilka sekund w bezpiecznym środowisku piaskownicy.\n- Skanowanie wybranych folderów (Pro): Przeciągnij i upuść lub wybierz dowolny folder, aby przeanalizować jego zawartość.\n- Skanowanie całego dysku (Pro): W pełni przeanalizuj cały dysk, aby odzyskać gigabajty wolnego miejsca.\n- Integracja z QuickLook: Korzystaj z natywnego podglądu plików w aplikacji, zanim zdecydujesz, co z nimi zrobić.\n- Bezpieczne usuwanie: Zaznacz wiele dużych plików i przenieś je bezpiecznie do Kosza systemu macOS jednym kliknięciem.\n- Narzędzia programistyczne: Przełączaj tryb Pro, korzystaj z symulowanych danych demonstracyjnych i testuj aplikację w 52 językach.\n\nOdzyskaj przestrzeń dyskową już dziś dzięki SpectraSpace!",
    keywords: "miejsce na dysku,pamięć,czyszczenie,wizualizacja,rozmiar folderu,mapa dysku,analizator,kosz,mac,szybki"
  },
  "pt-BR": {
    promotionalText: "Limpe seu disco. Visualize pastas e arquivos grandes instantaneamente com um visualizador de espaço em disco rápido, bonito e intuitivo para macOS. Libere espaço.",
    description: "Descubra o que está ocupando o seu espaço de armazenamento com o SpectraSpace.\n\nSpectraSpace é um visualizador de espaço em disco rápido, bonito e intuitivo projetado especificamente para o macOS. Com sua interface premium e motor de varredura ultrarrápido, gerenciar o armazenamento do seu Mac nunca foi tão fácil.\n\nRECURSOS PRINCIPAIS:\n- Detalhamento visual do armazenamento: visualize suas pastas e arquivos como exibições de colunas e gráficos interativos codificados por cores. Veja exatamente onde seus maiores arquivos estão escondidos.\n- Análise categorizada: veja instantaneamente quanto espaço é ocupado por mídias, documentos, arquivos compactados, código, arquivos do sistema e outros.\n- Varredura da pasta pessoal: faça uma varredura na sua pasta de usuário em segundos sob o ambiente de sandbox seguro.\n- Varredura de pastas específicas (Pro): arraste e solte ou escolha qualquer diretório específico para analisar seu conteúdo.\n- Varredura do disco inteiro (Pro): analise totalmente todo o seu disco para recuperar gigabytes de espaço.\n- Integração com QuickLook: visualize arquivos nativamente dentro do aplicativo antes de decidir o que fazer com eles.\n- Exclusão segura: selecione vários arquivos grandes e mova-os com segurança para o Lixo do macOS com um único clique.\n- Recursos para desenvolvedores: ative o modo Pro, use dados de demonstração simulados e teste em 52 idiomas diferentes instantaneamente.\n\nRecupere seu espaço de armazenamento hoje com o SpectraSpace!",
    keywords: "espaço em disco,armazenamento,limpeza,visualizador,tamanho de pasta,mapa de disco,analisador,lixo,mac"
  },
  "pt-PT": {
    promotionalText: "Limpe o seu disco. Visualize pastas e ficheiros grandes instantaneamente com um visualizador de espaço em disco rápido, bonito e intuitivo para macOS. Libere espaço.",
    description: "Descubra o que está a ocupar o seu espaço de armazenamento com o SpectraSpace.\n\nSpectraSpace é um visualizador de espaço em disco rápido, bonito e intuitivo projetado especificamente para o macOS. Com a sua interface premium e motor de varredura ultrarrápido, gerir o armazenamento do seu Mac nunca foi tão fácil.\n\nRECURSOS PRINCIPAIS:\n- Detalhamento visual do armazenamento: visualize as suas pastas e ficheiros como exibições de colunas e gráficos interativos codificados por cores. Veja exatamente onde os seus maiores ficheiros estão escondidos.\n- Análise categorizada: veja instantaneamente quanto espaço é ocupado por multimédia, documentos, arquivos compactados, código, ficheiros do sistema e outros.\n- Varredura da pasta pessoal: faça uma varredura na sua pasta de utilizador em segundos sob o ambiente de sandbox seguro.\n- Varredura de pastas específicas (Pro): arraste e solte ou escolha qualquer diretório específico para analisar o seu conteúdo.\n- Varredura do disco inteiro (Pro): analise totalmente todo o seu disco para recuperar gigabytes de espaço.\n- Integração com QuickLook: visualize ficheiros nativamente dentro da aplicação antes de decidir o que fazer com eles.\n- Eliminação segura: selecione vários ficheiros grandes e mova-os com segurança para o Lixo do macOS com um único clique.\n- Recursos para desenvolvedores: ative o mode Pro, use dados de demonstração simulados e teste em 52 idiomas diferentes instantaneamente.\n\nRecupere o seu espaço de armazenamento hoje com o SpectraSpace!",
    keywords: "espaço em disco,armazenamento,limpeza,visualizador,tamanho de pasta,mapa de disco,analisador,lixo,mac"
  },
  "pa": {
    promotionalText: "ਆਪਣੀ ਡਰਾਈਵ ਸਾਫ਼ ਕਰੋ। macOS ਲਈ ਇੱਕ ਤੇਜ਼, ਸੁੰਦਰ ਅਤੇ ਆਸਾਨ ਡਿਸਕ ਸਪੇਸ ਵਿਜ਼ੂਅਲਾਈਜ਼ਰ ਨਾਲ ਵੱਡੀਆਂ ਫਾਈਲਾਂ ਅਤੇ ਫੋਲਡਰਾਂ ਨੂੰ ਤੁਰੰਤ ਦੇਖੋ।",
    description: "SpectraSpace ਨਾਲ ਖੋਜੋ ਕਿ ਤੁਹਾਡੀ ਸਟੋਰੇਜ ਸਪੇਸ ਕਿਹੜੀਆਂ ਫਾਈਲਾਂ ਘੇਰ ਰਹੀਆਂ ਹਨ।\n\nSpectraSpace ਇੱਕ ਤੇਜ਼, ਸੁੰਦਰ ਅਤੇ ਆਸਾਨ ਡਿਸਕ ਸਪੇਸ ਵਿਜ਼ੂਅਲਾਈਜ਼ਰ ਹੈ ਜੋ ਖਾਸ ਤੌਰ 'ਤੇ macOS ਲਈ ਤਿਆਰ ਕੀਤਾ ਗਿਆ ਹੈ। ਇਸਦੇ ਪ੍ਰੀਮੀਅਮ ਇੰਟਰਫੇਸ ਅਤੇ ਸੁਪਰ-ਫਾਸਟ ਸਕੈਨਿੰਗ ਇੰਜਣ ਦੇ ਨਾਲ, ਤੁਹਾਡੇ ਮੈਕ ਦੀ ਸਟੋਰੇਜ ਦਾ ਪ੍ਰਬੰਧਨ ਕਰਨਾ ਕਦੇ ਵੀ ਇੰਨਾ ਸੌਖਾ ਨਹੀਂ ਰਿਹਾ।\n\nਮੁੱਖ ਵਿਸ਼ੇਸ਼ਤਾਵਾਂ:\n- ਵਿਜ਼ੂਅਲ ਸਟੋਰੇਜ ਬ੍ਰੇਕਡਾਊਨ: ਆਪਣੇ ਫੋਲਡਰਾਂ ਅਤੇ ਫਾਈਲਾਂ ਨੂੰ ਕਲਰ-ਕੋਡਿਡ, ਇੰਟਰਐਕਟਿਵ ਕਾਲਮ ਵਿਊਜ਼ ਅਤੇ ਚਾਰਟਸ ਦੇ ਰੂਪ ਵਿੱਚ ਦੇਖੋ। ਦੇਖੋ ਕਿ ਤੁਹਾਡੀਆਂ ਸਭ ਤੋਂ ਵੱਡੀਆਂ ਫਾਈਲਾਂ ਕਿੱਥੇ ਲੁਕੀਆਂ ਹੋਈਆਂ ਹਨ।\n- ਸ਼੍ਰੇਣੀਬੱਧ ਵਿਸ਼ਲੇਸ਼ਣ: ਤੁਰੰਤ ਦੇਖੋ ਕਿ ਮੀਡੀਆ, ਦਸਤਾਵੇਜ਼ਾਂ, ਆਰਕਾਈਵਜ਼, ਕੋਡ, ਸਿਸਟਮ ਫਾਈਲਾਂ ਅਤੇ ਹੋਰਾਂ ਦੁਆਰਾ ਕਿੰਨੀ ਜਗ੍ਹਾ ਘੇਰੀ ਗਈ ਹੈ।\n- ਹੋਮ ਡਾਇਰੈਕਟਰੀ ਸਕੈਨ ਕਰੋ: ਸੁਰੱਖਿਅਤ ਸੈਂਡਬੌਕਸ ਵਾਤਾਵਰਣ ਦੇ ਤਹਿਤ ਸਕਿੰਟਾਂ ਵਿੱਚ ਆਪਣੇ ਹੋਮ ਫੋਲਡਰ ਨੂੰ ਸਕੈਨ ਕਰੋ।\n- ਖਾਸ ਫੋਲਡਰਾਂ ਨੂੰ ਸਕੈਨ ਕਰੋ (Pro): ਵਿਸ਼ਲੇਸ਼ਣ ਕਰਨ ਲਈ ਕਿਸੇ ਵੀ ਖਾਸ ਡਾਇਰੈਕਟਰੀ ਨੂੰ ਖਿੱਚੋ ਅਤੇ ਛੱਡੋ ਜਾਂ ਚੁਣੋ।\n- ਸਾਰੀ ਹਾਰਡ ਡਰਾਈਵ ਸਕੈਨ ਕਰੋ (Pro): ਗੀਗਾਬਾਈਟ ਜਗ੍ਹਾ ਖਾਲੀ ਕਰਨ ਲਈ ਆਪਣੀ ਪੂਰੀ ਡਿਸਕ ਦਾ ਪੂਰੀ ਤਰ੍ਹਾਂ ਵਿਸ਼ਲੇਸ਼ਣ ਕਰੋ।\n- QuickLook ਏਕੀਕਰਣ: ਫਾਈਲਾਂ ਨਾਲ ਕੀ ਕਰਨਾ է ਇਹ ਫੈਸਲਾ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ ਐਪ ਦੇ ਅੰਦਰ ਹੀ ਫਾਈਲਾਂ ਦਾ ਪੂਰਵ-ਦਰਸ਼ਨ ਕਰੋ।\n- ਸੁਰੱਖਿਅਤ ਮਿਟਾਉਣਾ: ਇੱਕ ਵਾਰ ਵਿੱਚ ਕਈ ਵੱਡੀਆਂ ਫਾਈਲਾਂ ਦੀ ਚੋਣ ਕਰੋ ਅਤੇ ਉਹਨਾਂ ਨੂੰ ਇੱਕ ਕਲਿੱਕ ਨਾਲ ਸੁਰੱਖਿਅਤ ਰੂਪ ਵਿੱਚ macOS ਟ੍ਰੈਸ਼ ਵਿੱਚ ਭੇਜੋ।\n- ਡਿਵੈਲਪਰ ਵਿਸ਼ੇਸ਼ਤਾਵਾਂ: ਪ੍ਰੋ ਮੋਡ ਨੂੰ ਟੌਗਲ ਕਰੋ, ਨਕਲੀ ਡੈਮੋ ਡੇਟਾ ਦੀ ਵਰਤੋਂ ਕਰੋ, ਅਤੇ 52 ਵੱਖ-ਵੱਖ ਭਾਸ਼ਾਵਾਂ ਵਿੱਚ ਤੁਰੰਤ ਟੈਸਟ ਕਰੋ।\n\nSpectraSpace ਨਾਲ ਅੱਜ ਹੀ ਆਪਣੀ ਸਟੋਰੇਜ ਸਪੇਸ ਖਾਲੀ ਕਰੋ!",
    keywords: "ਡਿਸਕ ਸਪੇਸ,ਸਟੋਰੇਜ,ਕਲੀਨਰ,ਵਿਜ਼ੂਅਲਾਈਜ਼ਰ,ਫੋਲਡਰ ਦਾ ਆਕਾਰ,ਡਿਸਕ ਨਕਸ਼ਾ,ਐਨਾਲਾਈਜ਼ਰ,ਟ੍ਰੈਸ਼,ਮੈਕ ਕਲੀਨ,ਸਪੀਡ ਅੱਪ"
  },
  "ro": {
    promotionalText: "Curăță-ți stocarea. Vizualizează folderele și fișierele mari instantaneu cu un vizualizator rapid, frumos și intuitiv al spațiului pe disc pentru macOS. Găsește problemele.",
    description: "Descoperă ce îți ocupă spațiul de stocare cu SpectraSpace.\n\nSpectraSpace este un vizualizator de spațiu pe disc rapid, frumos și intuitiv, conceput special pentru macOS. Cu interfața sa premium și motorul de scanare ultrarapid, gestionarea stocării Mac-ului tău nu a fost niciodată mai simplă.\n\nCARACTERISTICI CHEIE:\n- Structură vizuală a stocării: Vizualizează folderele și fișierele ca diagrame și coloane interactive codificate pe culori. Vezi exact unde se ascund cele mai mari fișiere.\n- Analiză categorisită: Vezi instantaneu cât spațiu este ocupat de fișiere media, documente, arhive, cod, fișiere de sistem și altele.\n- Scanare dosar personal: Scanează-ți dosarul Acasă în câteva secunde într-un mediu securizat de tip sandbox.\n- Scanare foldere specifice (Pro): Glisează și fixează sau alege orice folder specific pentru a-i analiza conținutul.\n- Scanare disc complet (Pro): Analizează complet întregul disc pentru a elibera gigaocteți de spațiu.\n- Integrare QuickLook: Previzualizează fișierele nativ în interiorul aplicației înainte de a decide ce să faci cu ele.\n- Ștergere sigură: Selectează mai multe fișiere mari și mută-le în siguranță în macOS Trash cu un singur clic.\n- Funcții pentru dezvoltatori: Activează modul Pro, folosește date demo simulate și testează aplicația instantaneu în 52 de limbi diferite.\n\nRecuperează-ți spațiul de stocare astăzi cu SpectraSpace!",
    keywords: "spatiu disc,stocare,curatare,vizualizator,dimensiune dosar,harta disc,analizator,cos gunoi,mac,viteza"
  },
  "ru": {
    promotionalText: "Очистите свой диск. Визуализируйте большие папки и файлы мгновенно с помощью быстрого, красивого и интуитивно понятного анализатора дискового пространства для macOS.",
    description: "Узнайте, что занимает место на вашем диске, с помощью SpectraSpace.\n\nSpectraSpace — это быстрый, красивый и интуитивно понятный визуализатор дискового пространства, разработанный специально для macOS. Благодаря премиальному интерфейсу и молниеносному движку сканирования управлять хранилищем вашего Mac стало как никогда просто.\n\nКЛЮЧЕВЫЕ ОСОБЕННОСТИ:\n- Визуальный анализ хранилища: просматривайте папки и файлы в виде цветовых интерактивных графиков и столбцов. Узнайте точное расположение самых больших скрытых файлов.\n- Категоризированный анализ: мгновенно просматривайте место, занятое медиафайлами, документами, архивами, кодом, системными файлами и другими данными.\n- Сканирование домашней папки: сканируйте домашний каталог за секунды в безопасной среде песочницы.\n- Сканирование выбранных папок (Pro): перетаскивайте или выбирайте конкретные папки для детального анализа содержимого.\n- Сканирование всего диска (Pro): полностью проанализируйте весь диск, чтобы вернуть гигабайты свободного места.\n- Интеграция с QuickLook: просматривайте файлы прямо в приложении перед принятием решений об их удалении.\n- Безопасное удаление: выбирайте несколько больших файлов и перемещайте их в Корзину macOS одним щелчком мыши.\n- Функции разработчика: переключайте Pro-режим, используйте демонстрационные данные и мгновенно переводите приложение на любой из 52 поддерживаемых языков.\n\nОчистите память своего Mac уже сегодня с помощью SpectraSpace!",
    keywords: "место на диске,очистка диска,анализатор диска,размер папок,карта диска,корзина,очистить мак,ускорить"
  },
  "sk": {
    promotionalText: "Vyčistite svoj disk. Vizualizujte veľké priečinky a súbory okamžite s rýchlym, pekným a intuitívnym vizualizátorom diskového priestoru pre macOS. Nájdite, čo zaberá miesto.",
    description: "Zistite, čo vám zaberá úložný priestor, s aplikáciou SpectraSpace.\n\nSpectraSpace je rýchly, pekný a intuitívny vizualizátor diskového priestoru navrhnutý špeciálne pre macOS. S jeho prémiovým rozhraním a bleskurýchlym skenovacím modulom nebolo spravovanie úložiska vášho Macu nikdy jednoduchšie.\n\nKĽÚČOVÉ VLASTNOSTI:\n- Vizuálny rozbor úložišťa: Zobrazte svoje priečinky a súbory ako farebne kódované interaktívne stĺpce a grafy. Pozrite sa presne na to, kde sa skrývajú vaše najväčšie súbory.\n- Kategorizovaná analýza: Okamžite uvidíte, koľko miesta zaberajú médiá, dokumenty, archívy, kód, systémové súbory a ďalšie.\n- Skenovanie domovského adresára: Naskenujte svoj domovský priečinok za pár sekúnd v zabezpečenom sandboxovom prostredí.\n- Skenovanie špecifických priečinkov (Pro): Presuňte alebo vyberte akýkoľvek konkrétny adresár na analýzu jeho obsahu.\n- Skenovanie celého pevného disku (Pro): Plne analyzujte celý svoj disk a získajte späť gigabajty voľného miesta.\n- Integrácia QuickLook: Zobrazte si náhľady súborov natívne priamo v aplikácii predtým, než se rozhodnete, čo s nimi urobíte.\n- Bezpečné mazanie: Vyberte viacero veľkých súborov a jedným kliknutím ich bezpečne presuňte do macOS koša.\n- Vývojárske funkcie: Prepínajte režim Pro, používajte simulované demo dáta a okamžite testujte v 52 rôznych jazykoch.\n\nZískajte späť svoj úložný priestor ešte dnes s aplikáciou SpectraSpace!",
    keywords: "diskový priestor,úložisko,čistič,vizualizátor,veľkosť priečinka,mapa disku,analyzátor,kôš,mac,zrýchliť"
  },
  "sl": {
    promotionalText: "Počistite svoj pogon. Takoj vizualizirajte velike mape in datoteke s hitrim, lepim in intuitivnim vizualizatorjem diskovnega prostora za macOS. Poiščite, kaj zaseda tleh.",
    description: "Ugotovite, kaj zaseda vaš prostor za shranjevanje z aplikacijo SpectraSpace.\n\nSpectraSpace je hiter, lep in intuitiven vizualizator diskovnog prostora, zasnovan posebej za macOS. Z njegovim premium vmesnikom in bliskovito hitrim skeniranjem upravljanje pomnilnika vašega Maca še nikoli ni bilo tako enostavno.\n\nKLJUČNE ZNAČAJKE:\n- Vizualni pregled shranjevanja: Oglejte si mape in datoteke kot barvno kodirane interaktivne stolpčne poglede in grafikone. Poglejte natančno, kje se skrivajo vaše največje datoteke.\n- Kategorizirana analiza: Takoj si oglejte, koliko prostora zasedajo mediji, dokumenti, arhivi, koda, sistemske datoteke in drugo.\n- Skeniranje domačega imenika: V nekaj sekundah skenirajte svojo domačo mapo v varnem peskovniku.\n- Skeniranje določenih map (Pro): Povlecite in spustite ali izberite kateri koli določen imenik za analizo njegove vsebine.\n- Skeniranje celotnega trdega diska (Pro): Popolnoma analizirajte celoten disk, da sprostite gigabajte prostora.\n- Integracija QuickLook: Predogled datotek neposredno v aplikaciji, preden se odločite, kaj boste storili z njimi.\n- Varno brisanje: Izberite več velikih datotek in jih z enim klikom varno premaknite v macOS smeti.\n- Funkcije za razvijalce: Vklopite način Pro, uporabite simulirane demo podatke in takoj testirajte v 52 različnih jezikih.\n\nSprostite svoj prostor za shranjevanje danes z aplikacijo SpectraSpace!",
    keywords: "prostor na disku,shranjevanje,čistilec,vizualizator,velikost mape,zemljevid diska,analizator,smeti,mac"
  },
  "es-ES": {
    promotionalText: "Limpia tu disco. Visualiza carpetas y archivos grandes al instante con un visualizador de espacio en disco rápido, hermoso e intuitivo para macOS. Encuentra qué ocupa espacio.",
    description: "Descubre qué está consumiendo tu espacio de almacenamiento con SpectraSpace.\n\nSpectraSpace es un visualizador de espacio en disco rápido, hermoso e intuitivo diseñado específicamente para macOS. Con su interfaz premium y su motor de escaneo ultrarrápido, administrar el almacenamiento de tu Mac nunca ha sido tan fácil.\n\nCARACTERÍSTICAS CLAVE:\n- Desglose visual del almacenamiento: visualiza tus carpetas y archivos como gráficos y columnas interactivas codificadas por colores. Mira exactamente dónde se esconden tus archivos más grandes.\n- Análise categorizado: consulta al instante cuánto espacio ocupan los medios, documentos, archivos comprimidos, código, archivos del sistema y otros.\n- Escaneo del directorio de inicio: escanea tu carpeta de inicio en segundos bajo el entorno seguro del sandbox.\n- Escaneo de carpetas específicas (Pro): arrastra y suelta o elige cualquier directorio específico para analizar su contenido.\n- Escaneo del disco duro completo (Pro): analiza completamente todo tu disco para reclamar gigabytes de espacio.\n- Integración con QuickLook: previsualiza archivos de manera nativa dentro de la aplicación antes de decidir qué hacer con ellos.\n- Eliminación segura: selecciona varios archivos grandes y muévelos de manera segura a la papelera de macOS con un solo clic.\n- Funciones para desarrolladores: activa el modo Pro, utiliza datos de demonstração simulados y prueba al instante en 52 idiomas diferentes.\n\n¡Reclama tu espacio de almacenamiento hoy con SpectraSpace!",
    keywords: "espacio de disco,almacenamiento,limpieza,visualizador,tamaño de carpeta,mapa de disco,analizador,mac"
  },
  "es-MX": {
    promotionalText: "Limpia tu disco. Visualiza carpetas y archivos grandes al instante con un visualizador de espacio en disco rápido, hermoso e intuitivo para macOS. Encuentra qué ocupa espacio.",
    description: "Descubre qué está consumiendo tu espacio de almacenamiento con SpectraSpace.\n\nSpectraSpace es un visualizador de espacio en disco rápido, hermoso e intuitivo diseñado específicamente para macOS. Con su interfaz premium y su motor de escaneo ultrarrápido, administrar el almacenamiento de tu Mac nunca ha sido tan fácil.\n\nCARACTERÍSTICAS CLAVE:\n- Desglose visual del almacenamiento: visualiza tus carpetas y archivos como gráficos y columnas interactivas codificadas por colores. Mira exactamente dónde se esconden tus archivos más grandes.\n- Análisis categorizado: consulta al instante cuánto espacio ocupan los medios, documentos, archivos comprimidos, código, archivos del sistema y otros.\n- Escaneo del directorio de inicio: escanea tu carpeta de inicio en segundos bajo el entorno seguro del sandbox.\n- Escaneo de carpetas específicas (Pro): arrastra y suelta o elige cualquier directorio específico para analizar su contenido.\n- Escaneo del disco duro completo (Pro): analiza completamente todo tu disco para reclamar gigabytes de espaço de almacenamiento.\n- Integración con QuickLook: previsualiza archivos de manera nativa dentro de la aplicación antes de decidir qué hacer con ellos.\n- Eliminación segura: selecciona varios archivos grandes y muévelos de manera segura a la papelera de macOS con un solo clic.\n- Funciones para desarrolladores: activa el modo Pro, utiliza datos de demostración simulados y prueba al instante en 52 idiomas diferentes.\n\n¡Reclama tu espaço de almacenamiento hoy con SpectraSpace!",
    keywords: "espacio de disco,almacenamiento,limpieza,visualizador,tamaño de carpeta,mapa de disco,analizador,mac"
  },
  "sv": {
    promotionalText: "Rensa disken. Visualisera stora mappar och filer direkt med en snabb, vacker och intuitiv diskutrymmesvisualisator för macOS. Hitta lagringstjuvarna.",
    description: "Upptäck vad som äter upp ditt lagringsutrymme med SpectraSpace.\n\nSpectraSpace är en snabb, vacker och intuitiv diskutrymmesvisualisator designad speciellt för macOS. Med sitt förstklassiga gränssnitt och blixtsnabba skanningsmotor har det aldrig varit enklare att hantera din Macs lagring.\n\nHUVUDFUNKTIONER:\n- Visuell lagringsnedbrytning: Visa dina mappar och filer som färgkodade, interaktiva kolumner och diagram. Se exakt var dina största filer gömmer sig.\n- Kategoriserad analys: Se direkt hur mycket utrymme som upptas av media, dokument, arkiv, kod, systemfiler och annat.\n- Skanna hemkatalog: Skanna din hemmapp på några sekunder i den säkra sandbox-miljön.\n- Skanna specifika mappar (Pro): Dra och släpp eller välj en specifik mapp för att analysera dess innehåll.\n- Skanna hela hårddisken (Pro): Analysera hela din disk för att frigöra gigabytes med utrymme.\n- QuickLook-integrering: Förhandsgranska filer i appen innan du bestämmer vad du ska göra med dem.\n- Säker borttagning: Markera flera stora filer och flytta dem säkert till macOS papperskorg med ett klick.\n- Utvecklarfunktioner: Slå på Pro-läge, använd simulerad demodata och testa appen på 52 olika språk direkt.\n\nFrigör ditt lagringsutrymme idag med SpectraSpace!",
    keywords: "diskutrymme,lagring,rensare,visualisering,mappstorlek,diskkarta,analysator,papperskorg,mac,snabb"
  },
  "ta": {
    promotionalText: "உங்கள் டிரைவை சுத்தம் செய்யுங்கள். macOS க்கான விரைவான, அழகான மற்றும் உள்ளுணர்வு வட்டு விண்வெளி காட்சிப்படுத்தல் மூலம் பெரிய கோப்புறைகள் மற்றும் கோப்புகளை உடனடியாக காட்சிப்படுத்துங்கள்.",
    description: "SpectraSpace மூலம் உங்கள் சேமிப்பக இடத்தை எந்த கோப்புகள் ஆக்கிரமித்துள்ளன என்பதைக் கண்டறியவும்.\n\nSpectraSpace என்பது macOS க்காக பிரத்யேகமாக வடிவமைக்கப்பட்ட ஒரு விரைவான, அழகான மற்றும் உள்ளுணர்வு வட்டு விண்வெளி காட்சிப்படுத்தல் கருவியாகும். இதன் பிரீமியம் இடைமுகம் மற்றும் அதிவேக ஸ்கேனிங் எஞ்சின் மூலம், உங்கள் மேக்கின் சேமிப்பகத்தை நிர்வகிப்பது எப்போதும் எளிதாக இருந்ததில்லை.\n\nமுக்கிய அம்சங்கள்:\n- காட்சி சேமிப்பக முறிவு: உங்கள் கோப்புறைகள் மற்றும் கோப்புகளை வண்ணக் குறியீட்டு, ஊடாடும் நெடுவரிசை காட்சிகள் மற்றும் விளக்கப்படங்களாகப் பார்க்கவும். உங்கள் மிகப்பெரிய கோப்புகள் எங்கு மறைக்கப்பட்டுள்ளன என்பதைத் துல்லியமாகக் கண்டறியவும்.\n- வகைப்படுத்தப்பட்ட பகுப்பாய்வு: மீடியா, ஆவணங்கள், காப்பகங்கள், குறியீடு, கணினி கோப்புகள் மற்றும் பிறவற்றால் எவ்வளவு இடம் ஆக்கிரமிக்கப்பட்டுள்ளது என்பதை உடனடியாகப் பார்க்கவும்.\n- முகப்பு கோப்பகத்தை ஸ்கேன் செய்: பாதுகாப்பான சாண்ட்பாக்ஸ் சூழலின் கீழ் நொடிகளில் உங்கள் முகப்பு கோப்புறையை ஸ்கேன் செய்யவும்.\n- குறிப்பிட்ட கோப்புறைகளை ஸ்கேன் செய் (Pro): எந்தவொரு குறிப்பிட்ட கோப்பகத்தையும் ஸ்கேன் செய்ய இழுத்து விடவும் அல்லது தேர்ந்தெடுக்கவும்.\n- முழு வன் வட்டை ஸ்கேன் செய் (Pro): ஜிகாபைட் இடத்தை மீட்டெடுக்க உங்கள் முழு வட்டின் முழு பகுப்பாய்வை மேற்கொள்ளவும்.\n- QuickLook ஒருங்கிணைப்பு: கோப்புகளுடன் என்ன செய்வது என்று தீர்மானிப்பதற்கு முன் பயன்பாட்டின் உள்ளே கோப்புகளை முன்னோட்டமிடுங்கள்.\n- பாதுகாப்பான நீக்கம்: ஒரே நேரத்தில் பல பெரிய கோப்புகளைத் தேர்ந்தெடுத்து, ஒரே கிளிக்கில் பாதுகாப்பாக macOS குப்பைக்கு நகர்த்தவும்.\n- டெவலப்பர் அம்சங்கள்: புரோ பயன்முறையை நிலைமாற்று, உருவகப்படுத்தப்பட்ட டெમો தரவைப் பயன்படுத்து, மற்றும் 52 வெவ்வேறு மொழிகளில் உடனடியாகச் சோதிக்கவும்.\n\nSpectraSpace உடன் இன்று உங்கள் சேமிப்பக இடத்தை மீட்டெடுக்கவும்!",
    keywords: "வட்டு இடம்,சேமிப்பு,சுத்தம்,விஷுவலைசர்,கோப்பு அளவு,வட்டு வரைபடம்,அனலைசர்,குப்பைத்தொட்டி,மேக் கிளீன்"
  },
  "te": {
    promotionalText: "మీ డ్రైవ్‌ను శుభ్రం చేయండి. macOS కోసం వేగవంతమైన, అందమైన మరియు స్పష్టమైన డిస్క్ స్పేస్ విజువలైజర్‌తో పెద్ద ఫోల్డర్‌లు మరియు ఫైల్‌లను తక్షణమే విజువలైజ్ చేయండి.",
    description: "SpectraSpace ద్వారా మీ నిల్వ స్థలాన్ని ఏ ఫైల్‌లు ఆక్రమిస్తున్నాయో కనుగొనండి.\n\nSpectraSpace என்பது macOS కోసం ప్రత్యేకంగా రూపొందించబడిన వేగవంతమైన, అందమైన మరియు స్పష్టమైన డిస్క్ స్పేస్ విజువలైజర్. దీని ప్రీమియం ఇంటర్‌ఫేస్ మరియు సూపర్-ఫాస్ట్ స్แกనింగ్ ఇంజిన్‌తో, మీ మాక్ నిల్వను నిర్వహించడం ఎప్పుడూ ఇంత సులభం కాదు.\n\nముఖ్య లక్షణాలు:\n- విజువల్ స్టోరేజ్ బ్రేక్‌డౌన్: మీ ఫోల్డర్‌లు మరియు ఫైల్‌లను కలర్-కోడెడ్, ఇంటరాక్టిവ് కాలమ్ వీక్షణలు మరియు చార్ట్‌లుగా వీక్షించండి. మీ అతి పెద్ద ఫైల్‌లు ఎక్కడ దాగి ఉన్నాయో సరిగ్గా కనుగొనండి.\n- వర్గీకృత విశ్లేషణ: agenda, పత్రాలు, ఆర్కైవ్‌లు, కోడ్, సిస్టమ్ ఫైల్‌లు మరియు ఇతర వాటి ద్వారా ఎంత స్థలం ఆక్రమించబడిందో తక్షణమే చూడండి.\n- హోమ్ డైరెక్టరీని స్కాన్ చేయండి: సురక్షితమైన శాండ్‌బాక్స్ వాతావरणంలో సెకన్లలో మీ హోమ్ ఫోల్డర్‌ను స్కాన్ చేయండి.\n- నిర్దిಷ್ಟ ఫోల్డర్‌లను స్కాన్ ചെയ്യുക (Pro): ఏదైనా నిర్దిష్ట డైరెక్టరీని విశ్లేషించడానికి లాగి వదలండి లేదా ఎంచుకోండి.\n- మొత్తం హార్డ్ డ్రైవ్‌ను స్కాన్ చేయండి (Pro): గిగాబైట్ల స్థలాన్ని ఖాళీ చేయడానికి మీ మొత్తం డిస్క్‌ను పూర్తిగా విశ్లేషించండి.\n- QuickLook అనుసంధానం: ఫైల్‌లతో ఏమి చేయాలో నిర్ణయించుకునే ముందు యాప్‌లోనే ఫైల్‌లను ప్రివ్యూ చేయండి.\n- సురักษిత తొలగింపు: ఒకేసారి బహుళ పెద్ద ఫైల్‌లను ఎంచుకుని, వాటిని ఒకే క్లిక్‌తో సురક્ષิตంగా macOS ట్రాష్‌కు తరలించండి.\n- డెవలపర్ ఫీచర్లు: ప్రో మోడ్‌ను టోகுల్ చేయండి, అనుకరణ డెમો డేటాను ఉపయోగించండి మరియు 52 వివిధ భాషలలో తక్షణమే పరీక్షించండి.\n\nSpectraSpaceతో ఈరోజు మీ నిల్వ స్థలాన్ని ఖాళీ చేయండి!",
    keywords: "డిస్క్ స్పేస్,స్టోరేజ్,క్లీనర్,విజువలైజర్,ఫోల్డర్ పరిమాణం,డిస్క్ మ్యాప్,అనలైజర్,ట్రాష్,మాక్ క్లీన్"
  },
  "th": {
    promotionalText: "ทำความสะอาดไดรฟ์ของคุณ แสดงภาพโฟลเดอร์และไฟล์ขนาดใหญ่ได้ทันทีด้วยพื้นที่ดิสก์ที่รวดเร็ว สวยงาม และใช้งานง่ายสำหรับ macOS หาตัวกินพื้นที่เก็บข้อมูล",
    description: "ค้นพบว่าอะไรกำลังกินพื้นที่เก็บข้อมูลของคุณด้วย SpectraSpace\n\nSpectraSpace คือเครื่องมือแสดงภาพพื้นที่ดิสก์ที่รวดเร็ว สวยงาม และใช้งานง่าย ซึ่งได้รับการออกแบบมาสำหรับ macOS โดยเฉพาะ ด้วยอินเทอร์เฟซระดับพรีเมียมและเครื่องมือสแกนที่เร็วปานสายฟ้าแลบ การจัดการพื้นที่เก็บข้อมูลของ Mac จึงไม่เคยง่ายขนาดนี้มาก่อน\n\nคุณสมบัติหลัก:\n- การแบ่งพื้นที่เก็บข้อมูลแบบแสดงภาพ: ดูโฟลเดอร์และไฟล์ของคุณเป็นมุมมองคอลัมน์และแผนภูมิเชิงโต้ตอบที่มีรหัสสี ดูว่าไฟล์ที่ใหญ่ที่สุดของคุณถูกซ่อนไว้ที่ใดอย่างแม่นยำ\n- การวิเคราะห์ตามหมวดหมู่: ดูพื้นที่ที่ถูกใช้งานโดยสื่อ, เอกสาร, ไฟล์บีบอัด, โค้ด, ไฟล์ระบบ และอื่น ๆ ได้ทันที\n- สแกนโฟลเดอร์เริ่มต้นของผู้ใช้: สแกนโฟลเดอร์โฮมของคุณในเวลาไม่กี่วินาทีภายใต้สภาพแวดล้อมแซนด์บ็อกซ์ที่ปลอดภัย\n- สแกนโฟลเดอร์เฉพาะ (Pro): ลากและวางหรือเลือกโฟลเดอร์ใด ๆ เพื่อวิเคราะห์เนื้อหาภายใน\n- สแกนทั้งฮาร์ดไดรฟ์ (Pro): วิเคราะห์ดิสก์ทั้งหมดของคุณอย่างสมบูรณ์เพื่อทวงคืนพื้นที่เก็บข้อมูลหลายกิกะไบต์\n- การทำงานร่วมกับ QuickLook: ดูตัวอย่างไฟล์ในแอปได้โดยตรงก่อนที่จะตัดสินใจว่าจะทำอย่างไรกับไฟล์เหล่านั้น\n- การลบอย่างปลอดภัย: เลือกไฟล์ขนาดใหญ่หลายไฟล์แล้วย้ายไปยังถังขยะของ macOS ได้อย่างปลอดภัยด้วยการคลิกเพียงครั้งเดียว\n- คุณสมบัติสำหรับนักพัฒนา: สลับโหมด Pro, ใช้ข้อมูลจำลองสำหรับสาธิต และทดสอบแอปใน 52 ภาษาที่แตกต่างกันได้ทันที\n\nทวงคืนพื้นที่เก็บข้อมูลของคุณวันนี้ด้วย SpectraSpace!",
    keywords: "พื้นที่ดิสก์,พื้นที่เก็บข้อมูล,ตัวล้างพื้นที่,ตัวแสดงภาพดิสก์,ขนาดโฟลเดอร์,ถังขยะ,ล้างเครื่องmac,สปีดอัพ"
  },
  "tr": {
    promotionalText: "Sürücünüzü temizleyin. macOS için hızlı, güzel ve sezgisel bir disk alanı görselleştirici ile büyük klasörleri ve dosyaları anında görselleştirin. Nelerin yer kapladığını bulun.",
    description: "SpectraSpace ile depolama alanınızı nelerin kapladığını keşfedin.\n\nSpectraSpace, macOS için özel olarak tasarlanmış hızlı, güzel ve sezgisel bir disk alanı görselleştiricisidir. Premium arayüzü ve ışık hızındaki tarama motoruyla Mac'inizin depolama alanını yönetmek hiç bu kadar kolay olmamıştı.\n\nANA ÖZELLİKLER:\n- Görsel Depolama Analizi: Klasörlerinizi ve dosyalarınızı renk kodlu, etkileşimli sütun görünümleri ve grafikler olarak görüntüleyin. En büyük dosyalarınızın tam olarak nerede gizlendiğini görün.\n- Depolama Kategorileri Analizi: Medya, Belgeler, Arşivler, Kod, Sistem dosyaları ve diğerlerinin ne kadar yer kapladığını anında görün.\n- Ana Dizini Tara: Güvenli korumalı alan (sandbox) ortamında ana klasörünüzü saniyeler içinde tarayın.\n- Belirli Klasörleri Tara (Pro): İçeriğini analiz etmek için herhangi bir klasörü sürükleyip bırakın veya seçin.\n- Tüm Sabit Diski Tara (Pro): Gigabaytlarca alanı geri kazanmak için diskinizi tamamen analiz edin.\n- QuickLook Entegrasyonu: Dosyalarla ne yapacağınıza karar vermeden önce uygulama içinde yerel olarak önizleyin.\n- Güvenli Silme: Birden fazla büyük dosyayı seçin og tek bir tıklamayla güvenli bir şekilde macOS Çöp Kutusu'na taşıyın.\n- Geliştirici Özellikleri: Pro modunu açın/kapatın, simüle edilmiş demo verilerini kullanın ve anında 52 farklı dilde test edin.\n\nDepolama alanınızı bugün geri kazanın SpectraSpace ile!",
    keywords: "disk alanı,depolama,temizleyici,görselleştirici,klasör boyutu,disk haritası,analizör,çöp kutusu,mac"
  },
  "uk": {
    promotionalText: "Очистіть свій диск. Миттєво візуалізуйте великі папки та файли за допомогою швидкого, красивого та інтуїтивно зрозумілого аналізатора дискового простору для macOS.",
    description: "Дізнайтеся, що займає місце на вашому диску, за допомогою SpectraSpace.\n\nSpectraSpace — це швидкий, красивий та інтуїтивно зрозумілий візуалізатор дискового простору, розроблений спеціально для macOS. Завдяки преміальному інтерфейсу та блискавичному механізму сканування сканувати диски на вашому Mac стало простіше.\n\nКЛЮЧОВІ ОСОБЛИВОСТІ:\n- Візуальний аналіз сховища: переглядайте папки та файли у вигляді колірних інтерактивних графіків і стовпців. Дізнайтеся точне розташування найбільших прихованих файлів.\n- Категоризований аналіз: миттєво переглядайте місце, зайняте медіафайлами, документами, архівами, кодом, системними файлами та іншими даними.\n- Сканування домашньої папки: скануйте домашній каталог за секунди у безпечному середовищі пісочниці.\n- Сканування вибраних папок (Pro): перетягуйте або вибирайте конкретні папки для детального аналізу вмісту.\n- Сканування всього диска (Pro): повністю проаналізуйте весь диск, щоб повернути гігабайти вільного місця.\n- Інтеграція з QuickLook: переглядайте файли прямо в додатку перед прийняттям рішень про їх видалення.\n- Безпечне видалення: вибирайте кілька великих файлів і переміщуйте їх у Смітник macOS одним клацанням миші.\n- Функції розробника: перемикайте Pro-режим, використовуйте демонстраційні дані та миттєво перекладайте додаток на будь-юку з 52 підтримуваних мов.\n\nОчистіть пам'ять свого Mac уже сьогодні за допомогою SpectraSpace!",
    keywords: "дисковий простір,очищення диска,аналізатор диска,розмір папок,карта диска,смітник,очистити мак,прискорити"
  },
  "ur": {
    promotionalText: "اپنی ڈرائیو صاف کریں۔ macOS کے لیے ایک تیز, خوبصورت اور آسان ڈسک اسپیس وژولائزر کے ساتھ بڑے فولڈرز اور فائلوں کو فوری طور پر دیکھیں۔ جانیں کون جگہ کھا رہا ہے۔",
    description: "SpectraSpace کے ساتھ دریافت کریں کہ آپ کے اسٹوریج کی جگہ کون سی فائلیں گھیر رہی ہیں۔\n\nSpectraSpace ایک تیز, خوبصورت اور آسان ڈسک اسپیس وژولائزر ہے جو خاص طور پر macOS کے لیے ڈیزائن کیا گیا ہے۔ اس کے پریمیم انٹرفیس اور سپر فاسٹ اسکیننگ انجن کے ساتھ، آپ کے میک کے اسٹوریج کا انتظام کرنا کبھی اتنا آسان نہیں رہا۔\n\nاہم خصوصیات:\n- وژول اسٹوریج بریک ڈاؤن: اپنے فولڈرز اور فائلوں کو کلر کوڈڈ، انٹرایکٹو کالم ویوز اور چارٹس کے طور پر دیکھیں۔ دیکھیں کہ آپ کی سب سے بڑی فائلیں کہاں چھپی ہیں۔\n- درجہ بندی کا تجزیہ: فوری طور پر دیکھیں کہ میڈیا, دستاویزات، آرکائیوز، کوڈ، سسٹم فائلوں اور دیگر کے ذریعے کتنی جگہ گھیرے گئی ہے۔\n- ہوم ڈائریکٹری اسکین کریں: محفوظ سینڈ باکس ماحول کے تحت سیکنڈوں میں اپنے ہوم فولڈر کو اسکین کریں۔\n- مخصوص فولڈرز اسکین کریں (Pro): کسی بھی مخصوص ڈائریکٹری کو اسکین کرنے کے لیے کھینچیں اور چھوڑیں یا منتخب کریں۔\n- پوری ہارڈ ڈرائیو اسکین کریں (Pro): گیگا بائٹس جگہ خالی کرنے کے لیے اپنے پور ڈسک کا مکمل تجزیہ کریں۔\n- QuickLook انضمام: فائلوں کو ہٹانے کا فیصلہ کرنے سے پہلے ایپ کے اندر ہی فائلوں کا پیش نظارہ کریں۔\n- محفوظ طریقے سے حذف کرنا: ایک ساتھ کئی بڑی فائلوں کا انتخاب کریں اور انہیں ایک کلک سے محفوظ طریقے سے macOS ٹریش میں منتقل کریں۔\n- ڈویلپر کی خصوصیات: پرو موڈ کو ٹوگل کریں، نقلی ڈیمو ڈیٹا استعمال کریں، اور 52 مختلف زبانوں میں فوری طور پر جانچ کریں۔\n\nSpectraSpace کے ساتھ آج ہی اپنا اسٹوریج اسپیس خالی کریں!",
    keywords: "ڈسک کی جگہ,اسٹوریج,کلینر,وژولائزر,فولڈر کا سائز,ڈسک میپ,انالائزر,ٹریش,میک کلین,اسپیڈ اپ"
  },
  "vi": {
    promotionalText: "Dọn dẹp ổ đĩa. Trực quan hóa các thư mục và tệp lớn ngay lập tức với trình hiển thị không gian đĩa nhanh, đẹp và trực quan cho macOS. Tìm kiếm file rác chiếm chỗ.",
    description: "Khám phá những gì đang chiếm dung lượng lưu trữ của bạn với SpectraSpace.\n\nSpectraSpace là trình hiển thị dung lượng đĩa nhanh, đẹp mắt và trực quan được thiết kế dành riêng cho macOS. Với giao diện cao cấp và công cụ quét nhanh như chớp, việc quản lý bộ bộ nhớ của Mac chưa bao giờ dễ dàng hơn thế.\n\nCÁC TÍNH NĂNG CHÍNH:\n- Phân tích bộ nhớ trực quan: Xem các thư mục và tệp của bạn dưới dạng chế độ xem cột và biểu đồ tương tác được mã hóa màu. Xem chính xác nơi các tệp lớn nhất của bạn được ẩn.\n- Phân tích theo danh mục: Xem ngay lập tức lượng không gian được chiếm bởi Phương tiện, Tài liệu, Lưu trữ, Mã, Tệp hệ thống và các tệp khác.\n- Quét thư mục cá nhân: Quét thư mục gốc của bạn trong vài giây dưới môi trường hộp cát (sandbox) an toàn.\n- Quét các thư mục cụ thể (Pro): Kéo và thả hoặc chọn bất kỳ thư mục cụ thể nào để phân tích nội dung của nó.\n- Quét toàn bộ ổ cứng (Pro): Phân tích hoàn toàn toàn bộ đĩa của bạn để lấy lại hàng gigabyte dung lượng.\n- Tích hợp QuickLook: Xem trước các tệp trực tiếp trong ứng dụng trước khi quyết định xử lý chúng.\n- Xóa an toàn: Chọn nhiều tệp lớn và di chuyển chúng an toàn vào Thùng rác macOS chỉ bằng một cú nhấp chuột.\n- Tính năng dành cho nhà phát triển: Chuyển đổi chế độ Pro, sử dụng dữ liệu demo mô phỏng và kiểm tra ngay trên 52 ngôn ngữ khác nhau.\n\nGiải phóng không gian lưu trữ của bạn ngay hôm nay với SpectraSpace!",
    keywords: "dung lượng đĩa,bộ nhớ,dọn dẹp,trực quan hóa,kích thước thư mục,bản đồ đĩa,thùng rác,dọn mac,tốc độ"
  }
};

for (const [langCode, trans] of Object.entries(translationPool)) {
  versionLocalizations[langCode] = trans;
}

const fullMetadata = {};
for (const [locale, data] of Object.entries(versionLocalizations)) {
  fullMetadata[locale] = {
    ...data,
    ...commonUrls
  };
}

const jsonPath = path.join(__dirname, 'version_metadata_localizations.json');
fs.writeFileSync(jsonPath, JSON.stringify(fullMetadata, null, 2), 'utf8');
console.log(`✓ Generated App Store version metadata for ${Object.keys(fullMetadata).length} locales at ${jsonPath}`);

const i18nPath = path.join(__dirname, '../src/i18n.js');
let i18nContent = fs.readFileSync(i18nPath, 'utf8');

const anchor = '};\n\n// Simple helper to get user browser language code';
const index = i18nContent.lastIndexOf(anchor);

if (index === -1) {
  console.error("✗ Failed to locate injection anchor in i18n.js!");
  process.exit(1);
}

let additions = '';
for (const [langCode, translationsObj] of Object.entries(missingInApp)) {
  additions += `,\n  ${langCode}: {\n`;
  for (const [key, value] of Object.entries(translationsObj)) {
    const escapedValue = value.replace(/"/g, '\\"');
    additions += `    ${key}: "${escapedValue}",\n`;
  }
  additions = additions.slice(0, -2) + '\n  }';
}

const updatedI18n = i18nContent.slice(0, index) + additions + '\n' + i18nContent.slice(index);
fs.writeFileSync(i18nPath, updatedI18n, 'utf8');
console.log("✓ Successfully injected missing language translations into src/i18n.js");
