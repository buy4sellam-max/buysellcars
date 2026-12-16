import { NextResponse } from "next/server";
import { Resend } from "resend";



export async function POST(req: Request) {
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { userEmail, amount } = await req.json();
    await resend.emails.send({
      from: "BuySellCars <onboarding@resend.dev>",
      to: process.env.ADMIN_EMAIL!,
      subject: "Նոր լիցքավորման հայտ՝ " + amount + " AMD",
      html: "<p>Օգտատեր <b>" + (userEmail || "Անհայտ") + "</b>-ը սեղմել է «Վճարեցի»՝ <b>" + amount + " AMD</b> (Telcell Wallet)։</p>",
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
