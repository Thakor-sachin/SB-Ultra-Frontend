import { requireAdminUser } from "@/lib/auth";
import { getAllDevicesUncached, getDataSourceMode } from "@/lib/devices";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const user = await requireAdminUser();
  const [devices, dataSourceMode] = await Promise.all([
    getAllDevicesUncached(),
    Promise.resolve(getDataSourceMode()),
  ]);

  return (
    <>
      <AdminHeader
        userEmail={user.email ?? "owner"}
        dataSourceMode={dataSourceMode}
        showAddButton={false}
      />
      <AdminDashboardClient initialDevices={devices} />
    </>
  );
}
