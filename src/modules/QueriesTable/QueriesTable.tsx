"use client";

import useQueryBuilder from "@/hooks/useQueryBuilder";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiResponse, Query, Paginated } from "@/types/api";
import {
  MRT_ExpandedState,
  MRT_RowSelectionState,
  type MRT_ColumnDef,
} from "material-react-table";
import { Grid, Paper, SkeletonProps, Typography } from "@mui/material";
import LaunchIcon from "@mui/icons-material/Launch";
import dayjs from "dayjs";
import { usePaginatedTable } from "@/hooks/usePaginatedTable";
import { formatNumber, trueKeys } from "@/utils/numbers";
import { getDatetime } from "@/utils/date";
import Link from "next/link";
import { Link as MuiLink } from "@mui/material";
import { routes } from "@/config/routes";
import Table from "@/components/Table";
import { getTotalAllTasks } from "@/utils/tasks";
import QueryResultsTable from "@/modules/QueryResultsTable";
import QueryHistoryGuidance from "@/modules/QueryHistory/QueryHistoryGuidance";
import { queryToText } from "@/utils/queryBuilder";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { routeGet } from "@/lib/routeFetch";
import { getQueryName, getQueryStatus } from "@/utils/query";
import useSearchParams from "@/hooks/useSearchParams";
import { buildQueryHistoryParams } from "@/utils/params";
import { useDefaults } from "@/providers/DefaultProvider";
import TwoPaneSwimLaneLayout from "../TwoPaneSwimLaneLayout";
import EditableText from "@/components/EditableText";
import updateQuery from "@/actions/query/updateQuery";
import { useNotify } from "@/providers/NotifyProvider";
import { QUERY_KEYS } from "@/config/tags";
import { receivedAt, setQueryDataIfNewer } from "@/utils/queryCache";
import { DEFAULT_QUERIES_PER_PAGE } from "@/config/defaults";

// cycled through by row and column position, so bars look like varied text
// but the server and browser always pick the same width for each cell
const SKELETON_BAR_WIDTHS = ["70%", "45%", "85%", "55%", "65%", "40%", "80%"];
const SKELETON_ROW_STEP = 3;

// stands in for SquareCheckbox: its 18px square (radius 6) sits 12px inside
// the 42px checkbox box, so the placeholder row is as tall as a loaded row.
// Like the checkbox, it must not shrink to fit the narrow grid cell.
const CHECKBOX_SKELETON_PROPS: SkeletonProps = {
  variant: "rounded",
  width: 18,
  height: 18,
  sx: { m: 1.5, borderRadius: 0.75, flexShrink: 0 },
};

interface QueriesTableProps {
  initialData?: Paginated<Query>;
  columnVisibility?: Record<string, boolean>;
}

const QueriesTable = ({
  initialData,
  columnVisibility = { pid: false, "mrt-row-expand": false },
}: QueriesTableProps) => {
  const defaults = useDefaults();
  const { searchParams } = useSearchParams();
  const { setSelectedDatasets } = useQueryBuilder((qb) => ({
    setSelectedDatasets: qb.setSelectedDatasets,
  }));

  const qc = useQueryClient();
  const queryKey = useMemo(
    () => QUERY_KEYS.queries(searchParams.toString()),
    [searchParams],
  );

  const notify = useNotify();

  //refactor candidate
  // - when do we show a loader (or not)
  // - when cache is invalidated, when we do a client side refresh?
  // - the SSR/CSR mix here has made this a little complex
  const [showSkeletonRefresh, setShowSkeletonRefresh] = useState(false);

  const { data: queries, isLoading } = useQuery<Paginated<Query>>({
    queryKey,
    queryFn: async () => {
      const searchParamsObject = buildQueryHistoryParams({
        page: Number(searchParams.get("page")) ?? initialData?.current_page,
        per_page: Number(searchParams.get("per_page")) ?? initialData?.per_page,
        sort: searchParams.get("sort") ?? undefined,
        search_term: searchParams.get("search_term") ?? undefined,
      });

      const res = await routeGet<ApiResponse<Paginated<Query>>>(
        routes.api.queries(searchParamsObject),
      );
      return res.data;
    },
    initialData,
    initialDataUpdatedAt: initialData && receivedAt(initialData),
    enabled: initialData !== undefined,
    staleTime: 2 * defaults.tableRefresh,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchInterval: (query) => {
      const data = query.state.data;
      const hasIncomplete =
        data?.data.filter((q) => q.tasks.some((t) => !t.completed_at))
          ?.length ?? 0 > 0;
      return hasIncomplete ? defaults.tableRefresh : false;
    },
  });
  useEffect(() => {
    if (initialData) setQueryDataIfNewer(qc, queryKey, initialData);
  }, [qc, queryKey, initialData]);

  const columns: MRT_ColumnDef<Query>[] = [
    {
      id: "pid",
      accessorKey: "pid",
      header: "Query ID",
      minSize: 80,
      maxSize: 150,
      Cell: ({ cell, row }) => {
        const pid = cell.getValue<string>();
        return (
          <MuiLink
            component={Link}
            href={{
              pathname: routes.dashboardNewQuery(undefined, pid),
              query: { query: pid },
            }}
            onClick={() => {
              setSelectedDatasets(
                row.original.tasks.map((t) => t.collection.pid),
              );
            }}
          >
            {pid}
          </MuiLink>
        );
      },
    },
    {
      accessorFn: (row) => getQueryName(row),
      header: "Query Name",
      size: 300,
      minSize: 100,
      maxSize: 300,
      Cell: ({ cell }) => cell.getValue<string>(),
    },
    {
      accessorKey: "created_at",
      header: "Started(UTC)",
      size: 190,
      minSize: 80,
      maxSize: 190,
      Cell: ({ cell }) => getDatetime(cell.getValue<string>()),
    },
    {
      id: "status",
      accessorFn: (row) => getQueryStatus(row),
      header: "Status",
      size: 160,
      minSize: 50,
      maxSize: 160,
      Cell: ({ cell }) => cell.getValue<string>().toString(),
    },
    {
      id: "total",
      header: "Total",
      size: 140,
      minSize: 50,
      maxSize: 140,
      Cell: ({ cell }) => formatNumber(cell.getValue<number>()),
      accessorFn: (row) => {
        const tasks = row.tasks || [];
        return getTotalAllTasks(tasks);
      },
    },
  ];

  const [rowSelection, setRowSelection] = useState<MRT_RowSelectionState>({});
  const [expanded, setExpanded] = useState<MRT_ExpandedState>({});
  const [renamingQueryId, setRenamingQueryId] = useState<string | null>(null);

  const selectedRows = useMemo(() => trueKeys(rowSelection), [rowSelection]);

  function openQueryResult(queryId: string): string {
    const openQueries = (searchParams.get("open_queries") || "")
      .split(/,|%2C/)
      .concat(queryId)
      .filter((q) => q !== "");
    return routes.dashboardQueryResult(queryId, openQueries);
  }

  const handleRenameQuery = async (newName: string) => {
    setRenamingQueryId(null);
    const initialDataQuery = queries?.data.find(
      (q) => q.pid === renamingQueryId,
    );

    if (
      initialDataQuery &&
      newName &&
      newName !== getQueryName(initialDataQuery)
    ) {
      await updateQuery(initialDataQuery.id, { name: newName });
      await Promise.all([
        qc.invalidateQueries({ queryKey: QUERY_KEYS.queries() }),
        qc.invalidateQueries({
          queryKey: QUERY_KEYS.query(initialDataQuery.pid),
        }),
      ]);
      notify.success("Query renamed successfully");
    }
  };

  const table = usePaginatedTable<Query>({
    // grid sizes each column from its `size`, not its content, so the
    // streaming skeleton and the loaded rows share the same column widths
    layoutMode: "grid",
    // MRT renders skeleton bars at 100px on the server, then re-sizes them
    // randomly after hydration, so they visibly jump. Pick the width from
    // the cell's position instead, which gives the same result on both.
    muiSkeletonProps: ({ row, column }) =>
      // id of the checkbox column added by useTable
      column.id === "custom-row-select"
        ? CHECKBOX_SKELETON_PROPS
        : {
            width:
              SKELETON_BAR_WIDTHS[
                (row.index * SKELETON_ROW_STEP + column.getIndex()) %
                  SKELETON_BAR_WIDTHS.length
              ],
          },
    columns,
    data: isLoading || showSkeletonRefresh ? undefined : queries?.data,
    enableSorting: false,
    rowCount: queries?.total ?? 0,
    perPageDefault: queries?.per_page ?? DEFAULT_QUERIES_PER_PAGE,
    expandFirstRow: false,
    initialState: { columnVisibility },
    enableRowSelection: true,
    manualExpanding: true,
    enableExpanding: true,
    getRowId: (row) => row?.pid,
    onRowSelectionChange: (updaterOrValue) => {
      setRowSelection((prev) => {
        const nextSelection =
          typeof updaterOrValue === "function"
            ? updaterOrValue(prev)
            : updaterOrValue;

        setExpanded(() => {
          const nextExpanded: Record<string, boolean> = {};
          for (const rowId of Object.keys(nextSelection)) {
            nextExpanded[rowId] = true;
          }
          return nextExpanded;
        });

        return nextSelection;
      });
    },
    state: {
      rowSelection,
      expanded,
    },
    renderDetailPanel: ({ row }) => (
      <Paper
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <QueryResultsTable
          initialData={row.original}
          useTableProps={{ enableRowSelection: false }}
          tableProps={{
            leftAction: {
              titleProps: {
                startIcon: (
                  <Link href={openQueryResult(row.original.pid)}>
                    <LaunchIcon sx={{ ml: 0.25, verticalAlign: "middle" }} />
                  </Link>
                ),
                title: (
                  <EditableText
                    defaultValue={getQueryName(row.original)}
                    onCommit={handleRenameQuery}
                    autoSelect
                    placeholder="Enter query name"
                    editing={renamingQueryId === row.original.pid}
                    commitOnBlur={true}
                    typographyProps={{
                      component: "span",
                      variant: "h4",
                    }}
                    textFieldProps={{
                      placeholder: "Edit query name here",
                      variant: "standard",
                      size: "small",
                      slotProps: {
                        input: {
                          sx: (theme) => ({
                            fontSize: theme.typography.h4.fontSize,
                            fontWeight: theme.typography.h4.fontWeight,
                            lineHeight: theme.typography.h4.lineHeight,
                          }),
                        },
                      },
                    }}
                  />
                ),
                subTitle: "Results",
              },
            },
            details: (
              <Grid container sx={{ pt: 1 }}>
                <Grid size={10}>
                  <Typography>
                    {queryToText(row.original.definition)}
                  </Typography>
                </Grid>
                <Grid size={1}>
                  <Typography>
                    Total{" "}
                    <b> {formatNumber(getTotalAllTasks(row.original.tasks))}</b>
                  </Typography>
                </Grid>
                <Grid size={1}>
                  <Typography>
                    {dayjs(row.original.created_at).format(
                      "DD/MM/YYYY, HH:MM:ss",
                    )}
                  </Typography>
                </Grid>
              </Grid>
            ),
          }}
        />
      </Paper>
    ),
  });

  const onClear = useCallback(async () => {
    setShowSkeletonRefresh(true);
    setRowSelection({});
    setExpanded({});
    await qc.refetchQueries({ queryKey, type: "active" });
    setShowSkeletonRefresh(false);
  }, [setShowSkeletonRefresh, setRowSelection, setExpanded, qc, queryKey]);

  return (
    <TwoPaneSwimLaneLayout
      left={
        <Table
          table={table}
          leftAction={{
            searchProps: {
              placeholder: "Search your historical queries...",
            },
          }}
          rightAction={{
            sortProps: {
              fields: [{ field: "name", displayName: "Name", numeric: false }],
            },
          }}
        />
      }
      right={
        <QueryHistoryGuidance
          selectedIds={selectedRows}
          onClear={onClear}
          onRenaming={setRenamingQueryId}
        />
      }
    />
  );
};

export default QueriesTable;
