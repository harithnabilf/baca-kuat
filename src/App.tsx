import { useEffect } from "react";
import { setUiLang } from "./i18n";
import { useStore } from "./store";
import { usePath, useTheme } from "./ui";
import { Landing, Planned, Privacy, Terms } from "./screens/Landing";
import { Profiles } from "./screens/Profiles";
import { FirstTry } from "./screens/FirstTry";
import { ChildHome, Album, StartChoice } from "./screens/ChildHome";
import { Session } from "./screens/Session";
import { Story } from "./screens/Story";
import { ParentArea } from "./screens/Parent";
import { ClassView } from "./screens/Teacher";
import { setPromptsMuted, unlockAudio } from "./engines";

export default function App() {
  const settings = useStore((s) => s.settings);
  setUiLang(settings.ui);
  setPromptsMuted(!!settings.mutePrompts);
  useTheme(settings.theme);
  const path = usePath();

  useEffect(() => {
    const f = () => unlockAudio();
    window.addEventListener("pointerdown", f, { once: true });
    return () => window.removeEventListener("pointerdown", f);
  }, []);

  const seg = path.replace(/\/+$/, "").split("/").filter(Boolean);
  const [a, b, c, d] = seg;

  if (!a) return <Landing />;
  if (a === "privasi") return <Privacy />;
  if (a === "rancangan") return <Planned />;
  if (a === "terma") return <Terms />;
  if (a === "ibubapa") return <ParentArea />;
  if (a === "guru") {
    // Creating a class is a planned feature now (owner, 8 Dec): /guru opens the sample class.
    if (!b) return <ClassView code="demo" />;
    return <ClassView code={b} />;
  }
  if (a === "app") {
    if (!b) return <Profiles />;
    if (b === "baru") return <Profiles />;
    if (b === "cuba") return <FirstTry />;
    if (b === "c" && c) {
      if (!d) return <ChildHome pid={c} />;
      if (d === "mula") return <StartChoice pid={c} />;
      if (d === "baca") return <Session key={"s" + location.search} pid={c} kind="session" />;
      if (d === "semak") return <Session key="placement" pid={c} kind="placement" />;
      if (d === "album") return <Album pid={c} />;
      if (d === "cerita") return <Story pid={c} />;
    }
  }
  return <Landing />;
}
