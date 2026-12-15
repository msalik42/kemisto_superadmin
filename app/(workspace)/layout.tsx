import type { ReactNode } from "react";
import SuperadminShell from "../../components/shell";
export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return <SuperadminShell>{children}</SuperadminShell>;
}
