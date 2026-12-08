import { describe, expect, it } from 'vitest'
import {
  INVITE_TTL_MS,
  can,
  inviteExpiry,
  isAcceptableOrganizationName,
  isUsable,
  leavesWithoutAdmin,
} from './organization'

const now = new Date('2026-12-07T12:00:00.000Z')

describe('role permissions', () => {
  it('lets only admins manage members', () => {
    expect(can('admin', 'manage_members')).toBe(true)
    expect(can('employee', 'manage_members')).toBe(false)
    expect(can('consultant', 'manage_members')).toBe(false)
  })

  it('keeps consultants read-only on the shared archive', () => {
    expect(can('consultant', 'read_archive')).toBe(true)
    expect(can('consultant', 'buy_credits')).toBe(false)
    expect(can('consultant', 'record_with_wallet')).toBe(false)
    expect(can('employee', 'record_with_wallet')).toBe(true)
  })
})

describe('organization name', () => {
  it('accepts 3 to 120 characters after trimming', () => {
    expect(isAcceptableOrganizationName('  Ab ')).toBe(false)
    expect(isAcceptableOrganizationName('  Abc ')).toBe(true)
    expect(isAcceptableOrganizationName('a'.repeat(121))).toBe(false)
  })
})

describe('invites', () => {
  it('expires after seven days', () => {
    expect(inviteExpiry(now).getTime() - now.getTime()).toBe(INVITE_TTL_MS)
  })

  it('is usable only while pending and not expired', () => {
    const base = { expiresAt: inviteExpiry(now), acceptedAt: null, cancelledAt: null }
    expect(isUsable(base, now)).toBe(true)
    expect(isUsable({ ...base, acceptedAt: now }, now)).toBe(false)
    expect(isUsable({ ...base, cancelledAt: now }, now)).toBe(false)
    expect(isUsable(base, inviteExpiry(now))).toBe(false)
  })
})

describe('last admin', () => {
  it('blocks removing or demoting the only admin', () => {
    expect(leavesWithoutAdmin({ targetRole: 'admin', newRole: null, adminCount: 1 })).toBe(true)
    expect(leavesWithoutAdmin({ targetRole: 'admin', newRole: 'employee', adminCount: 1 })).toBe(true)
  })

  it('allows it when another admin remains or the target is not an admin', () => {
    expect(leavesWithoutAdmin({ targetRole: 'admin', newRole: null, adminCount: 2 })).toBe(false)
    expect(leavesWithoutAdmin({ targetRole: 'admin', newRole: 'admin', adminCount: 1 })).toBe(false)
    expect(leavesWithoutAdmin({ targetRole: 'employee', newRole: null, adminCount: 1 })).toBe(false)
  })
})
