import { getState } from "../store";

/** Demo files live in the browser as data URLs. */
export function fileUrl(_bucket: string, fileId: string) {
  return getState().files[fileId] ?? "";
}
