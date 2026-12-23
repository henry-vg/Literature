import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import { useTranslation } from "react-i18next";
import { textTypes } from "../texts/literaryText";

export default function TextTypeSelect({
  value,
  onChange,
}: {
  value: string | undefined;
  onChange: (type: string | undefined) => void;
}) {
  const { t } = useTranslation();

  return (
    <Select<string>
      size="small"
      displayEmpty
      value={value ?? ""}
      onChange={(event) => onChange(event.target.value || undefined)}
      inputProps={{ "aria-label": t("textTypeFilter.label") }}
    >
      <MenuItem value="">{t("textTypeFilter.any")}</MenuItem>
      {textTypes.map((type) => (
        <MenuItem key={type} value={type}>
          {t(`textType.${type}`)}
        </MenuItem>
      ))}
    </Select>
  );
}
