import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { generateDevisPdf, getDefaultFilename } from "@/lib/pdf-generator";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  const body = await request.json();
  const {
    reference,
    client_name,
    client_email,
    client_phone,
    client_data,
    items,
    total_amount,
    totals,
    validity_date,
    cgv_text,
    payment_terms,
  } = body;
  if (!reference || !client_name || !Array.isArray(items))
    return NextResponse.json({ error: "reference, client_name et items requis" }, { status: 400 });
  const pdfBytesU = await generateDevisPdf({
    reference,
    client_name,
    client_email,
    client_phone,
    client_data,
    items,
    total_amount: Number(total_amount) || 0,
    totals,
    validity_date,
    cgv_text,
    payment_terms,
  });
  const filename = getDefaultFilename(reference);
  return new NextResponse(Buffer.from(pdfBytesU), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": "attachment; filename=\"" + filename + "\"",
    },
  });
}
