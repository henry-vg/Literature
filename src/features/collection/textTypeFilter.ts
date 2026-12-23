import type { TFunction } from "i18next";
import { foldText, textTypes } from "../texts/literaryText";

export const textTypeSearchParam = "tipo";

export function textTypeFromParam(value: string | null, t: TFunction) {
  return textTypes.find((type) => textTypeToParam(type, t) === value);
}

export function textTypeToParam(type: string | undefined, t: TFunction) {
  return type === undefined
    ? ""
    : foldText(t(`textType.${type}`)).replaceAll(" ", "-");
}
