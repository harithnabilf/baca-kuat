import { useRef } from "react";
import { loc, rungs } from "../../shared/curriculum";
import { uiLang, t } from "../i18n";
import { setState, useStore } from "../store";
import { Footer, Icon, Link, TopBar } from "../ui";

type Two = { ms: string; en: string };
const L = (x: Two) => (uiLang() === "en" ? x.en : x.ms);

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
  { id: "ilmu-mini-v3.3", body: { ms: "Menulis. Menulis semula nota ibu bapa dalam BM, Inggeris atau Cina daripada nombor sahaja, dan disemak sebelum dipaparkan. Nama anak tidak pernah meninggalkan telefon.", en: "Writes. Rewords the parent's note in BM, English or Chinese from numbers only, and it is checked before it is shown. The child's name never leaves the phone." } },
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
    title: { ms: "Log masuk dengan akaun sekolah", en: "Sign in with a school account" },
    body: {
      ms: "Cadangan: guru dan ibu bapa log masuk dengan akaun sekolah supaya kelas disambung sendiri. Hari ini kod kelas 6 aksara digunakan dan tiada log masuk diperlukan, supaya sesiapa boleh mencuba.",
      en: "Proposal: teachers and parents sign in with a school account so the class links up on its own. Today a 6-character class code is used and no sign-in is needed, so anyone can try it.",
    },
  },
  {
    title: { ms: "Harga", en: "Pricing" },
    body: {
      ms: "Cadangan: percuma untuk murid di sekolah Malaysia, kerana lima minit mendengar berharga kira-kira 6 sen. Langganan kecil untuk tadika swasta dan pusat tuisyen. Tiada pembayaran dalam prototaip ini.",
      en: "Proposal: free for pupils in Malaysian schools, since five minutes of listening costs about 6 sen. A small subscription for private kindergartens and tuition centres. There is no payment in this prototype.",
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

/** Top-bar buttons: light or dark, and BM or English. */
export function LangToggle() {
  const ui = useStore((s) => s.settings.ui);
  const theme = useStore((s) => s.settings.theme);
  const dark = theme === "dark" || (theme === "system" && typeof matchMedia !== "undefined" && matchMedia("(prefers-color-scheme: dark)").matches);
  return (
    <>
      <button
        className="icon-btn"
        aria-label={dark ? (ui === "ms" ? "Tukar ke mod cerah" : "Switch to light mode") : ui === "ms" ? "Tukar ke mod gelap" : "Switch to dark mode"}
        title={dark ? (ui === "ms" ? "Mod cerah" : "Light mode") : ui === "ms" ? "Mod gelap" : "Dark mode"}
        onClick={() => setState((s) => void (s.settings.theme = dark ? "light" : "dark"))}
      >
        {dark ? <Icon.sun /> : <Icon.moon />}
      </button>
      <button
        className="btn ghost"
        aria-label={ui === "ms" ? "Switch to English" : "Tukar ke Bahasa Melayu"}
        onClick={() =>
          setState((s) => {
            const next = ui === "ms" ? "en" : "ms";
            s.settings.ui = next;
            if (s.settings.lineLang === "ms" || s.settings.lineLang === "en") s.settings.lineLang = next;
          })
        }
      >
        {ui === "ms" ? "EN" : "BM"}
      </button>
    </>
  );
}

/** Section heading in the apple.com shop style: a bold lead, then a grey continuation. */
function ShelfHead({ strong, soft }: { strong: Two; soft: Two }) {
  return (
    <h2 className="shelf-h">
      <span className="strong">{L(strong)}</span> <span className="soft">{L(soft)}</span>
    </h2>
  );
}

/** A row of cards that scrolls sideways, with arrow buttons for a mouse. */
function Shelf({ label, children }: { label: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const by = (d: number) => ref.current?.scrollBy({ left: d * Math.max(280, ref.current.clientWidth * 0.75), behavior: "smooth" });
  const en = uiLang() === "en";
  return (
    <div className="shelf-wrap">
      <div className="shelf" ref={ref} role="list" aria-label={label}>
        {children}
        <span className="shelf-end" aria-hidden="true" />
      </div>
      <div className="paddles">
        <button type="button" aria-label={en ? "Previous" : "Sebelumnya"} onClick={() => by(-1)}>
          <Icon.back />
        </button>
        <button type="button" aria-label={en ? "Next" : "Seterusnya"} onClick={() => by(1)}>
          <span style={{ display: "inline-flex", transform: "scaleX(-1)" }}><Icon.back /></span>
        </button>
      </div>
    </div>
  );
}

function Tile({ eyebrow, title, body, art, big, children, tone }: { eyebrow?: string; title: React.ReactNode; body?: string; art?: string; big?: boolean; children?: React.ReactNode; tone?: "dark" | "accent" }) {
  return (
    <div className={`tile ${tone ?? ""}`} role="listitem">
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

const HOW: { eyebrow: Two; title: Two; body: Two; art: string }[] = [
  {
    eyebrow: { ms: "Huruf dan suku kata", en: "Letters and syllables" },
    title: { ms: "Dengar, sebut, tekan.", en: "Listen, say, tap." },
    body: {
      ms: "Suara ILMU menyebut \"ba, baju\". Anak menyebutnya semula, kemudian menekan suku kata yang didengar daripada tiga pilihan.",
      en: "The ILMU voice says \"ba, baju\". Your child says it back, then taps the syllable they heard out of three.",
    },
    art: "👂",
  },
  {
    eyebrow: { ms: "Perkataan dan ayat", en: "Words and sentences" },
    title: { ms: "Baca dengan kuat. AI mendengar.", en: "Read aloud. The AI listens." },
    body: {
      ms: "Perkataan yang didengar dengan jelas jadi hijau. Yang lain jadi oren, menunjukkan suku katanya, disebut perlahan dan dicuba sekali lagi. Kemudian aplikasi terus sendiri.",
      en: "Words heard clearly turn green. The rest turn orange, show their syllables, are said slowly and tried once more. Then the app moves on by itself.",
    },
    art: "📖",
  },
  {
    eyebrow: { ms: "Anak yang memandu", en: "The child leads" },
    title: { ms: "Ibu bapa hanya menemani.", en: "The parent just sits nearby." },
    body: {
      ms: "Aplikasi menyebut arahan dengan suara, jadi anak yang belum boleh membaca butang pun boleh teruskan sendiri. Ibu bapa boleh betulkan mana-mana tanda bila-bila masa.",
      en: "The app speaks its instructions, so a child who cannot read the buttons yet can carry on alone. A parent can correct any mark at any time.",
    },
    art: "🧒",
  },
  {
    eyebrow: { ms: "Selepas setiap sesi", en: "After each session" },
    title: { ms: "Satu nota untuk esok.", en: "One note for tomorrow." },
    body: {
      ms: "Apa yang dibaca, bunyi yang paling mengelirukan, dan 3 hingga 5 perkataan untuk dilatih. Dalam BM, Inggeris, Cina atau Tamil, dan boleh dibacakan.",
      en: "What was read, the sound that confused most, and 3 to 5 words to practise. In BM, English, Chinese or Tamil, and it can be read aloud.",
    },
    art: "📝",
  },
];

const HELP_TILES: { eyebrow: Two; title: Two; art: string }[] = [
  { eyebrow: { ms: "Di rumah", en: "At home" }, title: { ms: "Lima minit sehari, pada telefon yang sudah ada.", en: "Five minutes a day, on the phone you already have." }, art: "🏠" },
  { eyebrow: { ms: "Tiada meneka", en: "No guesswork" }, title: { ms: "Ibu bapa nampak perkataan mana yang perlu diulang.", en: "Parents see which words need another go." }, art: "🔍" },
  { eyebrow: { ms: "Empat bahasa", en: "Four languages" }, title: { ms: "Ibu bapa yang kurang yakin dengan BM tetap boleh membantu.", en: "Parents less sure of Malay can still help." }, art: "💬" },
  { eyebrow: { ms: "Untuk guru", en: "For teachers" }, title: { ms: "Bunyi yang mengelirukan seluruh kelas, melalui kod kelas.", en: "The sounds that confuse a whole class, through a class code." }, art: "🏫" },
];

const WHO: { eyebrow: Two; title: Two; body: Two; art: string }[] = [
  { eyebrow: { ms: "Ibu bapa", en: "Parents" }, title: { ms: "Anak 5 hingga 8 tahun yang masih belajar membaca.", en: "A child of 5 to 8 still learning to read." }, body: { ms: "Lima minit sehari di rumah. Tiada akaun, tiada e-mel.", en: "Five minutes a day at home. No account, no email." }, art: "👨‍👩‍👧" },
  { eyebrow: { ms: "Guru", en: "Teachers" }, title: { ms: "Tahap, minit dan kekeliruan setiap murid.", en: "Each pupil's level, minutes and confusions." }, body: { ms: "Melalui kod kelas 6 aksara. Tiada log masuk.", en: "Through a 6-character class code. No sign-in." }, art: "🧑‍🏫" },
  { eyebrow: { ms: "Pelajar Bahasa Melayu", en: "Learners of Malay" }, title: { ms: "Termasuk pelajar antarabangsa.", en: "Including international students." }, body: { ms: "Hidupkan \"Saya belajar Bahasa Melayu\" untuk melihat maksud dalam bahasa Inggeris.", en: "Switch on \"I am learning Malay\" to see English meanings." }, art: "🌏" },
];

const WORKS: { art: string; text: Two }[] = [
  { art: "👂", text: { ms: "Huruf dan suku kata: dengar, sebut dan tekan", en: "Letters and syllables: listen, say and tap" } },
  { art: "📖", text: { ms: "Perkataan, ayat dan petikan: AI ILMU mendengar", en: "Words, sentences and passages: the ILMU AI listens" } },
  { art: "📝", text: { ms: "Nota ibu bapa dalam BM, Inggeris, Cina dan Tamil, dibacakan", en: "Parent note in BM, English, Chinese and Tamil, read aloud" } },
  { art: "🪜", text: { ms: "14 tahap, semakan 2 minit dan ulang kaji berjarak", en: "14 levels, a 2-minute check and spaced review" } },
  { art: "⭐", text: { ms: "Bintang, album pelekat dan hari berturut", en: "Stars, sticker album and day streak" } },
  { art: "🏫", text: { ms: "Kod kelas dan paparan guru, dengan kelas contoh", en: "Class code and teacher view, with a demo class" } },
  { art: "🎁", text: { ms: "Ganjaran keluarga untuk 5 hari seminggu (contoh)", en: "Family rewards for 5 days a week (examples)" } },
  { art: "📱", text: { ms: "Tambah ke skrin utama telefon, mod cerah dan gelap", en: "Add to the phone's home screen, light and dark mode" } },
  { art: "🛟", text: { ms: "Masih berfungsi jika ILMU tidak tersedia", en: "Still works when ILMU is unavailable" } },
];

/** Placeholder rewards for the partners idea. Made-up values, no real business names. */
const PLACEHOLDER_REWARDS: { value: string; what: Two }[] = [
  { value: "RM5", what: { ms: "baucar buku cerita", en: "storybook voucher" } },
  { value: "RM3", what: { ms: "kredit kedai runcit", en: "grocery credit" } },
  { value: "50%", what: { ms: "tiket kolam keluarga", en: "family pool ticket" } },
  { value: "2", what: { ms: "kuih percuma", en: "free kuih" } },
];

export function Landing() {
  useStore((s) => s.settings.ui);
  const en = uiLang() === "en";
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
            <div className="read-card demo-card" aria-hidden="true">
              <div className="words grid">
                {["buku", "bola", "pisang", "nyamuk"].map((w, i) => (
                  <span key={w} className={`word ${i === 3 ? "try" : "good"}`} style={{ fontSize: 40, cursor: "default" }}>
                    <span className="mark">{i === 3 ? <Icon.loop /> : <Icon.tick />}</span>
                    {w}
                  </span>
                ))}
              </div>
              <p className="small muted">
                {L({
                  ms: "Hijau: AI dengar dengan jelas. Oren: AI tidak dengar dengan jelas, cuba lagi. Ibu bapa boleh betulkan bila-bila masa.",
                  en: "Green: the AI heard it clearly. Orange: the AI did not hear it clearly, so try again. A parent can correct it at any time.",
                })}
              </p>
            </div>
          </div>
        </section>

        <section className="shelf-sec">
          <div className="inner">
            <ShelfHead strong={{ ms: "Cara ia berfungsi.", en: "How it works." }} soft={{ ms: "Anak yang memandu sesi. Ibu bapa menemani.", en: "The child runs the session. The parent keeps them company." }} />
          </div>
          <Shelf label={L({ ms: "Cara ia berfungsi", en: "How it works" })}>
            {HOW.map((x) => (
              <Tile key={x.title.en} eyebrow={L(x.eyebrow)} title={L(x.title)} body={L(x.body)} art={x.art} />
            ))}
          </Shelf>
        </section>

        <section className="shelf-sec">
          <div className="inner">
            <ShelfHead
              strong={{ ms: "Kenapa ini penting.", en: "Why this matters." }}
              soft={{ ms: "Membaca ialah asas untuk setiap mata pelajaran lain, dan kemajuan sudah mula perlahan.", en: "Reading is the base for every other subject, and progress has begun to stall." }}
            />
          </div>
          <Shelf label={L({ ms: "Kenapa ini penting", en: "Why this matters" })}>
            {STATS.map((x, i) => (
              <Tile key={x.value.en} eyebrow={[L({ ms: "Tahun Satu, 2025", en: "Year One, 2025" }), L({ ms: "Penurunan, 2025", en: "The fall, 2025" }), L({ ms: "Pendaftaran awal, 2027", en: "Early entry, 2027" }), L({ ms: "Bank Dunia, 2024", en: "World Bank, 2024" })][i]} title={L(x.value)} big body={L(x.label)} />
            ))}
            <Tile
              tone="dark"
              eyebrow={L({ ms: "Kenapa sekarang", en: "Why now" })}
              title={L({ ms: "Sekolah bermula 4 Januari. Disember ialah masa berlatih.", en: "School starts on 4 January. December is practice time." })}
              body={L({
                ms: "Mulai 2027 kanak-kanak boleh masuk Tahun Satu pada umur enam tahun. Pakar berkata latihan 3M perlu bermula di rumah, setiap hari.",
                en: "From 2027 children may start Year One at six. Experts say 3M practice has to start at home, every day.",
              })}
            />
          </Shelf>
          <div className="inner">
            <p className="tiny shelf-note">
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

        <section className="shelf-sec">
          <div className="inner">
            <ShelfHead strong={{ ms: "Bagaimana ia membantu.", en: "How it helps." }} soft={{ ms: "Latihan kecil, setiap hari, dengan maklum balas yang jelas.", en: "Small practice, every day, with clear feedback." }} />
          </div>
          <Shelf label={L({ ms: "Bagaimana ia membantu", en: "How it helps" })}>
            {HELP_TILES.map((x) => (
              <Tile key={x.title.en} eyebrow={L(x.eyebrow)} title={L(x.title)} art={x.art} />
            ))}
          </Shelf>
        </section>

        <section className="shelf-sec">
          <div className="inner">
            <ShelfHead
              strong={{ ms: "Sistem pembelajaran.", en: "The learning system." }}
              soft={{
                ms: `${rungs.length} tahap, ${rungs.reduce((n, r) => n + r.items.length, 0)} kad tetap yang disemak. AI tidak mereka apa yang anak baca.`,
                en: `${rungs.length} levels, ${rungs.reduce((n, r) => n + r.items.length, 0)} fixed, checked cards. The AI never makes up what a child reads.`,
              }}
            />
          </div>
          <Shelf label={L({ ms: "Tahap", en: "Levels" })}>
            {LADDER_GROUPS.map((g) => {
              const list = rungs.map((r, i) => ({ r, n: i + 1 })).filter(({ r }) => g.units.includes(r.unit));
              if (!list.length) return null;
              return (
                <Tile
                  key={g.title.en}
                  eyebrow={L({ ms: `Tahap ${list[0].n} hingga ${list[list.length - 1].n}`, en: `Levels ${list[0].n} to ${list[list.length - 1].n}` })}
                  title={L(g.title)}
                  body={L(g.body)}
                >
                  <p className="tile-list">{list.map(({ r }) => loc(r.name, uiLang())).join(" · ")}</p>
                </Tile>
              );
            })}
          </Shelf>
          <Shelf label={L({ ms: "Peraturan", en: "Rules" })}>
            {RULES_TEXT.map((x) => (
              <Tile key={x.title.en} eyebrow={L({ ms: "Peraturan", en: "Rule" })} title={L(x.title)} body={L(x.body)} />
            ))}
          </Shelf>
        </section>

        <section className="shelf-sec">
          <div className="inner">
            <ShelfHead strong={{ ms: "Untuk siapa.", en: "Who it is for." }} soft={{ ms: "Keluarga dahulu. Guru dan pelajar Bahasa Melayu juga.", en: "Families first. Teachers and learners of Malay too." }} />
          </div>
          <Shelf label={L({ ms: "Untuk siapa", en: "Who it is for" })}>
            {WHO.map((x) => (
              <Tile key={x.title.en} eyebrow={L(x.eyebrow)} title={L(x.title)} body={L(x.body)} art={x.art} />
            ))}
          </Shelf>
        </section>

        <section className="shelf-sec">
          <div className="inner">
            <ShelfHead strong={{ ms: "Apa yang berfungsi hari ini.", en: "What works today." }} soft={{ ms: "Semuanya di pautan ini, tanpa log masuk.", en: "All of it at this link, with no sign-in." }} />
            <ul className="works">
              {WORKS.map((x) => (
                <li key={x.text.en}>
                  <span className="works-art" aria-hidden="true">{x.art}</span>
                  <span>{L(x.text)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="shelf-sec">
          <div className="inner">
            <ShelfHead strong={{ ms: "Dirancang.", en: "Planned." }} soft={{ ms: "Idea sahaja. Tiada satu pun di bawah dibina dalam prototaip ini.", en: "Ideas only. None of these is built in this prototype." }} />
          </div>
          <Shelf label={L({ ms: "Dirancang", en: "Planned" })}>
            {PLANNED.map((b, i) => (
              <Tile key={b.title.en} eyebrow={L({ ms: "Dirancang", en: "Planned" })} title={L(b.title)} body={L(b.body)}>
                {i === 3 && (
                  <div className="vouchers" aria-label={en ? "Placeholder rewards" : "Contoh ganjaran"}>
                    {PLACEHOLDER_REWARDS.map((v) => (
                      <span key={v.value + v.what.en} className="voucher-chip">
                        <b>{v.value}</b>
                        <span>{L(v.what)}</span>
                        <em>{en ? "Example" : "Contoh"}</em>
                      </span>
                    ))}
                  </div>
                )}
              </Tile>
            ))}
          </Shelf>
        </section>

        <section className="shelf-sec">
          <div className="inner">
            <ShelfHead strong={{ ms: "Dibina dengan ILMU.", en: "Built on ILMU." }} soft={{ ms: "API ILMU daripada YTL AI Labs, dibina untuk pertuturan dan bahasa Malaysia.", en: "The ILMU API from YTL AI Labs, built for Malaysian speech and language." }} />
          </div>
          <Shelf label="ILMU">
            {MODELS.map((x) => (
              <Tile key={x.id} eyebrow={x.id} title={L(x.body).split(". ")[0] + "."} body={L(x.body).split(". ").slice(1).join(". ")} />
            ))}
            <Tile
              eyebrow={L({ ms: "Kos", en: "Cost" })}
              title={L({ ms: "6 sen", en: "6 sen" })}
              big
              body={L({
                ms: "untuk lima minit mendengar (kira-kira RM0.0002 sesaat). Cukup murah untuk percuma bagi murid. Jika ILMU tidak tersedia, aplikasi terus dengan suara telefon sendiri.",
                en: "for five minutes of listening (about RM0.0002 a second). Cheap enough to be free for pupils. If ILMU is unavailable, the app carries on with the phone's own voice.",
              })}
            />
          </Shelf>
        </section>

        <section className="shelf-sec last">
          <div className="inner">
            <ShelfHead strong={{ ms: "Privasi.", en: "Privacy." }} soft={{ ms: "Tiada rakaman disimpan. Tiada akaun.", en: "No audio stored. No accounts." }} />
            <PrivacyText />
            <p className="small">
              <Link to="/privasi">{t("privacyPolicy")} ›</Link>
            </p>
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
        { art: "🎙️", ms: "Tiada rakaman suara disimpan, di telefon atau di pelayan. Klip dihantar ke ILMU untuk ditukar kepada teks, kemudian dibuang.", en: "No audio is stored, on the phone or on the server. Clips go to ILMU to be turned into text, then dropped." },
        { art: "📱", ms: "Profil disimpan di telefon ini sahaja: nama panggilan dan gambar haiwan. Tiada e-mel, tiada nama penuh.", en: "Profiles stay on this phone: a nickname and an animal picture. No email, no full name." },
        { art: "🏫", ms: "Jika anda sertai kelas, pelayan hanya menyimpan kod kelas, nama panggilan, gambar, tahap, minit, kiraan kad dan kekeliruan.", en: "If you join a class, the server keeps only the class code, nickname, picture, level, minutes, card counts and confusions." },
        { art: "🗑️", ms: "Butang \"Padam semua data\" dalam ruang ibu bapa memadam telefon dan rekod kelas anak.", en: "The \"Delete all data\" button in the parent area wipes the phone and the child's class record." },
        { art: "🚫", ms: "Tiada analitik, tiada skrip pihak ketiga, tiada kuki.", en: "No analytics, no third-party scripts, no cookies." },
      ].map((x) => (
        <li key={x.en} style={{ fontWeight: 400 }}>
          <span className="works-art" aria-hidden="true">{x.art}</span>
          <span>{L(x)}</span>
        </li>
      ))}
    </ul>
  );
}

export function Privacy() {
  useStore((s) => s.settings.ui);
  return (
    <div className="shell">
      <TopBar title={t("privacyPolicy")} back="/" end={<LangToggle />} />
      <main className="main stack-lg">
        <h1 className="headline">{t("privacyPolicy")}</h1>
        <PrivacyText />
      </main>
      <Footer />
    </div>
  );
}

const TERMS: { ms: string; en: string }[] = [
  { ms: "Baca Kuat ialah prototaip pelajar yang percuma, dibina untuk ILMUcode: Jom Bina. Ia mungkin berubah, perlahan atau tidak tersedia pada bila-bila masa.", en: "Baca Kuat is a free student prototype built for ILMUcode: Jom Bina. It may change, slow down or be unavailable at any time." },
  { ms: "Ia latihan membaca di rumah. Ia bukan ujian, bukan diagnosis, dan tidak menyediakan anak untuk mana-mana saringan rasmi.", en: "It is reading practice at home. It is not a test, not a diagnosis, and does not prepare a child for any official screening." },
  { ms: "AI kadang-kadang salah dengar. Tanda oren bermaksud perkataan itu tidak didengar dengan jelas, bukan salah. Ibu bapa boleh menukar mana-mana tanda.", en: "The AI sometimes mishears. An orange mark means a word was not heard clearly, not that it was wrong. Parents can change any mark." },
  { ms: "Anak berlatih dengan ibu bapa atau penjaga berdekatan.", en: "A child practises with a parent or carer nearby." },
  { ms: "Gunakan nama panggilan sahaja. Jangan masukkan nama penuh, nombor kad pengenalan atau maklumat peribadi lain dalam nama panggilan atau nama kelas.", en: "Use a nickname only. Do not put a full name, an IC number or other personal details in a nickname or class name." },
  { ms: "Tiada pembelian dan tiada bayaran. Ganjaran keluarga ialah contoh rekaan, bukan tawaran sebenar.", en: "There is nothing to buy and nothing to pay. Family rewards are made-up examples, not real offers." },
  { ms: "Penggunaan ILMU dihadkan setiap hari. Apabila had dicapai, aplikasi beralih kepada suara telefon sendiri.", en: "Use of ILMU is capped each day. When the cap is reached, the app switches to the phone's own voice." },
  { ms: "Tidak bergabung dengan atau disokong oleh Kementerian Pendidikan Malaysia.", en: "Not affiliated with or endorsed by the Ministry of Education Malaysia." },
];

export function Terms() {
  useStore((s) => s.settings.ui);
  return (
    <div className="shell">
      <TopBar title={t("terms")} back="/" end={<LangToggle />} />
      <main className="main stack-lg">
        <h1 className="headline">{t("terms")}</h1>
        <ol className="terms">
          {TERMS.map((x) => (
            <li key={x.en}>{L(x)}</li>
          ))}
        </ol>
        <p className="muted small">{L({ ms: "Lihat juga ", en: "See also the " })}<Link to="/privasi">{t("privacyPolicy")}</Link>.</p>
      </main>
      <Footer />
    </div>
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
