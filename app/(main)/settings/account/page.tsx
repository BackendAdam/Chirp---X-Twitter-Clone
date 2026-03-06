import { redirect } from "next/navigation";
import { getAccountEmail } from "@/actions/account";
import { SettingsAccountForm } from "@/components/settings/settings-account-form";

export default async function SettingsAccountPage() {
  const email = await getAccountEmail();

  if (!email) redirect("/login");

  return <SettingsAccountForm email={email} />;
}
