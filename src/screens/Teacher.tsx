import { TopBar } from "../ui";
export function TeacherHome() {
  return (<div className="shell"><TopBar back="/" title="Guru" /><main className="main"><p className="muted">Sedang dibina.</p></main></div>);
}
export function ClassView({ code }: { code: string }) {
  return (<div className="shell"><TopBar back="/guru" title={code} /><main className="main"><p className="muted">Sedang dibina.</p></main></div>);
}
