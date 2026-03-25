import { deleteDocumentById } from "../../_utils/docStore";

export const runtime = "nodejs";

export async function DELETE(_req, { params }) {
  const { id } = await params;
  if (!id) {
    return Response.json({ detail: "Missing document id" }, { status: 400 });
  }

  const result = await deleteDocumentById(id);
  if (result.status === "no-index") {
    return Response.json({ detail: "Vector index not configured" }, { status: 500 });
  }
  return Response.json({ status: "ok" });
}

