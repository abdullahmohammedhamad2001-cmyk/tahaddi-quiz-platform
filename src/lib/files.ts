/** URL of a stored Appwrite file, served through our own route so permissions apply. */
export function fileUrl(bucket: string, fileId: string) {
  return `/api/files/${bucket}/${fileId}`;
}
