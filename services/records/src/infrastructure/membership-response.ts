import {
  MembershipUnavailable,
  type OrganizationRole,
} from "../application/membership";

export type MembershipResponse = {
  httpStatus: number;
  role: unknown;
};

// 200 with a known role is a member, 404 is "not a member"; anything else means the lookup failed.
export function roleForResponse({
  httpStatus,
  role,
}: MembershipResponse): OrganizationRole | null {
  if (httpStatus === 404) return null;
  if (
    httpStatus === 200 &&
    (role === "admin" || role === "employee" || role === "consultant")
  )
    return role;
  throw new MembershipUnavailable();
}
