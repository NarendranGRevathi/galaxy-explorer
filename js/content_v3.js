/* Student-friendly text for objects added in version 3. [en, ta, hi, de, zh] */
import { CONTENT } from './content.js?v=3.1.2';
import { extend } from './i18n.js?v=3.1.2';

Object.assign(CONTENT, {
  lmc: {
    n: ['Large Magellanic Cloud', 'பெரிய மெகல்லானிக் மேகம்', 'बड़ा मैगेलैनिक बादल', 'Große Magellansche Wolke', '大麦哲伦云'],
    k: ['A small galaxy orbiting our Milky Way. From the Southern Hemisphere it looks like a piece of the Milky Way that broke off.',
        'நம் பால்வழியைச் சுற்றும் ஒரு சிறிய மண்டலம். தென் அரைக்கோளத்திலிருந்து பால்வழியிலிருந்து உடைந்த ஒரு துண்டு போலத் தெரியும்.',
        'हमारी आकाशगंगा की परिक्रमा करने वाली एक छोटी आकाशगंगा। दक्षिणी गोलार्ध से यह आकाशगंगा के टूटे हुए टुकड़े जैसी दिखती है।',
        'Eine kleine Galaxie, die unsere Milchstraße umkreist. Von der Südhalbkugel sieht sie aus wie ein abgebrochenes Stück Milchstraße.',
        '一个绕着银河系转的小星系。在南半球看，它像是从银河上掉下来的一块。'],
    f: ['In 1987 a star exploded there (Supernova 1987A) — the closest supernova seen in modern times.', '1987ல் அங்கு ஒரு விண்மீன் வெடித்தது (சூப்பர்நோவா 1987A) — நவீன காலத்தில் காணப்பட்ட மிக அருகிலுள்ள சூப்பர்நோவா.', '1987 में वहाँ एक तारा फटा (सुपरनोवा 1987A) — आधुनिक समय में देखा गया सबसे नज़दीकी सुपरनोवा।', '1987 explodierte dort ein Stern (Supernova 1987A) – die nächste Supernova der Neuzeit.', '1987 年，那里有一颗恒星爆炸（超新星 1987A）——这是现代观测到的最近的超新星。'] },
  smc: {
    n: ['Small Magellanic Cloud', 'சிறிய மெகல்லானிக் மேகம்', 'छोटा मैगेलैनिक बादल', 'Kleine Magellansche Wolke', '小麦哲伦云'],
    k: ['A dwarf galaxy near the Large Magellanic Cloud. Both are being slowly pulled apart by the Milky Way\'s gravity.',
        'பெரிய மெகல்லானிக் மேகத்துக்கு அருகிலுள்ள குறு மண்டலம். இரண்டும் பால்வழியின் ஈர்ப்பு விசையால் மெதுவாகப் பிய்க்கப்படுகின்றன.',
        'बड़े मैगेलैनिक बादल के पास की एक बौनी आकाशगंगा। दोनों को हमारी आकाशगंगा का गुरुत्वाकर्षण धीरे-धीरे खींचकर बिखेर रहा है।',
        'Eine Zwerggalaxie nahe der Großen Magellanschen Wolke. Beide werden von der Schwerkraft der Milchstraße langsam auseinandergezogen.',
        '大麦哲伦云旁边的一个矮星系。它们都在被银河系的引力慢慢扯开。'],
    f: ['Both clouds are named after Ferdinand Magellan, whose crew described them during their voyage around the world (1519–1522).', 'உலகைச் சுற்றிய பயணத்தின்போது (1519–1522) இவற்றை விவரித்த ஃபெர்டினாண்ட் மெகல்லனின் பெயரால் இரண்டு மேகங்களும் அழைக்கப்படுகின்றன.', 'दोनों बादलों का नाम फ़र्डिनेंड मैगेलन पर रखा गया है, जिनके दल ने दुनिया की परिक्रमा (1519–1522) के दौरान इनका वर्णन किया।', 'Beide Wolken sind nach Ferdinand Magellan benannt, dessen Mannschaft sie auf der Weltumsegelung (1519–1522) beschrieb.', '这两朵云以麦哲伦命名，他的船队在环球航行（1519—1522 年）时描述了它们。'] },
  m31: {
    n: ['Andromeda Galaxy', 'ஆண்ட்ரோமீடா மண்டலம்', 'एंड्रोमेडा आकाशगंगा', 'Andromedagalaxie', '仙女座星系'],
    k: ['The nearest big galaxy to ours: a giant spiral of about a trillion stars, 2.5 million light-years away. You can see it without a telescope on a dark night!',
        'நமக்கு மிக அருகிலுள்ள பெரிய மண்டலம்: சுமார் ஒரு டிரில்லியன் விண்மீன்கள் கொண்ட மாபெரும் சுருள், 25 லட்சம் ஒளியாண்டுகள் தொலைவில். இருண்ட இரவில் தொலைநோக்கி இல்லாமலேயே பார்க்கலாம்!',
        'हमारी सबसे नज़दीकी बड़ी आकाशगंगा: लगभग एक खरब तारों का विशाल सर्पिल, 25 लाख प्रकाश-वर्ष दूर। अंधेरी रात में इसे बिना दूरबीन के देखा जा सकता है!',
        'Die nächste große Galaxie: eine riesige Spirale aus etwa einer Billion Sternen, 2,5 Millionen Lichtjahre entfernt. In dunklen Nächten siehst du sie ohne Teleskop!',
        '离我们最近的大星系：一个由约一万亿颗恒星组成的巨大旋涡，距离 250 万光年。在黑暗的夜晚，不用望远镜就能看到它！'],
    f: ['Andromeda and the Milky Way are moving toward each other and may merge in about 4–5 billion years.', 'ஆண்ட்ரோமீடாவும் பால்வழியும் ஒன்றையொன்று நோக்கி நகர்கின்றன; சுமார் 400–500 கோடி ஆண்டுகளில் ஒன்றிணையலாம்.', 'एंड्रोमेडा और हमारी आकाशगंगा एक-दूसरे की ओर बढ़ रही हैं और लगभग 4–5 अरब साल में मिल सकती हैं।', 'Andromeda und die Milchstraße bewegen sich aufeinander zu und könnten in etwa 4–5 Milliarden Jahren verschmelzen.', '仙女座星系和银河系正在相互靠近，大约 40—50 亿年后可能会合并。'] },
  m87: {
    n: ['Messier 87 (Virgo A)', 'மெசியே 87 (விர்கோ A)', 'मेसियर 87 (वर्गो A)', 'Messier 87 (Virgo A)', '梅西耶87（室女座A）'],
    k: ['A giant elliptical galaxy in the Virgo Cluster. At its center is a black hole 6.5 billion times heavier than the Sun.',
        'கன்னி மண்டலக் கொத்தில் உள்ள மாபெரும் நீள்வட்ட மண்டலம். அதன் மையத்தில் சூரியனை விட 650 கோடி மடங்கு கனமான கருந்துளை உள்ளது.',
        'वर्गो समूह की एक विशाल दीर्घवृत्ताकार आकाशगंगा। इसके केंद्र में सूर्य से 6.5 अरब गुना भारी ब्लैक होल है।',
        'Eine riesige elliptische Galaxie im Virgo-Haufen. In ihrem Zentrum sitzt ein Schwarzes Loch, 6,5 Milliarden Mal schwerer als die Sonne.',
        '室女座星系团中的一个巨大椭圆星系。它的中心有一个质量是太阳 65 亿倍的黑洞。'],
    f: ['In 2019 its black hole became the first one ever photographed, by the Event Horizon Telescope.', '2019ல் அதன் கருந்துளை, ஈவென்ட் ஹொரைசன் தொலைநோக்கியால் முதன்முதலில் படம் எடுக்கப்பட்ட கருந்துளையானது.', '2019 में इसका ब्लैक होल इवेंट होराइज़न टेलीस्कोप द्वारा पहली बार फ़ोटो खींचा गया ब्लैक होल बना।', '2019 wurde sein Schwarzes Loch als erstes überhaupt fotografiert – vom Event Horizon Telescope.', '2019 年，它的黑洞成为人类拍到的第一个黑洞（事件视界望远镜）。'] },
  ceres: {
    n: ['Ceres', 'செரீஸ்', 'सेरेस', 'Ceres', '谷神星'],
    k: ['The largest object in the asteroid belt and the smallest dwarf planet. It may have salty water deep under its surface.', 'சிறுகோள் பட்டையின் மிகப் பெரிய பொருள்; மிகச் சிறிய குறுங்கோள். அதன் மேற்பரப்புக்கு அடியில் உப்பு நீர் இருக்கலாம்.', 'क्षुद्रग्रह पट्टी की सबसे बड़ी चीज़ और सबसे छोटा बौना ग्रह। इसकी सतह के नीचे गहराई में खारा पानी हो सकता है।', 'Das größte Objekt im Asteroidengürtel und der kleinste Zwergplanet. Tief unter seiner Oberfläche könnte salziges Wasser sein.', '小行星带里最大的天体，也是最小的矮行星。它的地下深处可能有咸水。'],
    f: ['It was discovered on the very first night of the 1800s: 1 January 1801.', 'இது 1800களின் முதல் இரவான 1801 ஜனவரி 1 அன்று கண்டுபிடிக்கப்பட்டது.', 'इसे 1800 के दशक की पहली ही रात, 1 जनवरी 1801 को खोजा गया था।', 'Er wurde in der allerersten Nacht des 19. Jahrhunderts entdeckt: am 1. Januar 1801.', '它是在 19 世纪的第一个夜晚——1801 年 1 月 1 日被发现的。'] },
  eris: {
    n: ['Eris', 'எரிஸ்', 'एरिस', 'Eris', '阋神星'],
    k: ['A dwarf planet about as big as Pluto, but much farther away. Its long, stretched orbit takes about 560 years.', 'புளூட்டோ அளவிலான குறுங்கோள், ஆனால் மிகத் தொலைவில் உள்ளது. அதன் நீண்ட, நீட்டப்பட்ட சுற்றுப்பாதைக்கு சுமார் 560 ஆண்டுகள் ஆகும்.', 'लगभग प्लूटो जितना बड़ा बौना ग्रह, पर उससे कहीं दूर। इसकी लंबी, खिंची हुई कक्षा में लगभग 560 साल लगते हैं।', 'Ein Zwergplanet etwa so groß wie Pluto, aber viel weiter weg. Seine lange, gestreckte Umlaufbahn dauert etwa 560 Jahre.', '一颗和冥王星差不多大的矮行星，但离我们远得多。它绕太阳一圈要约 560 年。'],
    f: ['Finding Eris in 2005 is what made astronomers decide in 2006 that Pluto is a dwarf planet.', '2005ல் எரிஸ் கண்டுபிடிக்கப்பட்டதுதான், 2006ல் புளூட்டோவை குறுங்கோள் என வானியலாளர்கள் முடிவு செய்யக் காரணம்.', '2005 में एरिस की खोज के कारण ही खगोलविदों ने 2006 में तय किया कि प्लूटो एक बौना ग्रह है।', 'Die Entdeckung von Eris 2005 führte dazu, dass Pluto 2006 zum Zwergplaneten erklärt wurde.', '正是 2005 年阋神星的发现，让天文学家在 2006 年决定把冥王星归为矮行星。'] },
  makemake: {
    n: ['Makemake', 'மேக்மேக்', 'माकेमाके', 'Makemake', '鸟神星'],
    k: ['A reddish dwarf planet in the Kuiper Belt, covered in frozen methane.', 'கைப்பர் பட்டையில் உறைந்த மீத்தேனால் மூடப்பட்ட சிவப்பு நிறக் குறுங்கோள்.', 'काइपर बेल्ट में जमी मीथेन से ढका एक लाल-सा बौना ग्रह।', 'Ein rötlicher Zwergplanet im Kuipergürtel, bedeckt mit gefrorenem Methan.', '柯伊伯带里一颗微红色的矮行星，表面覆盖着冰冻的甲烷。'],
    f: ['It was found just after Easter 2005 and is named after a creator god of Easter Island (Rapa Nui).', '2005 ஈஸ்டருக்குச் சற்றுப் பின் கண்டுபிடிக்கப்பட்டது; ஈஸ்டர் தீவின் (ரபா நூயி) படைப்புக் கடவுளின் பெயர் சூட்டப்பட்டது.', 'इसे ईस्टर 2005 के ठीक बाद खोजा गया और ईस्टर द्वीप (रापा नूई) के सृष्टिकर्ता देवता के नाम पर रखा गया।', 'Er wurde kurz nach Ostern 2005 gefunden und nach einem Schöpfergott der Osterinsel (Rapa Nui) benannt.', '它在 2005 年复活节后不久被发现，以复活节岛（拉帕努伊）的创世神命名。'] },
  haumea: {
    n: ['Haumea', 'ஹவுமியா', 'हौमिया', 'Haumea', '妊神星'],
    k: ['An egg-shaped dwarf planet that spins very fast — once every 4 hours! It even has a thin ring.', 'மிக வேகமாகச் சுழலும் முட்டை வடிவக் குறுங்கோள் — 4 மணிநேரத்துக்கு ஒருமுறை! அதற்கு ஒரு மெல்லிய வளையமும் உண்டு.', 'अंडे के आकार का बौना ग्रह जो बहुत तेज़ घूमता है — हर 4 घंटे में एक बार! इसके चारों ओर एक पतला छल्ला भी है।', 'Ein eiförmiger Zwergplanet, der sich sehr schnell dreht – alle 4 Stunden einmal! Er hat sogar einen dünnen Ring.', '一颗蛋形的矮行星，转得非常快——每 4 小时一圈！它甚至还有一个细细的环。'],
    f: ['Its fast spin stretched it into the shape of a rugby ball.', 'அதன் வேகமான சுழற்சி அதை ரக்பி பந்து வடிவத்துக்கு நீட்டியுள்ளது.', 'तेज़ घूमने से यह खिंचकर रग्बी गेंद जैसा हो गया है।', 'Durch die schnelle Drehung ist er wie ein Rugbyball gestreckt.', '快速自转把它拉成了橄榄球的形状。'] },
  io: {
    n: ['Io', 'ஐயோ', 'आयो', 'Io', '木卫一（伊奥）'],
    k: ['A moon of Jupiter covered in hundreds of active volcanoes — the most volcanic place in the Solar System.', 'நூற்றுக்கணக்கான செயல்படும் எரிமலைகள் கொண்ட வியாழனின் நிலவு — சூரியக் குடும்பத்தில் எரிமலைகள் மிக அதிகமான இடம்.', 'बृहस्पति का चंद्रमा, जो सैकड़ों सक्रिय ज्वालामुखियों से ढका है — सौरमंडल की सबसे ज़्यादा ज्वालामुखी वाली जगह।', 'Ein Jupitermond mit Hunderten aktiven Vulkanen – der vulkanreichste Ort im Sonnensystem.', '木星的一颗卫星，布满了数百座活火山——太阳系中火山最多的地方。'],
    f: ['Jupiter\'s gravity squeezes Io like a stress ball, and that heat melts its rock.', 'வியாழனின் ஈர்ப்பு விசை ஐயோவை அழுத்தும் பந்து போலப் பிழிகிறது; அந்த வெப்பம் அதன் பாறைகளை உருக்குகிறது.', 'बृहस्पति का गुरुत्व आयो को दबाने वाली गेंद की तरह निचोड़ता है, और उस गर्मी से इसकी चट्टानें पिघलती हैं।', 'Jupiters Schwerkraft knetet Io wie einen Knautschball – die Wärme schmilzt sein Gestein.', '木星的引力像捏减压球一样挤压木卫一，产生的热量把岩石熔化了。'] },
  europa: {
    n: ['Europa', 'யூரோப்பா', 'यूरोपा', 'Europa', '木卫二（欧罗巴）'],
    k: ['An icy moon of Jupiter with a huge salty ocean hidden under its ice — one of the best places to look for life.', 'பனிக்கட்டிக்கு அடியில் மாபெரும் உப்புக் கடலை மறைத்து வைத்துள்ள வியாழனின் பனி நிலவு — உயிர் தேட மிகச் சிறந்த இடங்களில் ஒன்று.', 'बृहस्पति का बर्फ़ीला चंद्रमा जिसकी बर्फ़ के नीचे एक विशाल खारा महासागर छिपा है — जीवन खोजने की सबसे अच्छी जगहों में से एक।', 'Ein eisiger Jupitermond mit einem riesigen Salzwasserozean unter dem Eis – einer der besten Orte für die Suche nach Leben.', '木星的一颗冰卫星，冰层下藏着巨大的咸水海洋——是寻找生命的最佳地点之一。'],
    f: ['Its hidden ocean may hold twice as much water as all of Earth\'s oceans.', 'அதன் மறைந்த கடலில் பூமியின் எல்லாக் கடல்களையும் விட இருமடங்கு நீர் இருக்கலாம்.', 'इसके छिपे महासागर में पृथ्वी के सभी महासागरों से दोगुना पानी हो सकता है।', 'Sein verborgener Ozean könnte doppelt so viel Wasser enthalten wie alle Ozeane der Erde.', '它隐藏的海洋里的水，可能是地球所有海洋的两倍。'] },
  ganymede: {
    n: ['Ganymede', 'கனிமீடு', 'गैनिमीड', 'Ganymed', '木卫三（盖尼米德）'],
    k: ['The biggest moon in the Solar System — even bigger than the planet Mercury.', 'சூரியக் குடும்பத்தின் மிகப் பெரிய நிலவு — புதன் கோளை விடவும் பெரியது.', 'सौरमंडल का सबसे बड़ा चंद्रमा — बुध ग्रह से भी बड़ा।', 'Der größte Mond im Sonnensystem – sogar größer als der Planet Merkur.', '太阳系最大的卫星——甚至比水星还大。'],
    f: ['It is the only moon known to have its own magnetic field.', 'தனக்கென காந்தப்புலம் கொண்ட ஒரே அறியப்பட்ட நிலவு இதுவே.', 'यह अकेला ज्ञात चंद्रमा है जिसका अपना चुंबकीय क्षेत्र है।', 'Er ist der einzige bekannte Mond mit eigenem Magnetfeld.', '它是唯一已知拥有自己磁场的卫星。'] },
  callisto: {
    n: ['Callisto', 'காலிஸ்டோ', 'कैलिस्टो', 'Kallisto', '木卫四（卡利斯托）'],
    k: ['A dark, icy moon of Jupiter covered in more craters than almost anywhere else.', 'மற்ற எந்த இடத்தையும் விட அதிகப் பள்ளங்கள் கொண்ட, வியாழனின் இருண்ட பனி நிலவு.', 'बृहस्पति का एक अँधेरा, बर्फ़ीला चंद्रमा, जिस पर लगभग किसी भी जगह से ज़्यादा गड्ढे हैं।', 'Ein dunkler, eisiger Jupitermond mit mehr Kratern als fast irgendwo sonst.', '木星的一颗暗色冰卫星，陨石坑几乎比其他任何地方都多。'],
    f: ['Galileo discovered it, with Io, Europa and Ganymede, in January 1610.', 'ஐயோ, யூரோப்பா, கனிமீடு ஆகியவற்றுடன் இதை 1610 ஜனவரியில் கலிலியோ கண்டுபிடித்தார்.', 'गैलीलियो ने इसे आयो, यूरोपा और गैनिमीड के साथ जनवरी 1610 में खोजा।', 'Galilei entdeckte ihn im Januar 1610, zusammen mit Io, Europa und Ganymed.', '伽利略在 1610 年 1 月发现了它，同时还发现了木卫一、木卫二和木卫三。'] },
  titan: {
    n: ['Titan', 'டைட்டன்', 'टाइटन', 'Titan', '土卫六（泰坦）'],
    k: ['Saturn\'s biggest moon, with a thick orange sky and lakes of liquid methane.', 'அடர்த்தியான ஆரஞ்சு வானமும் திரவ மீத்தேன் ஏரிகளும் கொண்ட சனியின் மிகப் பெரிய நிலவு.', 'शनि का सबसे बड़ा चंद्रमा, जिसका आसमान घना नारंगी है और जिस पर तरल मीथेन की झीलें हैं।', 'Saturns größter Mond, mit dichtem orangefarbenem Himmel und Seen aus flüssigem Methan.', '土星最大的卫星，有浓厚的橙色天空和液态甲烷湖。'],
    f: ['In 2005 the Huygens probe landed there — the farthest landing ever made.', '2005ல் ஹியூஜென்ஸ் ஆய்வுக்கலம் அங்கு தரையிறங்கியது — இதுவரை செய்யப்பட்ட மிகத் தொலைவான தரையிறக்கம்.', '2005 में हाइगेन्स यान वहाँ उतरा — अब तक की सबसे दूर की लैंडिंग।', '2005 landete dort die Sonde Huygens – die weiteste Landung aller Zeiten.', '2005 年惠更斯号探测器在那里着陆——这是人类最远的一次着陆。'] },
  enceladus: {
    n: ['Enceladus', 'என்செலடஸ்', 'एन्सेलेडस', 'Enceladus', '土卫二（恩克拉多斯）'],
    k: ['A small, bright white moon of Saturn that shoots fountains of water into space from an ocean under its ice.', 'பனிக்கட்டிக்கு அடியிலுள்ள கடலிலிருந்து விண்வெளிக்கு நீர் ஊற்றுகளைப் பீய்ச்சும், சனியின் சிறிய வெண்மையான நிலவு.', 'शनि का एक छोटा, चमकीला सफ़ेद चंद्रमा, जो अपनी बर्फ़ के नीचे के महासागर से अंतरिक्ष में पानी के फव्वारे छोड़ता है।', 'Ein kleiner, strahlend weißer Saturnmond, der aus einem Ozean unter seinem Eis Wasserfontänen ins All schießt.', '土星的一颗明亮的白色小卫星，会从冰下海洋向太空喷出水柱。'] ,
    f: ['Its water fountains help form one of Saturn\'s rings (the E ring).', 'அதன் நீர் ஊற்றுகள் சனியின் வளையங்களில் ஒன்றை (E வளையம்) உருவாக்க உதவுகின்றன.', 'इसके पानी के फव्वारे शनि के एक छल्ले (E छल्ला) को बनाने में मदद करते हैं।', 'Seine Fontänen speisen einen von Saturns Ringen (den E-Ring).', '它喷出的水帮助形成了土星的一个环（E 环）。'] },
  triton: {
    n: ['Triton', 'ட்ரைட்டன்', 'ट्राइटन', 'Triton', '海卫一（特里同）'],
    k: ['Neptune\'s biggest moon. It goes around Neptune backwards, so it was probably captured from the Kuiper Belt.', 'நெப்டியூனின் மிகப் பெரிய நிலவு. இது நெப்டியூனை எதிர்த்திசையில் சுற்றுவதால், கைப்பர் பட்டையிலிருந்து பிடிக்கப்பட்டிருக்கலாம்.', 'नेपच्यून का सबसे बड़ा चंद्रमा। यह नेपच्यून का उल्टी दिशा में चक्कर लगाता है, इसलिए शायद इसे काइपर बेल्ट से पकड़ा गया था।', 'Neptuns größter Mond. Er umkreist Neptun rückwärts – vermutlich wurde er aus dem Kuipergürtel eingefangen.', '海王星最大的卫星。它逆向绕海王星运行，所以很可能是从柯伊伯带被俘获的。'],
    f: ['It is one of the coldest places ever measured: about −235 °C.', 'இதுவரை அளக்கப்பட்ட மிகக் குளிரான இடங்களில் இதுவும் ஒன்று: சுமார் −235 °C.', 'यह अब तक मापी गई सबसे ठंडी जगहों में से एक है: लगभग −235 °C।', 'Er gehört zu den kältesten je gemessenen Orten: etwa −235 °C.', '它是测量到的最冷的地方之一：约零下 235 摄氏度。'] },
  charon: {
    n: ['Charon', 'சாரன்', 'शैरन', 'Charon', '冥卫一（卡戎）'],
    k: ['Pluto\'s biggest moon — half as wide as Pluto, so the two spin around each other like a pair of dancers.', 'புளூட்டோவின் மிகப் பெரிய நிலவு — புளூட்டோவின் பாதி அகலம்; அதனால் இரண்டும் நடனமாடும் இணை போல ஒன்றையொன்று சுற்றுகின்றன.', 'प्लूटो का सबसे बड़ा चंद्रमा — प्लूटो से आधा चौड़ा, इसलिए दोनों नाचते जोड़े की तरह एक-दूसरे के चारों ओर घूमते हैं।', 'Plutos größter Mond – halb so breit wie Pluto, deshalb drehen sich beide umeinander wie ein Tanzpaar.', '冥王星最大的卫星——宽度是冥王星的一半，所以它们像一对舞伴一样互相绕转。'],
    f: ['Pluto and Charon always show each other the same face.', 'புளூட்டோவும் சாரனும் எப்போதும் ஒன்றுக்கொன்று ஒரே முகத்தைக் காட்டுகின்றன.', 'प्लूटो और शैरन हमेशा एक-दूसरे को एक ही चेहरा दिखाते हैं।', 'Pluto und Charon zeigen einander immer dieselbe Seite.', '冥王星和冥卫一总是用同一面对着对方。'] },
  phobos: {
    n: ['Phobos', 'ஃபோபோஸ்', 'फ़ोबोस', 'Phobos', '火卫一'],
    k: ['A small, potato-shaped moon of Mars that zooms around the planet three times a day.', 'ஒரு நாளில் மூன்று முறை செவ்வாயைச் சுற்றிவரும் உருளைக்கிழங்கு வடிவச் சிறிய நிலவு.', 'मंगल का एक छोटा, आलू के आकार का चंद्रमा जो दिन में तीन बार ग्रह का चक्कर लगाता है।', 'Ein kleiner, kartoffelförmiger Marsmond, der dreimal am Tag um den Planeten saust.', '火星的一颗土豆形小卫星，一天绕火星转三圈。'],
    f: ['It is slowly spiralling inward and will break apart in about 50 million years.', 'இது மெதுவாக உள்நோக்கிச் சுழன்று வருகிறது; சுமார் 5 கோடி ஆண்டுகளில் உடைந்துவிடும்.', 'यह धीरे-धीरे अंदर की ओर घूमता आ रहा है और लगभग 5 करोड़ साल में टूट जाएगा।', 'Er nähert sich langsam spiralförmig dem Mars und wird in etwa 50 Millionen Jahren zerbrechen.', '它正在慢慢螺旋式靠近火星，大约 5000 万年后会碎裂。'] },
});

extend({
  tpl_moon: ['{name} is one of the moons of {planet}.', '{name} என்பது {planet}இன் நிலவுகளில் ஒன்று.', '{name}, {planet} के चंद्रमाओं में से एक है।', '{name} ist einer der Monde von {planet}.', '{name}是{planet}的卫星之一。'],
  tpl_moon2: ['It goes once around {planet} every {x} days.', 'இது ஒவ்வொரு {x} நாட்களுக்கும் ஒருமுறை {planet}ஐச் சுற்றுகிறது.', 'यह हर {x} दिन में {planet} का एक चक्कर लगाता है।', 'Es umrundet {planet} alle {x} Tage einmal.', '它每 {x} 天绕{planet}一圈。'],
});
