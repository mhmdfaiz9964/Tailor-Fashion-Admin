"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function CreateSaleRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/invoices/create");
  }, [router]);

  return (
    <div className="p-16 flex flex-col items-center justify-center text-slate-500 gap-3">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      <p className="text-sm font-medium">Opening Sale / Invoice Creator...</p>
    </div>
  );
}
