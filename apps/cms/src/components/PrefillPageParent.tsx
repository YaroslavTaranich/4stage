"use client";

import { useDocumentInfo, useField } from "@payloadcms/ui";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

export function PrefillPageParent({ path }: { path: string }) {
  const { id } = useDocumentInfo();
  const { value, setValue } = useField<number | null>({ path });
  const parentParam = useSearchParams().get("parent");
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current || id != null) return;
    initialized.current = true;
    if (!parentParam || value != null || !/^[1-9]\d*$/.test(parentParam)) return;
    const parentId = Number(parentParam);
    if (Number.isSafeInteger(parentId)) setValue(parentId);
  }, [id, parentParam, setValue, value]);

  return null;
}
