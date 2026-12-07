import { loc, rungs } from "../../shared/curriculum";
import { bm, uiLang, t, tr, trf } from "../i18n";
import { setState, useStore } from "../store";
import { Footer, Icon, Link, TopBar } from "../ui";
import { Glyph } from "../art";

type Two = { ms: string; en: string };
const L = (x: Two) => (uiLang() === "en" ? x.en : bm(x.en, x.ms));

const STATS: { value: Two; label: Two }[] = [
  { value: { ms: "48,636", en: "48,636" }, label: { ms: "murid Tahun Satu belum menguasai membaca, menulis dan mengira pada 2025", en: "Year One pupils had not mastered reading, writing and counting in 2025" } },
  { value: { ms: "1,041", en: "1,041" }, label: { ms: "sahaja penurunan bilangan itu pada 2025, berbanding kira-kira 27,000 setahun sebelumnya", en: "is all that number fell in 2025, against about 27,000 the year before" } },
  { value: { ms: "73,498", en: "73,498" }, label: { ms: "kanak-kanak enam tahun memohon untuk masuk Tahun Satu setahun lebih awal pada 2027", en: "six-year-olds applied to start Year One a year early in 2027" } },
  { value: { ms: "1 dalam 4", en: "1 in 4" }, label: { ms: "kanak-kanak Malaysia kurang kemahiran kesediaan sekolah walaupun selepas prasekolah. Bank Dunia menyebut hampir suku (2024).", en: "Malaysian children lack school-readiness skills even after preschool. The World Bank says almost a quarter (2024)." } },
];


const SOURCES: { name: string; url: string }[] = [
  { name: "The Star, 28 Okt 2026", url: "https://www.thestar.com.my/news/nation/2026/10/28/progress-in-tackling-year-one-pupils039-basic-skills-issues-has-slowed-dewan-rakyat-told" },
  { name: "theSun, 2026", url: "https://thesun.my/education/more-than-73000-six-year-olds-year-one-enrolment/" },
  { name: "The Star, 26 Nov 2026", url: "https://www.thestar.com.my/news/nation/2026/11/26/a-year-earlier-but-a-big-adjustment" },
  { name: "World Bank, 25 Apr 2024", url: "https://www.worldbank.org/en/news/press-release/2024/04/25/improving-early-education-essential-to-improve-skills-in-malaysia-support-long-term-growth-world-bank-report-says" },
  { name: "Utusan, Jan 2025", url: "https://www.utusan.com.my/berita/2025/01/kemahiran-3m-perlu-diasah-dari-rumah/" },
  { name: "RTM, 2026", url: "https://berita.rtm.gov.my/nasional/senarai-berita-nasional/senarai-artikel/kpm-umum-sesi-persekolahan-2027-bermula-4-januari/" },
];

const LADDER_GROUPS: { units: string[]; title: { ms: string; en: string }; body: { ms: string; en: string } }[] = [
  {
    units: ["letter", "syllable"],
    title: { ms: "Bunyi", en: "Sounds" },
    body: { ms: "Dengar, ulang, kemudian tekan huruf atau suku kata yang didengar.", en: "Listen, repeat, then tap the letter or syllable you heard." },
  },
  {
    units: ["word"],
    title: { ms: "Perkataan", en: "Words" },
    body: { ms: "Baca satu perkataan dengan kuat. AI ILMU mendengar.", en: "Read one word aloud. The ILMU AI listens." },
  },
  {
    units: ["sentence", "passage"],
    title: { ms: "Ayat dan petikan", en: "Sentences and passages" },
    body: { ms: "Baca satu ayat pada satu masa, kemudian jawab soalan.", en: "Read one sentence at a time, then answer a question." },
  },
];

const RULES_TEXT: { title: Two; body: Two }[] = [
  {
    title: { ms: "Dengar dahulu, kemudian baca", en: "Listen first, then read" },
    body: {
      ms: "Untuk huruf dan suku kata, suara memberi contoh, anak menyebutnya semula, kemudian menekan yang didengar. Tekanan itu yang dikira, kerana bunyi tunggal ialah tempat model pertuturan paling kurang tepat. Dari perkataan ke atas, AI mendengar.",
      en: "On letters and syllables the voice models the sound, the child says it back, then taps the one they heard. The tap is what counts, because single sounds are where speech models are least reliable. From whole words up, the AI listens.",
    },
  },
  {
    title: { ms: "Satu perkataan pada satu masa, tanpa meneka", en: "One word at a time, no guessing" },
    body: {
      ms: "Setiap perkataan dipadankan dengan tepat, atau dengan ejaan yang telah diuji keluar untuk bacaan yang betul (contohnya \"book\" untuk \"buku\"). Tiada padanan longgar, jadi \"buka\" yang dibaca untuk \"buku\" kekal oren.",
      en: "Each word is matched exactly, or against spellings the listener was tested to produce for a correct reading (for example \"book\" for \"buku\"). There is no loose matching, so \"buka\" read for \"buku\" stays orange.",
    },
  },
  {
    title: { ms: "Bantuan langkah demi langkah", en: "Help in small steps" },
    body: {
      ms: "Jika perkataan tidak didengar dengan jelas: tunggu, tunjuk suku kata, sebut perlahan, cuba lagi. Selepas dua cubaan, aplikasi terus ke perkataan seterusnya dan perkataan itu kembali esok. Ibu bapa boleh betulkan mana-mana tanda bila-bila masa.",
      en: "If a word is not heard clearly: wait, show the syllables, say it slowly, try again. After two tries the app moves on by itself and the word comes back tomorrow. A parent can correct any mark at any time.",
    },
  },
  {
    title: { ms: "Ulang kaji berjarak", en: "Spaced review" },
    body: {
      ms: "Perkataan yang betul pada cubaan pertama naik satu kotak dan kembali selepas 1, 3, kemudian 7 hari. Yang belum didengar dengan jelas kekal dalam kotaknya dan kembali esok, jadi kesilapan AI tidak menghapus kemajuan anak. Satu tahap lulus apabila 80% perkataannya kukuh, tidak sekali-kali dalam satu duduk.",
      en: "A word read right the first time moves up a box and comes back after 1, 3, then 7 days. A word not yet heard clearly stays in its box and comes back tomorrow, so a listening mistake never undoes a child's progress. A level is passed when 80% of its words are secure, never in one sitting.",
    },
  },
  {
    title: { ms: "Sesi pendek yang tahu bila berhenti", en: "Short sessions that know when to stop" },
    body: {
      ms: "Ulang kaji beberapa perkataan, belajar satu kad baharu, kemudian baca semula perkataan oren. Paling banyak 8 perkataan baharu sehari, dan tiada kad baharu selepas 8 minit: \"Cukup untuk hari ini. Jumpa esok.\"",
      en: "Review a few words, learn one new card, then read the orange words again. At most 8 new words a day, and no new cards after 8 minutes: \"Cukup untuk hari ini. Jumpa esok.\"",
    },
  },
  {
    title: { ms: "Semakan penempatan 2 minit", en: "A 2-minute placement check" },
    body: {
      ms: "Semakan ringkas bermula pada perkataan dua suku kata, kemudian naik atau turun tahap untuk mencari tempat anak patut bermula. Ibu bapa boleh mengalihkan tahap pada bila-bila masa.",
      en: "A short check starts at two-syllable words, then moves up or down the ladder to find where the child should begin. The parent can change the level at any time.",
    },
  },
];

const MODELS: { id: string; body: Two }[] = [
  { id: "ilmu-asr-v4.2", body: { ms: "Mendengar. Menukar bacaan anak kepada teks, satu perkataan atau satu ayat setiap klip. Rakaman tidak disimpan.", en: "Listens. Turns the child's reading into text, one word or one sentence per clip. Audio is not stored." } },
  { id: "ilmu-tts-v2.1", body: { ms: "Bercakap. Suara Bahasa Melayu yang perlahan (0.8×) untuk setiap huruf, perkataan dan ayat, dibuat sekali dan disimpan dalam cache.", en: "Speaks. A slow Bahasa Melayu voice (0.8×) for every letter, word and sentence, made once and cached." } },
  { id: "ilmu-mini-v3.3", body: { ms: "Menulis. Menulis semula nota ibu bapa dalam Bahasa Melayu, Inggeris atau Cina daripada nombor sahaja, dan disemak sebelum dipaparkan. Nama anak tidak pernah meninggalkan telefon.", en: "Writes. Rewords the parent's note in Bahasa Melayu, English or Chinese from numbers only, and it is checked before it is shown. The child's name never leaves the phone." } },
];

const PLANNED: { title: Two; body: Two }[] = [
  {
    title: { ms: "Bahasa Melayu dahulu", en: "Malay first" },
    body: {
      ms: "Senarai kursus Duolingo ada Bahasa Indonesia tetapi tiada Bahasa Melayu (disemak 8 Disember 2026). Baca Kuat bermula dengan Bahasa Melayu, di atas model pertuturan Malaysia, dan boleh menjadi tempat utama keluarga belajar membacanya.",
      en: "Duolingo's course list has Indonesian but no Malay (checked 8 December 2026). Baca Kuat starts with Malay, on a Malaysian speech model, and could become the place families go to learn to read it.",
    },
  },
  {
    title: { ms: "Ketiga-tiga 3M", en: "All three Rs" },
    body: {
      ms: "Cadangan: tangga yang sama untuk mengira dan menulis, supaya membaca, menulis dan mengira dilatih di rumah lima minit sehari, dengan nota yang sama untuk ibu bapa.",
      en: "Proposal: the same ladder for counting and writing, so reading, writing and counting are all practised at home five minutes a day, with the same note for parents.",
    },
  },
  {
    title: { ms: "Untuk sekolah dan daerah", en: "For schools and districts" },
    body: {
      ms: "Cadangan: gambaran tanpa nama untuk sekolah dan daerah, contohnya berapa ramai murid berlatih minggu ini dan bunyi mana yang paling kerap mengelirukan, supaya bantuan sampai lebih awal. Ini hanya cadangan. Tiada perjanjian dengan mana-mana kementerian.",
      en: "Proposal: an anonymised picture for schools and districts, such as how many pupils practised this week and which sounds confuse most often, so help arrives earlier. This is a proposal only. There is no agreement with any ministry.",
    },
  },
  {
    title: { ms: "Ganjaran daripada perniagaan kecil", en: "Rewards from small businesses" },
    body: {
      ms: "Cadangan: kedai buku, kedai runcit, kedai roti dan kolam renang komuniti menaja ganjaran keluarga untuk hari berlatih, jadi membaca turut menyokong ekonomi setempat. Nilai di bawah ialah contoh sahaja; tiada rakan sebenar lagi.",
      en: "Proposal: bookshops, grocers, bakeries and community pools sponsor family rewards for days practised, so reading also supports local business. The values below are examples only; there are no real partners yet.",
    },
  },
  {
    title: { ms: "Membina di atas kajian ALIM", en: "Building on ALIM's research" },
    body: {
      ms: "Cadangan: ALIM, projek 2026 di UTHM, menguji aplikasi membaca Bahasa Melayu yang mendengar bersama kanak-kanak prasekolah dan guru, dan melaporkan sambutan yang baik. Baca Kuat boleh belajar daripada dapatan mereka dan berkongsi data latihan tanpa nama untuk kajian bersama. Ini hanya cadangan: belum ada hubungan dengan pasukan ALIM.",
      en: "Proposal: ALIM, a 2026 project at UTHM, tested a Malay reading app that listens with preschool children and teachers, and reports a strong welcome. Baca Kuat could learn from their findings and share anonymised practice data for joint research. This is a proposal only: there has been no contact with the ALIM team.",
    },
  },
  {
    title: { ms: "Bersama platform pembelajaran Malaysia", en: "With Malaysian learning platforms" },
    body: {
      ms: "Cadangan: bekerjasama dengan platform seperti Pandai, yang melayani murid berumur 7 hingga 17 tahun. Baca Kuat merangkumi tahun-tahun anak masih belajar membaca, jadi satu pautan boleh membawa anak dari latihan membaca ke mata pelajaran sekolah. Ini hanya cadangan: belum ada hubungan atau perjanjian dengan Pandai.",
      en: "Proposal: work with platforms such as Pandai, which serves students aged 7 to 17. Baca Kuat covers the years when a child is still learning to read, so a link between them could carry a child from reading practice into school subjects. This is a proposal only: there has been no contact and there is no agreement with Pandai.",
    },
  },
  {
    title: { ms: "Log masuk dengan akaun sekolah", en: "Sign in with a school account" },
    body: {
      ms: "Cadangan: guru dan ibu bapa log masuk dengan akaun sekolah supaya kelas disambung sendiri. Hari ini kod kelas 6 aksara digunakan dan tiada log masuk diperlukan, supaya sesiapa boleh mencuba.",
      en: "Proposal: teachers and parents sign in with a school account so the class links up on its own. Today a 6-character class code is used and no sign-in is needed, so anyone can try it.",
    },
  },
  {
    title: { ms: "Harga", en: "Pricing" },
    body: {
      ms: "Cadangan: percuma untuk murid di sekolah Malaysia, kerana lima minit mendengar berharga kira-kira RM 0.06. Langganan kecil untuk tadika swasta dan pusat tuisyen. Tiada pembayaran dalam prototaip ini.",
      en: "Proposal: free for pupils in Malaysian schools, since five minutes of listening costs about RM 0.06. A small subscription for private kindergartens and tuition centres. There is no payment in this prototype.",
    },
  },
  {
    title: { ms: "Aplikasi di gedung aplikasi", en: "An app in the app stores" },
    body: {
      ms: "Cadangan: aplikasi telefon yang menyimpan kad yang sudah dimuat turun untuk luar talian. Hari ini anda boleh menambah Baca Kuat ke skrin utama, tetapi ia perlukan internet kerana pendengaran berlaku di pelayan ILMU.",
      en: "Proposal: a phone app that keeps downloaded cards for offline use. Today you can add Baca Kuat to the home screen, but it needs the internet because the listening runs on ILMU's servers.",
    },
  },
];

/** Top-bar buttons: light or dark, and Bahasa Melayu or English. */
export function LangToggle() {
  const ui = useStore((s) => s.settings.ui);
  const theme = useStore((s) => s.settings.theme);
  const dark = theme === "dark" || (theme === "system" && typeof matchMedia !== "undefined" && matchMedia("(prefers-color-scheme: dark)").matches);
  // Language first, then the moon at the edge: the moon never moves, and the label ends right next to it.
  return (
    <>
      <button
        className="btn ghost lang-btn"
        aria-label={ui === "ms" ? "Switch to English" : "Tukar ke Bahasa Melayu"}
        onClick={() =>
          setState((s) => {
            const next = ui === "ms" ? "en" : "ms";
            s.settings.ui = next;
            if (s.settings.lineLang === "ms" || s.settings.lineLang === "en") s.settings.lineLang = next;
          })
        }
      >
        {ui === "ms" ? "English" : "Bahasa Melayu"}
      </button>
      <button
        className="icon-btn"
        aria-label={dark ? tr("Switch to light mode", "Tukar ke mod cerah") : tr("Switch to dark mode", "Tukar ke mod gelap")}
        title={dark ? tr("Light mode", "Mod cerah") : tr("Dark mode", "Mod gelap")}
        onClick={() => setState((s) => void (s.settings.theme = dark ? "light" : "dark"))}
      >
        {dark ? <Icon.sun /> : <Icon.moon />}
      </button>
    </>
  );
}

/** Section heading in the apple.com style: a bold lead, then a grey continuation. */
function Head({ strong, soft, center }: { strong: Two; soft: Two; center?: boolean }) {
  return (
    <h2 className={`sec-h ${center ? "center" : ""}`}>
      <span className="strong">{L(strong)}</span> <span className="soft">{L(soft)}</span>
    </h2>
  );
}

function Tile({ eyebrow, title, body, art, big, children, cls }: { eyebrow?: string; title: React.ReactNode; body?: string; art?: string; big?: boolean; children?: React.ReactNode; cls?: string }) {
  return (
    <div className={`tile ${cls ?? ""}`}>
      {eyebrow && <p className="tile-eyebrow">{eyebrow}</p>}
      <h3 className={big ? "tile-big" : "tile-title"}>{title}</h3>
      {body && <p className="tile-body">{body}</p>}
      {children}
      {art && (
        <div className="tile-art" aria-hidden="true">
          {art}
        </div>
      )}
    </div>
  );
}

/** A picture of a screen, not a control: framed, flat, and not clickable. */
function Mock({ children }: { children: React.ReactNode }) {
  const en = uiLang() === "en";
  return (
    <figure className="mock" aria-hidden="true">
      <figcaption>{tr("Example screen", "Contoh skrin")}</figcaption>
      {children}
    </figure>
  );
}

const RESEARCH: { what: Two; cite: string; url?: string }[] = [
  {
    what: { ms: "Kanak-kanak dan guru menyambut baik aplikasi membaca Bahasa Melayu yang mendengar", en: "Children and teachers welcome a Malay reading app that listens" },
    cite: "ALIM (AI Literasi Interaktif Bahasa Melayu), UTHM, 2026: 90.0% of children and 93.3% of teachers agreed it helped reading (abstract)",
    url: "https://periodical.uthm.edu.my/index.php/mari/article/view/21606",
  },
  {
    what: { ms: "Membaca Bahasa Melayu bermula dengan suku kata", en: "Reading Malay starts from syllables" },
    cite: "Lee, Low, Lee et al., An Early Reading Assessment Battery for Multilingual Learners in Malaysia, Frontiers in Psychology, 2020",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7365852",
  },
  {
    what: { ms: "Fonik dan suku kata untuk kanak-kanak Malaysia", en: "Phonics and syllables for Malaysian children" },
    cite: "Perbandingan Kaedah Huruf dan Kaedah Fonik Bacaan Pintar, International Journal of Modern Education 8(30), 2026",
    url: "https://gaexcellence.com/ijmoe/article/download/7851/6931/25086",
  },
  {
    what: { ms: "Intervensi fonik Bahasa Melayu", en: "A Malay phonics intervention" },
    cite: "Effect of a Malay Language Phonics Intervention on the Decoding Skills of Older Primary School Students with Dyslexia, Kajian Malaysia 39(1), 2021",
    url: "https://ejournal.usm.my/km/article/view/km_vol39-no-1-2021_4",
  },
  {
    what: { ms: "Ibu bapa yang membantu di rumah", en: "Parents helping at home" },
    cite: "Sénéchal, meta-analysis of parent involvement in learning to read, kindergarten to Grade 3 (summary by Carleton University)",
    url: "https://carleton.ca/cllr/parents-and-educators/parent-involvement-and-learning-to-read-meta-analysis/",
  },
  {
    what: { ms: "Tutor membaca yang mendengar", en: "A reading tutor that listens" },
    cite: "Mostow et al., Project LISTEN Reading Tutor; What Works Clearinghouse review",
    url: "https://ies.ed.gov/ncee/WWC/Study/95240",
  },
  {
    what: { ms: "Ulang kaji berjarak", en: "Spaced review" },
    cite: "Seabrook, Brown and Solity, 2005, on distributed practice in teaching reading (summary)",
    url: "https://parentingscience.com/spaced-learning/",
  },
  {
    what: { ms: "Ganjaran dan motivasi", en: "Rewards and motivation" },
    cite: "Deci, Koestner and Ryan, 1999, meta-analysis of rewards and intrinsic motivation (abstract)",
    url: "https://pubmed.ncbi.nlm.nih.gov/10589297/",
  },
];

const COMPARE: { name: string; note?: Two; listens: Two; malay: Two; parent: Two; url?: string }[] = [
  { name: "Baca Kuat", note: { ms: "Boleh digunakan sekarang di pautan ini, tanpa log masuk", en: "Ready to use now at this link, no sign-in" }, listens: { ms: "Ya", en: "Yes" }, malay: { ms: "Ya", en: "Yes" }, parent: { ms: "Ya, untuk ibu bapa, penjaga, guru dan pelajar Bahasa Melayu", en: "Yes, for parents, carers, teachers and learners of Malay" } },
  { name: "Google Read Along", listens: { ms: "Ya", en: "Yes" }, malay: { ms: "Tidak", en: "No" }, parent: { ms: "Tidak", en: "No" }, url: "https://support.google.com/readalong/answer/12281788?hl=en" },
  { name: "Microsoft Reading Coach", listens: { ms: "Ya", en: "Yes" }, malay: { ms: "Teks boleh ditampal", en: "Text can be pasted in" }, parent: { ms: "Latihan perkataan", en: "Word practice" }, url: "https://support.microsoft.com/en-us/education/learning-accelerators/reading-coach-language-settings" },
  { name: "Cikgu ILMU", note: { ms: "YTL", en: "YTL" }, listens: { ms: "Tidak", en: "No" }, malay: { ms: "Ya", en: "Yes" }, parent: { ms: "Menerangkan kerja rumah", en: "Explains homework" }, url: "https://www.ilmu.ai/cikguilmu" },
];

const HELP_ICONS: { art: string; title: Two; body: Two }[] = [
  { art: "home", title: { ms: "Di rumah", en: "At home" }, body: { ms: "Lima minit sehari, pada telefon yang sudah ada.", en: "Five minutes a day, on the phone you already have." } },
  { art: "search", title: { ms: "Tiada meneka", en: "No guesswork" }, body: { ms: "Ibu bapa nampak perkataan mana yang perlu diulang.", en: "Parents see which words need another go." } },
  { art: "chat", title: { ms: "Empat bahasa", en: "Four languages" }, body: { ms: "Ibu bapa yang kurang yakin dengan Bahasa Melayu tetap boleh membantu.", en: "Parents less sure of Malay can still help." } },
  { art: "school", title: { ms: "Untuk guru", en: "For teachers" }, body: { ms: "Bunyi yang mengelirukan seluruh kelas, melalui kod kelas.", en: "The sounds that confuse a whole class, through a class code." } },
];

const WHO: { art: string; title: Two; body: Two }[] = [
  { art: "family", title: { ms: "Ibu bapa", en: "Parents" }, body: { ms: "Dengan anak 5 hingga 8 tahun yang masih belajar membaca. Tiada akaun, tiada e-mel.", en: "With a child of 5 to 8 still learning to read. No account, no email." } },
  { art: "teacher", title: { ms: "Guru", en: "Teachers" }, body: { ms: "Tahap, minit dan kekeliruan setiap murid melalui kod kelas 6 aksara. Tiada log masuk.", en: "Each pupil's level, minutes and confusions through a 6-character class code. No sign-in." } },
  { art: "globe", title: { ms: "Pelajar Bahasa Melayu", en: "Learners of Malay" }, body: { ms: "Termasuk pelajar antarabangsa: hidupkan \"Saya belajar Bahasa Melayu\" untuk maksud dalam bahasa Inggeris.", en: "Including international students: switch on \"I am learning Malay\" for English meanings." } },
];

const WORKS: { art: string; tone: string; text: Two }[] = [
  { art: "wave", tone: "blue", text: { ms: "Huruf dan suku kata: dengar, sebut dan tekan", en: "Letters and syllables: listen, say and tap" } },
  { art: "book", tone: "orange", text: { ms: "Perkataan, ayat dan petikan: AI ILMU mendengar", en: "Words, sentences and passages: the ILMU AI listens" } },
  { art: "note", tone: "yellow", text: { ms: "Nota ibu bapa dalam Bahasa Melayu, Inggeris, Cina dan Tamil, dibacakan", en: "Parent note in Bahasa Melayu, English, Chinese and Tamil, read aloud" } },
  { art: "levels", tone: "green", text: { ms: "14 tahap, semakan 2 minit dan ulang kaji berjarak", en: "14 levels, a 2-minute check and spaced review" } },
  { art: "star", tone: "pink", text: { ms: "Bintang, album pelekat dan hari berturut", en: "Stars, sticker album and day streak" } },
  { art: "school", tone: "indigo", text: { ms: "Kod kelas dan paparan guru, dengan kelas contoh", en: "Class code and teacher view, with a demo class" } },
  { art: "gift", tone: "red", text: { ms: "Ganjaran keluarga untuk 5 hari seminggu (contoh)", en: "Family rewards for 5 days a week (examples)" } },
  { art: "phone", tone: "gray", text: { ms: "Tambah ke skrin utama telefon, mod cerah dan gelap", en: "Add to the phone's home screen, light and dark mode" } },
  { art: "buoy", tone: "teal", text: { ms: "Masih berfungsi jika ILMU tidak tersedia", en: "Still works when ILMU is unavailable" } },
];

/** Placeholder rewards for the partners idea. Made-up values, no real business names. */
const PLACEHOLDER_REWARDS: { value: string; what: Two }[] = [
  { value: "RM5", what: { ms: "baucar buku cerita", en: "storybook voucher" } },
  { value: "RM3", what: { ms: "kredit kedai runcit", en: "grocery credit" } },
  { value: "50%", what: { ms: "tiket kolam keluarga", en: "family pool ticket" } },
  { value: "2", what: { ms: "kuih percuma", en: "free kuih" } },
];

const STAT_KEYS: Two[] = [
  { ms: "Tahun Satu, 2025", en: "Year One, 2025" },
  { ms: "Penurunan, 2025", en: "The fall, 2025" },
  { ms: "Pendaftaran awal, 2027", en: "Early entry, 2027" },
  { ms: "Bank Dunia, 2024", en: "World Bank, 2024" },
];

export function Landing() {
  useStore((s) => s.settings.ui);
  const en = uiLang() === "en";
  const cards = rungs.reduce((n, r) => n + r.items.length, 0);
  const [malayFirst, ...otherPlans] = PLANNED;
  const partners = otherPlans.find((p) => p.title.en.startsWith("Rewards"));
  const restPlans = otherPlans.filter((p) => p !== partners);
  return (
    <div className="shell land">
      <TopBar title={<span className="brand">Baca Kuat</span>} end={<LangToggle />} />
      <main>
        <section className="hero">
          <div className="inner stack center" style={{ alignItems: "center" }}>
            <p className="eyebrow">{L({ ms: "Latihan membaca Bahasa Melayu untuk kanak-kanak 5 hingga 8 tahun", en: "Bahasa Melayu reading practice for children aged 5 to 8" })}</p>
            <h1 className="display">
              {L({ ms: "Baca Bahasa Melayu dengan kuat.", en: "Read aloud in Bahasa Melayu." })}
              <br />
              {L({ ms: "AI mendengar.", en: "The AI listens." })}
            </h1>
            <p className="lead" style={{ margin: "0 auto" }}>
              {L({
                ms: "Lima minit sehari. Anak membaca kad Bahasa Melayu dengan kuat, model suara ILMU mendengar setiap perkataan, dan ibu bapa terima satu nota ringkas tentang apa yang perlu dilatih esok.",
                en: "Five minutes a day. Your child reads short Bahasa Melayu cards aloud, ILMU's speech model listens to every word, and you get one short note on what to practise tomorrow.",
              })}
            </p>
            <div className="row wrap" style={{ justifyContent: "center", marginTop: 8 }}>
              <Link to="/app" className="btn big">
                {t("tryNow")}
              </Link>
              <Link to="/guru" className="btn secondary big">
                {L({ ms: "Buat kelas", en: "Create a class" })}
              </Link>
            </div>
            <p className="tiny">{L({ ms: "Tiada log masuk. Tiada e-mel. Tiada pemasangan.", en: "No login. No email. Nothing to install." })}</p>
          </div>
        </section>

        {/* Why it matters: a band of big numbers, no cards */}
        <section className="band">
          <div className="inner">
            <Head center strong={{ ms: "Kenapa ini penting.", en: "Why this matters." }} soft={{ ms: "Membaca ialah asas untuk setiap mata pelajaran lain, dan kemajuan sudah mula perlahan.", en: "Reading is the base for every other subject, and progress has begun to stall." }} />
            <div className="big-stats">
              {STATS.map((x, i) => (
                <div key={x.value.en}>
                  <p className="bs-key">{L(STAT_KEYS[i])}</p>
                  <p className="bs-value">{L(x.value)}</p>
                  <p className="bs-label">{L(x.label)}</p>
                </div>
              ))}
            </div>
            <p className="band-lead">
              {L({
                ms: "Sekolah bermula 4 Januari 2027, dan mulai 2027 kanak-kanak boleh masuk Tahun Satu pada umur enam tahun. Pakar berkata latihan 3M perlu bermula di rumah, setiap hari. Disember ialah masanya.",
                en: "School starts on 4 January 2027, and from 2027 children may start Year One at six. Experts say 3M practice has to start at home, every day. December is the time.",
              })}
            </p>
            <p className="tiny band-sources">
              {L({ ms: "Sumber: ", en: "Sources: " })}
              {SOURCES.map((x, i) => (
                <span key={x.url}>
                  {i > 0 && " · "}
                  <a href={x.url} target="_blank" rel="noopener noreferrer">{x.name}</a>
                </span>
              ))}
            </p>
          </div>
        </section>

        {/* Who it is for: one wide tile split in three */}
        <section className="sec">
          <div className="inner">
            <Head strong={{ ms: "Untuk siapa.", en: "Who it is for." }} soft={{ ms: "Keluarga dahulu. Guru dan pelajar Bahasa Melayu juga.", en: "Families first. Teachers and learners of Malay too." }} />
            <div className="panel split3">
              {WHO.map((x) => (
                <div key={x.title.en}>
                  <span className="ir-art"><Glyph name={x.art} size={44} stroke={1.6} /></span>
                  <h3 className="tile-title">{L(x.title)}</h3>
                  <p className="tile-body">{L(x.body)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works: four equal steps in reading order; the pictures are framed so they do not look like buttons */}
        <section className="sec">
          <div className="inner">
            <Head strong={{ ms: "Cara ia berfungsi.", en: "How it works." }} soft={{ ms: "Anak yang memandu sesi. Ibu bapa menemani.", en: "The child runs the session. The parent keeps them company." }} />
            <div className="how-grid">
              <Tile
                eyebrow={L({ ms: "Langkah 1 · Huruf dan suku kata", en: "Step 1 · Letters and syllables" })}
                title={L({ ms: "Dengar, sebut, tekan.", en: "Listen, say, tap." })}
                body={L({ ms: "Suara ILMU menyebut \"ba, baju\". Anak menyebutnya semula, kemudian menekan yang didengar daripada tiga pilihan.", en: "The ILMU voice says \"ba, baju\". Your child says it back, then taps the one they heard out of three." })}
              >
                <Mock>
                  <div className="demo-choices">
                    <span>da</span>
                    <span className="good">ba</span>
                    <span>bu</span>
                  </div>
                </Mock>
              </Tile>
              <Tile
                eyebrow={L({ ms: "Langkah 2 · Perkataan dan ayat", en: "Step 2 · Words and sentences" })}
                title={L({ ms: "Baca dengan kuat. AI mendengar.", en: "Read aloud. The AI listens." })}
                body={L({
                  ms: "Perkataan yang didengar dengan jelas jadi hijau. Yang lain jadi oren, menunjukkan suku katanya, disebut perlahan dan dicuba sekali lagi. Kemudian aplikasi terus sendiri.",
                  en: "Words heard clearly turn green. The rest turn orange, show their syllables, are said slowly and tried once more. Then the app moves on by itself.",
                })}
              >
                <Mock>
                  <div className="demo-words">
                    {["buku", "bola", "pisang", "nyamuk"].map((w, i) => (
                      <span key={w} className={`word ${i === 3 ? "try" : "good"}`}>
                        <span className="mark">{i === 3 ? <Icon.loop /> : <Icon.tick />}</span>
                        {i === 3 ? "nya·muk" : w}
                      </span>
                    ))}
                  </div>
                </Mock>
              </Tile>
              <Tile
                eyebrow={L({ ms: "Langkah 3 · Anak yang memandu", en: "Step 3 · The child leads" })}
                title={L({ ms: "Ibu bapa hanya menemani.", en: "The parent just sits nearby." })}
                body={L({
                  ms: "Kanak-kanak cepat hilang fokus. Aplikasi menyebut arahan dengan suara, jadi anak boleh teruskan sendiri, dan ibu bapa atau guru hanya memastikan dia fokus.",
                  en: "Young children lose focus fast. The app speaks its instructions so the child can carry on alone, and a parent or teacher just keeps them on task.",
                })}
              >
                <Mock>
                  <div className="demo-coach">
                    <span className="dc-bubble">
                      <Glyph name="speaker" size={20} /> “Tekan dan baca.”
                    </span>
                    <span className="dc-mic">
                      <Glyph name="mic" size={30} color="#fff" />
                    </span>
                  </div>
                </Mock>
              </Tile>
              <Tile
                eyebrow={L({ ms: "Langkah 4 · Selepas setiap sesi", en: "Step 4 · After each session" })}
                title={L({ ms: "Satu nota untuk esok, dalam bahasa ibu bapa.", en: "One note for tomorrow, in the parent's language." })}
                body={L({
                  ms: "Apa yang dibaca, bunyi yang paling mengelirukan, dan 3 hingga 5 perkataan untuk dilatih. Boleh dibacakan.",
                  en: "What was read, the sound that confused most, and 3 to 5 words to practise. It can be read aloud.",
                })}
              >
                <Mock>
                  <p className="demo-note">
                    {L({
                      ms: "Aina membaca 5 perkataan hari ini. Esok, latih \"bola\" dan \"dadu\".",
                      en: "Aina read 5 words today. Tomorrow, practise \"bola\" and \"dadu\".",
                    })}
                  </p>
                  <div className="lang-row">
                    <span className="on">Bahasa Melayu</span>
                    <span>English</span>
                    <span>中文</span>
                    <span>தமிழ்</span>
                  </div>
                </Mock>
              </Tile>
            </div>
          </div>
        </section>

        {/* What works: compact tiles */}
        <section className="sec">
          <div className="inner">
            <Head strong={{ ms: "Apa yang berfungsi hari ini.", en: "What works today." }} soft={{ ms: "Semuanya di pautan ini, tanpa log masuk.", en: "All of it at this link, with no sign-in." }} />
            <ul className="works">
              {WORKS.map((x) => (
                <li key={x.text.en}>
                  <span className="works-ico"><Glyph name={x.art} size={34} stroke={1.6} /></span>
                  <span>{L(x.text)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Built on ILMU: three models and the cost, in one panel */}
        <section className="sec">
          <div className="inner">
            <Head strong={{ ms: "Dibina dengan ILMU.", en: "Built on ILMU." }} soft={{ ms: "API ILMU daripada YTL AI Labs, dibina untuk pertuturan dan bahasa Malaysia.", en: "The ILMU API from YTL AI Labs, built for Malaysian speech and language." }} />
            <div className="panel ilmu">
              {MODELS.map((x) => (
                <div key={x.id}>
                  <p className="tile-eyebrow">{x.id}</p>
                  <h3 className="tile-title">{L(x.body).split(". ")[0]}.</h3>
                  <p className="tile-body">{L(x.body).split(". ").slice(1).join(". ")}</p>
                </div>
              ))}
              <div className="cost">
                <p className="tile-eyebrow">{L({ ms: "Kos", en: "Cost" })}</p>
                <p className="bs-value">RM 0.06</p>
                <p className="tile-body">
                  {L({
                    ms: "untuk lima minit mendengar. Cukup murah untuk percuma bagi murid. Jika ILMU tidak tersedia, aplikasi terus dengan suara telefon sendiri.",
                    en: "for five minutes of listening. Cheap enough to be free for pupils. If ILMU is unavailable, the app carries on with the phone's own voice.",
                  })}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How it compares: one plain table, sourced rows only */}
        <section className="sec">
          <div className="inner">
            <Head strong={{ ms: "Bagaimana ia berbeza.", en: "How it compares." }} soft={{ ms: "Ada aplikasi yang mendengar, ada yang berbahasa Melayu. Baca Kuat melakukan kedua-duanya, boleh digunakan hari ini, dan menunjukkan kepada ibu bapa, penjaga, guru dan pelajar apa yang perlu dilatih seterusnya.", en: "Some apps listen, some speak Malay. Baca Kuat does both, is ready to use today, and shows parents, carers, teachers and learners what to practise next." }} />
            <div className="panel compare-wrap">
              <table className="compare">
                <thead>
                  <tr>
                    <th scope="col"></th>
                    <th scope="col">{L({ ms: "Mendengar bacaan", en: "Listens to reading" })}</th>
                    <th scope="col">Bahasa Melayu</th>
                    <th scope="col">{L({ ms: "Menunjukkan apa yang perlu dilatih seterusnya", en: "Shows what to practise next" })}</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARE.map((x) => (
                    <tr key={x.name} className={x.name === "Baca Kuat" ? "us" : ""}>
                      <th scope="row">
                        {x.url ? (
                          <a href={x.url} target="_blank" rel="noopener noreferrer">{x.name}</a>
                        ) : (
                          x.name
                        )}
                        {x.note && <span className="cmp-note">{L(x.note)}</span>}
                      </th>
                      <td>{L(x.listens)}</td>
                      <td>{L(x.malay)}</td>
                      <td>{L(x.parent)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="tiny shelf-note" style={{ marginTop: 12 }}>
              {L({ ms: "Daripada halaman setiap produk, Disember 2026. Nama produk lain hanya untuk perbandingan; tiada kaitan dengan Baca Kuat.", en: "From each product's own pages, December 2026. Other products are named only to compare; none is connected with Baca Kuat." })}
            </p>
          </div>
        </section>

        {/* The learning system: one large panel, then the rules as a compact grid */}
        <section className="sec">
          <div className="inner">
            <Head
              strong={{ ms: "Sistem pembelajaran.", en: "The learning system." }}
              soft={{ ms: trf("{levels} levels and {cards} fixed, checked cards. The AI never makes up what a child reads.", "{levels} tahap dan {cards} kad tetap yang disemak. AI tidak mereka apa yang anak baca.", { levels: rungs.length, cards }), en: trf("{levels} levels and {cards} fixed, checked cards. The AI never makes up what a child reads.", "", { levels: rungs.length, cards }) }}
            />
            <div className="panel levels">
              {LADDER_GROUPS.map((g) => {
                const list = rungs.map((r, i) => ({ r, n: i + 1 })).filter(({ r }) => g.units.includes(r.unit));
                if (!list.length) return null;
                return (
                  <div key={g.title.en} className="lv">
                    <p className="tile-eyebrow">{trf("Levels {from} to {to}", "Tahap {from} hingga {to}", { from: list[0].n, to: list[list.length - 1].n })}</p>
                    <h3 className="tile-title">{L(g.title)}</h3>
                    <p className="tile-body">{L(g.body)}</p>
                    <ul>
                      {list.map(({ r }) => (
                        <li key={r.id}>{loc(r.name, uiLang())}</li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
            <div className="rule-grid">
              {RULES_TEXT.map((x) => (
                <div key={x.title.en}>
                  <h3>{L(x.title)}</h3>
                  <p>{L(x.body)}</p>
                </div>
              ))}
            </div>
            <div className="research">
              <h3>{L({ ms: "Kajian di sebalik sistem ini", en: "Research behind it" })}</h3>
              <ol>
                {RESEARCH.map((x) => (
                  <li key={x.cite}>
                    <b>{L(x.what)}.</b>{" "}
                    {x.url ? (
                      <a href={x.url} target="_blank" rel="noopener noreferrer">{x.cite}</a>
                    ) : (
                      x.cite
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* How it helps: a centred icon row */}
        <section className="sec">
          <div className="inner">
            <Head center strong={{ ms: "Bagaimana ia membantu.", en: "How it helps." }} soft={{ ms: "Latihan kecil, setiap hari, dengan maklum balas yang jelas.", en: "Small practice, every day, with clear feedback." }} />
            <div className="icon-row">
              {HELP_ICONS.map((x) => (
                <div key={x.title.en}>
                  <span className="ir-art"><Glyph name={x.art} size={48} stroke={1.6} /></span>
                  <h3>{L(x.title)}</h3>
                  <p>{L(x.body)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Planned: a big statement tile, the partners tile, then the rest */}
        <section className="sec">
          <div className="inner">
            <Head strong={{ ms: "Dirancang.", en: "Planned." }} soft={{ ms: "Ke mana Baca Kuat boleh pergi. Idea sahaja; tiada satu pun di bawah dibina lagi.", en: "Where Baca Kuat could go. Ideas only; none of this is built yet." }} />
            <div className="bento">
              <Tile cls="span-2 feature" eyebrow={L(malayFirst.title)} title={L({ ms: "Tiada Bahasa Melayu di Duolingo.", en: "There is no Malay on Duolingo." })} body={L(malayFirst.body)}>
                <div className="bm-art" aria-hidden="true">
                  <span className="bm-label">Duolingo</span>
                  <span className="bm-row off">Bahasa Indonesia</span>
                  <span className="bm-label">Baca Kuat</span>
                  <span className="bm-row on">Bahasa Melayu</span>
                </div>
              </Tile>
              {partners && (
                <Tile eyebrow={L({ ms: "Dirancang", en: "Planned" })} title={L(partners.title)} body={L(partners.body)}>
                  <div className="vouchers" aria-label={tr("Placeholder rewards", "Contoh ganjaran")}>
                    {PLACEHOLDER_REWARDS.map((v) => (
                      <span key={v.value + v.what.en} className="voucher-chip">
                        <b>{v.value}</b>
                        <span>{L(v.what)}</span>
                        <em>{tr("Example", "Contoh")}</em>
                      </span>
                    ))}
                  </div>
                </Tile>
              )}
            </div>
            <div className="plan-list">
              {restPlans.map((b) => (
                <div key={b.title.en}>
                  <h3>{L(b.title)}</h3>
                  <p>{L(b.body)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="sec last">
          <div className="inner">
            <Head strong={{ ms: "Privasi.", en: "Privacy." }} soft={{ ms: "Tiada rakaman disimpan. Tiada akaun.", en: "No audio stored. No accounts." }} />
            <PrivacyText />
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

function PrivacyText() {
  return (
    <ul className="works">
      {[
        { art: "micOff", tone: "red", ms: "Tiada rakaman suara disimpan, di telefon atau di pelayan. Klip dihantar ke ILMU untuk ditukar kepada teks, kemudian dibuang.", en: "No audio is stored, on the phone or on the server. Clips go to ILMU to be turned into text, then dropped." },
        { art: "phone", tone: "blue", ms: "Profil disimpan di telefon ini sahaja: nama panggilan dan gambar haiwan. Tiada e-mel, tiada nama penuh.", en: "Profiles stay on this phone: a nickname and an animal picture. No email, no full name." },
        { art: "school", tone: "indigo", ms: "Jika anda sertai kelas, pelayan hanya menyimpan kod kelas, nama panggilan, gambar, tahap, minit, kiraan kad dan kekeliruan.", en: "If you join a class, the server keeps only the class code, nickname, picture, level, minutes, card counts and confusions." },
        { art: "trash", tone: "gray", ms: "Butang \"Padam semua data\" dalam ruang ibu bapa memadam telefon dan rekod kelas anak.", en: "The \"Delete all data\" button in the parent area wipes the phone and the child's class record." },
        { art: "shield", tone: "green", ms: "Tiada analitik, tiada skrip pihak ketiga, tiada kuki.", en: "No analytics, no third-party scripts, no cookies." },
      ].map((x) => (
        <li key={x.en} style={{ fontWeight: 400 }}>
          <span className="works-ico"><Glyph name={x.art} size={34} stroke={1.6} /></span>
          <span>{L(x)}</span>
        </li>
      ))}
    </ul>
  );
}

/** A legal page laid out like apple.com's: title, date, a short lead, contents, then numbered sections in one column. */
function LegalDoc({ title, lead, sections, footer }: { title: string; lead: Two; sections: { h: Two; p: Two[] }[]; footer?: React.ReactNode }) {
  return (
    <div className="shell legal">
      <TopBar title={title} back="/" end={<LangToggle />} />
      <main className="doc">
        <p className="doc-eyebrow">Baca Kuat</p>
        <h1 className="doc-title">{title}</h1>
        <p className="doc-date">{L({ ms: "Dikemas kini 8 Disember 2026", en: "Updated 8 December 2026" })}</p>
        <p className="doc-lead">{L(lead)}</p>
        <nav className="doc-toc" aria-label={L({ ms: "Kandungan", en: "Contents" })}>
          <p className="doc-toc-h">{L({ ms: "Dalam halaman ini", en: "On this page" })}</p>
          <ol>
            {sections.map((x, i) => (
              <li key={x.h.en}>
                <a href={`#s${i + 1}`}>{L(x.h)}</a>
              </li>
            ))}
          </ol>
        </nav>
        {sections.map((x, i) => (
          <section key={x.h.en} id={`s${i + 1}`} className="doc-sec">
            <h2>{L(x.h)}</h2>
            {x.p.map((q) => (
              <p key={q.en}>{L(q)}</p>
            ))}
          </section>
        ))}
        {footer}
      </main>
      <Footer />
    </div>
  );
}

const POLICY: { h: Two; p: Two[] }[] = [
  {
    h: { ms: "Apa yang disimpan di telefon", en: "What is kept on the phone" },
    p: [
      {
        ms: "Nama panggilan anak (nama pertama sahaja, paling banyak 12 huruf), gambar haiwan yang dipilih, kemajuan membaca (kad yang dibaca, kotak ulang kaji, hari, minit, bintang dan pelekat) dan tetapan anda.",
        en: "Your child's nickname (first name only, at most 12 letters), the animal picture chosen, reading progress (cards read, review boxes, days, minutes, stars and stickers) and your settings.",
      },
      {
        ms: "Semuanya disimpan dalam storan pelayar di peranti ini sahaja. Ia tidak dihantar ke mana-mana kecuali anda menyertai kelas.",
        en: "All of it is kept in the browser's storage on this device only. It is not sent anywhere unless you join a class.",
      },
    ],
  },
  {
    h: { ms: "Apa yang disimpan di pelayan", en: "What is kept on the server" },
    p: [
      {
        ms: "Hanya jika ibu bapa memasukkan kod kelas: kod kelas, nombor rawak profil, nama panggilan, nombor gambar, tahap, minit, bilangan sesi, bilangan perkataan yang anak boleh baca, kiraan kekeliruan dan hari terakhir berlatih. Tiada nama penuh, tiada e-mel, tiada nombor telefon.",
        en: "Only if a parent enters a class code: the class code, a random profile number, the nickname, picture number, level, minutes, number of sessions, number of words the child can read, confusion counts and the last day practised. No full name, no email, no phone number.",
      },
      {
        ms: "Untuk guru: nama kelas, dan pautan peribadi guru dalam bentuk berkod yang tidak boleh dibaca semula (bukan pautan itu sendiri).",
        en: "For teachers: the class name, and the private teacher link in a scrambled form that cannot be turned back into the link.",
      },
    ],
  },
  {
    h: { ms: "Suara anak", en: "Your child's voice" },
    p: [
      {
        ms: "Setiap rakaman dihantar sekali, melalui pelayan kami, kepada ILMU (YTL AI Labs) untuk ditukar kepada teks, kemudian dibuang. Baca Kuat tidak menyimpan sebarang rakaman, di telefon atau di pelayan. Teks yang kembali digunakan di telefon untuk menanda perkataan dan tidak disimpan di pelayan.",
        en: "Each recording is sent once, through our server, to ILMU (YTL AI Labs) to be turned into text, then dropped. Baca Kuat keeps no recordings, on the phone or on the server. The text that comes back is used on the phone to mark the words and is not kept on the server.",
      },
      {
        ms: "Jika ILMU tidak tersedia dan aplikasi menggunakan pengecam suara pelayar, pelayar anda mungkin menghantar suara kepada penyedianya sendiri, mengikut dasar mereka.",
        en: "If ILMU is unavailable and the app uses the browser's speech recognition, your browser may send the voice to its own provider, under that provider's policy.",
      },
    ],
  },
  {
    h: { ms: "Nota ibu bapa", en: "The parent note" },
    p: [
      {
        ms: "Model teks ILMU hanya menerima nombor dan nombor kad, contohnya 5 dibaca, 4 betul, dan kekeliruan b dan d. Nama anak ditambah di telefon selepas itu dan tidak pernah dihantar.",
        en: "ILMU's text model receives only numbers and card numbers, for example 5 read, 4 right, and a b and d confusion. The child's name is added on the phone afterwards and is never sent.",
      },
    ],
  },
  {
    h: { ms: "Had penggunaan dan log teknikal", en: "Usage limits and technical logs" },
    p: [
      {
        ms: "Untuk had perbelanjaan harian, pelayan mengira permintaan bagi setiap alamat IP dalam memori sahaja; ia tidak ditulis ke storan. Jumlah harian (saat mendengar, aksara suara dan bilangan nota) disimpan tanpa alamat IP selama tiga hari.",
        en: "For the daily spending limits, the server counts requests per IP address in memory only; this is not written to storage. Daily totals (seconds of listening, characters of speech and number of notes) are kept without IP addresses for three days.",
      },
      {
        ms: "Cloudflare, yang menjadi hos laman ini, menyimpan log teknikal permintaan untuk beberapa hari bagi menjalankan dan membaiki perkhidmatan.",
        en: "Cloudflare, which hosts the site, keeps technical request logs for a few days to run and fix the service.",
      },
    ],
  },
  {
    h: { ms: "Kanak-kanak", en: "Children" },
    p: [
      {
        ms: "Tiada akaun, tiada e-mel dan tiada log masuk. Ibu bapa mengawal semuanya dalam ruang ibu bapa, yang dikunci dengan butang tekan dan tahan. Tiada iklan, tiada analitik dan tiada kuki.",
        en: "No accounts, no email and no login. Parents control everything in the parent area, which is locked with a press-and-hold button. No ads, no analytics and no cookies.",
      },
    ],
  },
  {
    h: { ms: "Berapa lama, dan cara memadam", en: "How long, and how to delete" },
    p: [
      {
        ms: "Data di telefon kekal sehingga anda memadamnya. Rekod kelas kekal sehingga ibu bapa memadamnya. Prototaip ini mungkin ditutup selepas pertandingan, dan datanya bersama.",
        en: "Data on the phone stays until you delete it. Class records stay until a parent deletes them. This prototype may be taken down after the competition, and its data with it.",
      },
      {
        ms: "Dalam ruang ibu bapa, butang \"Padam semua data\" memadam profil di telefon dan rekod anak dalam kelas di pelayan.",
        en: "In the parent area, the \"Delete all data\" button removes the profiles on the phone and the child's record in the class on the server.",
      },
    ],
  },
  {
    h: { ms: "Hubungi", en: "Contact" },
    p: [
      {
        ms: "Ada soalan tentang privasi? Buka isu di repositori GitHub projek ini: github.com/harithnabilf/baca-kuat/issues.",
        en: "Questions about privacy? Open an issue on this project's GitHub repository: github.com/harithnabilf/baca-kuat/issues.",
      },
    ],
  },
];

export function Privacy() {
  useStore((s) => s.settings.ui);
  return (
    <LegalDoc
      title={t("privacyPolicy")}
      lead={{
        ms: "Baca Kuat dibina supaya menyimpan sesedikit mungkin. Tiada rakaman suara disimpan, tiada akaun, dan kemajuan anak kekal di telefon anda.",
        en: "Baca Kuat is built to keep as little as possible. No voice recordings are kept, there are no accounts, and your child's progress stays on your phone.",
      }}
      sections={POLICY}
    />
  );
}

const TERMS: { h: Two; p: Two[] }[] = [
  {
    h: { ms: "Apa itu Baca Kuat", en: "What Baca Kuat is" },
    p: [
      {
        ms: "Baca Kuat ialah prototaip pelajar yang percuma, dibina untuk ILMUcode: Jom Bina. Ia mungkin berubah, perlahan atau tidak tersedia pada bila-bila masa.",
        en: "Baca Kuat is a free student prototype built for ILMUcode: Jom Bina. It may change, slow down or be unavailable at any time.",
      },
    ],
  },
  {
    h: { ms: "Latihan, bukan ujian", en: "Practice, not a test" },
    p: [
      {
        ms: "Ia latihan membaca di rumah. Ia bukan ujian, bukan diagnosis, dan tidak menyediakan anak untuk mana-mana saringan rasmi.",
        en: "It is reading practice at home. It is not a test, not a diagnosis, and does not prepare a child for any official screening.",
      },
    ],
  },
  {
    h: { ms: "Tentang AI yang mendengar", en: "About the AI that listens" },
    p: [
      {
        ms: "AI dengar bacaan dan tandakan perkataan yang ia tidak dengar dengan jelas. Tanda oren bermaksud perkataan itu belum didengar dengan jelas, dan ia akan kembali esok. Ibu bapa boleh betulkan mana-mana tanda bila-bila masa.",
        en: "The AI listens to the reading and marks the words it did not hear clearly. An orange mark means a word was not heard clearly yet, and it comes back tomorrow. A parent can correct any mark at any time.",
      },
    ],
  },
  {
    h: { ms: "Anak dan orang dewasa", en: "Children and adults" },
    p: [
      {
        ms: "Anak berlatih dengan ibu bapa, penjaga atau guru berdekatan, yang menemani anak dan memastikan dia fokus.",
        en: "A child practises with a parent, carer or teacher nearby, who keeps them company and keeps them focused.",
      },
    ],
  },
  {
    h: { ms: "Maklumat peribadi", en: "Personal details" },
    p: [
      {
        ms: "Gunakan nama panggilan sahaja. Jangan masukkan nama penuh, nombor kad pengenalan atau maklumat peribadi lain dalam nama panggilan atau nama kelas. Lihat Dasar Privasi untuk apa yang disimpan.",
        en: "Use a nickname only. Do not put a full name, an IC number or other personal details in a nickname or class name. See the Privacy Policy for what is kept.",
      },
    ],
  },
  {
    h: { ms: "Tiada pembayaran", en: "Nothing to pay" },
    p: [
      {
        ms: "Tiada pembelian dan tiada bayaran. Ganjaran keluarga ialah contoh rekaan, bukan tawaran sebenar.",
        en: "There is nothing to buy and nothing to pay. Family rewards are made-up examples, not real offers.",
      },
    ],
  },
  {
    h: { ms: "Had harian", en: "Daily limits" },
    p: [
      {
        ms: "Penggunaan ILMU dihadkan setiap hari. Apabila had dicapai, aplikasi beralih kepada suara telefon sendiri.",
        en: "Use of ILMU is capped each day. When the cap is reached, the app switches to the phone's own voice.",
      },
    ],
  },
  {
    h: { ms: "Tiada gabungan rasmi", en: "No official link" },
    p: [
      {
        ms: "Baca Kuat tidak bergabung dengan atau disokong oleh Kementerian Pendidikan Malaysia.",
        en: "Baca Kuat is not affiliated with or endorsed by the Ministry of Education Malaysia.",
      },
    ],
  },
];

export function Terms() {
  useStore((s) => s.settings.ui);
  return (
    <LegalDoc
      title={t("terms")}
      lead={{
        ms: "Terma ringkas untuk menggunakan Baca Kuat. Dengan menggunakan laman ini, anda bersetuju dengan perkara di bawah.",
        en: "Short terms for using Baca Kuat. By using this site, you agree to the points below.",
      }}
      sections={TERMS}
    />
  );
}

export function Planned() {
  useStore((s) => s.settings.ui);
  return (
    <div className="shell">
      <TopBar title={t("plannedPages")} back="/" end={<LangToggle />} />
      <main className="main stack-lg">
        <div className="stack">
          <span className="tag-planned">Dirancang / Planned</span>
          <h1 className="headline">{t("plannedPages")}</h1>
          <p className="muted">{L({ ms: "Halaman ini menerangkan idea sahaja. Tiada satu pun yang di bawah dibina dalam prototaip ini.", en: "This page describes ideas only. Nothing below is built in this prototype." })}</p>
        </div>
        {PLANNED.map((b) => (
          <section key={b.title.en} className="card stack">
            <div className="row between wrap">
              <h2 className="title">{L(b.title)}</h2>
              <span className="tag-planned">Dirancang / Planned</span>
            </div>
            <p className="body-text">{L(b.body)}</p>
          </section>
        ))}
      </main>
      <Footer />
    </div>
  );
}
