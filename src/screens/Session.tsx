import { TopBar } from "../ui";
export function Session({ pid }: { pid: string; kind: "session" | "placement" }) {
  return (<div className="shell"><TopBar back={`/app/c/${pid}`} title="Baca" /><main className="main"><p className="muted">Sedang dibina.</p></main></div>);
}
