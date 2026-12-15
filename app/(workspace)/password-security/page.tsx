import PasswordSecurity from "../../../components/password-security";
import { Panel } from "../../../components/shell";
export const metadata = { title: "Password security | Kemisto Superadmin" };
export default function Page() {
  return (
    <Panel title="Password security">
      <PasswordSecurity />
    </Panel>
  );
}
