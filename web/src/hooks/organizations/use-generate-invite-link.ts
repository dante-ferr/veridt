import { useMutation } from "@tanstack/react-query";
import { generateMockInviteLink } from "@/services/mocks/organization-mock-dev-tools";

export function useGenerateInviteLink() {
  return useMutation({ mutationFn: generateMockInviteLink });
}
