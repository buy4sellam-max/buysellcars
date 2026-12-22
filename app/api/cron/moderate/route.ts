import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const maxDuration = 60;

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
}

const supabaseAdmin =
  supabaseUrl && serviceRoleKey
    ? createClient(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function hasModerationMessage(carId: string | number, prefix: string) {
  if (!supabaseAdmin) return false;
  const { data } = await supabaseAdmin
    .from('messages')
    .select('id')
    .eq('car_id', carId)
    .eq('sender_name', 'BuySellCars')
    .ilike('content', `${prefix}%`)
    .limit(1);
  return Boolean(data && data.length > 0);
}

export async function GET(req: Request) {
  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: 'Server configuration error: missing SUPABASE_SERVICE_ROLE_KEY' },
      { status: 500 }
    );
  }

  try {
    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000).toISOString();

    const { data: pendingCars, error } = await supabaseAdmin
      .from('cars')
      .select('*')
      .eq('status', 'moderation')
      .lte('created_at', twoMinutesAgo)
      .order('created_at', { ascending: true })
      .limit(5);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!pendingCars || pendingCars.length === 0) {
      return NextResponse.json({ message: 'No pending cars to moderate' });
    }

    const origin = new URL(req.url).origin;
    const results: Array<Record<string, unknown>> = [];

    for (const car of pendingCars) {
      const { data: lockedCar, error: lockError } = await supabaseAdmin
        .from('cars')
        .update({ status: 'moderating' })
        .eq('id', car.id)
        .eq('status', 'moderation')
        .select('id')
        .maybeSingle();

      if (lockError || !lockedCar) {
        continue;
      }

      const imageUrls = Array.isArray(car.images)
        ? car.images
        : car.image
        ? [car.image]
        : [];

      const carTitle =
        `${car.make || ''} ${car.model || ''} ${car.year || ''}`.trim() || 'Հայտարարություն';
      const receiverName =
        car.owner_name || car.contact_name || car.seller_name || 'Օգտատեր';

      let modRes: Response | null = null;
      let modData: { approved?: boolean; reason?: string } | null = null;
      let modFetchFailed = false;

      try {
        modRes = await fetchWithTimeout(
          `${origin}/api/gemini`,
          {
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
          },
          20000
        );

        const rawText = await modRes.text();
        modData = rawText ? JSON.parse(rawText) : null;
      } catch (fetchErr) {
        modFetchFailed = true;
        console.error('Moderation fetch failed for car', car.id, fetchErr);
      }

      if (modFetchFailed || !modRes || !modRes.ok || typeof modData?.approved !== 'boolean') {
        await supabaseAdmin
          .from('cars')
          .update({ status: 'moderation' })
          .eq('id', car.id);

        results.push({
          id: car.id,
          status: 'moderation',
          skipped: true,
          reason: modData?.reason || 'Moderation service unavailable or timed out',
        });
        continue;
      }

      if (modData.approved === true) {
        const { error: updateError } = await supabaseAdmin
          .from('cars')
          .update({ status: 'active' })
          .eq('id', car.id);

        let msgError: { message: string } | null = null;
        if (!updateError && car.user_id) {
          const alreadySent = await hasModerationMessage(car.id, '✅');
          if (!alreadySent) {
            const { error: insertMsgError } = await supabaseAdmin.from('messages').insert([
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
            msgError = insertMsgError ? { message: insertMsgError.message } : null;
          }
        }

        results.push({
          id: car.id,
          status: updateError ? 'moderation' : 'active',
          updateError: updateError?.message || null,
          messageError: msgError?.message || null,
        });
      } else {
        const rejectReason =
          modData.reason || 'Անթույլատրելի բովանդակություն կամ անհամապատասխան նկար։';

        const { error: draftError } = await supabaseAdmin.from('drafts').insert([
          {
            user_id: car.user_id,
            title: carTitle,
            data: car,
            reason: rejectReason,
          },
        ]);

        if (draftError) {
          // Չենք ջնջում cars-ից եւ չենք սպամում messages-ը, պահում ենք մեկուսացված կարգավիճակով
          await supabaseAdmin
            .from('cars')
            .update({ status: 'draft_failed' })
            .eq('id', car.id);

          results.push({
            id: car.id,
            status: 'draft_failed',
            draftError: draftError.message,
          });
          continue;
        }

        const { error: deleteError } = await supabaseAdmin
          .from('cars')
          .delete()
          .eq('id', car.id);

        let msgError: { message: string } | null = null;
        if (car.user_id) {
          const alreadySent = await hasModerationMessage(car.id, '⚠️');
          if (!alreadySent) {
            const { error: insertMsgError } = await supabaseAdmin.from('messages').insert([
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
            msgError = insertMsgError ? { message: insertMsgError.message } : null;
          }
        }

        results.push({
          id: car.id,
          status: deleteError ? 'moderating' : 'draft',
          reason: rejectReason,
          deleteError: deleteError?.message || null,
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