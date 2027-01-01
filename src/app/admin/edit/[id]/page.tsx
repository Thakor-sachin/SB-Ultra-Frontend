import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminUser } from "@/lib/auth";
import { getDataSourceMode, getDeviceById } from "@/lib/devices";
import { isSupabaseConfigured } from "@/lib/env";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { DeviceForm } from "@/components/admin/DeviceForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Edit Device",
};

interface AdminEditDevicePageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminEditDevicePage({
  params,
}: AdminEditDevicePageProps) {
  const user = await requireAdminUser();
  const { id } = await params;
  const device = await getDeviceById(id);

  if (!device) {
    notFound();
  }

  return (
    <>
      <AdminHeader
        userEmail={user.email ?? "owner"}
        dataSourceMode={getDataSourceMode()}
        showAddButton={false}
      />
      <DeviceForm
        mode="edit"
        initialDevice={device}
        storageEnabled={isSupabaseConfigured()}
      />
    </>
  );
}
