import type { Erp } from "@/lib/store";
import type { Client, ClientData } from "@/lib/types";

export type PageId = "clients" | "dashboard" | "collect" | "bookkeeping" | "journal" | "partners" | "trial" | "closing" | "client" | "settings";

export interface PageProps {
  erp: Erp;
  client: Client;
  data: ClientData;
  period: string; // YYYY-MM
  go: (page: PageId) => void;
}
