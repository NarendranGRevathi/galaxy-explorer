/* =====================================================================
   i18n — interface text in 5 languages.
   To add a language: add its code to LANGS, then add a column to every
   entry below (same order). Missing entries fall back to English.
   Templates use {x}, {a}, {b} placeholders.
   ===================================================================== */
export const LANGS = [
  { code: 'en', label: 'English',  speech: 'en-US', locale: 'en' },
  { code: 'ta', label: 'தமிழ்',     speech: 'ta-IN', locale: 'ta-IN' },
  { code: 'hi', label: 'हिन्दी',     speech: 'hi-IN', locale: 'hi-IN' },
  { code: 'de', label: 'Deutsch',  speech: 'de-DE', locale: 'de-DE' },
  { code: 'zh', label: '中文',      speech: 'zh-CN', locale: 'zh-CN' },
];
const L = { en: 0, ta: 1, hi: 2, de: 3, zh: 4 };

// [en, ta, hi, de, zh]
const S = {
  appTitle: ['Milky Way Explorer', 'பால்வழி ஆய்வாளர்', 'आकाशगंगा खोजी', 'Milchstraßen-Entdecker', '银河系探索者'],
  viewGalaxy: ['Galaxy', 'விண்மீன் மண்டலம்', 'आकाशगंगा', 'Galaxie', '银河系'],
  viewSolar: ['Solar System', 'சூரியக் குடும்பம்', 'सौरमंडल', 'Sonnensystem', '太阳系'],
  viewEarth: ['Earth', 'பூமி', 'पृथ्वी', 'Erde', '地球'],
  objects: ['Places', 'இடங்கள்', 'जगहें', 'Orte', '天体列表'],
  tour: ['Guided tour', 'வழிகாட்டும் பயணம்', 'गाइडेड टूर', 'Geführte Tour', '导览'],
  data: ['Data', 'தரவு', 'डेटा', 'Daten', '数据'],
  scale: ['About scale', 'அளவு பற்றி', 'पैमाने के बारे में', 'Über Maßstäbe', '关于比例'],
  help: ['Help', 'உதவி', 'मदद', 'Hilfe', '帮助'],
  language: ['Language', 'மொழி', 'भाषा', 'Sprache', '语言'],
  modeSimple: ['Simple', 'எளிமை', 'आसान', 'Einfach', '简单'],
  modeDetailed: ['Detailed', 'விரிவு', 'विस्तृत', 'Ausführlich', '详细'],
  modeTip: ['Simple: short, easy explanations. Detailed: extra science facts.', 'எளிமை: சுருக்கமான, எளிய விளக்கம். விரிவு: கூடுதல் அறிவியல் தகவல்கள்.', 'आसान: छोटी, सरल जानकारी। विस्तृत: अतिरिक्त वैज्ञानिक तथ्य।', 'Einfach: kurze, leichte Erklärungen. Ausführlich: mehr Wissenschaft.', '简单：简短易懂的说明。详细：更多科学知识。'],
  searchPh: ['Search: Sun, Mars, nebula…', 'தேடு: சூரியன், செவ்வாய்…', 'खोजें: सूर्य, मंगल…', 'Suchen: Sonne, Mars…', '搜索：太阳、火星……'],
  f_all: ['All', 'அனைத்தும்', 'सभी', 'Alle', '全部'],
  f_stars: ['Stars', 'விண்மீன்கள்', 'तारे', 'Sterne', '恒星'],
  f_nebulae: ['Clouds', 'நெபுலாக்கள்', 'नीहारिकाएँ', 'Nebel', '星云'],
  f_clusters: ['Star groups', 'விண்மீன் கொத்துகள்', 'तारा-गुच्छ', 'Sternhaufen', '星团'],
  f_dead: ['Pulsars', 'பல்சர்கள்', 'पल्सर', 'Pulsare', '脉冲星'],
  f_blackholes: ['Black holes', 'கருந்துளைகள்', 'ब्लैक होल', 'Schwarze Löcher', '黑洞'],
  f_solar: ['Solar System', 'சூரியக் குடும்பம்', 'सौरमंडल', 'Sonnensystem', '太阳系'],
  // object types
  ty_galaxy: ['Galaxy', 'விண்மீன் மண்டலம்', 'आकाशगंगा', 'Galaxie', '星系'],
  ty_sun: ['Our star', 'நம் விண்மீன்', 'हमारा तारा', 'Unser Stern', '我们的恒星'],
  ty_star: ['Star', 'விண்மீன்', 'तारा', 'Stern', '恒星'],
  ty_nebula: ['Star nursery cloud', 'விண்மீன் தொட்டில் மேகம்', 'तारों की नर्सरी', 'Sternen-Kinderstube', '恒星育婴室'],
  ty_pnebula: ['Dying star cloud', 'இறக்கும் விண்மீன் மேகம்', 'मरते तारे का बादल', 'Wolke eines sterbenden Sterns', '行星状星云'],
  ty_snr: ['Exploded star', 'வெடித்த விண்மீன்', 'फटा हुआ तारा', 'Explodierter Stern', '超新星遗迹'],
  ty_ocluster: ['Young star group', 'இளம் விண்மீன் கொத்து', 'युवा तारा-गुच्छ', 'Junger Sternhaufen', '疏散星团'],
  ty_gcluster: ['Old star ball', 'பழைய விண்மீன் பந்து', 'पुराने तारों की गेंद', 'Kugelsternhaufen', '球状星团'],
  ty_pulsar: ['Pulsar', 'பல்சர்', 'पल्सर', 'Pulsar', '脉冲星'],
  ty_magnetar: ['Magnetar', 'காந்த விண்மீன்', 'मैग्नेटार', 'Magnetar', '磁星'],
  ty_blackhole: ['Black hole', 'கருந்துளை', 'ब्लैक होल', 'Schwarzes Loch', '黑洞'],
  ty_planet: ['Planet', 'கோள்', 'ग्रह', 'Planet', '行星'],
  ty_dwarf: ['Dwarf planet', 'குறுங்கோள்', 'बौना ग्रह', 'Zwergplanet', '矮行星'],
  ty_comet: ['Comet', 'வால்நட்சத்திரம்', 'धूमकेतु', 'Komet', '彗星'],
  ty_craft: ['Spacecraft', 'விண்கலம்', 'अंतरिक्ष यान', 'Raumsonde', '航天器'],
  ty_moon: ['Moon', 'நிலா', 'चंद्रमा', 'Mond', '卫星'],
  ty_satellite: ['Satellite', 'செயற்கைக்கோள்', 'उपग्रह', 'Satellit', '人造卫星'],
  // detail panel
  funFact: ['Fun fact', 'சுவாரஸ்யத் தகவல்', 'रोचक तथ्य', 'Schon gewusst?', '趣味知识'],
  distance: ['How far', 'எவ்வளவு தூரம்', 'कितनी दूर', 'Wie weit', '有多远'],
  size: ['How big', 'எவ்வளவு பெரியது', 'कितना बड़ा', 'Wie groß', '有多大'],
  mass: ['How heavy', 'எவ்வளவு கனம்', 'कितना भारी', 'Wie schwer', '有多重'],
  temperature: ['How hot', 'எவ்வளவு சூடு', 'कितना गर्म', 'Wie heiß', '有多热'],
  discovered: ['Discovered', 'கண்டுபிடிப்பு', 'खोज', 'Entdeckt', '发现'],
  yearLen: ['Year', 'ஆண்டு', 'साल', 'Jahr', '一年'],
  dayLen: ['Day', 'நாள்', 'दिन', 'Tag', '一天'],
  flyHere: ['Fly here', 'இங்கு பறக்க', 'यहाँ उड़ें', 'Hinfliegen', '飞过去'],
  follow: ['Follow', 'பின்தொடர்', 'साथ चलें', 'Folgen', '跟随'],
  readAloud: ['Read aloud', 'உரக்கப் படி', 'पढ़कर सुनाएँ', 'Vorlesen', '朗读'],
  openSolar: ['Open Solar System', 'சூரியக் குடும்பம் திற', 'सौरमंडल खोलें', 'Sonnensystem öffnen', '打开太阳系'],
  showGalaxy: ['Show in galaxy', 'மண்டலத்தில் காட்டு', 'आकाशगंगा में दिखाएँ', 'In der Galaxie zeigen', '在银河系中显示'],
  exploreEarth: ['Explore Earth up close', 'பூமியை அருகில் ஆராய்', 'पृथ्वी को पास से देखें', 'Erde aus der Nähe', '近距离探索地球'],
  moreDetails: ['More science details (English)', 'கூடுதல் அறிவியல் விவரங்கள் (ஆங்கிலம்)', 'अधिक वैज्ञानिक जानकारी (अंग्रेज़ी)', 'Mehr Wissenschaft (Englisch)', '更多科学细节（英文）'],
  moreDetailsEn: ['More science details', '', '', '', ''],
  lastUpdated: ['Last updated', 'கடைசியாகப் புதுப்பித்தது', 'आख़िरी अपडेट', 'Zuletzt aktualisiert', '最近更新'],
  badgeLive: ['live', 'நேரலை', 'लाइव', 'live', '实时'],
  badgeCached: ['saved', 'சேமித்தது', 'सहेजा', 'gespeichert', '已保存'],
  badgeSample: ['sample', 'மாதிரி', 'नमूना', 'Beispiel', '示例'],
  knownPlanets: ['Known planets around it', 'இதைச் சுற்றும் அறியப்பட்ட கோள்கள்', 'इसके ज्ञात ग्रह', 'Bekannte Planeten', '已知行星'],
  close: ['Close', 'மூடு', 'बंद करें', 'Schließen', '关闭'],
  compareWith: ['Size compared with {x}', '{x} உடன் அளவு ஒப்பீடு', '{x} से आकार की तुलना', 'Größe im Vergleich zu: {x}', '与{x}的大小比较'],
  tooBigToDraw: ['{x} × bigger — too big to draw to scale!', '{x} மடங்கு பெரியது — அளவில் வரைய முடியாது!', '{x} गुना बड़ा — पैमाने पर बनाना मुमकिन नहीं!', '{x}-mal größer – zu groß zum maßstabsgetreuen Zeichnen!', '大 {x} 倍——太大了，没法按比例画出来！'],
  // templates for facts
  tLyAway: ['{x} light-years away', '{x} ஒளியாண்டுகள் தொலைவில்', '{x} प्रकाश-वर्ष दूर', '{x} Lichtjahre entfernt', '距离 {x} 光年'],
  tLightTravel: ['The light you see left it {x} years ago', 'நீங்கள் காணும் ஒளி {x} ஆண்டுகளுக்கு முன் புறப்பட்டது', 'जो रोशनी आप देखते हैं वह {x} साल पहले चली थी', 'Das Licht, das du siehst, ist vor {x} Jahren losgeflogen', '你看到的光是 {x} 年前发出的'],
  tLightYear: ['A light-year is how far light travels in one year: about 9.5 trillion km.', 'ஒளியாண்டு என்பது ஒளி ஒரு ஆண்டில் பயணிக்கும் தூரம்: சுமார் 9.5 லட்சம் கோடி கி.மீ.', 'प्रकाश-वर्ष वह दूरी है जो प्रकाश एक साल में तय करता है: लगभग 9.5 लाख करोड़ किमी।', 'Ein Lichtjahr ist die Strecke, die Licht in einem Jahr zurücklegt: etwa 9,5 Billionen km.', '光年是光在一年里走过的距离：大约 9.5 万亿公里。'],
  tSizeSun: ['{x} × as wide as the Sun', 'சூரியனை விட {x} மடங்கு அகலம்', 'सूर्य से {x} गुना चौड़ा', '{x}-mal so breit wie die Sonne', '宽度是太阳的 {x} 倍'],
  tSizeEarth: ['{x} × as wide as Earth', 'பூமியை விட {x} மடங்கு அகலம்', 'पृथ्वी से {x} गुना चौड़ा', '{x}-mal so breit wie die Erde', '宽度是地球的 {x} 倍'],
  tSizeLy: ['About {x} light-years across', 'சுமார் {x} ஒளியாண்டுகள் அகலம்', 'लगभग {x} प्रकाश-वर्ष चौड़ा', 'Etwa {x} Lichtjahre groß', '直径约 {x} 光年'],
  tSizeKm: ['About {x} km across', 'சுமார் {x} கி.மீ அகலம்', 'लगभग {x} किमी चौड़ा', 'Etwa {x} km groß', '直径约 {x} 公里'],
  tMassSun: ['{x} × the mass of the Sun', 'சூரியனின் நிறையைப் போல {x} மடங்கு', 'सूर्य के द्रव्यमान का {x} गुना', '{x}-mal so schwer wie die Sonne', '质量是太阳的 {x} 倍'],
  tMassEarth: ['{x} × the mass of Earth', 'பூமியின் நிறையைப் போல {x} மடங்கு', 'पृथ्वी के द्रव्यमान का {x} गुना', '{x}-mal so schwer wie die Erde', '质量是地球的 {x} 倍'],
  tTempC: ['About {x} °C', 'சுமார் {x} °C', 'लगभग {x} °C', 'Etwa {x} °C', '约 {x} °C'],
  tTempRange: ['{a} °C to {b} °C', '{a} °C முதல் {b} °C வரை', '{a} °C से {b} °C तक', '{a} °C bis {b} °C', '{a} °C 到 {b} °C'],
  tAncient: ['Known since ancient times', 'பழங்காலம் முதலே அறியப்பட்டது', 'प्राचीन काल से ज्ञात', 'Seit dem Altertum bekannt', '自古以来就为人所知'],
  tLaunched: ['Launched in {x}', '{x}ல் ஏவப்பட்டது', '{x} में भेजा गया', 'Gestartet {x}', '{x} 年发射'],
  tYear: ['{x} Earth days', '{x} பூமி நாட்கள்', 'पृथ्वी के {x} दिन', '{x} Erdtage', '{x} 个地球日'],
  tYearYears: ['{x} Earth years', '{x} பூமி ஆண்டுகள்', 'पृथ्वी के {x} साल', '{x} Erdjahre', '{x} 个地球年'],
  tDay: ['{x} Earth hours', '{x} பூமி மணிநேரம்', 'पृथ्वी के {x} घंटे', '{x} Erdstunden', '{x} 个地球小时'],
  tSunDist: ['Right now: {x} million km from the Sun', 'இப்போது: சூரியனிலிருந்து {x} மில்லியன் கி.மீ', 'अभी: सूर्य से {x} मिलियन किमी', 'Gerade: {x} Millionen km von der Sonne', '此刻：距太阳 {x} 百万公里'],
  tEarthDist: ['{x} million km from Earth', 'பூமியிலிருந்து {x} மில்லியன் கி.மீ', 'पृथ्वी से {x} मिलियन किमी', '{x} Millionen km von der Erde', '距地球 {x} 百万公里'],
  tSunlight: ['Sunlight takes {x} to get there', 'சூரிய ஒளி அங்கு செல்ல {x} ஆகும்', 'सूरज की रोशनी को वहाँ पहुँचने में {x} लगते हैं', 'Sonnenlicht braucht {x} bis dorthin', '阳光要 {x} 才能到达那里'],
  tGalPos: ['{x} light-years from the center of the Milky Way', 'பால்வழி மையத்திலிருந்து {x} ஒளியாண்டுகள்', 'आकाशगंगा के केंद्र से {x} प्रकाश-वर्ष', '{x} Lichtjahre vom Zentrum der Milchstraße', '距银河系中心 {x} 光年'],
  tGalLap: ['It goes once around the galaxy every {x} million years', 'இது {x} மில்லியன் ஆண்டுகளுக்கு ஒருமுறை மண்டலத்தைச் சுற்றுகிறது', 'यह हर {x} मिलियन साल में आकाशगंगा का एक चक्कर लगाता है', 'Es umrundet die Galaxie einmal in {x} Millionen Jahren', '它每 {x} 百万年绕银河系一圈'],
  tHalo: ['It floats in the halo, high above or below the galaxy disk', 'இது மண்டலத் தட்டுக்கு மேலே அல்லது கீழே உள்ள ஒளிவட்டத்தில் மிதக்கிறது', 'यह आकाशगंगा की तश्तरी के ऊपर या नीचे प्रभामंडल में तैरता है', 'Es schwebt im Halo, hoch über oder unter der Scheibe', '它漂浮在银河系圆盘上方或下方的银晕中'],
  tNotYet: ['Not launched yet at this date', 'இந்தத் தேதியில் இன்னும் ஏவப்படவில்லை', 'इस तारीख़ तक अभी भेजा नहीं गया', 'Zu diesem Datum noch nicht gestartet', '这个日期还没有发射'],
  tYouAreHere: ['You are here!', 'நீங்கள் இங்கே!', 'आप यहाँ हैं!', 'Du bist hier!', '你在这里！'],
  minutes: ['{x} minutes', '{x} நிமிடங்கள்', '{x} मिनट', '{x} Minuten', '{x} 分钟'],
  hours: ['{x} hours', '{x} மணிநேரம்', '{x} घंटे', '{x} Stunden', '{x} 小时'],
  // time bar
  play: ['Play', 'இயக்கு', 'चलाएँ', 'Abspielen', '播放'],
  pause: ['Pause', 'நிறுத்து', 'रोकें', 'Pause', '暂停'],
  reverse: ['Run time backwards', 'காலத்தைப் பின்னோக்கி', 'समय पीछे चलाएँ', 'Zeit rückwärts', '时间倒流'],
  speedTip: ['How much time passes each second', 'ஒவ்வொரு நொடியும் கடக்கும் காலம்', 'हर सेकंड में कितना समय बीतता है', 'Wie viel Zeit pro Sekunde vergeht', '每秒流逝多少时间'],
  sp0: ['Real time', 'நிகழ் நேரம்', 'असली समय', 'Echtzeit', '真实时间'],
  sp1: ['1 hour / second', '1 மணி / நொடி', '1 घंटा / सेकंड', '1 Stunde / Sekunde', '1 小时/秒'],
  sp2: ['1 day / second', '1 நாள் / நொடி', '1 दिन / सेकंड', '1 Tag / Sekunde', '1 天/秒'],
  sp3: ['1 week / second', '1 வாரம் / நொடி', '1 हफ़्ता / सेकंड', '1 Woche / Sekunde', '1 周/秒'],
  sp4: ['1 month / second', '1 மாதம் / நொடி', '1 महीना / सेकंड', '1 Monat / Sekunde', '1 个月/秒'],
  sp5: ['1 year / second', '1 ஆண்டு / நொடி', '1 साल / सेकंड', '1 Jahr / Sekunde', '1 年/秒'],
  sp6: ['10 years / second', '10 ஆண்டுகள் / நொடி', '10 साल / सेकंड', '10 Jahre / Sekunde', '10 年/秒'],
  sp7: ['100 years / second', '100 ஆண்டுகள் / நொடி', '100 साल / सेकंड', '100 Jahre / Sekunde', '100 年/秒'],
  sp8: ['1,000 years / second', '1,000 ஆண்டுகள் / நொடி', '1,000 साल / सेकंड', '1.000 Jahre / Sekunde', '1000 年/秒'],
  sp9: ['1 million years / second', '10 லட்சம் ஆண்டுகள் / நொடி', '10 लाख साल / सेकंड', '1 Million Jahre / Sekunde', '100 万年/秒'],
  sp10: ['10 million years / second', '1 கோடி ஆண்டுகள் / நொடி', '1 करोड़ साल / सेकंड', '10 Millionen Jahre / Sekunde', '1000 万年/秒'],
  nowLive: ['Now (live)', 'இப்போது (நேரலை)', 'अभी (लाइव)', 'Jetzt (live)', '现在（实时）'],
  nowTip: ['Go back to the present moment', 'தற்போதைய நேரத்துக்குத் திரும்பு', 'वर्तमान समय पर लौटें', 'Zurück zur Gegenwart', '回到现在'],
  go: ['Go', 'செல்', 'जाएँ', 'Los', '前往'],
  yearPh: ['Year', 'ஆண்டு', 'साल', 'Jahr', '年份'],
  yearTip: ['Type a year (like 2061) and press Enter', 'ஓர் ஆண்டைத் தட்டச்சு செய்து (எ.கா. 2061) Enter அழுத்தவும்', 'कोई साल लिखें (जैसे 2061) और Enter दबाएँ', 'Gib ein Jahr ein (z. B. 2061) und drücke Enter', '输入年份（如 2061）然后按回车'],
  sliderTip: ['Drag left for the past, right for the future', 'கடந்த காலத்துக்கு இடப்பக்கம், எதிர்காலத்துக்கு வலப்பக்கம் இழுக்கவும்', 'अतीत के लिए बाएँ, भविष्य के लिए दाएँ खींचें', 'Nach links: Vergangenheit, nach rechts: Zukunft', '向左拖是过去，向右拖是未来'],
  present: ['Present moment', 'தற்போதைய நேரம்', 'वर्तमान समय', 'Gegenwart', '当前时刻'],
  liveNow: ['Live — right now', 'நேரலை — இப்போது', 'लाइव — अभी', 'Live – genau jetzt', '实时——此刻'],
  future: ['{x} in the future', 'எதிர்காலத்தில் {x}', '{x} भविष्य में', '{x} in der Zukunft', '{x}后'],
  past: ['{x} ago', '{x} முன்பு', '{x} पहले', 'vor {x}', '{x}前'],
  bigFuture: ['≈ {x} from now', 'இப்போதிலிருந்து ≈ {x}', 'अब से ≈ {x} बाद', '≈ {x} ab heute', '≈ {x}之后'],
  bigPast: ['≈ {x} ago', '≈ {x} முன்பு', '≈ {x} पहले', 'vor ≈ {x}', '≈ {x}之前'],
  noCalendar: ['Too far for calendar dates', 'நாட்காட்டி தேதிகளுக்கு மிகத் தொலைவு', 'कैलेंडर तारीख़ों के लिए बहुत दूर', 'Zu weit weg für Kalenderdaten', '太遥远了，无法用日历日期表示'],
  years: ['{x} years', '{x} ஆண்டுகள்', '{x} साल', '{x} Jahre', '{x} 年'],
  myears: ['{x} million years', '{x} மில்லியன் ஆண்டுகள்', '{x} मिलियन साल', '{x} Millionen Jahre', '{x} 百万年'],
  byears: ['{x} billion years', '{x} பில்லியன் ஆண்டுகள்', '{x} अरब साल', '{x} Milliarden Jahre', '{x} 十亿年'],
  // scale notes
  notToScale: ['Not everything is to scale.', 'அனைத்தும் அளவுக்கு ஏற்ப இல்லை.', 'सब कुछ पैमाने पर नहीं है।', 'Nicht alles ist maßstabsgetreu.', '并非所有东西都按比例显示。'],
  scaleNoteGalaxy: ['Positions are real, but the dots are drawn much bigger than the real objects.', 'இடங்கள் உண்மையானவை; ஆனால் புள்ளிகள் உண்மையைவிட மிகப் பெரிதாக வரையப்பட்டுள்ளன.', 'जगहें असली हैं, पर बिंदु असली चीज़ों से बहुत बड़े बनाए गए हैं।', 'Die Positionen stimmen, aber die Punkte sind viel größer gezeichnet als die echten Objekte.', '位置是真实的，但圆点画得比真实天体大得多。'],
  scaleNoteSolar: ['Planets are drawn much bigger than real so you can see them.', 'கோள்களைக் காண்பதற்காக உண்மையைவிட மிகப் பெரிதாக வரையப்பட்டுள்ளன.', 'ग्रहों को देखने लायक बनाने के लिए असली से बहुत बड़ा बनाया गया है।', 'Planeten sind viel größer gezeichnet, damit du sie sehen kannst.', '为了让你看清，行星画得比实际大很多。'],
  scaleNoteEarth: ['Satellite photos of the real Earth. Drag to spin, scroll to zoom.', 'உண்மையான பூமியின் செயற்கைக்கோள் படங்கள். சுழற்ற இழுக்கவும், பெரிதாக்க உருட்டவும்.', 'असली पृथ्वी की उपग्रह तस्वीरें। घुमाने के लिए खींचें, ज़ूम के लिए स्क्रॉल करें।', 'Satellitenfotos der echten Erde. Ziehen zum Drehen, scrollen zum Zoomen.', '真实地球的卫星照片。拖动旋转，滚轮缩放。'],
  learnWhy: ['Learn why', 'ஏன் என்று அறிக', 'क्यों, जानें', 'Warum?', '了解原因'],
  realSizes: ['Real sizes', 'உண்மையான அளவுகள்', 'असली आकार', 'Echte Größen', '真实大小'],
  realSizesTip: ['Show planets at their true size. They become tiny — space is mostly empty!', 'கோள்களை உண்மையான அளவில் காட்டு. அவை மிகச் சிறியதாகிவிடும் — விண்வெளி பெரும்பாலும் வெற்றிடம்!', 'ग्रहों को असली आकार में दिखाएँ। वे बहुत छोटे हो जाते हैं — अंतरिक्ष ज़्यादातर खाली है!', 'Planeten in echter Größe zeigen. Sie werden winzig – das All ist fast leer!', '按真实大小显示行星。它们会变得很小——太空大部分是空的！'],
  // tour
  tourBack: ['Back', 'பின்', 'पीछे', 'Zurück', '上一个'],
  tourPause: ['Pause', 'நிறுத்து', 'रोकें', 'Pause', '暂停'],
  tourResume: ['Resume', 'தொடர்', 'जारी रखें', 'Weiter', '继续'],
  tourNext: ['Next', 'அடுத்து', 'आगे', 'Weiter', '下一个'],
  tourVoice: ['Voice on', 'குரல் இயக்கு', 'आवाज़ चालू', 'Stimme an', '语音开'],
  tourVoiceOff: ['Voice off', 'குரல் அணை', 'आवाज़ बंद', 'Stimme aus', '语音关'],
  tourEnd: ['End tour', 'பயணம் முடி', 'टूर ख़त्म करें', 'Tour beenden', '结束导览'],
  tourStop: ['Stop {a} of {b}', '{b}ல் {a}வது நிறுத்தம்', '{b} में से पड़ाव {a}', 'Station {a} von {b}', '第 {a} 站，共 {b} 站'],
  noVoice: ['This device has no voice for this language, so the tour shows text only.', 'இந்தச் சாதனத்தில் இந்த மொழிக்குக் குரல் இல்லை; எனவே பயணம் உரையாக மட்டும் காட்டப்படும்.', 'इस डिवाइस में इस भाषा की आवाज़ नहीं है, इसलिए टूर सिर्फ़ लिखकर दिखेगा।', 'Dieses Gerät hat keine Stimme für diese Sprache – die Tour zeigt nur Text.', '此设备没有该语言的语音，导览将只显示文字。'],
  // welcome
  welTitle: ['Welcome, space explorer!', 'வரவேற்கிறோம், விண்வெளி ஆய்வாளரே!', 'स्वागत है, अंतरिक्ष खोजी!', 'Willkommen, Weltraumforscher!', '欢迎你，太空探险家！'],
  welIntro: ['Fly through our galaxy, visit the planets, and see Earth from space.', 'நம் விண்மீன் மண்டலத்தில் பறந்து, கோள்களைப் பார்வையிட்டு, விண்வெளியிலிருந்து பூமியைப் பாருங்கள்.', 'हमारी आकाशगंगा में उड़ें, ग्रहों की सैर करें और अंतरिक्ष से पृथ्वी देखें।', 'Fliege durch unsere Galaxie, besuche die Planeten und sieh die Erde aus dem All.', '飞越我们的银河系，拜访各个行星，从太空看地球。'],
  wel1: ['Pick a place from the list, or click any dot or name.', 'பட்டியலிலிருந்து ஓர் இடத்தைத் தேர்ந்தெடுக்கவும், அல்லது ஏதேனும் புள்ளி அல்லது பெயரைக் கிளிக் செய்யவும்.', 'सूची से कोई जगह चुनें, या किसी भी बिंदु या नाम पर क्लिक करें।', 'Wähle einen Ort aus der Liste oder klicke auf einen Punkt oder Namen.', '从列表中选一个地方，或点击任意圆点或名字。'],
  wel2: ['Press "Guided tour" for a trip with a narrator.', 'விவரிப்பாளருடன் பயணிக்க "வழிகாட்டும் பயணம்" அழுத்தவும்.', 'कहानी सुनाने वाले के साथ सैर के लिए "गाइडेड टूर" दबाएँ।', 'Drücke „Geführte Tour“ für eine Reise mit Erzähler.', '按“导览”，跟着讲解员去旅行。'],
  wel3: ['Open "Earth" to see real satellite photos, flights and the Space Station.', 'உண்மையான செயற்கைக்கோள் படங்கள், விமானப் பாதைகள், விண்வெளி நிலையம் காண "பூமி" திறக்கவும்.', 'असली उपग्रह तस्वीरें, उड़ानें और अंतरिक्ष स्टेशन देखने के लिए "पृथ्वी" खोलें।', 'Öffne „Erde“ für echte Satellitenfotos, Flüge und die Raumstation.', '打开“地球”，看真实的卫星照片、航线和空间站。'],
  welGo: ["Let's go!", 'தொடங்குவோம்!', 'चलो चलें!', "Los geht's!", '出发！'],
  // scale dialog
  scaleTitle: ['Why things are not all to scale', 'ஏன் எல்லாம் அளவுக்கு ஏற்ப இல்லை', 'सब कुछ पैमाने पर क्यों नहीं है', 'Warum nicht alles maßstabsgetreu ist', '为什么不是所有东西都按比例'],
  scale1: ['Space is huge and mostly empty. A perfectly scaled picture would look almost completely black.', 'விண்வெளி மிகப் பெரியது; பெரும்பாலும் வெற்றிடம். சரியான அளவிலான படம் கிட்டத்தட்ட முழுக் கருப்பாகத் தெரியும்.', 'अंतरिक्ष बहुत विशाल और ज़्यादातर खाली है। बिलकुल सही पैमाने की तस्वीर लगभग पूरी काली दिखेगी।', 'Das All ist riesig und fast leer. Ein exakt maßstabsgetreues Bild wäre fast ganz schwarz.', '太空巨大而且大部分是空的。完全按比例画的图几乎会是一片漆黑。'],
  scale2: ['In the Galaxy view, every star is in its real position, but the dots are much bigger than real stars.', 'விண்மீன் மண்டலக் காட்சியில் ஒவ்வொரு விண்மீனும் அதன் உண்மையான இடத்தில் உள்ளது; ஆனால் புள்ளிகள் உண்மையான விண்மீன்களை விட மிகப் பெரியவை.', 'आकाशगंगा दृश्य में हर तारा अपनी असली जगह पर है, पर बिंदु असली तारों से बहुत बड़े हैं।', 'In der Galaxie-Ansicht steht jeder Stern an seinem echten Ort, aber die Punkte sind viel größer als echte Sterne.', '在银河系视图中，每颗星都在真实位置，但圆点比真实的恒星大得多。'],
  scale3: ['The spiral arms are a computer model: nobody has ever photographed our galaxy from outside.', 'சுருள் கைகள் கணினி மாதிரி: நம் விண்மீன் மண்டலத்தை வெளியிலிருந்து யாரும் புகைப்படம் எடுத்ததில்லை.', 'सर्पिल भुजाएँ कंप्यूटर मॉडल हैं: किसी ने भी हमारी आकाशगंगा की बाहर से तस्वीर नहीं ली है।', 'Die Spiralarme sind ein Computermodell: Niemand hat unsere Galaxie je von außen fotografiert.', '旋臂是电脑模型：从来没有人从外面拍过我们银河系的照片。'],
  scale4: ['In the Solar System view, planets are drawn much bigger. Tick "Real sizes" to see how tiny they really are.', 'சூரியக் குடும்பக் காட்சியில் கோள்கள் மிகப் பெரிதாக வரையப்பட்டுள்ளன. அவை உண்மையில் எவ்வளவு சிறியவை எனக் காண "உண்மையான அளவுகள்" தேர்ந்தெடுக்கவும்.', 'सौरमंडल दृश्य में ग्रह बहुत बड़े बनाए गए हैं। वे असल में कितने छोटे हैं, देखने के लिए "असली आकार" चुनें।', 'In der Sonnensystem-Ansicht sind die Planeten viel größer gezeichnet. Kreuze „Echte Größen“ an, um zu sehen, wie winzig sie sind.', '在太阳系视图中，行星画得大很多。勾选“真实大小”，看看它们其实有多小。'],
  // help
  helpTitle: ['How to use the explorer', 'ஆய்வாளரைப் பயன்படுத்துவது எப்படி', 'खोजी का उपयोग कैसे करें', 'So benutzt du den Entdecker', '如何使用探索者'],
  helpMouse: ['Drag to turn, scroll or pinch to zoom, click a dot or name to learn about it.', 'திருப்ப இழுக்கவும், பெரிதாக்க உருட்டவும் அல்லது கிள்ளவும், அறிய ஒரு புள்ளி அல்லது பெயரைக் கிளிக் செய்யவும்.', 'घुमाने के लिए खींचें, ज़ूम के लिए स्क्रॉल या पिंच करें, जानने के लिए किसी बिंदु या नाम पर क्लिक करें।', 'Ziehen zum Drehen, scrollen oder zwei Finger zum Zoomen, auf Punkt oder Namen klicken für Infos.', '拖动来旋转，滚轮或双指缩放，点击圆点或名字了解详情。'],
  hk_arrows: ['Turn the camera', 'கேமராவைத் திருப்பு', 'कैमरा घुमाएँ', 'Kamera drehen', '旋转视角'],
  hk_zoom: ['Zoom in / out', 'பெரிதாக்கு / சிறிதாக்கு', 'ज़ूम इन / आउट', 'Hinein- / herauszoomen', '放大/缩小'],
  hk_search: ['Search', 'தேடு', 'खोजें', 'Suchen', '搜索'],
  hk_play: ['Play / pause time', 'காலத்தை இயக்கு / நிறுத்து', 'समय चलाएँ / रोकें', 'Zeit abspielen / anhalten', '播放/暂停时间'],
  hk_speed: ['Slower / faster', 'மெதுவாக / வேகமாக', 'धीमा / तेज़', 'Langsamer / schneller', '变慢/变快'],
  hk_views: ['Galaxy / Solar System / Earth', 'மண்டலம் / சூரியக் குடும்பம் / பூமி', 'आकाशगंगा / सौरमंडल / पृथ्वी', 'Galaxie / Sonnensystem / Erde', '银河系/太阳系/地球'],
  hk_tour: ['Tour: start, next, back', 'பயணம்: தொடங்கு, அடுத்து, பின்', 'टूर: शुरू, आगे, पीछे', 'Tour: Start, weiter, zurück', '导览：开始、下一个、上一个'],
  hk_close: ['Close a panel', 'பலகையை மூடு', 'पैनल बंद करें', 'Fenster schließen', '关闭面板'],
  // earth view
  eExplore: ['Explore', 'ஆராய்', 'खोजें', 'Entdecken', '探索'],
  eRoutes: ['Directions', 'வழிகள்', 'रास्ता', 'Route', '路线'],
  eFlights: ['Flights', 'விமானங்கள்', 'उड़ानें', 'Flüge', '航班'],
  eSats: ['Space stations', 'விண்வெளி நிலையங்கள்', 'अंतरिक्ष स्टेशन', 'Raumstationen', '空间站'],
  eLayers: ['Map layers', 'வரைபட அடுக்குகள்', 'नक्शे की परतें', 'Kartenebenen', '地图图层'],
  eSearchPh: ['Find a place: Chennai, Paris…', 'இடத்தைத் தேடு: சென்னை, பாரிஸ்…', 'जगह खोजें: दिल्ली, पेरिस…', 'Ort suchen: Berlin, Tokio…', '查找地点：北京、巴黎……'],
  eSearch: ['Search', 'தேடு', 'खोजें', 'Suchen', '搜索'],
  eSearching: ['Searching…', 'தேடுகிறது…', 'खोज रहे हैं…', 'Suche…', '正在搜索……'],
  eNoResult: ['No place found. Try another name.', 'இடம் கிடைக்கவில்லை. வேறு பெயரை முயற்சிக்கவும்.', 'कोई जगह नहीं मिली। कोई दूसरा नाम आज़माएँ।', 'Kein Ort gefunden. Versuche einen anderen Namen.', '没有找到地点，换个名字试试。'],
  eNetFail: ['Could not reach the map service. Check the internet connection.', 'வரைபடச் சேவையை அணுக முடியவில்லை. இணைய இணைப்பைச் சரிபார்க்கவும்.', 'नक्शा सेवा तक नहीं पहुँच सके। इंटरनेट कनेक्शन जाँचें।', 'Kartendienst nicht erreichbar. Prüfe die Internetverbindung.', '无法连接地图服务，请检查网络连接。'],
  eClickTip: ['Tip: click anywhere on the globe to see what is there.', 'குறிப்பு: அங்கு என்ன உள்ளது என்று காண உலக உருண்டையில் எங்காவது கிளிக் செய்யவும்.', 'सुझाव: वहाँ क्या है देखने के लिए ग्लोब पर कहीं भी क्लिक करें।', 'Tipp: Klicke irgendwo auf den Globus, um zu sehen, was dort ist.', '提示：点击地球上任意位置，看看那里是什么。'],
  eOpenGE: ['Open in Google Earth', 'Google Earth-ல் திற', 'Google Earth में खोलें', 'In Google Earth öffnen', '在 Google 地球中打开'],
  eGETip: ['Opens the same place in the real Google Earth website (new tab)', 'அதே இடத்தை உண்மையான Google Earth இணையதளத்தில் திறக்கும் (புதிய தாவல்)', 'यही जगह असली Google Earth वेबसाइट में खोलता है (नया टैब)', 'Öffnet denselben Ort in der echten Google-Earth-Website (neuer Tab)', '在真正的 Google 地球网站中打开同一地点（新标签页）'],
  eFrom: ['From', 'இருந்து', 'कहाँ से', 'Von', '出发地'],
  eTo: ['To', 'வரை', 'कहाँ तक', 'Nach', '目的地'],
  eFromPh: ['Start place', 'தொடக்க இடம்', 'शुरुआती जगह', 'Startort', '起点'],
  eToPh: ['End place', 'முடிவு இடம்', 'आख़िरी जगह', 'Zielort', '终点'],
  eGetRoute: ['Show road route', 'சாலை வழியைக் காட்டு', 'सड़क का रास्ता दिखाएँ', 'Straßenroute zeigen', '显示驾车路线'],
  eRouteResult: ['{d} km by road · about {t} by car', 'சாலை வழியாக {d} கி.மீ · காரில் சுமார் {t}', 'सड़क से {d} किमी · कार से लगभग {t}', '{d} km Straße · etwa {t} mit dem Auto', '公路 {d} 公里 · 开车约 {t}'],
  eRouteFail: ['No road route found (maybe there is an ocean in the way!).', 'சாலை வழி கிடைக்கவில்லை (இடையில் கடல் இருக்கலாம்!).', 'सड़क का रास्ता नहीं मिला (शायद बीच में समुद्र है!)।', 'Keine Straßenroute gefunden (vielleicht liegt ein Ozean dazwischen!).', '没有找到公路路线（也许中间隔着大海！）。'],
  eRouteNote: ['Road routes come from OpenStreetMap and are for learning, not for real trips.', 'சாலை வழிகள் OpenStreetMap-இலிருந்து வருகின்றன; கற்றலுக்கு மட்டும், உண்மையான பயணத்துக்கு அல்ல.', 'सड़क के रास्ते OpenStreetMap से आते हैं और सीखने के लिए हैं, असली यात्रा के लिए नहीं।', 'Straßenrouten stammen von OpenStreetMap und sind zum Lernen, nicht für echte Reisen.', '公路路线来自 OpenStreetMap，仅供学习，不适合真实出行。'],
  eFlightResult: ['{d} km · about {t} by plane', '{d} கி.மீ · விமானத்தில் சுமார் {t}', '{d} किमी · हवाई जहाज़ से लगभग {t}', '{d} km · etwa {t} mit dem Flugzeug', '{d} 公里 · 坐飞机约 {t}'],
  eFlightNote: ['Planes fly along curved paths because the shortest way on a ball is a curve, called a great circle.', 'பந்தின் மீது மிகச் சிறிய பாதை ஒரு வளைவு (பெருவட்டம்) என்பதால் விமானங்கள் வளைந்த பாதையில் பறக்கின்றன.', 'हवाई जहाज़ घुमावदार रास्ते पर उड़ते हैं, क्योंकि गेंद पर सबसे छोटा रास्ता एक वक्र होता है, जिसे बड़ा वृत्त कहते हैं।', 'Flugzeuge fliegen gebogene Wege, weil der kürzeste Weg auf einer Kugel ein Bogen ist – ein Großkreis.', '飞机沿着弯曲的航线飞行，因为球面上最短的路线是一条曲线，叫作大圆。'],
  eShowFlight: ['Show flight', 'விமானப் பாதையைக் காட்டு', 'उड़ान दिखाएँ', 'Flug zeigen', '显示航线'],
  eAllFlights: ['Show all flight routes', 'அனைத்து விமானப் பாதைகளையும் காட்டு', 'सभी उड़ान रास्ते दिखाएँ', 'Alle Flugrouten zeigen', '显示所有航线'],
  eSatNow: ['Where is it now?', 'இப்போது எங்கே உள்ளது?', 'अभी कहाँ है?', 'Wo ist sie jetzt?', '它现在在哪里？'],
  eLat: ['Latitude', 'அட்சரேகை', 'अक्षांश', 'Breite', '纬度'],
  eLon: ['Longitude', 'தீர்க்கரேகை', 'देशांतर', 'Länge', '经度'],
  eAlt: ['Height', 'உயரம்', 'ऊँचाई', 'Höhe', '高度'],
  eSpeed: ['Speed', 'வேகம்', 'रफ़्तार', 'Geschwindigkeit', '速度'],
  eFollowSat: ['Follow', 'பின்தொடர்', 'साथ चलें', 'Folgen', '跟随'],
  eSatOld: ['Example orbit only — live orbit data is not available, so the position is not real.', 'மாதிரிச் சுற்றுப்பாதை மட்டும் — நேரலைத் தரவு கிடைக்கவில்லை; எனவே இடம் உண்மையானதல்ல.', 'सिर्फ़ उदाहरण कक्षा — लाइव डेटा उपलब्ध नहीं है, इसलिए जगह असली नहीं है।', 'Nur Beispielbahn – keine Live-Bahndaten, die Position ist nicht echt.', '仅为示例轨道——没有实时轨道数据，位置不是真实的。'],
  eSatLive: ['Live position from CelesTrak orbit data', 'CelesTrak சுற்றுப்பாதைத் தரவிலிருந்து நேரலை இடம்', 'CelesTrak कक्षा डेटा से लाइव स्थिति', 'Live-Position aus CelesTrak-Bahndaten', '基于 CelesTrak 轨道数据的实时位置'],
  eSatFar: ['Space stations are shown only near today\'s date. Press "Now (live)".', 'விண்வெளி நிலையங்கள் இன்றைய தேதிக்கு அருகில் மட்டுமே காட்டப்படும். "இப்போது (நேரலை)" அழுத்தவும்.', 'अंतरिक्ष स्टेशन सिर्फ़ आज की तारीख़ के आसपास दिखते हैं। "अभी (लाइव)" दबाएँ।', 'Raumstationen werden nur nahe dem heutigen Datum gezeigt. Drücke „Jetzt (live)“.', '空间站只在今天附近的日期显示。请按“现在（实时）”。'],
  layerSat: ['Satellite photos', 'செயற்கைக்கோள் படங்கள்', 'उपग्रह तस्वीरें', 'Satellitenfotos', '卫星照片'],
  layerStreets: ['Street map', 'தெரு வரைபடம்', 'सड़क नक्शा', 'Straßenkarte', '街道地图'],
  layerRoads: ['Roads', 'சாலைகள்', 'सड़कें', 'Straßen', '道路'],
  layerLabels: ['Place names & borders', 'இடப் பெயர்கள் & எல்லைகள்', 'जगहों के नाम और सीमाएँ', 'Ortsnamen & Grenzen', '地名和边界'],
  layerNight: ['Day & night', 'பகல் & இரவு', 'दिन और रात', 'Tag & Nacht', '白天和黑夜'],
  nightNote: ['The dark side shows where it is night right now.', 'இப்போது எங்கு இரவு என்பதை இருண்ட பகுதி காட்டுகிறது.', 'अंधेरा हिस्सा दिखाता है कि अभी कहाँ रात है।', 'Die dunkle Seite zeigt, wo gerade Nacht ist.', '暗的一侧显示此刻哪里是黑夜。'],
  earthFacts: ['Earth facts', 'பூமி பற்றிய தகவல்கள்', 'पृथ्वी के तथ्य', 'Fakten über die Erde', '地球小知识'],
  ef1: ['About 71% of Earth\'s surface is covered by water.', 'பூமியின் மேற்பரப்பில் சுமார் 71% நீரால் மூடப்பட்டுள்ளது.', 'पृथ्वी की सतह का लगभग 71% हिस्सा पानी से ढका है।', 'Etwa 71 % der Erdoberfläche sind mit Wasser bedeckt.', '地球表面约 71% 被水覆盖。'],
  ef2: ['Earth has 7 continents and 5 oceans.', 'பூமியில் 7 கண்டங்களும் 5 பெருங்கடல்களும் உள்ளன.', 'पृथ्वी पर 7 महाद्वीप और 5 महासागर हैं।', 'Die Erde hat 7 Kontinente und 5 Ozeane.', '地球有 7 个大洲和 5 个大洋。'],
  ef3: ['More than 8 billion people live on Earth.', 'பூமியில் 800 கோடிக்கும் அதிகமான மக்கள் வாழ்கின்றனர்.', 'पृथ्वी पर 8 अरब से ज़्यादा लोग रहते हैं।', 'Auf der Erde leben mehr als 8 Milliarden Menschen.', '地球上生活着 80 多亿人。'],
  ef4: ['Earth spins once a day — that is why we have day and night.', 'பூமி ஒரு நாளில் ஒருமுறை சுழல்கிறது — அதனால்தான் பகலும் இரவும் வருகின்றன.', 'पृथ्वी दिन में एक बार घूमती है — इसी से दिन और रात होते हैं।', 'Die Erde dreht sich einmal am Tag – deshalb gibt es Tag und Nacht.', '地球每天自转一圈——所以有白天和黑夜。'],
  ef5: ['The highest mountain, Mount Everest, is 8,849 m tall.', 'மிக உயரமான மலையான எவரெஸ்ட் 8,849 மீ உயரம்.', 'सबसे ऊँचा पर्वत, माउंट एवरेस्ट, 8,849 मीटर ऊँचा है।', 'Der höchste Berg, der Mount Everest, ist 8.849 m hoch.', '最高的山峰珠穆朗玛峰高 8849 米。'],
  eMapCredit: ['Map data: Esri, Maxar, OpenStreetMap contributors', 'வரைபடத் தரவு: Esri, Maxar, OpenStreetMap பங்களிப்பாளர்கள்', 'नक्शा डेटा: Esri, Maxar, OpenStreetMap योगदानकर्ता', 'Kartendaten: Esri, Maxar, OpenStreetMap-Mitwirkende', '地图数据：Esri、Maxar、OpenStreetMap 贡献者'],
  eLoading: ['Loading the globe…', 'உலக உருண்டை ஏற்றப்படுகிறது…', 'ग्लोब लोड हो रहा है…', 'Globus wird geladen…', '正在加载地球……'],
  eNoMap: ['The 3D globe could not load (no internet, or this page cannot reach map services).', '3D உலக உருண்டையை ஏற்ற முடியவில்லை (இணையம் இல்லை அல்லது வரைபடச் சேவைகளை அணுக முடியவில்லை).', '3D ग्लोब लोड नहीं हो सका (इंटरनेट नहीं है, या यह पेज नक्शा सेवाओं तक नहीं पहुँच पा रहा)।', 'Der 3D-Globus konnte nicht laden (kein Internet oder Kartendienste nicht erreichbar).', '无法加载 3D 地球（没有网络，或此页面无法访问地图服务）。'],
  // data dialog
  dataTitle: ['Live data sources', 'நேரலைத் தரவு மூலங்கள்', 'लाइव डेटा स्रोत', 'Live-Datenquellen', '实时数据来源'],
  dataIntro: ['Data comes from space research archives, is saved in your browser, and is refreshed on a schedule. If a source cannot be reached, saved or sample data is used.', 'தரவு விண்வெளி ஆய்வுக் காப்பகங்களிலிருந்து வருகிறது; உங்கள் உலாவியில் சேமிக்கப்பட்டு அட்டவணைப்படி புதுப்பிக்கப்படுகிறது. ஒரு மூலத்தை அணுக முடியாவிட்டால் சேமித்த அல்லது மாதிரித் தரவு பயன்படுத்தப்படும்.', 'डेटा अंतरिक्ष शोध संग्रहों से आता है, आपके ब्राउज़र में सहेजा जाता है और तय समय पर ताज़ा होता है। कोई स्रोत न मिले तो सहेजा या नमूना डेटा इस्तेमाल होता है।', 'Die Daten stammen aus Forschungsarchiven, werden im Browser gespeichert und regelmäßig erneuert. Ist eine Quelle nicht erreichbar, werden gespeicherte oder Beispieldaten genutzt.', '数据来自太空研究档案，保存在你的浏览器中并定期更新。如果无法连接某个来源，就使用已保存的数据或示例数据。'],
  refreshAll: ['Refresh all now', 'இப்போது அனைத்தையும் புதுப்பி', 'अभी सब ताज़ा करें', 'Jetzt alles aktualisieren', '立即全部刷新'],
  clearCache: ['Clear saved data', 'சேமித்த தரவை அழி', 'सहेजा डेटा मिटाएँ', 'Gespeicherte Daten löschen', '清除已保存的数据'],
  legend: ['What the colors mean', 'நிறங்களின் பொருள்', 'रंगों का मतलब', 'Was die Farben bedeuten', '颜色的含义'],
  // region labels in the 3D views
  rg_perseus: ['Perseus Arm', 'பெர்சியஸ் கை', 'पर्सियस भुजा', 'Perseus-Arm', '英仙臂'],
  rg_sgr: ['Sagittarius–Carina Arm', 'சஜிட்டேரியஸ்–கரினா கை', 'धनु–कैरिना भुजा', 'Sagittarius-Carina-Arm', '人马–船底臂'],
  rg_scutum: ['Scutum–Centaurus Arm', 'ஸ்கூட்டம்–சென்டாரஸ் கை', 'स्कूटम–सेंटॉरस भुजा', 'Scutum-Centaurus-Arm', '盾牌–半人马臂'],
  rg_norma: ['Norma Arm', 'நார்மா கை', 'नॉर्मा भुजा', 'Norma-Arm', '矩尺臂'],
  rg_orion: ['Orion Spur (our local arm)', 'ஓரியன் கிளை (நம் உள்ளூர் கை)', 'ओरायन शाखा (हमारी स्थानीय भुजा)', 'Orion-Sporn (unser lokaler Arm)', '猎户臂（我们所在的旋臂）'],
  rg_bar: ['Central bar & bulge', 'மையப் பட்டை & புடைப்பு', 'केंद्रीय पट्टी और उभार', 'Zentraler Balken & Bulge', '中央棒和核球'],
  rg_sunorbit: ["Sun's path around the galaxy (~230 million years per lap)", 'மண்டலத்தைச் சுற்றும் சூரியனின் பாதை (ஒரு சுற்றுக்கு ~23 கோடி ஆண்டுகள்)', 'आकाशगंगा के चारों ओर सूर्य का रास्ता (एक चक्कर ~23 करोड़ साल)', 'Weg der Sonne um die Galaxie (~230 Millionen Jahre pro Runde)', '太阳绕银河系的路径（每圈约 2.3 亿年）'],
  rg_ring: ['{x} light-years from the center', 'மையத்திலிருந்து {x} ஒளியாண்டுகள்', 'केंद्र से {x} प्रकाश-वर्ष', '{x} Lichtjahre vom Zentrum', '距中心 {x} 光年'],
  rg_gc: ['→ toward the center of the galaxy', '→ விண்மீன் மண்டல மையத்தை நோக்கி', '→ आकाशगंगा के केंद्र की ओर', '→ Richtung Galaxienzentrum', '→ 指向银河系中心'],
  rg_kuiper: ['Kuiper Belt (icy bodies)', 'கைப்பர் பட்டை (பனிப் பொருட்கள்)', 'काइपर बेल्ट (बर्फ़ीले पिंड)', 'Kuipergürtel (eisige Körper)', '柯伊伯带（冰冷天体）'],
};

/** Add more strings (used by i18n_v3.js). */
export function extend(more) { Object.assign(S, more); }

let current = 'en';
try { current = localStorage.getItem('gx-lang') || (LANGS.some(l => navigator.language?.startsWith(l.code)) ? navigator.language.slice(0, 2) : 'en'); } catch {}
if (!L.hasOwnProperty(current)) current = 'en';

export const getLang = () => current;
export const langInfo = () => LANGS[L[current]];
export function setLang(code) {
  if (!L.hasOwnProperty(code)) return;
  current = code;
  try { localStorage.setItem('gx-lang', code); } catch {}
  document.documentElement.lang = code;
}
/** Translate a key, filling {placeholders}. Falls back to English. */
export function t(key, vars) {
  const row = S[key];
  let s = row ? (row[L[current]] || row[0]) : key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}
/** Pick the current language from a [en, ta, hi, de, zh] array (or a plain string). */
export function pick(arr) {
  if (!arr) return '';
  if (typeof arr === 'string') return arr;
  return arr[L[current]] || arr[0];
}
/** Localised number formatting. */
export function num(n, digits = 0) {
  const loc = langInfo().locale;
  const opts = { maximumFractionDigits: digits };
  if (Math.abs(n) >= 1e7) return new Intl.NumberFormat(loc, { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  return new Intl.NumberFormat(loc, opts).format(n);
}
/** Apply translations to static HTML: data-i18n (text), data-i18n-ph (placeholder), data-i18n-tip (tooltip). */
export function applyStatic(root = document) {
  root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  root.querySelectorAll('[data-i18n-tip]').forEach(el => { el.dataset.tip = t(el.dataset.i18nTip); if (!el.textContent.trim()) el.setAttribute('aria-label', el.dataset.tip); });
  root.querySelectorAll('[data-i18n-label]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nLabel)); });
}
