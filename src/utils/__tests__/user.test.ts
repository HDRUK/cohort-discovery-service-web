import { Collection, CombinedUser, User } from "@/types/api";
import { RoleName } from "@/types/roles";
import {
  checkHasNhsSdeAccess,
  checkIsAdmin,
  hasSyntheticSelection,
  isCustodianMember,
  isOnlyInDefaultWorkgroup,
  isQuotaExhausted,
} from "../user";

const userWith = (overrides: Partial<CombinedUser>) =>
  ({ workgroups: [], ...overrides }) as CombinedUser;

const collection = (pid: string, isSynthetic: boolean) =>
  ({ pid, is_synthetic: isSynthetic }) as Collection;

describe("isOnlyInDefaultWorkgroup", () => {
  it("is true for a user whose only workgroup is the default", () => {
    expect(
      isOnlyInDefaultWorkgroup(
        userWith({
          workgroups: [{ name: "DEFAULT" }],
        } as Partial<CombinedUser>),
      ),
    ).toBe(true);
  });

  it("is false for a user in another workgroup too", () => {
    expect(
      isOnlyInDefaultWorkgroup(
        userWith({
          workgroups: [{ name: "DEFAULT" }, { name: "NHS-SDE" }],
        } as Partial<CombinedUser>),
      ),
    ).toBe(false);
  });

  it("is false without a user", () => {
    expect(isOnlyInDefaultWorkgroup(null)).toBe(false);
  });
});

describe("isQuotaExhausted", () => {
  it("is true when a limited quota has nothing remaining", () => {
    expect(
      isQuotaExhausted(
        userWith({
          query_quota: { unlimited: false, remaining: 0 },
        } as Partial<CombinedUser>),
      ),
    ).toBe(true);
  });

  it("is false for an unlimited quota", () => {
    expect(
      isQuotaExhausted(
        userWith({
          query_quota: { unlimited: true, remaining: 0 },
        } as Partial<CombinedUser>),
      ),
    ).toBe(false);
  });

  it("is false without a quota", () => {
    expect(isQuotaExhausted(userWith({}))).toBe(false);
  });
});

describe("hasSyntheticSelection", () => {
  const collections = [collection("real", false), collection("fake", true)];

  it("is true when a selected collection is synthetic", () => {
    expect(hasSyntheticSelection(["real", "fake"], collections)).toBe(true);
  });

  it("is false when only real collections are selected", () => {
    expect(hasSyntheticSelection(["real"], collections)).toBe(false);
  });
});

describe("isCustodianMember", () => {
  const member = userWith({
    custodians: [{ pid: "custodian-a" }],
  } as Partial<CombinedUser>);

  it("is true for a custodian the user belongs to", () => {
    expect(isCustodianMember(member, "custodian-a")).toBe(true);
  });

  it("is false for any other custodian", () => {
    expect(isCustodianMember(member, "custodian-b")).toBe(false);
  });

  it("is false without a user", () => {
    expect(isCustodianMember(null, "custodian-a")).toBe(false);
  });
});

describe("checkIsAdmin (decides who can open the admin section)", () => {
  const withRoles = (...names: RoleName[]) =>
    ({ roles: names.map((name) => ({ name })) }) as Pick<User, "roles">;

  it("is true for a user with the admin role among others", () => {
    expect(checkIsAdmin(withRoles(RoleName.USER, RoleName.ADMIN))).toBe(true);
  });

  it("is false for a user without the admin role", () => {
    expect(checkIsAdmin(withRoles(RoleName.USER))).toBe(false);
    expect(checkIsAdmin(withRoles())).toBe(false);
  });

  it("is false without a user", () => {
    expect(checkIsAdmin(null)).toBe(false);
    expect(checkIsAdmin(undefined)).toBe(false);
  });
});

describe("checkHasNhsSdeAccess", () => {
  const inWorkgroups = (...names: string[]) =>
    userWith({
      workgroups: names.map((name) => ({ name })),
    } as Partial<CombinedUser>);

  it("is true for a member of the NHS-SDE workgroup", () => {
    expect(checkHasNhsSdeAccess(inWorkgroups("DEFAULT", "NHS-SDE"))).toBe(true);
  });

  it("ignores case and surrounding spaces in the workgroup name", () => {
    expect(checkHasNhsSdeAccess(inWorkgroups(" nhs-sde "))).toBe(true);
  });

  it("is false for users outside it, or without a user", () => {
    expect(checkHasNhsSdeAccess(inWorkgroups("DEFAULT", "NHS-SDE-TEST"))).toBe(
      false,
    );
    expect(checkHasNhsSdeAccess(null)).toBe(false);
  });
});
