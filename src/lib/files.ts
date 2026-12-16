/** URL of a stored Appwrite file, served through our own route so permissions apply. */
export function fileUrl(kind: "school-logos" | "section-logos" | "question-media", fileId: string) {
  return `/api/files/${kind}/${fileId}`;
}
