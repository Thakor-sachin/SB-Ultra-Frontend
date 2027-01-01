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

interface AdminNewDevicePageProps {
  searchParams: Promise<{ ai?: string; fromAi?: string }>;
}

export default async function AdminNewDevicePage({
  searchParams,
}: AdminNewDevicePageProps) {
  const [user, params] = await Promise.all([requireAdminUser(), searchParams]);
  const dataSourceMode = getDataSourceMode();

  return (
    <>
      <AdminHeader
        userEmail={user.email ?? "owner"}
        dataSourceMode={dataSourceMode}
        showAddButton={false}
      />
      <DeviceForm
        mode="create"
        storageEnabled={isSupabaseConfigured()}
        autoOpenAi={params.ai === "1"}
        consumeAiDraft={params.fromAi === "1"}
      />
    </>
  );
}
