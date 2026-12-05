import { NewStaffForm, StaffRow } from "@/components/admin/team";
import { Card, PageHeader } from "@/components/admin/ui";
import { requireSuperPage } from "@/lib/server/admin-auth";
import { listStaff } from "@/lib/server/admin-data";

export const metadata = { title: "Team" };

export default async function TeamPage() {
  const me = await requireSuperPage();
  const members = await listStaff();
  return (
    <>
      <PageHeader title="Team" description="Only super admins see this page. There's no public sign-up: every staff account is created here." />
      <div className="space-y-5">
        <Card title={`${members.length} staff account${members.length === 1 ? "" : "s"}`}>
          <div className="divide-y divide-line">
            {members.map((m) => (
              <StaffRow key={`${m.userId}-${m.level}-${m.banned}`} member={m} isMe={m.userId === me.id} />
            ))}
          </div>
        </Card>
        <Card title="Add a staff account">
          <NewStaffForm />
        </Card>
      </div>
    </>
  );
}
