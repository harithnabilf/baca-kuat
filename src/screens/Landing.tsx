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

const HELPS: Two[] = [
  { ms: "Lima minit sehari di rumah, pada telefon yang keluarga sudah ada. Tiada akaun, tiada pemasangan.", en: "Five minutes a day at home, on the phone the family already has. No account, nothing to install." },
  { ms: "AI mendengar setiap perkataan, jadi latihan tidak lagi meneka: ibu bapa nampak perkataan mana yang perlu diulang.", en: "The AI listens to every word, so practice is no longer guesswork: the parent sees which words need another go." },
  { ms: "Satu nota untuk esok dalam BM, Inggeris, Cina atau Tamil, supaya ibu bapa yang kurang yakin dengan Bahasa Melayu tetap boleh membantu.", en: "One note for tomorrow in BM, English, Chinese or Tamil, so parents less confident in Bahasa Melayu can still help." },
  { ms: "Guru boleh melihat bunyi yang mengelirukan seluruh kelas melalui kod kelas, tanpa data tambahan.", en: "Teachers can see which sounds confuse the whole class through a class code, with nothing else collected." },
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
      ms: "Untuk huruf dan suku kata, suara memberi contoh dan ibu bapa menanda, kerana bunyi tunggal ialah tempat model pertuturan paling kurang tepat. Dari perkataan ke atas, AI mendengar.",
      en: "On letters and syllables the voice models the sound and the parent marks, because single sounds are where speech models are least reliable. From whole words up, the AI listens.",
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
    title: { ms: "Harga", en: "Pricing" },
    body: {
      ms: "Cadangan: percuma untuk murid di sekolah Malaysia. Langganan kecil untuk keluarga di luar sistem sekolah, pusat tuisyen dan tadika swasta. Tiada pembayaran dalam prototaip ini dan tiada borang kad.",
      en: "Proposal: free for pupils in Malaysian schools. A small subscription for families outside the school system, tuition centres and private kindergartens. There is no payment in this prototype and no card form.",
    },
  },
  {
    title: { ms: "Log masuk dengan akaun sekolah", en: "Sign in with a school account" },
    body: {
      ms: "Cadangan: guru dan ibu bapa boleh log masuk dengan akaun sekolah supaya kelas disambung secara automatik. Belum dibina. Hari ini, kod kelas 6 aksara digunakan dan tiada log masuk diperlukan, supaya sesiapa boleh mencuba.",
      en: "Proposal: teachers and parents sign in with a school account so the class links up on its own. Not built. Today a 6-character class code is used and no sign-in is needed, so anyone can try it.",
    },
  },
  {
    title: { ms: "Untuk sekolah dan kerajaan", en: "For schools and government" },
    body: {
      ms: "Cadangan: gambaran daerah tanpa nama. Contohnya, berapa ramai murid berlatih minggu ini dan bunyi mana yang paling kerap mengelirukan, tanpa nama murid. Ini hanya cadangan. Tiada perjanjian dengan mana-mana kementerian.",
      en: "Proposal: an anonymised picture of a district. For example, how many pupils practised this week and which sounds confuse most often, with no pupil names. This is a proposal only. There is no agreement with any ministry.",
    },
  },
  {
    title: { ms: "Rakan perniagaan kecil yang sebenar", en: "Real small-business partners" },
    body: {
      ms: "Cadangan: kedai buku, kedai roti dan kolam renang komuniti menaja ganjaran keluarga untuk hari berlatih. Ganjaran dalam aplikasi hari ini ialah contoh rekaan.",
      en: "Proposal: bookshops, bakeries and community pools sponsor family rewards for days practised. The rewards in the app today are made-up examples.",
    },
  },
  {
    title: { ms: "Nombor dan aplikasi telefon", en: "Numeracy and a phone app" },
    body: {
      ms: "Cadangan: tangga yang sama untuk mengira, dan aplikasi telefon yang boleh digunakan tanpa talian untuk kad yang sudah dimuat turun.",
      en: "Proposal: the same ladder for counting, and a phone app that works offline for cards already downloaded.",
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
        onClick={() => setState((s) => void (s.settings.ui = ui === "ms" ? "en" : "ms"))}
      >
        {ui === "ms" ? "EN" : "BM"}
      </button>
    </>
  );
}

export function Landing() {
  useStore((s) => s.settings.ui);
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
              <p className="small muted">{L({ ms: "Hijau: AI dengar dengan jelas. Oren: AI tidak dengar dengan jelas, cuba lagi. Ibu bapa yang memutuskan.", en: "Green: the AI heard it clearly. Orange: the AI did not hear it clearly, so try again. The parent decides." })}</p>
            </div>
          </div>
        </section>

        <section className="alt">
          <div className="inner stack">
            <h2 className="headline">{L({ ms: "Kenapa ini penting", en: "Why this matters" })}</h2>
            <p className="lead">
              {L({
                ms: "Membaca ialah asas untuk setiap mata pelajaran lain. Ramai kanak-kanak di Malaysia masih masuk dan melalui Tahun Satu tanpa asas itu, dan kemajuan sudah mula perlahan.",
                en: "Reading is the base for every other subject. Many Malaysian children still start and leave Year One without it, and progress has begun to stall.",
              })}
            </p>
            <ul className="stats">
              {STATS.map((x) => (
                <li key={x.value.en}>
                  <span className="stat-value">{L(x.value)}</span>
                  <span className="stat-label">{L(x.label)}</span>
                </li>
              ))}
            </ul>
            <div className="two-col">
              <div className="stack" style={{ gap: 10 }}>
                <h3 className="title">{L({ ms: "Kenapa sekarang", en: "Why now" })}</h3>
                <p className="muted body-text">
                  {L({
                    ms: "Bilangan murid Tahun Satu yang belum menguasai 3M turun daripada 76,762 (2023) kepada 49,677 (2024), tetapi hanya kepada 48,636 pada 2025. Mulai 2027, kanak-kanak boleh masuk Tahun Satu pada umur enam tahun, dan sasarannya menjadikannya wajib pada 2029. Lebih ramai kanak-kanak yang lebih muda akan masuk sekolah, dan pakar berkata mereka perlukan asas membaca yang lebih kukuh dahulu.",
                    en: "The number of Year One pupils who had not mastered reading, writing and counting fell from 76,762 (2023) to 49,677 (2024), but only to 48,636 in 2025. From 2027 children may start Year One at six, with a target of making that compulsory in 2029. More, younger children will start school, and experts say they first need a stronger reading foundation.",
                  })}
                </p>
                <p className="muted body-text">
                  {L({
                    ms: "Pakar pendidikan berkata latihan 3M perlu bermula di rumah, setiap hari, dan cuti sekolah ialah masanya. Sesi persekolahan 2027 bermula 4 Januari.",
                    en: "Education experts say 3M practice has to start at home, every day, and the school holidays are the time for it. The 2027 school year starts on 4 January.",
                  })}
                </p>
              </div>
              <div className="stack" style={{ gap: 10 }}>
                <h3 className="title">{L({ ms: "Bagaimana Baca Kuat membantu", en: "How Baca Kuat helps" })}</h3>
                <ul className="status-list" style={{ marginTop: 0 }}>
                  {HELPS.map((x) => (
                    <li key={x.en} className="muted body-text">{L(x)}</li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="tiny">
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

        <section>
          <div className="inner">
            <h2 className="headline">{L({ ms: "Cara ia berfungsi", en: "How it works" })}</h2>
            <ol className="steps">
              {[
                {
                  title: { ms: "Dengar, kemudian sebut", en: "Listen, then say it" },
                  body: {
                    ms: "Untuk huruf dan suku kata, suara ILMU menyebutnya perlahan-lahan dan anak mengulang. Ibu bapa tekan Bagus atau Cuba lagi.",
                    en: "For letters and syllables, a slow ILMU voice says each one and your child repeats it. You tap Bagus or Cuba lagi.",
                  },
                },
                {
                  title: { ms: "Baca dengan kuat, AI mendengar", en: "Read aloud, the AI listens" },
                  body: {
                    ms: "Dari perkataan hingga petikan, anak membaca satu kad. Perkataan yang AI dengar dengan jelas jadi hijau; yang lain jadi oren untuk dicuba lagi. Ibu bapa boleh tukar mana-mana tanda.",
                    en: "From words to short passages, your child reads a card. Words the AI heard clearly turn green; the rest turn orange to try again. You can change any mark.",
                  },
                },
                {
                  title: { ms: "Bintang dan pelekat", en: "Stars and stickers" },
                  body: {
                    ms: "Bintang untuk setiap kad, pelekat Malaysia untuk sesi pertama setiap hari, dan rangkaian hari membaca. Tiada papan markah, tiada perbandingan.",
                    en: "A star for every card, a Malaysian sticker for the first session each day, and a reading streak. No leaderboards, no comparing.",
                  },
                },
                {
                  title: { ms: "Satu nota untuk esok", en: "One note for tomorrow" },
                  body: {
                    ms: "Ibu bapa terima nota ringkas: apa yang dibaca, bunyi yang paling mengelirukan, dan 3 hingga 5 perkataan untuk dilatih. Dalam BM, Inggeris, Cina atau Tamil, dan boleh dibacakan.",
                    en: "You get a short note: what was read, the sound that confused most, and 3 to 5 words to practise. In BM, English, Chinese or Tamil, and it can be read aloud.",
                  },
                },
              ].map((x) => (
                <li key={x.title.en} className="step">
                  <h3 className="title">{L(x.title)}</h3>
                  <p className="muted">{L(x.body)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="alt">
          <div className="inner stack">
            <h2 className="headline">{L({ ms: "Cara sistem pembelajaran dibina", en: "How the learning system works" })}</h2>
            <p className="lead">
              {L({
                ms: "Setiap kad bacaan ialah kandungan tetap yang disemak. AI tidak mereka apa yang anak baca. Ia hanya mendengar, dan peraturan di bawah menentukan apa yang datang seterusnya.",
                en: "Every reading card is fixed, checked content. The AI never makes up what a child reads. It only listens, and the rules below decide what comes next.",
              })}
            </p>
            <div className="ladder-groups">
              {LADDER_GROUPS.map((g) => {
                const list = rungs.map((r, i) => ({ r, n: i + 1 })).filter(({ r }) => g.units.includes(r.unit));
                if (!list.length) return null;
                return (
                  <div key={g.title.en} className="lg">
                    <p className="lg-k">{L({ ms: `Tahap ${list[0].n} hingga ${list[list.length - 1].n}`, en: `Levels ${list[0].n} to ${list[list.length - 1].n}` })}</p>
                    <h3>{L(g.title)}</h3>
                    <p className="muted small">{L(g.body)}</p>
                    <ol>
                      {list.map(({ r, n }) => (
                        <li key={r.id}>
                          <span className="lg-n">{n}</span>
                          <span>{loc(r.name, uiLang())}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                );
              })}
            </div>
            <p className="tiny">
              {L({
                ms: `${rungs.length} tahap, ${rungs.reduce((n, r) => n + r.items.length, 0)} kad, daripada huruf vokal hingga petikan pendek dengan soalan kefahaman.`,
                en: `${rungs.length} levels, ${rungs.reduce((n, r) => n + r.items.length, 0)} cards, from the vowels to short passages with a comprehension question.`,
              })}
            </p>
            <ul className="rules">
              {RULES_TEXT.map((x) => (
                <li key={x.title.en}>
                  <h3>{L(x.title)}</h3>
                  <p className="muted">{L(x.body)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section>
          <div className="inner stack">
            <h2 className="headline">{L({ ms: "Untuk siapa", en: "Who it is for" })}</h2>
            <ul className="steps three">
              {[
                { title: { ms: "Ibu bapa", en: "Parents" }, body: { ms: "Dengan anak berumur 5 hingga 8 tahun yang masih belajar membaca. Lima minit sehari, di rumah.", en: "With a child aged 5 to 8 who is still learning to read. Five minutes a day, at home." } },
                { title: { ms: "Guru", en: "Teachers" }, body: { ms: "Lihat tahap, minit dan kekeliruan setiap murid melalui kod kelas. Tiada log masuk.", en: "See each pupil's level, minutes and confusions through a class code. No sign-in." } },
                { title: { ms: "Pelajar Bahasa Melayu", en: "Learners of Malay" }, body: { ms: "Termasuk pelajar antarabangsa: hidupkan \"Saya belajar Bahasa Melayu\" untuk melihat maksud dalam bahasa Inggeris.", en: "Including international students: switch on \"I am learning Malay\" to see English meanings." } },
              ].map((x) => (
                <li key={x.title.en} className="step">
                  <h3 className="title">{L(x.title)}</h3>
                  <p className="muted">{L(x.body)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="alt">
          <div className="inner stack">
            <h2 className="headline">{L({ ms: "Apa yang berfungsi hari ini", en: "What works today" })}</h2>
            <ul className="status-list two">
              {[
                { ms: "Sesi membaca: mod dengar-dan-sebut dan mod AI mendengar", en: "Reading sessions: listen-and-say mode and AI listening mode" },
                { ms: "Nota ibu bapa dalam BM, Inggeris, Cina dan Tamil, dengan butang bacakan", en: "Parent note in BM, English, Chinese and Tamil, with read aloud" },
                { ms: "Tahap, semakan penempatan dan ulang kaji berjadual", en: "Ladder, placement check and spaced review" },
                { ms: "Bintang, album pelekat dan rangkaian hari", en: "Stars, sticker album and day streak" },
                { ms: "Profil tanpa e-mel (hingga 4 anak), mod cerah dan gelap", en: "Profiles with no email (up to 4 children), light and dark mode" },
                { ms: "Kod kelas dan paparan guru", en: "Class code and teacher view" },
                { ms: "Ganjaran keluarga (contoh rekaan) untuk 5 hari membaca seminggu", en: "Family rewards (made-up examples) for reading 5 days a week" },
                { ms: "Masih berfungsi jika ILMU tidak tersedia: suara pelayar, kemudian tekanan ibu bapa", en: "Still works if ILMU is unavailable: browser speech, then parent taps" },
              ].map((x) => (
                <li key={x.en}>{L(x)}</li>
              ))}
            </ul>
            <h3 className="title" style={{ marginTop: 32 }}>{L({ ms: "Dirancang, belum dibina", en: "Planned, not built" })}</h3>
            <p className="muted small">{L({ ms: "Idea sahaja. Tiada satu pun di bawah dibina dalam prototaip ini.", en: "Ideas only. None of these is built in this prototype." })}</p>
            <ul className="plan-grid">
              {PLANNED.map((b) => (
                <li key={b.title.en}>
                  <h4>{L(b.title)}</h4>
                  <p className="muted small">{L(b.body)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section>
          <div className="inner stack">
            <h2 className="headline">{L({ ms: "Dibina dengan ILMU", en: "Built on ILMU" })}</h2>
            <p className="lead">
              {L({
                ms: "Baca Kuat berjalan di atas API ILMU daripada YTL AI Labs, yang dibina untuk pertuturan dan bahasa Malaysia.",
                en: "Baca Kuat runs on the ILMU API from YTL AI Labs, built for Malaysian speech and language.",
              })}
            </p>
            <ul className="rules">
              {MODELS.map((x) => (
                <li key={x.id}>
                  <h3><code>{x.id}</code></h3>
                  <p className="muted">{L(x.body)}</p>
                </li>
              ))}
            </ul>
            <p className="muted body-text">
              {L({
                ms: "Mendengar berharga kira-kira RM0.0002 sesaat, jadi lima minit mendengar kira-kira 6 sen. Itu cukup murah untuk menjadikannya percuma bagi murid. Jika ILMU tidak tersedia, aplikasi terus berfungsi dengan suara telefon sendiri, kemudian dengan tekanan ibu bapa.",
                en: "Listening costs about RM0.0002 a second, so five minutes of listening is about 6 sen. That is cheap enough to be free for pupils. If ILMU is unavailable, the app keeps working with the phone's own speech, then with parent taps.",
              })}
            </p>
            <p className="small muted">
              {L({ ms: "Kod sumber: ", en: "Source code: " })}
              <a href="https://github.com/harithnabilf/baca-kuat" target="_blank" rel="noopener noreferrer">github.com/harithnabilf/baca-kuat</a>
            </p>
          </div>
        </section>

        <section className="alt">
          <div className="inner stack">
            <h2 className="headline">{t("privacy")}</h2>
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
    <ul className="status-list">
      {[
        { ms: "Tiada rakaman suara disimpan, di telefon atau di pelayan. Klip dihantar ke ILMU untuk ditukar kepada teks, kemudian dibuang.", en: "No audio is stored, on the phone or on the server. Clips go to ILMU to be turned into text, then dropped." },
        { ms: "Profil disimpan di telefon ini sahaja: nama panggilan dan gambar haiwan. Tiada e-mel, tiada nama penuh.", en: "Profiles stay on this phone: a nickname and an animal picture. No email, no full name." },
        { ms: "Jika anda sertai kelas, pelayan hanya menyimpan kod kelas, nama panggilan, gambar, tahap, minit, kiraan kad dan kekeliruan.", en: "If you join a class, the server keeps only the class code, nickname, picture, level, minutes, card counts and confusions." },
        { ms: "Butang \"Padam semua data\" dalam ruang ibu bapa memadam telefon dan rekod kelas anak.", en: "The \"Delete all data\" button in the parent area wipes the phone and the child's class record." },
        { ms: "Tiada analitik, tiada skrip pihak ketiga, tiada kuki.", en: "No analytics, no third-party scripts, no cookies." },
      ].map((x) => (
        <li key={x.en}>{L(x)}</li>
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
