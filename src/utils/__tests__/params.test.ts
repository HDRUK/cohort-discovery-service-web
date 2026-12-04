import {
  buildCollectionHostParams,
  buildCollectionParams,
  buildNetworkCustodianParams,
  buildQueryHistoryParams,
  buildWorkgroupCollectionParams,
  clampPerPage,
} from "../params";
import { CollectionHostFilter } from "@/types/collections";
import { Workgroup } from "@/types/api";

const workgroup = (id: number): Workgroup => ({ id, name: `WG${id}` }) as Workgroup;

describe("buildCollectionHostParams", () => {
  it("asks for only trashed hosts on the deleted filter", () => {
    const params = buildCollectionHostParams({
      collection_host_filter: CollectionHostFilter.DELETED,
    });

    expect(params.get("trashed")).toBe("only");
  });

  it("leaves trashed out on the all filter", () => {
    const params = buildCollectionHostParams({
      collection_host_filter: CollectionHostFilter.ALL,
    });

    expect(params.has("trashed")).toBe(false);
  });

  it("never forwards the filter name to the api", () => {
    const params = buildCollectionHostParams({
      sort: "name:asc",
      collection_host_filter: CollectionHostFilter.DELETED,
    });

    expect(params.has("collection_host_filter")).toBe(false);
    expect(params.get("sort")).toBe("name:asc");
  });
});

describe("clampPerPage", () => {
  it("keeps a page size inside the allowed range", () => {
    expect(clampPerPage(25)).toBe(25);
  });

  it("caps a page size above the maximum", () => {
    expect(clampPerPage(100000)).toBe(200);
  });

  it("drops a page size that isn't a positive number", () => {
    expect(clampPerPage("lots")).toBeUndefined();
    expect(clampPerPage(0)).toBeUndefined();
  });
});

describe("buildQueryHistoryParams", () => {
  it("strips the open tabs and the selected query", () => {
    const params = buildQueryHistoryParams({
      page: 2,
      query: "q-1",
      open_queries: ["q-1", "q-2"],
    });

    expect(params.has("query")).toBe(false);
    expect(params.has("open_queries")).toBe(false);
    expect(params.get("page")).toBe("2");
  });

  it("sends the search term as search_term, not name[]", () => {
    // name[] only matches the query name, which is often just a UUID.
    // search_term also matches the concept names users see in the query text.
    const params = buildQueryHistoryParams({ search_term: "diabetes" });

    expect(params.get("search_term")).toBe("diabetes");
    expect(params.has("name[]")).toBe(false);
  });

  it("clamps per_page", () => {
    const params = buildQueryHistoryParams({ per_page: 100000 });

    expect(params.get("per_page")).toBe("200");
  });
});

describe("buildWorkgroupCollectionParams", () => {
  const workgroups = [workgroup(3), workgroup(7)];

  it("filters by the first workgroup when none is in the URL", () => {
    const params = buildWorkgroupCollectionParams({}, workgroups);

    expect(params.get("workgroup_id")).toBe("3");
  });

  it("filters by the workgroup in the URL", () => {
    const params = buildWorkgroupCollectionParams(
      { workgroup_filter: 7 },
      workgroups,
    );

    expect(params.get("workgroup_id")).toBe("7");
  });

  it("falls back to the first workgroup when the URL names an unknown one", () => {
    const params = buildWorkgroupCollectionParams(
      { workgroup_filter: 99 },
      workgroups,
    );

    expect(params.get("workgroup_id")).toBe("3");
  });

  it("omits the workgroup filter when there are no workgroups", () => {
    const params = buildWorkgroupCollectionParams({}, []);

    expect(params.has("workgroup_id")).toBe(false);
  });
});

describe("buildCollectionParams", () => {
  it("clamps per_page", () => {
    const params = buildCollectionParams({ per_page: 100000 });

    expect(params.get("per_page")).toBe("200");
  });
});

describe("buildNetworkCustodianParams", () => {
  it("sends the search term as name[]", () => {
    const params = buildNetworkCustodianParams({ search_term: "north" });

    expect(params.get("name[]")).toBe("north");
  });

  it("sends the page and a clamped page size", () => {
    const params = buildNetworkCustodianParams({ page: 2, per_page: 100000 });

    expect(params.get("page")).toBe("2");
    expect(params.get("per_page")).toBe("200");
  });

  it("leaves out the network selection", () => {
    const params = buildNetworkCustodianParams({ network_filter: "3" });

    expect(params.toString()).toBe("");
  });
});
