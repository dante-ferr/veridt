import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useSessionStore } from "@/stores/session-store";

type OrganizationContextState = {
  organizationId: string | null;
  membershipLost: boolean;
  setOrganizationId: (organizationId: string | null) => void;
  leaveLostOrganization: () => void;
};

export const useOrganizationContextStore = create<OrganizationContextState>()(
  persist(
    (set) => ({
      organizationId: null,
      membershipLost: false,
      setOrganizationId: (organizationId) =>
        set({ organizationId, membershipLost: false }),
      leaveLostOrganization: () =>
        set({ organizationId: null, membershipLost: true }),
    }),
    {
      name: "veridt-organization-context",
      storage: createJSONStorage(() => sessionStorage),
      partialize: ({ organizationId }) => ({ organizationId }),
    },
  ),
);

useSessionStore.subscribe(({ status }) => {
  if (status === "anonymous") {
    useOrganizationContextStore.getState().setOrganizationId(null);
  }
});
