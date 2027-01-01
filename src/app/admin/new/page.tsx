import type { Metadata } from "next";
import { requireAdminUser } from "@/lib/auth";
import { getDataSourceMode } from "@/lib/devices";
import { isSupabaseConfigured } from "@/lib/env";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { DeviceForm } from "@/components/admin/DeviceForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Add Device",
};

export default async function AdminNewDevicePage() {
  const user = await requireAdminUser();
  const dataSourceMode = getDataSourceMode();

  return (
    <>
      <AdminHeader
        userEmail={user.email ?? "owner"}
        dataSourceMode={dataSourceMode}
        showAddButton={false}
      />
      <DeviceForm mode="create" storageEnabled={isSupabaseConfigured()} />
    </>
  );
}
