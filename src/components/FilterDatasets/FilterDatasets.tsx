"use client";

import useQueryBuilder from "@/hooks/useQueryBuilder";
import { Chip, Box, Tooltip, Typography } from "@mui/material";
import Title from "../Title";
import { DatasetErrors } from "@/utils/datasets";
import FilterDatasetsSkeleton from "./FilterDatasetsSkeleton";
import useHasMounted from "@/hooks/useHasMounted";
import { useEffect, useRef } from "react";

export const filterDatasetChipSx = {
  border: 1,
  borderColor: "grey.700",
  borderRadius: 10,
  minHeight: 40,
  minWidth: 100,
  px: 0.5,
  py: 2.5,
};

const FilterDatasets = () => {
  const hasMounted = useHasMounted();
  const { selectedDatasets, open, setOpen, setPreviouslySelectedDatasets } =
    useQueryBuilder((qb) => ({
      selectedDatasets: qb.selectedDatasets,
      open: qb.openSelectDatasetsPanel,
      setOpen: qb.setOpenSelectDatasetsPanel,
      setPreviouslySelectedDatasets: qb.setPreviouslySelectedDatasets,
    }));

  const noDatasets = selectedDatasets?.length === 0;
  const disabled = noDatasets && open;

  const chipRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(open);

  // Return focus to the chip when the panel closes, so keyboard users keep their place
  useEffect(() => {
    if (wasOpen.current && !open) {
      chipRef.current?.focus();
    }
    wasOpen.current = open;
  }, [open]);

  if (!hasMounted) {
    return <FilterDatasetsSkeleton />;
  }

  return (
    <Box display="flex" flexDirection="row" sx={{ gap: 2 }}>
      <Typography alignContent="center" sx={{ color: "error.main" }}>
        {noDatasets ? DatasetErrors.NO_DATASETS : undefined}
      </Typography>
      <Title centerTitleContent title="Filter Collections /" sx={{ mr: 1.5 }}>
        <Tooltip
          title={noDatasets ? DatasetErrors.NO_DATASETS : undefined}
          variant="error"
        >
          <Chip
            data-testid="filter-datasets-chip"
            ref={chipRef}
            variant={noDatasets ? "outlined" : "filled"}
            disabled={disabled}
            onClick={() => {
              setOpen(!open);
              setPreviouslySelectedDatasets(selectedDatasets);
            }}
            sx={{
              bgcolor: open && !noDatasets ? "secondary.main" : "white",
              color: open && !noDatasets ? "white" : "secondaryBlack.main",
              ...filterDatasetChipSx,
            }}
            label={
              <Box
                sx={{
                  width: "100%",
                  display: "flex",
                  alignItems: "baseline",
                  flexWrap: "nowrap",
                }}
              >
                <Chip
                  label={selectedDatasets?.length ?? 0}
                  sx={{
                    bgcolor: "tertiary.midnightBlue.main",
                    color: "tertiary.midnightBlue.contrastText",
                    borderRadius: 0.5,
                    mr: 1,
                    p: 0,
                  }}
                />
                <Typography variant="body1" color="inherit">
                  Selected
                </Typography>
              </Box>
            }
          />
        </Tooltip>
      </Title>
    </Box>
  );
};

export default FilterDatasets;
