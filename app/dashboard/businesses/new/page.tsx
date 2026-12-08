import { BusinessForm } from "@/components/business/business-form";
import { requirePageOwner } from "@/lib/auth/page-guards";

export const metadata = { title: "New business | SlotSync" };

export default async function NewBusinessPage() {
  await requirePageOwner();

  return (
    <div className="mx-auto max-w-xl">
      <BusinessForm />
    </div>
  );
}
