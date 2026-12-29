import { getCollectionHosts, getCustodianCollectionHosts } from "../collectionHosts";
import {
  getAdminCollectionList,
  getCollections,
  getCustodianCollections,
  getUserCollections,
} from "../collections";
import { getConceptSets } from "../conceptSets";
import { getCustodian, getCustodians } from "../custodians";
import { getFeatureFlags, getFeatureOverrides } from "../features";
import { getNetworkCustodians, getNetworks } from "../networks";
import { getCodeStats } from "../omop";
import { getUsersList } from "../users";
import { getWorkgroups } from "../workgroups";

jest.mock("@/server/api", () => {
  const ErrorMode = { THROW: "throw", RESULT: "result" };
  return {
    ErrorMode,
    apiGet: jest.fn(
      async (_token: string, _path: string, opts?: { errorMode?: string }) => {
        if (opts?.errorMode === ErrorMode.RESULT)
          return { data: null, error: { text: "boom", code: 500 } };
        throw new Error("boom");
      },
    ),
  };
});

jest.mock("@/server/session", () => ({
  requireSession: jest.fn().mockResolvedValue({ token: "a-token" }),
}));

// Hand-maintained: a new cached reader in src/server/data/ needs adding here.
const cachedReaders: [string, () => Promise<unknown>][] = [
  ["getCollectionHosts", () => getCollectionHosts()],
  ["getCustodianCollectionHosts", () => getCustodianCollectionHosts("cust-1")],
  ["getUserCollections", () => getUserCollections()],
  ["getCollections", () => getCollections()],
  ["getAdminCollectionList", () => getAdminCollectionList()],
  ["getCustodianCollections", () => getCustodianCollections("cust-1")],
  ["getConceptSets", () => getConceptSets()],
  ["getCustodians", () => getCustodians()],
  ["getCustodian", () => getCustodian("cust-1")],
  ["getFeatureFlags", () => getFeatureFlags()],
  ["getFeatureOverrides", () => getFeatureOverrides()],
  ["getNetworks", () => getNetworks()],
  ["getNetworkCustodians", () => getNetworkCustodians(7)],
  ["getCodeStats", () => getCodeStats()],
  ["getUsersList", () => getUsersList()],
  ["getWorkgroups", () => getWorkgroups()],
];

describe("cached readers", () => {
  it.each(cachedReaders)(
    "%s throws when the API errors, so the error isn't cached",
    async (_name, call) => {
      await expect(call()).rejects.toThrow("boom");
    },
  );
});
