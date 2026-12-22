import { Concept } from "@/types/api";
import { Box, Chip, ChipProps, IconButton, Typography } from "@mui/material";
import { getDomain } from "@/utils/omop";
import { DragIndicator } from "@mui/icons-material";
import CancelIcon from "@mui/icons-material/Cancel";
import SyntheticChip from "../SyntheticChip";
import { useDraggable } from "@dnd-kit/core";

export type DraggableConfig = {
  id: string;
  data: Record<string, unknown>;
};

const ParentWrapper = ({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) => {
  if (!active) {
    return <>{children} </>;
  }

  return (
    <Box
      sx={{
        border: 1,
        p: 0.5,
        px: 1,
        borderRadius: 10,
        display: "flex",
        alignItems: "center",
        gap: 1,
        minWidth: 0,
      }}
    >
      <Typography variant="body2" sx={{ fontWeight: 500 }}>
        Parent Condition
      </Typography>
      {children}
    </Box>
  );
};

export const ConceptChip = ({
  indicateIfParent = false,
  draggable,
  concept,
  onClick,
  onDelete,
  chipSx,
  children,
}: {
  draggable?: DraggableConfig;
  indicateIfParent?: boolean;
  concept: Concept;
  onClick?: (e: React.MouseEvent) => void;
  onDelete: (e: React.MouseEvent) => void;
  chipSx?: ChipProps["sx"];
  children?: React.ReactNode;
}) => {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({
    id: draggable?.id ?? `nondraggable-${concept.concept_id}`,
    data: draggable?.data ?? {},
    disabled: !draggable,
  });

  const categoryLabel = getDomain(concept);
  const isParent = (concept?.children?.length ?? 0) > 0;
  const clickable = Boolean(onClick);

  return (
    <Box
      ref={draggable ? setNodeRef : undefined}
      role={clickable ? "button" : undefined}
      sx={{
        display: "flex",
        alignItems: "center",
        opacity: isDragging ? 0.4 : 1,
        width: "95%",
      }}
    >
      {draggable && (
        <IconButton {...listeners} {...attributes}>
          <DragIndicator fontSize="small" sx={{ cursor: "grab", mt: 0.25 }} />
        </IconButton>
      )}
      <ParentWrapper active={indicateIfParent && isParent}>
        <SyntheticChip
          isSynthetic={concept?.all_synthetic === 1}
          title="This concept is only available in synthetic data"
          sx={{ mr: 1 }}
        />
        <Chip
          sx={{
            bgcolor: indicateIfParent && isParent ? "secondary.main" : "white",
            color:
              indicateIfParent && isParent
                ? "secondary.contrastText"
                : "inherit",
            p: 2,
            borderRadius: 10,
            minWidth: 0,
            ...(clickable && {
              "&:hover": {
                boxShadow: 2,
                backgroundColor: "action.hover",
              },
            }),
            cursor: onClick ? "pointer" : "default",
            ...chipSx,
          }}
          onClick={onClick && onClick}
          label={
            <Typography noWrap title={concept.name}>
              {categoryLabel && (
                <Box component="span" sx={{ color: "grey.500" }}>
                  {`${categoryLabel} | `}
                </Box>
              )}
              {concept?.name} (
              <Box component="span" sx={{ color: "grey.500" }}>
                OMOP
              </Box>{" "}
              {concept.concept_id})
            </Typography>
          }
          variant="outlined"
        />
      </ParentWrapper>
      <IconButton
        aria-label={`Remove ${concept.name}`}
        onClick={onDelete}
        sx={{ px: 0.5, py: 0 }}
      >
        <CancelIcon />
      </IconButton>
      {children}
    </Box>
  );
};
