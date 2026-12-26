export type LanguageRegion =
  | 'European'
  | 'Asian'
  | 'African'
  | 'Middle Eastern'
  | 'Americas'
  | 'Oceanic';

export type WritingDirection = 'ltr' | 'rtl';

export interface LoveLanguage {
  id: string;
  name: string;
  nativeName: string;
  iso: string;
  phrase: string;
  pronunciation: string;
  region: LanguageRegion;
  script: string;
  dir: WritingDirection;
  note?: string;
}

/**
 * Scalable database of "I Love You" translations across writing systems and regions.
 * Where a language uses gender-dependent or formality-dependent forms, the most
 * widely recognized common form is recorded and noted.
 */
export const LOVE_LANGUAGES: LoveLanguage[] = [
  // Global & European Languages
  { id: 'en', name: 'English', nativeName: 'English', iso: 'en', phrase: 'I Love You', pronunciation: 'I love you', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'es', name: 'Spanish', nativeName: 'Español', iso: 'es', phrase: 'Te amo', pronunciation: 'Teh ah-moh', region: 'European', script: 'Latin', dir: 'ltr', note: 'Deep romantic form; "te quiero" is common for affection.' },
  { id: 'fr', name: 'French', nativeName: 'Français', iso: 'fr', phrase: "Je t'aime", pronunciation: 'Zhuh tem', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'de', name: 'German', nativeName: 'Deutsch', iso: 'de', phrase: 'Ich liebe dich', pronunciation: 'Ikh lee-beh dikh', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'it', name: 'Italian', nativeName: 'Italiano', iso: 'it', phrase: 'Ti amo', pronunciation: 'Tee ah-moh', region: 'European', script: 'Latin', dir: 'ltr', note: 'Romantic form; "ti voglio bene" is used for family and friends.' },
  { id: 'pt', name: 'Portuguese', nativeName: 'Português', iso: 'pt', phrase: 'Eu te amo', pronunciation: 'Eh-oo chee ah-moh', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'ru', name: 'Russian', nativeName: 'Русский', iso: 'ru', phrase: 'Я тебя люблю', pronunciation: 'Ya te-bya lyub-lyu', region: 'European', script: 'Cyrillic', dir: 'ltr' },
  { id: 'nl', name: 'Dutch', nativeName: 'Nederlands', iso: 'nl', phrase: 'Ik hou van jou', pronunciation: 'Ik how vahn yow', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'pl', name: 'Polish', nativeName: 'Polski', iso: 'pl', phrase: 'Kocham cię', pronunciation: 'Koh-hahm cheh', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'uk', name: 'Ukrainian', nativeName: 'Українська', iso: 'uk', phrase: 'Я тебе кохаю', pronunciation: 'Ya te-be ko-kha-yu', region: 'European', script: 'Cyrillic', dir: 'ltr' },
  { id: 'el', name: 'Greek', nativeName: 'Ελληνικά', iso: 'el', phrase: "Σ' αγαπώ", pronunciation: 'Sah-gah-poh', region: 'European', script: 'Greek', dir: 'ltr' },
  { id: 'sv', name: 'Swedish', nativeName: 'Svenska', iso: 'sv', phrase: 'Jag älskar dig', pronunciation: 'Yahg el-skar day', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'no', name: 'Norwegian', nativeName: 'Norsk', iso: 'no', phrase: 'Jeg elsker deg', pronunciation: 'Yay el-sker day', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'da', name: 'Danish', nativeName: 'Dansk', iso: 'da', phrase: 'Jeg elsker dig', pronunciation: 'Yai el-sker dai', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'fi', name: 'Finnish', nativeName: 'Suomi', iso: 'fi', phrase: 'Minä rakastan sinua', pronunciation: 'Mee-nah rah-kahs-tahn see-noo-ah', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'is', name: 'Icelandic', nativeName: 'Íslenska', iso: 'is', phrase: 'Ég elska þig', pronunciation: 'Yehg el-ska thig', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'cs', name: 'Czech', nativeName: 'Čeština', iso: 'cs', phrase: 'Miluji tě', pronunciation: 'Mee-loo-yee tyeh', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'sk', name: 'Slovak', nativeName: 'Slovenčina', iso: 'sk', phrase: 'Ľúbim ťa', pronunciation: 'Lyoo-bim tya', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'hu', name: 'Hungarian', nativeName: 'Magyar', iso: 'hu', phrase: 'Szeretlek', pronunciation: 'Seh-ret-lek', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'ro', name: 'Romanian', nativeName: 'Română', iso: 'ro', phrase: 'Te iubesc', pronunciation: 'Teh yoo-besk', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'bg', name: 'Bulgarian', nativeName: 'Български', iso: 'bg', phrase: 'Обичам те', pronunciation: 'Oh-bee-chahm teh', region: 'European', script: 'Cyrillic', dir: 'ltr' },
  { id: 'sr', name: 'Serbian', nativeName: 'Српски', iso: 'sr', phrase: 'Волим те', pronunciation: 'Voh-leem teh', region: 'European', script: 'Cyrillic', dir: 'ltr' },
  { id: 'hr', name: 'Croatian', nativeName: 'Hrvatski', iso: 'hr', phrase: 'Volim te', pronunciation: 'Voh-leem teh', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'sl', name: 'Slovenian', nativeName: 'Slovenščina', iso: 'sl', phrase: 'Ljubim te', pronunciation: 'Lyoo-beem teh', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'bs', name: 'Bosnian', nativeName: 'Bosanski', iso: 'bs', phrase: 'Volim te', pronunciation: 'Voh-leem teh', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'mk', name: 'Macedonian', nativeName: 'Македонски', iso: 'mk', phrase: 'Те сакам', pronunciation: 'Teh sah-kahm', region: 'European', script: 'Cyrillic', dir: 'ltr' },
  { id: 'sq', name: 'Albanian', nativeName: 'Shqip', iso: 'sq', phrase: 'Të dua', pronunciation: 'Tuh doo-ah', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'lt', name: 'Lithuanian', nativeName: 'Lietuvių', iso: 'lt', phrase: 'Aš tave myliu', pronunciation: 'Ahsh tah-veh mee-lyoo', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'lv', name: 'Latvian', nativeName: 'Latviešu', iso: 'lv', phrase: 'Es tevi mīlu', pronunciation: 'Es teh-vee mee-loo', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'et', name: 'Estonian', nativeName: 'Eesti', iso: 'et', phrase: 'Ma armastan sind', pronunciation: 'Mah ahr-mahs-tahn sind', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'ga', name: 'Irish', nativeName: 'Gaeilge', iso: 'ga', phrase: 'Tá grá agam duit', pronunciation: 'Taw graw ah-gum ditch', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'cy', name: 'Welsh', nativeName: 'Cymraeg', iso: 'cy', phrase: "Rwy'n dy garu di", pronunciation: 'Rooin duh gah-ree dee', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'gd', name: 'Scottish Gaelic', nativeName: 'Gàidhlig', iso: 'gd', phrase: 'Tha gaol agam ort', pronunciation: 'Ha gool ah-gum orst', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'ca', name: 'Catalan', nativeName: 'Català', iso: 'ca', phrase: "T'estimo", pronunciation: 'Tehs-tee-moo', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'gl', name: 'Galician', nativeName: 'Galego', iso: 'gl', phrase: 'Quérote', pronunciation: 'Keh-roh-teh', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'eu', name: 'Basque', nativeName: 'Euskara', iso: 'eu', phrase: 'Maite zaitut', pronunciation: 'My-teh zye-toot', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'mt', name: 'Maltese', nativeName: 'Malti', iso: 'mt', phrase: 'Inħobbok', pronunciation: 'In-hob-bok', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'be', name: 'Belarusian', nativeName: 'Беларуская', iso: 'be', phrase: 'Я цябе кахаю', pronunciation: 'Ya tsya-bye ka-kha-yu', region: 'European', script: 'Cyrillic', dir: 'ltr' },
  { id: 'lb', name: 'Luxembourgish', nativeName: 'Lëtzebuergesch', iso: 'lb', phrase: 'Ech hunn dech gär', pronunciation: 'Ekh hun dekh gair', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'la', name: 'Latin', nativeName: 'Latina', iso: 'la', phrase: 'Te amo', pronunciation: 'Teh ah-moh', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'eo', name: 'Esperanto', nativeName: 'Esperanto', iso: 'eo', phrase: 'Mi amas vin', pronunciation: 'Mee ah-mahs veen', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'br', name: 'Breton', nativeName: 'Brezhoneg', iso: 'br', phrase: 'Da garout a ran', pronunciation: 'Dah gah-root ah rahn', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'co', name: 'Corsican', nativeName: 'Corsu', iso: 'co', phrase: 'Ti tengu caru', pronunciation: 'Tee ten-goo kah-roo', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'fy', name: 'Frisian', nativeName: 'Frysk', iso: 'fy', phrase: 'Ik hâld fan dy', pronunciation: 'Ik hohld fahn dee', region: 'European', script: 'Latin', dir: 'ltr' },

  // Asian Languages
  { id: 'hi', name: 'Hindi', nativeName: 'हिन्दी', iso: 'hi', phrase: 'मैं तुमसे प्यार करता हूँ', pronunciation: 'Main tumse pyaar karta hoon', region: 'Asian', script: 'Devanagari', dir: 'ltr', note: 'Common masculine speaker form; feminine uses "करती हूँ" (karti hoon).' },
  { id: 'ja', name: 'Japanese', nativeName: '日本語', iso: 'ja', phrase: '愛してる', pronunciation: 'Aishiteru', region: 'Asian', script: 'Japanese (Kanji/Kana)', dir: 'ltr', note: 'Direct poetic declaration; "suki desu" is used more casually.' },
  { id: 'ko', name: 'Korean', nativeName: '한국어', iso: 'ko', phrase: '사랑해', pronunciation: 'Saranghae', region: 'Asian', script: 'Hangul', dir: 'ltr', note: 'Informal affectionate form; polite form is "사랑해요" (saranghaeyo).' },
  { id: 'zh-cn', name: 'Mandarin Chinese', nativeName: '简体中文', iso: 'zh', phrase: '我爱你', pronunciation: 'Wǒ ài nǐ', region: 'Asian', script: 'Simplified Han', dir: 'ltr' },
  { id: 'zh-tw', name: 'Traditional Chinese', nativeName: '繁體中文', iso: 'zh-Hant', phrase: '我愛你', pronunciation: 'Wǒ ài nǐ', region: 'Asian', script: 'Traditional Han', dir: 'ltr' },
  { id: 'yue', name: 'Cantonese', nativeName: '廣東話', iso: 'yue', phrase: '我愛你', pronunciation: 'Ngoh oi nei', region: 'Asian', script: 'Traditional Han', dir: 'ltr' },
  { id: 'bn', name: 'Bengali', nativeName: 'বাংলা', iso: 'bn', phrase: 'আমি তোমাকে ভালোবাসি', pronunciation: 'Ami tomake bhalobashi', region: 'Asian', script: 'Bengali', dir: 'ltr' },
  { id: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', iso: 'pa', phrase: 'ਮੈਂ ਤੁਹਾਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ', pronunciation: 'Main tuhanu pyaar karda haan', region: 'Asian', script: 'Gurmukhi', dir: 'ltr', note: 'Common masculine speaker form; feminine uses "ਕਰਦੀ ਹਾਂ" (kardi haan).' },
  { id: 'ur', name: 'Urdu', nativeName: 'اردو', iso: 'ur', phrase: 'میں تم سے محبت کرتا ہوں', pronunciation: 'Main tum se mohabbat karta hoon', region: 'Asian', script: 'Arabic (Nastaliq)', dir: 'rtl', note: 'Common masculine speaker form; feminine uses "کرتی ہوں" (karti hoon).' },
  { id: 'ta', name: 'Tamil', nativeName: 'தமிழ்', iso: 'ta', phrase: 'நான் உன்னை காதலிக்கிறேன்', pronunciation: 'Naan unnai kaadhalikkiren', region: 'Asian', script: 'Tamil', dir: 'ltr' },
  { id: 'te', name: 'Telugu', nativeName: 'తెలుగు', iso: 'te', phrase: 'నేను నిన్ను ప్రేమిస్తున్నాను', pronunciation: 'Nenu ninnu premistunnanu', region: 'Asian', script: 'Telugu', dir: 'ltr' },
  { id: 'mr', name: 'Marathi', nativeName: 'मराठी', iso: 'mr', phrase: 'मी तुझ्यावर प्रेम करतो', pronunciation: 'Mi tujhyavar prem karto', region: 'Asian', script: 'Devanagari', dir: 'ltr', note: 'Common masculine speaker form; feminine uses "करते" (karte).' },
  { id: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', iso: 'gu', phrase: 'હું તને પ્રેમ કરું છું', pronunciation: 'Hun tane prem karun chhun', region: 'Asian', script: 'Gujarati', dir: 'ltr' },
  { id: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', iso: 'kn', phrase: 'ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ', pronunciation: 'Naanu ninnannu preetisuttene', region: 'Asian', script: 'Kannada', dir: 'ltr' },
  { id: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', iso: 'ml', phrase: 'ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു', pronunciation: 'Njan ninne snehikkunnu', region: 'Asian', script: 'Malayalam', dir: 'ltr' },
  { id: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', iso: 'or', phrase: 'ମୁଁ ତୁମକୁ ଭଲପାଏ', pronunciation: 'Mu tumaku bhalapae', region: 'Asian', script: 'Odia', dir: 'ltr' },
  { id: 'as', name: 'Assamese', nativeName: 'অসমীয়া', iso: 'as', phrase: 'মই তোমাক ভাল পাওঁ', pronunciation: 'Moi tomak bhal paon', region: 'Asian', script: 'Bengali-Assamese', dir: 'ltr' },
  { id: 'ne', name: 'Nepali', nativeName: 'नेपाली', iso: 'ne', phrase: 'म तिमीलाई माया गर्छु', pronunciation: 'Ma timilai maya garchhu', region: 'Asian', script: 'Devanagari', dir: 'ltr' },
  { id: 'si', name: 'Sinhala', nativeName: 'සිංහල', iso: 'si', phrase: 'මම ඔයාට ආදරෙයි', pronunciation: 'Mama oyaata aadarei', region: 'Asian', script: 'Sinhala', dir: 'ltr' },
  { id: 'th', name: 'Thai', nativeName: 'ไทย', iso: 'th', phrase: 'ฉันรักคุณ', pronunciation: 'Chan rak khun', region: 'Asian', script: 'Thai', dir: 'ltr', note: 'Common polite form; "pom" is often used by male speakers.' },
  { id: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', iso: 'vi', phrase: 'Anh yêu em', pronunciation: 'Ahn yew em', region: 'Asian', script: 'Latin', dir: 'ltr', note: 'Common form from man to woman; reversed as "Em yêu anh".' },
  { id: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', iso: 'id', phrase: 'Aku cinta kamu', pronunciation: 'Ah-koo chin-tah kah-moo', region: 'Asian', script: 'Latin', dir: 'ltr' },
  { id: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu', iso: 'ms', phrase: 'Saya cintakan awak', pronunciation: 'Sah-yah chin-tah-kahn ah-wahk', region: 'Asian', script: 'Latin', dir: 'ltr' },
  { id: 'tl', name: 'Filipino / Tagalog', nativeName: 'Tagalog', iso: 'tl', phrase: 'Mahal kita', pronunciation: 'Mah-hahl kee-tah', region: 'Asian', script: 'Latin', dir: 'ltr' },
  { id: 'ceb', name: 'Cebuano', nativeName: 'Binisaya', iso: 'ceb', phrase: 'Gihigugma tika', pronunciation: 'Gee-hee-goog-mah tee-kah', region: 'Asian', script: 'Latin', dir: 'ltr' },
  { id: 'ilo', name: 'Ilocano', nativeName: 'Ilokano', iso: 'ilo', phrase: 'Ay-ayaten ka', pronunciation: 'Eye-eye-ah-ten kah', region: 'Asian', script: 'Latin', dir: 'ltr' },
  { id: 'jv', name: 'Javanese', nativeName: 'Basa Jawa', iso: 'jv', phrase: 'Aku tresna kowe', pronunciation: 'Ah-koo tres-nah koh-weh', region: 'Asian', script: 'Latin', dir: 'ltr' },
  { id: 'su', name: 'Sundanese', nativeName: 'Basa Sunda', iso: 'su', phrase: 'Abdi bogoh ka anjeun', pronunciation: 'Ahb-dee boh-goh kah ahn-juhn', region: 'Asian', script: 'Latin', dir: 'ltr' },
  { id: 'km', name: 'Khmer', nativeName: 'ខ្មែរ', iso: 'km', phrase: 'ខ្ញុំស្រឡាញ់អ្នក', pronunciation: 'Khnhom srolanh neak', region: 'Asian', script: 'Khmer', dir: 'ltr' },
  { id: 'lo', name: 'Lao', nativeName: 'ລາວ', iso: 'lo', phrase: 'ຂ້ອຍຮັກເຈົ້າ', pronunciation: 'Koi hak jao', region: 'Asian', script: 'Lao', dir: 'ltr' },
  { id: 'my', name: 'Burmese', nativeName: 'မြန်မာဘာသာ', iso: 'my', phrase: 'ချစ်တယ်', pronunciation: 'Chit te', region: 'Asian', script: 'Myanmar', dir: 'ltr' },
  { id: 'mn', name: 'Mongolian', nativeName: 'Монгол', iso: 'mn', phrase: 'Би чамд хайртай', pronunciation: 'Bee chamd hairtai', region: 'Asian', script: 'Cyrillic', dir: 'ltr' },
  { id: 'kk', name: 'Kazakh', nativeName: 'Қазақша', iso: 'kk', phrase: 'Мен сені сүйемін', pronunciation: 'Men seni suyemin', region: 'Asian', script: 'Cyrillic', dir: 'ltr' },
  { id: 'uz', name: 'Uzbek', nativeName: "O'zbekcha", iso: 'uz', phrase: 'Men seni sevaman', pronunciation: 'Men seh-nee seh-vah-mahn', region: 'Asian', script: 'Latin', dir: 'ltr' },
  { id: 'ky', name: 'Kyrgyz', nativeName: 'Кыргызча', iso: 'ky', phrase: 'Мен сени сүйөм', pronunciation: 'Men seni suyyom', region: 'Asian', script: 'Cyrillic', dir: 'ltr' },
  { id: 'tg', name: 'Tajik', nativeName: 'Тоҷикӣ', iso: 'tg', phrase: 'Ман туро дӯст медорам', pronunciation: 'Man turo dust medoram', region: 'Asian', script: 'Cyrillic', dir: 'ltr' },
  { id: 'ps', name: 'Pashto', nativeName: 'پښتو', iso: 'ps', phrase: 'زه تا سره مینه لرم', pronunciation: 'Za ta sara meena laram', region: 'Asian', script: 'Arabic', dir: 'rtl' },
  { id: 'sd', name: 'Sindhi', nativeName: 'سنڌي', iso: 'sd', phrase: 'مان توکي پيار ڪيان ٿو', pronunciation: 'Maan tokhe pyaar kayan tho', region: 'Asian', script: 'Arabic', dir: 'rtl' },
  { id: 'ks', name: 'Kashmiri', nativeName: 'कॉशुर', iso: 'ks', phrase: 'मे छु च्य सीत प्यार', pronunciation: 'Me chu tse seet pyaar', region: 'Asian', script: 'Devanagari', dir: 'ltr' },
  { id: 'sa', name: 'Sanskrit', nativeName: 'संस्कृतम्', iso: 'sa', phrase: 'त्वयि स्निह्यामि', pronunciation: 'Tvayi snihyami', region: 'Asian', script: 'Devanagari', dir: 'ltr' },
  { id: 'bo', name: 'Tibetan', nativeName: 'བོད་སྐད་', iso: 'bo', phrase: 'ང་ཁྱེད་རང་ལ་དགའ་པོ་ཡོད', pronunciation: 'Nga khyed-rang la ga-po yod', region: 'Asian', script: 'Tibetan', dir: 'ltr' },
  { id: 'hy', name: 'Armenian', nativeName: 'Հայերեն', iso: 'hy', phrase: 'Ես քեզ սիրում եմ', pronunciation: 'Yes kez sirum em', region: 'Asian', script: 'Armenian', dir: 'ltr' },
  { id: 'ka', name: 'Georgian', nativeName: 'ქართული', iso: 'ka', phrase: 'მე შენ მიყვარხარ', pronunciation: 'Me shen miqvarkhar', region: 'Asian', script: 'Georgian', dir: 'ltr' },
  { id: 'az', name: 'Azerbaijani', nativeName: 'Azərbaycan', iso: 'az', phrase: 'Mən səni sevirəm', pronunciation: 'Men seni sevirem', region: 'Asian', script: 'Latin', dir: 'ltr' },

  // Middle Eastern Languages
  { id: 'ar', name: 'Arabic', nativeName: 'العربية', iso: 'ar', phrase: 'أحبك', pronunciation: 'Uhibbuka / Uhibbuki', region: 'Middle Eastern', script: 'Arabic', dir: 'rtl', note: 'Pronounced "Uhibbuka" to a man, "Uhibbuki" to a woman.' },
  { id: 'fa', name: 'Persian (Farsi)', nativeName: 'فارسی', iso: 'fa', phrase: 'دوستت دارم', pronunciation: 'Doostet daram', region: 'Middle Eastern', script: 'Arabic (Persian)', dir: 'rtl' },
  { id: 'tr', name: 'Turkish', nativeName: 'Türkçe', iso: 'tr', phrase: 'Seni seviyorum', pronunciation: 'Seh-nee seh-vee-yoh-room', region: 'Middle Eastern', script: 'Latin', dir: 'ltr' },
  { id: 'he', name: 'Hebrew', nativeName: 'עברית', iso: 'he', phrase: 'אני אוהב אותך', pronunciation: 'Ani ohev otakh', region: 'Middle Eastern', script: 'Hebrew', dir: 'rtl', note: 'Common masculine-to-feminine form; feminine speaker uses "אוהבת" (ohevet).' },
  { id: 'ku', name: 'Kurdish (Kurmanji)', nativeName: 'Kurmancî', iso: 'ku', phrase: 'Ez ji te hez dikim', pronunciation: 'Ez zhee teh hez dee-kim', region: 'Middle Eastern', script: 'Latin', dir: 'ltr' },
  { id: 'ckb', name: 'Kurdish (Sorani)', nativeName: 'کوردی', iso: 'ckb', phrase: 'خۆشم دەوێیت', pronunciation: 'Khoshm dawet', region: 'Middle Eastern', script: 'Arabic', dir: 'rtl' },
  { id: 'arz', name: 'Egyptian Arabic', nativeName: 'مصري', iso: 'arz', phrase: 'بحبك', pronunciation: 'Bahebbak / Bahebbik', region: 'Middle Eastern', script: 'Arabic', dir: 'rtl' },
  { id: 'apc', name: 'Levantine Arabic', nativeName: 'شامي', iso: 'apc', phrase: 'بحبك كتير', pronunciation: 'Bhebbak kteer', region: 'Middle Eastern', script: 'Arabic', dir: 'rtl' },
  { id: 'syr', name: 'Syriac', nativeName: 'ܣܘܪܝܝܐ', iso: 'syr', phrase: 'ܪܚܡܢܐ ܠܟ', pronunciation: 'Rakhimna lakh', region: 'Middle Eastern', script: 'Syriac', dir: 'rtl' },

  // African Languages
  { id: 'sw', name: 'Swahili', nativeName: 'Kiswahili', iso: 'sw', phrase: 'Nakupenda', pronunciation: 'Nah-koo-pen-dah', region: 'African', script: 'Latin', dir: 'ltr' },
  { id: 'am', name: 'Amharic', nativeName: 'አማርኛ', iso: 'am', phrase: 'አፈቅርሃለሁ', pronunciation: 'Afekirhalehu', region: 'African', script: 'Ethiopic (Ge‘ez)', dir: 'ltr', note: 'To a man; to a woman is "አፈቅርሻለሁ" (afekirishalehu).' },
  { id: 'yo', name: 'Yoruba', nativeName: 'Yorùbá', iso: 'yo', phrase: 'Mo nifẹ rẹ', pronunciation: 'Moh nee-feh reh', region: 'African', script: 'Latin', dir: 'ltr' },
  { id: 'ig', name: 'Igbo', nativeName: 'Asụsụ Igbo', iso: 'ig', phrase: 'A hụrụ m gị n’anya', pronunciation: 'Ah hoo-roo m gee nahn-yah', region: 'African', script: 'Latin', dir: 'ltr' },
  { id: 'ha', name: 'Hausa', nativeName: 'Hausa', iso: 'ha', phrase: 'Ina son ki', pronunciation: 'Ee-nah sohn kee', region: 'African', script: 'Latin', dir: 'ltr', note: 'To a woman; to a man is "Ina son ka".' },
  { id: 'zu', name: 'Zulu', nativeName: 'isiZulu', iso: 'zu', phrase: 'Ngiyakuthanda', pronunciation: 'Ngee-yah-koo-tahn-dah', region: 'African', script: 'Latin', dir: 'ltr' },
  { id: 'xh', name: 'Xhosa', nativeName: 'isiXhosa', iso: 'xh', phrase: 'Ndiyakuthanda', pronunciation: 'Ndee-yah-koo-tahn-dah', region: 'African', script: 'Latin', dir: 'ltr' },
  { id: 'af', name: 'Afrikaans', nativeName: 'Afrikaans', iso: 'af', phrase: 'Ek het jou lief', pronunciation: 'Ek het yow leef', region: 'African', script: 'Latin', dir: 'ltr' },
  { id: 'so', name: 'Somali', nativeName: 'Soomaali', iso: 'so', phrase: 'Waan ku jeclahay', pronunciation: 'Wahn koo jeh-lah-hai', region: 'African', script: 'Latin', dir: 'ltr' },
  { id: 'rw', name: 'Kinyarwanda', nativeName: 'Ikinyarwanda', iso: 'rw', phrase: 'Ndagukunda', pronunciation: 'Ndah-goo-koon-dah', region: 'African', script: 'Latin', dir: 'ltr' },
  { id: 'sn', name: 'Shona', nativeName: 'chiShona', iso: 'sn', phrase: 'Ndinokuda', pronunciation: 'Ndee-noh-koo-dah', region: 'African', script: 'Latin', dir: 'ltr' },
  { id: 'st', name: 'Sesotho', nativeName: 'Sesotho', iso: 'st', phrase: 'Ke a u rata', pronunciation: 'Keh ah oo rah-tah', region: 'African', script: 'Latin', dir: 'ltr' },
  { id: 'tn', name: 'Setswana', nativeName: 'Setswana', iso: 'tn', phrase: 'Ke a go rata', pronunciation: 'Keh ah goh rah-tah', region: 'African', script: 'Latin', dir: 'ltr' },
  { id: 'ny', name: 'Chichewa', nativeName: 'Chichewa', iso: 'ny', phrase: 'Ndimakukonda', pronunciation: 'Ndee-mah-koo-kohn-dah', region: 'African', script: 'Latin', dir: 'ltr' },
  { id: 'lg', name: 'Luganda', nativeName: 'Luganda', iso: 'lg', phrase: 'Nkwagala', pronunciation: 'Nkwah-gah-lah', region: 'African', script: 'Latin', dir: 'ltr' },
  { id: 'mg', name: 'Malagasy', nativeName: 'Malagasy', iso: 'mg', phrase: 'Tiako ianao', pronunciation: 'Tee-ah-koo ee-ah-now', region: 'African', script: 'Latin', dir: 'ltr' },
  { id: 'tw', name: 'Twi (Akan)', nativeName: 'Twi', iso: 'tw', phrase: 'Medɔ wo', pronunciation: 'Meh-daw woh', region: 'African', script: 'Latin', dir: 'ltr' },
  { id: 'wo', name: 'Wolof', nativeName: 'Wolof', iso: 'wo', phrase: 'Dama la nob', pronunciation: 'Dah-mah lah nohb', region: 'African', script: 'Latin', dir: 'ltr' },
  { id: 'om', name: 'Oromo', nativeName: 'Afaan Oromoo', iso: 'om', phrase: 'Sin jaalladha', pronunciation: 'Sin jah-lah-dah', region: 'African', script: 'Latin', dir: 'ltr' },
  { id: 'ti', name: 'Tigrinya', nativeName: 'ትግርኛ', iso: 'ti', phrase: 'የፍቅረካ እየ', pronunciation: 'Yefikreka eye', region: 'African', script: 'Ethiopic (Ge‘ez)', dir: 'ltr' },
  { id: 'ber', name: 'Tamazight (Kabyle)', nativeName: 'Taqbaylit', iso: 'kab', phrase: 'Ḥemmleɣ-kem', pronunciation: 'Hemm-legh kem', region: 'African', script: 'Latin', dir: 'ltr' },

  // Americas & Oceanic Languages
  { id: 'haw', name: 'Hawaiian', nativeName: 'ʻŌlelo Hawaiʻi', iso: 'haw', phrase: 'Aloha au iā ʻoe', pronunciation: 'Ah-loh-hah ow yah oy', region: 'Oceanic', script: 'Latin', dir: 'ltr' },
  { id: 'mi', name: 'Māori', nativeName: 'Te Reo Māori', iso: 'mi', phrase: 'Aroha ana ahau ki a koe', pronunciation: 'Ah-roh-hah ah-nah ah-how kee ah koy', region: 'Oceanic', script: 'Latin', dir: 'ltr' },
  { id: 'sm', name: 'Samoan', nativeName: 'Gagana Samoa', iso: 'sm', phrase: 'Ou te alofa ia te oe', pronunciation: 'Oh teh ah-loh-fah ee-ah teh oh-eh', region: 'Oceanic', script: 'Latin', dir: 'ltr' },
  { id: 'to', name: 'Tongan', nativeName: 'Lea faka-Tonga', iso: 'to', phrase: 'ʻOku ou ʻofa atu', pronunciation: 'Oh-koo oh oh-fah ah-too', region: 'Oceanic', script: 'Latin', dir: 'ltr' },
  { id: 'fj', name: 'Fijian', nativeName: 'Vosa Vakaviti', iso: 'fj', phrase: 'Au lomani iko', pronunciation: 'Ow loh-mah-nee ee-koh', region: 'Oceanic', script: 'Latin', dir: 'ltr' },
  { id: 'ty', name: 'Tahitian', nativeName: 'Reo Tahiti', iso: 'ty', phrase: 'Ua here vau ia oe', pronunciation: 'Oo-ah heh-reh vow ee-ah oh-eh', region: 'Oceanic', script: 'Latin', dir: 'ltr' },
  { id: 'qu', name: 'Quechua', nativeName: 'Runa Simi', iso: 'qu', phrase: 'Kuyayki', pronunciation: 'Koo-yigh-kee', region: 'Americas', script: 'Latin', dir: 'ltr' },
  { id: 'gn', name: 'Guarani', nativeName: 'Avañeʼẽ', iso: 'gn', phrase: 'Rohayhu', pronunciation: 'Roh-high-hoo', region: 'Americas', script: 'Latin', dir: 'ltr' },
  { id: 'ht', name: 'Haitian Creole', nativeName: 'Kreyòl Ayisyen', iso: 'ht', phrase: 'Mwen renmen ou', pronunciation: 'Mwen ren-men oo', region: 'Americas', script: 'Latin', dir: 'ltr' },
  { id: 'nah', name: 'Nahuatl', nativeName: 'Nāhuatl', iso: 'nah', phrase: 'Nimitzlazohtla', pronunciation: 'Nee-meetz-tlah-soht-tlah', region: 'Americas', script: 'Latin', dir: 'ltr' },
  { id: 'nv', name: 'Navajo', nativeName: 'Diné bizaad', iso: 'nv', phrase: "Ayóó 'ánííníshní", pronunciation: 'Ah-yoh ah-nee-neesh-nee', region: 'Americas', script: 'Latin', dir: 'ltr' },
  { id: 'chr', name: 'Cherokee', nativeName: 'ᏣᎳᎩ', iso: 'chr', phrase: 'ᎬᎨᏳᎢ', pronunciation: 'Gvgeyui', region: 'Americas', script: 'Cherokee', dir: 'ltr' },
  { id: 'oj', name: 'Ojibwe', nativeName: 'Anishinaabemowin', iso: 'oj', phrase: 'Gizaagi’in', pronunciation: 'Gee-zah-gee-in', region: 'Americas', script: 'Latin', dir: 'ltr' },
  { id: 'iu', name: 'Inuktitut', nativeName: 'ᐃᓄᒃᑎᑐᑦ', iso: 'iu', phrase: 'ᓇᒡᓕᒋᕙᒋᑦ', pronunciation: 'Nagligivagit', region: 'Americas', script: 'Canadian Syllabics', dir: 'ltr' },
  { id: 'pap', name: 'Papiamento', nativeName: 'Papiamentu', iso: 'pap', phrase: 'Mi ta stima bo', pronunciation: 'Mee tah stee-mah boh', region: 'Americas', script: 'Latin', dir: 'ltr' },
  { id: 'tpi', name: 'Tok Pisin', nativeName: 'Tok Pisin', iso: 'tpi', phrase: 'Mi laikim yu', pronunciation: 'Mee lie-kim yoo', region: 'Oceanic', script: 'Latin', dir: 'ltr' },
  { id: 'yi', name: 'Yiddish', nativeName: 'ייִדיש', iso: 'yi', phrase: 'איך האָב דיך ליב', pronunciation: 'Ikh hob dikh lib', region: 'European', script: 'Hebrew', dir: 'rtl' },
  { id: 'gd-sc', name: 'Scots', nativeName: 'Scots', iso: 'sco', phrase: 'A loe ye', pronunciation: 'Ah loo yee', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'gv', name: 'Manx', nativeName: 'Gaelg', iso: 'gv', phrase: "Ta graih aym ort", pronunciation: 'Tah grah em ort', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'oc', name: 'Occitan', nativeName: 'Occitan', iso: 'oc', phrase: "T'aimi", pronunciation: 'Tai-mee', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'sc', name: 'Sardinian', nativeName: 'Sardu', iso: 'sc', phrase: "T'amu", pronunciation: 'Tah-moo', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'rom', name: 'Romani', nativeName: 'Romani čhib', iso: 'rom', phrase: 'Kamav tut', pronunciation: 'Kah-mahv toot', region: 'European', script: 'Latin', dir: 'ltr' },
  { id: 'kok', name: 'Konkani', nativeName: 'कोंकणी', iso: 'kok', phrase: 'हांव तुजेर मोग करतां', pronunciation: 'Hanv tujer mog kartam', region: 'Asian', script: 'Devanagari', dir: 'ltr' },
  { id: 'bho', name: 'Bhojpuri', nativeName: 'भोजपुरी', iso: 'bho', phrase: 'हम तोहरा से प्यार करेनी', pronunciation: 'Ham tohra se pyaar kareni', region: 'Asian', script: 'Devanagari', dir: 'ltr' },
  { id: 'mai', name: 'Maithili', nativeName: 'मैथिली', iso: 'mai', phrase: 'हम अहाँ सँ प्रेम करैत छी', pronunciation: 'Ham ahan san prem karait chhi', region: 'Asian', script: 'Devanagari', dir: 'ltr' },
  { id: 'dv', name: 'Dhivehi', nativeName: 'ދިވެހި', iso: 'dv', phrase: 'އަހަރެން ލޯބިވޭ', pronunciation: 'Aharen loabi vey', region: 'Asian', script: 'Thaana', dir: 'rtl' },
  { id: 'tt', name: 'Tatar', nativeName: 'Татарча', iso: 'tt', phrase: 'Мин сине яратам', pronunciation: 'Min sine yaratam', region: 'European', script: 'Cyrillic', dir: 'ltr' },
  { id: 'tk', name: 'Turkmen', nativeName: 'Türkmençe', iso: 'tk', phrase: 'Men seni söýýärin', pronunciation: 'Men seh-nee suy-ya-rin', region: 'Asian', script: 'Latin', dir: 'ltr' },
  { id: 'hmn', name: 'Hmong', nativeName: 'Hmoob', iso: 'hmn', phrase: 'Kuv hlub koj', pronunciation: 'Koo hloo koh', region: 'Asian', script: 'Latin', dir: 'ltr' },
];

export const SUPPORTED_LANGUAGE_COUNT = LOVE_LANGUAGES.length;

export const LANGUAGE_REGIONS: Array<{ id: 'All' | LanguageRegion; label: string }> = [
  { id: 'All', label: 'All Languages' },
  { id: 'Asian', label: 'Asian' },
  { id: 'European', label: 'European' },
  { id: 'African', label: 'African' },
  { id: 'Middle Eastern', label: 'Middle Eastern' },
  { id: 'Americas', label: 'Americas' },
  { id: 'Oceanic', label: 'Oceanic' },
];

export interface SamplePortrait {
  id: string;
  title: string;
  subtitle: string;
  url: string;
}

export const SAMPLE_PORTRAITS: SamplePortrait[] = [
  {
    id: 'couple',
    title: 'Couple',
    subtitle: 'Low-key profile portrait',
    url: '/src/assets/images/sample_couple_portrait_1798100584689.jpg',
  },
  {
    id: 'portrait',
    title: 'Portrait',
    subtitle: 'Chiaroscuro monochrome',
    url: '/src/assets/images/sample_woman_portrait_1798100586327.jpg',
  },
  {
    id: 'pet',
    title: 'Pet',
    subtitle: 'Studio golden retriever',
    url: '/src/assets/images/sample_dog_portrait_1798100583721.jpg',
  },
];
