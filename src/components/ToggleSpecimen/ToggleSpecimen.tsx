import { UpdateCollectionFormValues } from "@/types/forms";
import ToggleVertical from "../ToggleVertical";

const ToggleSpecimen = ({
  label,
  disabled = false,
}: {
  label?: string;
  disabled?: boolean;
}) => {
  return (
    <ToggleVertical<UpdateCollectionFormValues>
      label={label}
      disabled={disabled}
      name="collection.specimen_enabled"
      labelTrue="Specimen Enabled"
      labelFalse="Specimen Disabled"
    />
  );
};

export default ToggleSpecimen;
