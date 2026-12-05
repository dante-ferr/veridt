import { create } from "zustand";
import { useSessionStore } from "@/stores/session-store";

type OrganizationContextState = {
  organizationId: string | null;
  setOrganizationId: (organizationId: string | null) => void;
};

export const useOrganizationContextStore = create<OrganizationContextState>(
  (set) => ({
    organizationId: null,
    setOrganizationId: (organizationId) => set({ organizationId }),
  }),
);

useSessionStore.subscribe(({ accessToken }) => {
  if (!accessToken) useOrganizationContextStore.getState().setOrganizationId(null);
});
