import json
import os

translations = {
    "af": {
        "gs_col_analysis_title": "Visuele grootte-analise",
        "gs_col_analysis_desc": "Lêers en gidse in elke gids word volgens grootte gerangskik sodat jy met 'n oogopslag kan sien waar spasie gebruik word, met 'n kleurgekodeerde ontleding volgens dokumenttipe. Skrap lêers direk vanaf die gebruikerskoppelvlak.",
        "gs_step_3_body": "Die gratis weergawe laat jou toe om jou hele tuisgids te skandeer. Die pro-weergawe laat jou toe om enige gids of jou hele hardeskyf te skandeer."
    },
    "ar": {
        "gs_col_analysis_title": "تحليل الحجم المرئي",
        "gs_col_analysis_desc": "يتم ترتيب الملفات والمجلدات في كل دليل حسب الحجم لتتمكن من معرفة أين تستهلك المساحة بلمحة سريعة، مع تقسيم ملون حسب نوع المستند. احذف الملفات مباشرة من واجهة المستخدم.",
        "gs_step_3_body": "تتيح لك النسخة المجانية مسح دليل الصفحة الرئيسية بالكامل. تتيح لك النسخة المدفوعة (Pro) مسح أي مجلد أو قرصك الصلب بالكامل."
    },
    "bg": {
        "gs_col_analysis_title": "Визуално разпределение на размера",
        "gs_col_analysis_desc": "Файловете и папките във всяка директория са подредени по размер, така че да можете да видите с един поглед къде се консумира място, с цветно кодирано разпределение по тип документ. Изтривайте файлове директно от потребителската среда.",
        "gs_step_3_body": "Безплатната версия ви позволява да сканирате цялата си домашна директория. Професионалната версия (Pro) ви позволява да сканирате всяка папка или целия си хард диск."
    },
    "bn": {
        "gs_col_analysis_title": "ভিজ্যুয়াল আকারের বিশ্লেষণ",
        "gs_col_analysis_desc": "প্রতিটি ডিরেক্টরির ফাইল এবং ফোল্ডারগুলি আকার অনুসারে সাজানো হয় যাতে আপনি এক নজره দেখতে পারেন কোথায় জায়গা ব্যবহার হচ্ছে, সাথে নথির ধরণ অনুসারে রঙ-কোডেড বিশ্লেষণ রয়েছে। সরাসরি ইউজার ইন্টারফেস থেকে ফাইল মুছে ফেলুন।",
        "gs_step_3_body": "বিনামূল্যে সংস্করণটি আপনাকে আপনার সম্পূর্ণ হোম ডিরেক্টরি স্ক্যান করতে দেয়। প্রো সংস্করণটি আপনাকে যেকোনো ফোল্ডার বা আপনার সম্পূর্ণ হার্ড ড্রাইভ স্ক্যান করতে দেয়।"
    },
    "ca": {
        "gs_col_analysis_title": "Desglosament visual de la mida",
        "gs_col_analysis_desc": "Els fitxers i carpetes de cada directori estan ordenats per mida perquè puguis veure d'un cop d'ull on es consumeix l'espai, amb un desglosament codificat per colors segons el tipus de document. Suprimeix fitxers directament des de la interfície d'usuari.",
        "gs_step_3_body": "La versió gratuïta permet escanejar tot el teu directori d'inici. La versió pro permet escanejar qualsevol carpeta o tot el teu disc dur."
    },
    "cs": {
        "gs_col_analysis_title": "Vizuální rozdělení velikosti",
        "gs_col_analysis_desc": "Soubory a složky v každém adresáři jsou seřazeny podle velikosti, abyste na první pohled viděli, kde je místo využíváno, s barevně rozlišeným rozdělením podle typu dokumentu. Soubory můžete mazat přímo z uživatelského rozhraní.",
        "gs_step_3_body": "Bezplatná verze vám umožňuje prohledat celý domovský adresář. Verze Pro vám umožňuje prohledat jakoukoli složku nebo celý pevný disk."
    },
    "cy": {
        "gs_col_analysis_title": "Dadansoddiad Maint Gweledol",
        "gs_col_analysis_desc": "Mae ffeiliau a ffolderi ym mhob cyfeiriadur wedi'u trefnu yn ôl maint fel y gallwch weld ar gip lle mae gofod yn cael ei ddefnyddio, gyda dadansoddiad wedi'i godio â lliw yn ôl math o ddogfen. Dileu ffeiliau yn uniongyrchol o'r rhyngwyneb defnyddiwr.",
        "gs_step_3_body": "Mae'r fersiwn rhad ac am ddim yn caniatáu i chi sganio eich holl gyfeiriadur cartref. Mae'r fersiwn pro yn caniatáu i chi sganio unrhyw ffolder, neu eich disg galed gyfan."
    },
    "da": {
        "gs_col_analysis_title": "Visuel størrelsesfordeling",
        "gs_col_analysis_desc": "Filer og mapper i hver mappe er sorteret efter størrelse, så du hurtigt kan se, hvor pladsen bruges, med en farvekodet opdeling efter dokumenttype. Slet filer direkte fra brugergrænsefladen.",
        "gs_step_3_body": "Den gratis version lader dig scanne hele din hjemmemappe. Pro-versionen lader dig scanne enhver mappe eller hele din harddisk."
    },
    "de": {
        "gs_col_analysis_title": "Visuelle Größenaufschlüsselung",
        "gs_col_analysis_desc": "Dateien und Ordner in jedem Verzeichnis sind nach Größe sortiert, sodass Sie auf einen Blick sehen können, wo Speicherplatz verbraucht wird, mit einer farbcodierten Aufschlüsselung nach Dokumenttyp. Löschen Sie Dateien direkt aus der Benutzeroberfläche.",
        "gs_step_3_body": "Die kostenlose Version ermöglicht es Ihnen, Ihr gesamtes Benutzerverzeichnis zu scannen. Die Pro-Version ermöglicht es Ihnen, jeden beliebigen Ordner oder Ihre gesamte Festplatte zu scannen."
    },
    "el": {
        "gs_col_analysis_title": "Οπτική ανάλυση μεγέθους",
        "gs_col_analysis_desc": "Τα αρχεία και οι φάκελοι σε κάθε κατάλογο είναι ταξινομημένα κατά μέγεθος, ώστε να βλέπετε με μια ματιά πού καταναλώνεται ο χώρος, με χρωματική ανάλυση ανά τύπο εγγράφου. Διαγράψτε αρχεία απευθείας από τη διεπαφή χρήστη.",
        "gs_step_3_body": "Η δωρεάν έκδοση σάς επιτρέπει να σαρώσετε ολόκληρο τον προσωπικό σας κατάλογο. Η έκδοση Pro σάς επιτρέπει να σαρώσετε οποιονδήποτε φάκελο ή ολόκληρο τον σκληρό σας δίσκο."
    },
    "es": {
        "gs_col_analysis_title": "Desglose visual del tamaño",
        "gs_col_analysis_desc": "Los archivos y carpetas de cada directorio están ordenados por tamaño para que pueda ver de un vistazo dónde se consume el espacio, con un desglose codificado por colores según el tipo de documento. Elimine archivos directamente desde la interfaz de usuario.",
        "gs_step_3_body": "La versión gratuita le permite escanear todo su directorio de inicio. La versión Pro le permite escanear cualquier carpeta o todo su disco duro."
    },
    "et": {
        "gs_col_analysis_title": "Visuaalne suuruse jaotus",
        "gs_col_analysis_desc": "Failid ja kaustad igas kataloogis on järjestatud suuruse järgi, et näeksite lühidalt, kuhu ruum kulub, koos värvikoodiga jaotusega dokumenditüübi järgi. Kustutage faile otse kasutajaliidesest.",
        "gs_step_3_body": "Tasuta versioon võimaldab teil skannida kogu oma kodukataloogi. Pro-versioon võimaldab skannida mis tahes kausta või kogu kõvaketast."
    },
    "eu": {
        "gs_col_analysis_title": "Tamainaren banaketa bisuala",
        "gs_col_analysis_desc": "Direktorio bakoitzeko fitxategiak eta karpetak tamainaren arabera ordenatuta daude, espazioa non kontsumitzen den begirada batean ikusteko, dokumentu motaren araberako kolore-kode bidezko banaketarekin. Ezabatu fitxategiak zuzenean erabiltzaile-interfazetik.",
        "gs_step_3_body": "Doako bertsioak zure etxe-direktorio osoa eskanerrazteko aukera ematen dizu. Pro bertsioak edozein karpeta edo disko gogor osoa eskanerrazteko aukera ematen dizu."
    },
    "fi": {
        "gs_col_analysis_title": "Visuaalinen koon erittely",
        "gs_col_analysis_desc": "Kunkin hakemiston tiedostot ja kansiot on järjestetty koon mukaan, jotta näet yhdellä silmäyksellä, mihin tilaa kuluu, värikoodatulla erittelyllä dokumenttityypin mukaan. Poista tiedostoja suoraan käyttöliittymästä.",
        "gs_step_3_body": "Ilmaisversio antaa sinun skannata koko kotihakemistosi. Pro-versio antaa sinun skannata minkä tahansa kansion tai koko kiintolevysi."
    },
    "fr": {
        "gs_col_analysis_title": "Répartition visuelle de la taille",
        "gs_col_analysis_desc": "Les fichiers et dossiers de chaque répertoire sont triés par taille afin que vous puissiez voir en un coup d'œil où l'espace est consommé, avec une répartition par code couleur par type de document. Supprimez des fichiers directement depuis l'interface utilisateur.",
        "gs_step_3_body": "La version gratuite vous permet d'analyser l'intégralité de votre répertoire personnel. La version Pro vous permet d'analyser n'importe quel dossier ou la totalité de votre disque dur."
    },
    "ga": {
        "gs_col_analysis_title": "Miondealú Amhairc ar Mhéid",
        "gs_col_analysis_desc": "Déantar comhaid agus fillteáin i ngach eolaire a ordú de réir méide ionas gur féidir leat a fheiceáil go sracfhéachaint cá bhfuil spás á úsáid, le miondealú dathchódaithe de réir cineál cáipéise. Scrios comhaid go díreach ón gcomhéadan úsáideora.",
        "gs_step_3_body": "Ligeann an leagan saor in aisce duit do gach eolaire baile a scanadh. Ligeann an leagan Pro duit aon fhillteán nó do dhiosca crua ar fad a scanadh."
    },
    "gl": {
        "gs_col_analysis_title": "Desglose visual do tamaño",
        "gs_col_analysis_desc": "Os ficheiros e cartafoles de cada directorio están ordenados por tamaño para que poida ver de un golpe de vista onde se consome o espazo, cun desglose codificado por cores segundo o tipo de documento. Elimine ficheiros directamente desde la interface de usuario.",
        "gs_step_3_body": "A versão gratuita permítelle escanear todo o seu directorio de inicio. A versión Pro permítelle escanear calquera cartafol ou todo o seu disco duro."
    },
    "gu": {
        "gs_col_analysis_title": "દ્રશ્ય કદ વિભાજન",
        "gs_col_analysis_desc": "દરેક ડિરેક્ટરીમાં ફાઇલો અને ફોલ્ડર્સ કદ પ્રમાણે ગોઠવવામાં આવે છે જેથી તમે એક નજરમાં જોઈ શકો કે ક્યાં જગ્યા વપરાય છે, દસ્તાવેજના પ્રકાર અનુસાર રંગ-કોડેડ વિભાજન સાથે. સીધા યુઝર ઇન્ટરફેસમાંથી ફાઇલો કાઢી નાખો.",
        "gs_step_3_body": "મફત સંસ્કરણ તમને તમારી આખી હોમ ડિરેક્ટરી સ્કેન કરવાની મંજૂરી આપે છે. પ્રો સંસ્કરણ તમને કોઈપણ ફોલ્ડર અથવા તમારી આખી હાર્ડ ડ્રાઇવને સ્કેન કરવાની મંજૂરી આપે છે."
    },
    "he": {
        "gs_col_analysis_title": "פירוט גודל חזותי",
        "gs_col_analysis_desc": "הקבצים והתיקיות בכל ספרייה מסודרים לפי גודל כדי שתוכל לראות במבט חטוף היכן נצרך השטח, עם פירוט לפי קוד צבע לפי סוג מסמך. מחק קבצים ישירות ממשק המשתמש.",
        "gs_step_3_body": "הגרסה החינמית מאפשרת לך לסרוק את כל תיקיית הבית שלך. גרסת הפרו מאפשרת לך לסרוק כל תיקייה או את כל הכונן הקשיח שלך."
    },
    "hi": {
        "gs_col_analysis_title": "दृश्य आकार विश्लेषण",
        "gs_col_analysis_desc": "प्रत्येक निर्देशिका (डायरेक्टरी) में फ़ाइलें और फ़ोल्डर आकार के अनुसार व्यवस्थित होते हैं ताकि आप एक नज़र में देख सकें कि स्थान कहाँ उपयोग हो रहा है, दस्तावेज़ प्रकार के आधार पर रंग-कोडित विश्लेषण के साथ। सीधे यूजर इंटरफेस से फाइलें हटाएं।",
        "gs_step_3_body": "मुफ्त संस्करण आपको अपनी पूरी होम डायरेक्टरी को स्कैन करने की अनुमति देता है। प्रो संस्करण आपको किसी भी फ़ोल्डर या आपके पूरे हार्ड ड्राइव को स्कैन करने की अनुमति देता है।"
    },
    "hr": {
        "gs_col_analysis_title": "Vizualna raspodjela veličine",
        "gs_col_analysis_desc": "Datoteke i mape u svakom direktoriju razvrstani su prema veličini kako biste na prvi pogled mogli vidjeti gdje se troši prostor, uz raspodjelu kodiranu bojama prema vrsti dokumentu. Brišite datoteke izravno iz korisničkog sučelja.",
        "gs_step_3_body": "Besplatna verzija omogućuje vam skeniranje cijelog početnog direktorija. Pro verzija omogućuje vam skeniranje bilo koje mape ili cijelog tvrdog diska."
    },
    "hu": {
        "gs_col_analysis_title": "Vizuális méretlebontás",
        "gs_col_analysis_desc": "Az egyes könyvtárakban lévő fájlok és mappák méret szerint vannak rendezve, így egy pillantással láthatja, hol fogy a hely, dokumentumtípusonkénti színkódolt lebontással. Töröljön fájlokat közvetlenül a felhasználói felületről.",
        "gs_step_3_body": "Az ingyenes verzió lehetővé teszi a teljes saját mappa (home directory) beszkennelését. A pro verzióval bármelyik mappát vagy a teljes merevlemezt beszkennelheti."
    },
    "id": {
        "gs_col_analysis_title": "Rincian Ukuran Visual",
        "gs_col_analysis_desc": "File dan folder di setiap direktori diurutkan berdasarkan ukuran sehingga Anda dapat melihat sekilas di mana ruang penyimpanan digunakan, dengan rincian berkode warna berdasarkan jenis dokumen. Hapus file secara langsung dari antarmuka pengguna.",
        "gs_step_3_body": "Versi gratis memungkinkan Anda memindai seluruh direktori beranda Anda. Versi pro memungkinkan Anda memindai folder apa pun, atau seluruh hard drive Anda."
    },
    "is": {
        "gs_col_analysis_title": "Sjónræn stærðargreining",
        "gs_col_analysis_desc": "Skrár og möppur í hverri efnisskrá eru flokkaðar eftir stærð svo þú sjáir fljótt hvar plássið er notað, med litakóðaðri greiningu eftir skjalategund. Eyddu skrám beint úr notendaviðmótinu.",
        "gs_step_3_body": "Ókeypis útgáfan gerir þér kleift að skanna alla heimaslóðina þína. Pro útgáfan gerir þér kleift að skanna hvaða möppu sem er, eða allan harða diskinn þinn."
    },
    "it": {
        "gs_col_analysis_title": "Ripartizione visiva delle dimensioni",
        "gs_col_analysis_desc": "File e cartelle in ciascuna directory sono ordinati per dimensione in modo da poter vedere a colpo d'occhio dove viene consumato lo spazio, con una ripartizione colorata per tipo di documento. Elimina i file direttamente dall'interfaccia utente.",
        "gs_step_3_body": "La versione gratuita ti consente di scansionare l'intera cartella Inizio. La versione pro ti consente di scansionare qualsiasi cartella o l'intero disco rigido."
    },
    "ja": {
        "gs_col_analysis_title": "ビジュアルサイズ内訳",
        "gs_col_analysis_desc": "各ディレクトリ内のファイルとフォルダはサイズ順に並べ替えられているため、どこで容量が消費されているか一目で確認でき、ドキュメントの種類ごとに色分けして表示されます。ユーザーインターフェースから直接ファイルを削除できます。",
        "gs_step_3_body": "無料版では、ホームディレクトリ全体をスキャンできます。Pro版では、任意のフォルダやハードドライブ全体をスキャンできます。"
    },
    "kn": {
        "gs_col_analysis_title": "ದೃಶ್ಯ ಗಾತ್ರದ ವಿಶ್ಲೇಷಣೆ",
        "gs_col_analysis_desc": "ಪ್ರತಿ ಡೈರೆಕ್ಟರಿಯಲ್ಲಿನ ಫೈಲ್‌ಗಳು ಮತ್ತು ಫೋಲ್ಡರ್‌ಗಳನ್ನು ಗಾತ್ರಕ್ಕೆ ಅನುಗುಣವಾಗಿ ಜೋಡಿಸಲಾಗಿದೆ ಇದರಿಂದ ಸ್ಥಳಾವಕಾಶ ಎಲ್ಲಿದೆ ಎಂಬುದನ್ನು ನೀವು ಒಂದು ನೋಟದಲ್ಲಿ ನೋಡಬಹುದು, ಡಾಕ್ಯುಮೆಂಟ್ ಪ್ರಕಾರದ ಬಣ್ಣ-ಕೋಡೆಡ್ ವಿಭజನೆಯೊಂದಿಗೆ. ಬಳಕೆದಾರ ಇಂಟರ್ಫೇಸ್‌ನಿಂದ ನೇರವಾಗಿ ಫೈಲ್‌ಗಳನ್ನು ಅಳಿಸಿ.",
        "gs_step_3_body": "ಉಚಿತ ಆವೃತ್ತಿಯು ನಿಮ್ಮ ಇಡీ ಹೋಮ್ ಡೈರೆಕ್ಟರಿಯನ್ನು ಸ್ಕ್ಯಾನ್ ಮಾಡಲು ಅನುಮतಿಸುತ್ತದೆ. ಪ್ರೊ ಆವೃತ್ತಿಯು ಯಾವುದೇ ಫೋಲ್ಡರ್ ಅಥವಾ ನಿಮ್ಮ ಇಡీ ಹಾರ್ಡ್ ಡ್ರೈವ್ ಅನ್ನು ಸ್ಕ್ಯಾನ್ ಮಾಡಲು ಅನುಮತಿಸುತ್ತದೆ."
    },
    "ko": {
        "gs_col_analysis_title": "시각적 크기 분석",
        "gs_col_analysis_desc": "각 디렉터리의 파일과 폴더는 크기순으로 정렬되어 어디에서 공간이 사용되는지 한눈에 볼 수 있으며, 문서 유형별로 색상으로 구분된 내역이 표시됩니다. 사용자 인터페이스에서 직접 파일을 삭제할 수 있습니다.",
        "gs_step_3_body": "무료 버전에서는 홈 디렉터리 전체를 스캔할 수 있습니다. 프로 버전에서는 모든 폴더 또는 하드 드라이브 전체를 스캔할 수 있습니다."
    },
    "lb": {
        "gs_col_analysis_title": "Visuell Gréisstenopdeelung",
        "gs_col_analysis_desc": "Dateien an Ordner an all Verzeechnes sinn no Gréisst zortéiert, sou datt Dir op ee Bléck gesi kënnt, wou Späicherplatz verbraucht gëtt, mat enger faarfkodéierter Opdeelung no Dokumententyp. Läscht Dateien direkt aus der Benutzerinterface.",
        "gs_step_3_body": "Déi gratis Versioun erlaabt Iech Äert ganzt Benotzerverzeechnes ze scannen. D'Pro-Versioun erlaabt Iech all Ordner oder Är ganz Festplack ze scannen."
    },
    "lt": {
        "gs_col_analysis_title": "Vizualus dydžio pasiskirstymas",
        "gs_col_analysis_desc": "Failai ir aplankai kiekviename kataloge yra surikiuoti pagal dydį, kad iškart matytumėte, kur sunaudojama vieta, su spalviniu pasiskirstymu pagal dokumentų tipus. Trinkite failus tiesiai iš naudotojo sąsajos.",
        "gs_step_3_body": "Nemokama versija leidžia nuskaityti visą namų katalogą. Pro versija leidžia nuskaityti bet kurį aplanką arba visą kietąjį diską."
    },
    "lv": {
        "gs_col_analysis_title": "Vizuālais izmēra sadalījums",
        "gs_col_analysis_desc": "Faili un mapes katrā direktorijā ir sakārtoti pēc izmēra, lai jūs vienā acu uzmetienā redzētu, kur tiek patērēta vieta, ar krāsu kodētu sadalījumu pa dokumentu veidiem. Dzēsiet failus tieši no lietotāja saskarnes.",
        "gs_step_3_body": "Bezmaksas versija ļauj skenēt visu jūsu mājas direktoriju. Pro versija ļauj skenēt jebkuru mapi vai visu cieto disku."
    },
    "mk": {
        "gs_col_analysis_title": "Визуелен приказ на големината",
        "gs_col_analysis_desc": "Датотеките и папките во секој именик се подредени по големина за да можете на прв поглед да видите каде се троши просторот, со кодиран приказ во боја според типот на документот. Избришете ги датотеките директно од корисничкиот интерфејс.",
        "gs_step_3_body": "Бесплатната верзија ви овозможува да го скенирате целиот ваш домашен именик. Про верзијата ви овозможува да скенирате која било папка или целиот ваш тврд диск."
    },
    "ml": {
        "gs_col_analysis_title": "വിഷ്വൽ സൈസ് ബ്രേക്ക്ഡൗൺ",
        "gs_col_analysis_desc": "ഓരോ ഡയറക്ടറിയിലുമുള്ള ഫയലുകളും ഫോൾഡറുകളും വലിപ്പത്തിനനുസരിച്ച് ക്രമീകരിച്ചിരിക്കുന്നു, അതുവഴി സ്പേസ് എവിടെയാണ് ഉപയോഗിക്കുന്നതെന്ന് നിങ്ങൾക്ക് ഒറ്റനോട്ടത്തിൽ കാണാനാകും, ഡോക്യുമെന്റ് തരം അനുസരിച്ച് കളർ കോഡഡ് വിഭജനവും ഇതിലുണ്ട്. യൂസർ ഇന്റർഫേസിൽ നിന്ന് നേരിട്ട് ഫയലുകൾ ഇല്ലാതാക്കുക.",
        "gs_step_3_body": "സൗജന്യ പതിപ്പ് നിങ്ങളുടെ ഹോം ഡയറക്ടറി മുഴുവനായും സ്കാൻ ചെയ്യാൻ അനുവദിക്കുന്നു. പ്രോ പതിപ്പ് ഏത് ഫോൾഡറോ അല്ലെങ്കിൽ നിങ്ങളുടെ ഹാർഡ് ഡ്രൈവ് മുഴുവനായോ സ്കാൻ ചെയ്യാൻ അനുവദിക്കുന്നു."
    },
    "mr": {
        "gs_col_analysis_title": "दृश्य आकार विश्लेषण",
        "gs_col_analysis_desc": "प्रत्येक डिरेक्टरीमधील फाईल्स आणि फोल्डर्स आकारानुसार क्रमवारी लावले जातात जेणेकरून जागा कुठे वापरली जात आहे हे एका डिरेक्शनात पाहता येईल, दस्तऐवज प्रकारानुसार रंग-कोडित विश्लेषणासह. थेट युझर इंटरफेसवरून फाईल्स डिलीट करा.",
        "gs_step_3_body": "विनामूल्य आवृत्ती तुम्हाला तुमची संपूर्ण होम डिरेक्टरी स्कॅन करण्याची परवानगी देते. प्रो आवृत्ती तुम्हाला कोणताही फोल्डर किंवा तुमची संपूर्ण हार्ड ड्राईव्ह स्कॅन करण्याची परवानगी देते."
    },
    "ms": {
        "gs_col_analysis_title": "Pecahan Saiz Visual",
        "gs_col_analysis_desc": "Fail dan folder dalam setiap direktori disusun mengikut saiz supaya anda dapat melihat dengan sekilas pandang di mana ruang digunakan, dengan pecahan berkod warna mengikut jenis dokumen. Padam fail secara langsung dari antara muka pengguna.",
        "gs_step_3_body": "Versi percuma membolehkan anda mengimbas keseluruhan direktori utama anda. Versi pro membolehkan anda mengimbas mana-mana folder, atau keseluruhan cakera keras anda."
    },
    "mt": {
        "gs_col_analysis_title": "Tqassim Viżwali tad-Daqs",
        "gs_col_analysis_desc": "Il-fajls u l-folders f'kull direttorju huma ordnati skont id-daqs sabiex tkun tista' tara f'daqqa t'għajn fejn qed jiġi kkunsmat l-ispazju, bi tqassim ikkodifikat bil-kulur skont it-tip ta' dokument. Ħassar fajls direttament mill-interface tal-utent.",
        "gs_step_3_body": "Il-verżjoni b'xejn tippermettilek tiskannja d-direttorju tad-dar kollu tiegħek. Il-verżjoni pro tippermettilek tiskannja kwalunkwe folder, u l-hard drive kollu tiegħek."
    },
    "nl": {
        "gs_col_analysis_title": "Visuele grootteverdeling",
        "gs_col_analysis_desc": "Bestanden en mappen in elke map zijn gesorteerd op grootte, zodat u in één oogopslag kunt zien waar ruimte wordt verbruikt, met een kleurgecodeerde uitsplitsing per documenttype. Verwijder bestanden rechtstreeks vanuit de gebruikersinterface.",
        "gs_step_3_body": "Met de gratis versie kunt u uw gehele thuismap scannen. Met de Pro-versie kunt u elke map of uw gehele harde schijf scannen."
    },
    "no": {
        "gs_col_analysis_title": "Visuell størrelsesoppdeling",
        "gs_col_analysis_desc": "Filer og mapper i hver katalog er sortert etter størrelse, slik at du raskt kan se hvor plassen brukes, med en fargekodet oppdeling etter dokumenttype. Slett filer direkte fra brukergrensesnittet.",
        "gs_step_3_body": "Gratisversjonen lar deg skanne hele hjemmekatalogen din. Pro-versjonen lar deg skanne hvilken som helst mappe, eller hele harddisken."
    },
    "or": {
        "gs_col_analysis_title": "ଭିଜୁଆଲ୍ ଆକାର ବିଭାଜନ",
        "gs_col_analysis_desc": "ପ୍ରତ୍ୟେକ ଡିରେକ୍ଟୋରୀରେ ଥିବା ଫାଇଲ୍ ଏବଂ ଫୋଲଡର୍ ଗୁଡିକ ଆକାର ଅନୁଯାୟୀ କ୍ରମବଦ୍ଧ ହୋଇଥାଏ ଯାହାଦ୍ୱାରା ଆପଣ ଏକ ନଜରରେ ଦେଖିପାରିବେ କେଉଁଠାରେ ସ୍ଥାନ ବ୍ୟବହାର ହେଉଛି, ଦଲିଲ୍ ପ୍ରକାର ଅନୁଯାୟୀ ରଙ୍ଗ-କୋଡେଡ୍ ବିଭାଜନ ସହିତ | ସିଧାସଳଖ ୟୁଜର୍ ଇଣ୍ଟରଫେସରୁ ଫାଇଲଗୁଡିକ ବିଲୋପ କରନ୍ତୁ।",
        "gs_step_3_body": "ମାଗଣା ସଂସ୍କରଣ ଆପଣଙ୍କୁ ଆପଣଙ୍କର ସମଗ୍ର ହାର୍ଡ ଡିରେକ୍ଟୋରୀ ସ୍କାନ୍ କରିବାକୁ ଅନୁମତି ଦିଏ | ପ୍ରୋ ସଂସ୍କରଣ ଆପଣଙ୍କୁ ଯେକୌଣସି ଫୋଲଡର୍ କିମ୍ବା ଆପଣଙ୍କର ସମଗ୍ର ହାର୍ଡ ଡ୍ରାଇଭ୍ ସ୍କାନ୍ କରିବାକୁ ଅନୁମତି ଦିଏ |"
    },
    "pa": {
        "gs_col_analysis_title": "ਦ੍ਰਿਸ਼ਟੀਗਤ ਆਕਾਰ ਵਿਸ਼ਲੇਸ਼ਣ",
        "gs_col_analysis_desc": "ਹਰ ਡਾਇਰੈਕਟਰੀ ਵਿੱਚ ਫਾਈਲਾਂ ਅਤੇ ਫੋਲਡਰਾਂ ਨੂੰ ਆਕਾਰ ਦੇ ਅਨੁਸਾਰ ਕ੍ਰਮਬੱਧ ਕੀਤਾ ਗਿਆ ਹੈ ਤਾਂ ਜੋ ਤੁਸੀਂ ਇੱਕ ਨਜ਼ਰ ਵਿੱਚ ਵੇਖ ਸਕੋ ਕਿ ਸਪੇਸ ਕਿੱਥੇ ਵਰਤੀ ਜਾ ਰਹੀ ਹੈ, ਦਸਤਾਵੇਜ਼ ਦੀ ਕਿਸਮ ਦੇ ਅਨੁਸਾਰ ਰੰਗ-ਕੋਡ ਵਾਲੇ ਵਿਸ਼ਲੇਸ਼ਣ ਦੇ ਨਾਲ। ਫਾਈਲਾਂ ਨੂੰ ਸਿੱਧੇ ਯੂਜ਼ਰ ਇੰਟਰਫੇਸ ਤੋਂ ਮਿਟਾਓ।",
        "gs_step_3_body": "ਮੁਫਤ ਸੰਸਕਰਣ ਤੁਹਾਨੂੰ ਤੁਹਾਡੀ ਪੂਰੀ ਹੋਮ ਡਾਇਰੈਕਟਰੀ ਨੂੰ ਸਕੈਨ ਕਰਨ ਦੀ ਆਗਿਆ ਦਿੰਦਾ ਹੈ। ਪ੍ਰੋ ਸੰਸਕਰਣ ਤੁਹਾਨੂੰ ਕਿਸੇ ਵੀ ਫੋਲਡਰ ਜਾਂ ਤੁਹਾਡੀ ਪੂਰੀ ਹਾਰਡ ਡਰਾਈਵ ਨੂੰ ਸਕੈਨ ਕਰਨ ਦੀ ਆਗਿਆ ਦਿੰਦਾ ਹੈ।"
    },
    "pl": {
        "gs_col_analysis_title": "Wizualny podział rozmiaru",
        "gs_col_analysis_desc": "Pliki i foldery w każdym katalogu są uporządkowane według rozmiaru, dzięki czemu na pierwszy rzut oka widać, gdzie jest zużywane miejsce, z kolorowym podziałem według typu dokumentu. Usuwaj pliki bezpośrednio z poziomu interfejsu użytkownika.",
        "gs_step_3_body": "Wersja bezpłatna umożliwia skanowanie całego katalogu domowego. Wersja Pro pozwala na skanowanie dowolnego folderu lub całego dysku twardego."
    },
    "pt": {
        "gs_col_analysis_title": "Divisão visual do tamanho",
        "gs_col_analysis_desc": "Os arquivos e pastas em cada diretório são ordenados por tamanho para que você possa ver rapidamente onde o espaço é consumido, com uma divisão codificada por cores por tipo de documento. Exclua arquivos diretamente da interface do usuário.",
        "gs_step_3_body": "A versão gratuita permite escanear todo o seu diretório pessoal. A versão Pro permite escanear qualquer pasta ou todo o seu disco rígido."
    },
    "ro": {
        "gs_col_analysis_title": "Defalcare vizuală a dimensiunilor",
        "gs_col_analysis_desc": "Fișierele și folderele din fiecare director sunt ordonate după dimensiune, astfel încât să puteți vedea dintr-o privire unde este consumat spațiul, cu o defalcare codificată pe culori în funcție de tipul de document. Ștergeți fișierele direct din interfața de utilizator.",
        "gs_step_3_body": "Versiunea gratuită vă permite să scanați întregul director principal. Versiunea pro vă permite să scanați orice folder sau întregul hard disk."
    },
    "ru": {
        "gs_col_analysis_title": "Визуальный анализ размера",
        "gs_col_analysis_desc": "Файлы и папки в каждом каталоге упорядочены по размеру, чтобы вы могли с одного взгляда увидеть, где расходуется место, с цветовой разбивкой по типам документов. Удаляйте файлы прямо из интерфейса пользователя.",
        "gs_step_3_body": "Бесплатная версия позволяет сканировать весь домашний каталог. Pro-версия позволяет сканировать любую папку или весь жесткий диск."
    },
    "sk": {
        "gs_col_analysis_title": "Vizuálne rozdelenie veľkosti",
        "gs_col_analysis_desc": "Súbory a priečinky v každom adresári sú zoradené podľa veľkosti, aby ste na prvý pohled videli, kde sa spotrebúva miesto, s farebne rozlíšeným rozdelením podľa typu dokumentu. Súbory môžete mazať priamo z užívateľského rozhrania.",
        "gs_step_3_body": "Bezplatná verzia vám umožňuje prehľadať celý domovský adresář. Verzia Pro vám umožňuje prehľadať akýkoľvek priečinok alebo celý pevný disk."
    },
    "sl": {
        "gs_col_analysis_title": "Vizualna razčlenitev velikosti",
        "gs_col_analysis_desc": "Datoteke in mape v vsakem imeniku so razvrščene po velikosti, tako da lahko na prvi pogled vidite, kje se porablja prostor, z barvno kodirano razčlenitvijo po vrstah dokumentov. Brisanje datotek neposredno iz uporabniškega vmesnika.",
        "gs_step_3_body": "Brezplačna različica vam omogoča skeniranje celotnega domačega imenika. Različica pro vam omogoča skeniranje katere koli mape ali celotnega trdega diska."
    },
    "sq": {
        "gs_col_analysis_title": "Ndarja vizuale e madhësisë",
        "gs_col_analysis_desc": "Dosjet dhe skedarët në çdo direktori janë të renditur sipas madhësisë në mënyrë që të shihni me një shikim se ku konsumohet hapësira, me një ndarje të koduar me ngjyra sipas llojit të dokumentit. Fshini skedarët direkt nga ndërfaqja e përdoruesit.",
        "gs_step_3_body": "Versioni falas ju lejon të skanoni të gjithë direktorinë tuaj kryesore. Versioni pro ju lejon të skanoni çdo dosje, ose të gjithë diskun tuaj të ngurtë."
    },
    "sr": {
        "gs_col_analysis_title": "Vizuelna analiza veličine",
        "gs_col_analysis_desc": "Datoteke i fascikle u svakom direktorijumu su sortirane po veličini kako biste na prvi pogled videli gde se troši prostor, sa detaljnim prikazom kodiranim bojama prema tipu dokumenta. Brišite datoteke direktno iz korisničkog interfejsa.",
        "gs_step_3_body": "Besplatna verzija vam omogućava da skenirate ceo početni direktorijum. Pro verzija vam omogućava da skenirate bilo koju fasciklu ili ceo čvrsti disk."
    },
    "sv": {
        "gs_col_analysis_title": "Visuell storleksuppdelning",
        "gs_col_analysis_desc": "Filer och mapper i varje katalog är sorterade efter storlek så att du snabbt kan se var utrymmet används, med en färgkodad uppdelning efter dokumenttyp. Ta bort filer direkt från användargränssnittet.",
        "gs_step_3_body": "Gratisversionen låter dig skanna hela din hemkatalog. Pro-versionen låter dig skanna vilken mapp som helst, eller hela hårddisken."
    },
    "sw": {
        "gs_col_analysis_title": "Uchanganuzi wa Ukubwa wa Visual",
        "gs_col_analysis_desc": "Faili na folda katika kila saraka zimepangwa kwa saizi ili uweze kuona kwa glance ambapo nafasi inatumiwa, na mchanganuzi wa rangi kulingana na aina ya hati. Futa faili moja kwa moja kutoka kwenye kiolesura cha mtumiaji.",
        "gs_step_3_body": "Toleo la bure linakuruhusu kukagua saraka yako yote ya nyumbani. Toleo la pro linakuruhusu kukagua folda yoyote, au diski yako yote ngumu."
    },
    "ta": {
        "gs_col_analysis_title": "காட்சி அளவு பகுப்பாய்வு",
        "gs_col_analysis_desc": "ஒவ்வொரு கோப்பகத்திலும் உள்ள கோப்புகளும் கோப்புறைகளும் அளவின் அடிப்படையில் வரிசைப்படுத்தப்படுகின்றன, இதனால் இடம் எங்கு பயன்படுத்தப்படுகிறது என்பதை நீங்கள் ஒரே பார்வையில் பார்க்க முடியும், ஆவண வகையின் அடிப்படையில் வண்ண-குறியீட்டு முறிவுடன். பயனர் இடைமுகத்திலிருந்து நேரடியாக கோப்புகளை நீக்கவும்.",
        "gs_step_3_body": "இலவச பதிப்பு உங்கள் முழு முகப்பு கோப்பகத்தையும் ஸ்கேன் செய்ய அனுமதிக்கிறது. புரோ பதிப்பு எந்தவொரு கோப்புறையையும் அல்லது உங்கள் முழு வன் வட்டையும் ஸ்கேன் செய்ய அனுமதிக்கிறது."
    },
    "te": {
        "gs_col_analysis_title": "విజువల్ సైజు విశ్లేషణ",
        "gs_col_analysis_desc": "ప్రతి డైరెక్టరీలోని ఫైల్‌లు మరియు ఫోల్డర్‌లు పరిమాణం ఆధారంగా క్రమబద్ధీకరించబడతాయి, తద్వారా స్థలం ఎక్కడ ఉపయోగించబడుతుందో మీరు ఒక్క చూపులో చూడవచ్చు, పత్రం రకం ఆధారంగా రంగు-కోడెడ్ విశ్లేషణతో. యూజర్ ఇంటర్‌ఫేస్ నుండి నేరుగా ఫైల్‌లను తొलेగించండి.",
        "gs_step_3_body": "ఉచిత వెర్షన్ మీ మొత్తం హోమ్ డైరెక్టరీని స్కాన్ చేయడానికి మిమ్మల్ని అనుమతిస్తుంది. ప్రో వెర్షన్ ఏదైనా ఫోల్డర్‌ను లేదా మీ మొత్తం హార్డ్ డ్రైవ్‌ను స్కాన్ చేయడానికి మిమ్మల్ని అనుమతిస్తుంది."
    },
    "th": {
        "gs_col_analysis_title": "การแสดงรายละเอียดขนาด",
        "gs_col_analysis_desc": "ไฟล์และโฟลเดอร์ในแต่ละไดเรกทอรีจะถูกจัดเรียงตามขนาด เพื่อให้คุณดูได้ทันทีว่าพื้นที่ถูกใช้งานที่ใดบ้าง โดยมีการแยกรายละเอียดตามประเภทเอกสารด้วยรหัสสี ลบไฟล์ได้โดยตรงจากส่วนติดต่อผู้ใช้",
        "gs_step_3_body": "เวอร์ชันฟรีช่วยให้คุณสแกนไดเรกทอรีโฮมทั้งหมดของคุณได้ เวอร์ชันโปรช่วยให้คุณสแกนโฟล더ใดก็ได้ หรือฮาร์ดไดรฟ์ทั้งหมดของคุณ"
    },
    "tl": {
        "gs_col_analysis_title": "Visual na Pagsusuri ng Laki",
        "gs_col_analysis_desc": "Ang mga file at folder sa bawat direktoryo ay inayos ayon sa laki upang makata mo sa isang sulyap kung saan nakakonsumo ang espasyo, na may color-coded na pagsusuri ayon sa uri ng dokumento. Direktang magbura ng mga file mula sa interface ng gumagamit.",
        "gs_step_3_body": "Pinapayagan ka ng libreng bersyon na i-scan ang iyong buong home directory. Pinapayagan ka ng pro bersyon na i-scan ang anumang folder, o ang iyong buong hard drive."
    },
    "tr": {
        "gs_col_analysis_title": "Görsel Boyut Dağılımı",
        "gs_col_analysis_desc": "Her dizindeki dosya ve klasörler boyutlarına göre sıralanır, böylece alanın nerede tüketildiğini bir bakışta görebilirsiniz; belge türüne göre renk kodlu bir dağılım sunulur. Dosyaları doğrudan kullanıcı arayüzünden silin.",
        "gs_step_3_body": "Ücretsiz sürüm, tüm ana dizininizi taramanıza olanak tanır. Pro sürümü, herhangi bir klasörü veya tüm sabit diskinizi taramanıza olanak tanır."
    },
    "uk": {
        "gs_col_analysis_title": "Візуальний аналіз розміру",
        "gs_col_analysis_desc": "Файли та папки в кожному каталозі впорядковані за розміром, щоб ви могли з одного погляду побачити, де витрачається місце, з кольоровою розбивкою за типами документів. Видаляйте файли безпосередньо з інтерфейсу користувача.",
        "gs_step_3_body": "Безкоштовна версія дозволяє сканувати весь домашній каталог. Pro-версія дозволяє сканувати будь-яку папку або весь жорсткий диск."
    },
    "ur": {
        "gs_col_analysis_title": "بصری سائز کی تفصیل",
        "gs_col_analysis_desc": "ہر ڈائرکٹری میں فائلیں اور فولڈرز سائز کے لحاظ سے ترتیب دیئے گئے ہیں تاکہ آپ ایک نظر میں دیکھ سکیں کہ جگہ کہاں استعمال ہو رہی ہے، دستاویز کی قسم کے لحاظ سے رنگین کوڈڈ تفصیل کے ساتھ۔ براہ راست صارف انٹرفیس سے فائلیں حذف کریں۔",
        "gs_step_3_body": "مفت ورژن آپ کو اپنی پوری ہوم ڈائرکٹری کو اسکین کرنے کی اجازت دیتا ہے۔ پرو ورژن آپ کو کسی بھی فولڈر یا اپنی پوری ہارڈ ڈرائیو کو اسکین کرنے کی اجازت دیتا ہے۔"
    },
    "vi": {
        "gs_col_analysis_title": "Phân tích kích thước trực quan",
        "gs_col_analysis_desc": "Các tệp và thư mục trong mỗi thư mục được sắp xếp theo kích thước để bạn có thể xem nhanh dung lượng được tiêu thụ ở đâu, với phân tích được mã hóa màu theo loại tài liệu. Xóa tệp trực tiếp từ giao diện người dùng.",
        "gs_step_3_body": "Phiên bản miễn phí cho phép bạn quét toàn bộ thư mục gốc của mình. Phiên bản chuyên nghiệp (Pro) cho phép bạn quét bất kỳ thư mục nào hoặc toàn bộ ổ cứng."
    },
    "zh": {
        "gs_col_analysis_title": "直观尺寸分布",
        "gs_col_analysis_desc": "每个目录中的文件和文件夹均按大小排序，因此您可以一目了然地看到空间消耗在哪里，并按文档类型进行颜色编码细分。直接从用户界面删除文件。",
        "gs_step_3_body": "免费版允许您扫描整个主目录。专业版允许您扫描任何文件夹或整个硬盘。"
    }
}

target_path = "/Users/wwarby/GIT/spectra-space/website/src/locales/translations_update.json"
with open(target_path, "w", encoding="utf-8") as f:
    json.dump(translations, f, ensure_ascii=False, indent=2)

print("SUCCESS")
