import { uiLang, t } from "../i18n";
import { setState, useStore } from "../store";
import { Footer, Icon, Link, TopBar } from "../ui";

type Two = { ms: string; en: string };
const L = (x: Two) => (uiLang() === "en" ? x.en : x.ms);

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

export function LangToggle() {
  const ui = useStore((s) => s.settings.ui);
  return (
    <button
      className="btn ghost"
      aria-label={ui === "ms" ? "Switch to English" : "Tukar ke Bahasa Melayu"}
      onClick={() => setState((s) => void (s.settings.ui = ui === "ms" ? "en" : "ms"))}
    >
      {ui === "ms" ? "EN" : "BM"}
    </button>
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
                ms: "Pada 2025, 48,636 murid Tahun Satu masih belum menguasai kemahiran membaca, menulis dan mengira. Kemajuan sudah perlahan: berkurang 1,041 orang sahaja berbanding tahun sebelumnya.",
                en: "In 2025, 48,636 Year One pupils had still not mastered reading, writing and counting. Progress has slowed: down by only 1,041 on the year before.",
              })}
            </p>
            <p className="small muted body-text">
              {L({
                ms: "Sumber: Timbalan Menteri Pendidikan di Dewan Rakyat, 28 Oktober 2026 (The Star). Sesi persekolahan 2027 bermula 4 Januari, jadi cuti Disember ialah masa untuk berlatih di rumah.",
                en: "Source: Deputy Education Minister in the Dewan Rakyat, 28 October 2026 (The Star). The 2027 school year starts on 4 January, so the December holiday is the time to practise at home.",
              })}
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
              ].map((x, i) => (
                <li key={x.title.en} className="step">
                  <span className="step-n" aria-hidden="true">{i + 1}</span>
                  <h3 className="title">{L(x.title)}</h3>
                  <p className="muted">{L(x.body)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="alt">
          <div className="inner stack">
            <h2 className="headline">{L({ ms: "Untuk siapa", en: "Who it is for" })}</h2>
            <ul className="status-list">
              <li><span className="ok-dot">1</span><span>{L({ ms: "Ibu bapa dengan anak berumur 5 hingga 8 tahun yang masih belajar membaca.", en: "Parents with a child aged 5 to 8 who is still learning to read." })}</span></li>
              <li><span className="ok-dot">2</span><span>{L({ ms: "Guru yang mahu melihat anak tangga dan kekeliruan kelas, melalui kod kelas.", en: "Teachers who want to see their class's rungs and confusions, through a class code." })}</span></li>
              <li><span className="ok-dot">3</span><span>{L({ ms: "Sesiapa yang belajar Bahasa Melayu, termasuk pelajar antarabangsa: hidupkan \"Saya belajar Bahasa Melayu\" untuk melihat maksud dalam bahasa Inggeris.", en: "Anyone learning Malay, including international students: switch on \"I am learning Malay\" to see English meanings." })}</span></li>
            </ul>
          </div>
        </section>

        <section>
          <div className="inner stack">
            <h2 className="headline">{L({ ms: "Apa yang berfungsi hari ini", en: "What works today" })}</h2>
            <ul className="status-list">
              {[
                { ms: "Sesi membaca: mod dengar-dan-sebut dan mod AI mendengar", en: "Reading sessions: listen-and-say mode and AI listening mode" },
                { ms: "Nota ibu bapa dalam BM, Inggeris, Cina dan Tamil, dengan butang bacakan", en: "Parent note in BM, English, Chinese and Tamil, with read aloud" },
                { ms: "Anak tangga, semakan penempatan dan ulang kaji berjadual", en: "Ladder, placement check and spaced review" },
                { ms: "Bintang, album pelekat dan rangkaian hari", en: "Stars, sticker album and day streak" },
                { ms: "Profil tanpa e-mel (hingga 4 anak), mod cerah dan gelap", en: "Profiles with no email (up to 4 children), light and dark mode" },
                { ms: "Kod kelas dan paparan guru", en: "Class code and teacher view" },
                { ms: "Ganjaran keluarga (contoh rekaan) untuk 5 hari membaca seminggu", en: "Family rewards (made-up examples) for reading 5 days a week" },
                { ms: "Masih berfungsi jika ILMU tidak tersedia: suara pelayar, kemudian tekanan ibu bapa", en: "Still works if ILMU is unavailable: browser speech, then parent taps" },
              ].map((x) => (
                <li key={x.en}><span className="ok-dot">✓</span><span>{L(x)}</span></li>
              ))}
            </ul>
            <h3 className="title" style={{ marginTop: 32 }}>{L({ ms: "Dirancang, belum dibina", en: "Planned, not built" })}</h3>
            <p className="muted small">{L({ ms: "Idea sahaja. Tiada satu pun di bawah dibina dalam prototaip ini.", en: "Ideas only. None of these is built in this prototype." })}</p>
            <ul className="plan-grid">
              {PLANNED.map((b) => (
                <li key={b.title.en}>
                  <span className="plan-dot" aria-hidden="true" />
                  <div>
                    <h4>{L(b.title)}</h4>
                    <p className="muted small">{L(b.body)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="alt">
          <div className="inner stack">
            <h2 className="headline">{L({ ms: "Cara ia dibina", en: "How it was built" })}</h2>
            <p className="body-text">
              {L({
                ms: "Kod ditulis oleh Claude Opus (Anthropic) daripada spesifikasi yang dirancang bersama Claude. Aplikasi ini berjalan di atas API ILMU daripada YTL AI Labs: ilmu-asr-v4.2 untuk mendengar, ilmu-tts-v2.1 untuk suara perlahan, dan ilmu-mini-v3.3 untuk menulis semula nota ibu bapa. Kad bacaan ialah kandungan tetap yang disemak. AI hanya mendengar dan menanda; ia tidak berbual dengan anak.",
                en: "The code was written by Claude Opus (Anthropic) from a spec planned with Claude. The app runs on the ILMU API from YTL AI Labs: ilmu-asr-v4.2 to listen, ilmu-tts-v2.1 for the slow voice and ilmu-mini-v3.3 to reword the parent note. The reading cards are fixed, checked content. The AI only listens and marks; it never chats with the child.",
              })}
            </p>
            <p className="body-text muted small">
              {L({
                ms: "Sumber terbuka: github.com/harithnabilf/baca-kuat",
                en: "Open source: github.com/harithnabilf/baca-kuat",
              })}
            </p>
          </div>
        </section>

        <section>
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
        { ms: "Jika anda sertai kelas, pelayan hanya menyimpan kod kelas, nama panggilan, gambar, anak tangga, minit, kiraan kad dan kekeliruan.", en: "If you join a class, the server keeps only the class code, nickname, picture, rung, minutes, card counts and confusions." },
        { ms: "Butang \"Padam semua data\" dalam ruang ibu bapa memadam telefon dan rekod kelas anak.", en: "The \"Delete all data\" button in the parent area wipes the phone and the child's class record." },
        { ms: "Tiada analitik, tiada skrip pihak ketiga, tiada kuki.", en: "No analytics, no third-party scripts, no cookies." },
      ].map((x) => (
        <li key={x.en}><span className="ok-dot">✓</span><span>{L(x)}</span></li>
      ))}
    </ul>
  );
}

export function Privacy() {
  useStore((s) => s.settings.ui);
  return (
    <div className="shell">
      <TopBar title={t("privacy")} back="/" end={<LangToggle />} />
      <main className="main stack-lg">
        <h1 className="headline">{t("privacy")}</h1>
        <PrivacyText />
        <p className="muted small">{t("footer")}</p>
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
