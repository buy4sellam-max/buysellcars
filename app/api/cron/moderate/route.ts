import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function GET(req: Request) {
  try {
    // Գտնում ենք 2 րոպեից ավելի "moderation"-ում գտնվող հայտարարությունները
    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000).toISOString();

    const { data: pendingCars, error } = await supabaseAdmin
      .from('cars')
      .select('*')
      .eq('status', 'moderation')
      .lte('created_at', twoMinutesAgo)
      .limit(5);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!pendingCars || pendingCars.length === 0) {
      return NextResponse.json({ message: 'No pending cars to moderate' });
    }

    const origin = new URL(req.url).origin;
    const results = [];

    for (const car of pendingCars) {
      const imageUrls = Array.isArray(car.images)
        ? car.images
        : car.image
        ? [car.image]
        : [];

      const carTitle = `${car.make || ''} ${car.model || ''} ${car.year || ''}`.trim();
      const receiverName =
        car.owner_name || car.contact_name || car.seller_name || 'Օգտատեր';

      const modRes = await fetch(`${origin}/api/gemini`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'moderate',
          data: {
            listingType: car.listing_type || 'car',
            title: carTitle,
            description: car.description || '',
            imageUrls,
          },
        }),
      });

      const modData = await modRes.json();

      if (modRes.ok && modData.approved === true) {
        // 1. Դարձնում ենք active
        const { error: updateError } = await supabaseAdmin
          .from('cars')
          .update({ status: 'active' })
          .eq('id', car.id);

        // 2. Ուղարկում ենք ծանուցում չատում (messages)
        const { error: msgError } = await supabaseAdmin.from('messages').insert([
          {
            car_id: car.id,
            sender_id: car.user_id,
            sender_name: 'BuySellCars',
            receiver_id: car.user_id,
            receiver_name: receiverName,
            content: `✅ Ձեր «${carTitle}» հայտարարությունը բարեհաջող անցել է մոդերացիան և արդեն հրապարակված է։`,
            is_read: false,
          },
        ]);

        results.push({
          id: car.id,
          status: 'active',
          updateError: updateError?.message || null,
          messageError: msgError?.message || null,
        });
      } else {
        const rejectReason =
          modData.reason || 'Անթույլատրելի բովանդակություն կամ անհամապատասխան նկար։';

        // 1. Մերժվեց -> ջնջում ենք cars-ից և գցում drafts
        const { error: deleteError } = await supabaseAdmin
          .from('cars')
          .delete()
          .eq('id', car.id);

        const { error: draftError } = await supabaseAdmin.from('drafts').insert([
          {
            user_id: car.user_id,
            title: carTitle,
            data: car,
            reason: rejectReason,
          },
        ]);

        // 2. Ուղարկում ենք մերժման պատճառով ծանուցում չատում (messages)
        const { error: msgError } = await supabaseAdmin.from('messages').insert([
          {
            car_id: car.id,
            sender_id: car.user_id,
            sender_name: 'BuySellCars',
            receiver_id: car.user_id,
            receiver_name: receiverName,
            content: `⚠️ Ձեր «${carTitle}» հայտարարությունը չի անցել մոդերացիան և տեղափոխվել է «Սևագրեր» բաժին։\n\nՊատճառը․ ${rejectReason}\n\nԽնդրում ենք ուղղել թերությունը և կրկին ուղարկել հրապարակման։`,
            is_read: false,
          },
        ]);

        results.push({
          id: car.id,
          status: 'draft',
          reason: rejectReason,
          deleteError: deleteError?.message || null,
          draftError: draftError?.message || null,
          messageError: msgError?.message || null,
        });
      }
    }

    return NextResponse.json({ processed: results });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Cron error' },
      { status: 500 }
    );
  }
}