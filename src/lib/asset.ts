/**
 * Path of a file in /public. The offline demo build serves the same files from
 * a relative folder, so it sets NEXT_PUBLIC_ASSET_PREFIX to ".".
 */
export function asset(path: string) {
  return (process.env.NEXT_PUBLIC_ASSET_PREFIX ?? "") + path;
}
