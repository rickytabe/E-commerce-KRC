import { ChangePasswordForm } from "@/components/admin/change-password";
import { Card, PageHeader } from "@/components/admin/ui";

export const metadata = { title: "Change password" };

export default function AccountPage() {
  return (
    <>
      <PageHeader title="Change password" description="Replace the temporary password you were given with one only you know." />
      <Card className="max-w-lg">
        <ChangePasswordForm />
      </Card>
    </>
  );
}
