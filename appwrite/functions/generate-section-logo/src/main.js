// Appwrite Function: generate-section-logo
// Body: {"sectionId": "..."}
// Reads the section + its grade + school, renders the tinted shield to PNG,
// stores it in the "section-logos" bucket (team-scoped permissions) and
// writes the new file id back to sections.logoFileId.
import { Client, TablesDB, Storage, ID, Permission, Role } from "node-appwrite";
import { InputFile } from "node-appwrite/file";
import { renderShieldPng } from "./render.js";

const DATABASE_ID = process.env.DATABASE_ID || "tahaddi";
const BUCKET_ID = process.env.SECTION_LOGOS_BUCKET_ID || "section-logos";

function parseBody(req) {
  if (req.bodyJson && typeof req.bodyJson === "object") return req.bodyJson;
  try {
    return JSON.parse(req.bodyText || req.body || "{}");
  } catch {
    return {};
  }
}

const handler = async ({ req, res, log, error }) => {
  const key = req.headers["x-appwrite-key"] || process.env.APPWRITE_API_KEY;
  if (!key) {
    return res.json({ ok: false, message: "لا يوجد مفتاح API للدالة" }, 500);
  }

  const client = new Client()
    .setEndpoint(process.env.APPWRITE_FUNCTION_API_ENDPOINT || process.env.APPWRITE_ENDPOINT)
    .setProject(process.env.APPWRITE_FUNCTION_PROJECT_ID || process.env.APPWRITE_PROJECT_ID)
    .setKey(key);
  const db = new TablesDB(client);
  const storage = new Storage(client);

  const { sectionId } = parseBody(req);
  if (!sectionId || typeof sectionId !== "string") {
    return res.json({ ok: false, message: "رقم الشعبة مطلوب" }, 400);
  }

  try {
    const section = await db.getRow({ databaseId: DATABASE_ID, tableId: "sections", rowId: sectionId });
    const grade = await db.getRow({ databaseId: DATABASE_ID, tableId: "grades", rowId: section.gradeId });
    const school = await db.getRow({ databaseId: DATABASE_ID, tableId: "schools", rowId: section.schoolId });

    const png = renderShieldPng({
      color: section.color,
      letter: section.letter,
      gradeName: grade.name,
    });

    const teamId = school.teamId;
    const file = await storage.createFile({
      bucketId: BUCKET_ID,
      fileId: ID.unique(),
      file: InputFile.fromBuffer(png, `section-${sectionId}.png`),
      permissions: [
        Permission.read(Role.team(teamId)),
        Permission.read(Role.label("superadmin")),
      ],
    });

    const oldFileId = section.logoFileId;
    await db.updateRow({
      databaseId: DATABASE_ID,
      tableId: "sections",
      rowId: sectionId,
      data: { logoFileId: file.$id, logoSource: "generated" },
    });

    if (oldFileId && oldFileId !== file.$id) {
      await storage.deleteFile({ bucketId: BUCKET_ID, fileId: oldFileId }).catch(() => {});
    }

    log(`section ${sectionId}: logo ${file.$id}`);
    return res.json({ ok: true, fileId: file.$id });
  } catch (e) {
    error(String(e?.message || e));
    return res.json({ ok: false, message: "تعذر توليد شعار الشعبة" }, 500);
  }
};
export default handler;
