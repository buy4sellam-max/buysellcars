import { NextResponse } from 'next/server';
import {
  buildListingAiPrompt,
  normalizeListingType,
  type ListingExtraFields,
} from '@/types/listing';

function extractListingType(
  body: Record<string, unknown>,
  data?: Record<string, unknown>
) {
  const raw =
    body.listingType ??
    body.listing_type ??
    data?.listingType ??
    data?.listing_type ??
    (data?.extra as Record<string, unknown> | undefined)?.listing_type;
  return normalizeListingType(typeof raw === 'string' ? raw : null);
}

function extractExtra(
  body: Record<string, unknown>,
  data?: Record<string, unknown>
): Partial<ListingExtraFields> | null {
  const candidate =
    (data?.extra as Partial<ListingExtraFields> | undefined) ??
    (body.extra as Partial<ListingExtraFields> | undefined) ??
    null;

  if (candidate && typeof candidate === 'object') {
    return candidate;
  }

  if (!data || typeof data !== 'object') return null;

  return {
    part_category: typeof data.part_category === 'string' ? data.part_category : null,
    oem_code: typeof data.oem_code === 'string' ? data.oem_code : null,
    sku: typeof data.sku === 'string' ? data.sku : null,
    part_condition:
      data.part_condition === 'new' ||
      data.part_condition === 'used' ||
      data.part_condition === 'refurbished'
        ? data.part_condition
        : null,
    compatible_makes: Array.isArray(data.compatible_makes)
      ? data.compatible_makes.filter((x): x is string => typeof x === 'string')
      : [],
    compatible_models: Array.isArray(data.compatible_models)
      ? data.compatible_models.filter((x): x is string => typeof x === 'string')
      : [],
    year_from: typeof data.year_from === 'number' ? data.year_from : null,
    year_to: typeof data.year_to === 'number' ? data.year_to : null,
    delivery_available: Boolean(data.delivery_available),
  };
}

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY is not configured' },
        { status: 500 }
      );
    }

    const body = (await req.json()) as Record<string, unknown>;
    const action = typeof body.action === 'string' ? body.action : '';
    const data =
      body.data && typeof body.data === 'object'
        ? (body.data as Record<string, unknown>)
        : {};
    const query = typeof body.query === 'string' ? body.query : '';
    const cars = Array.isArray(body.cars) ? body.cars : [];

    const listingType = extractListingType(body, data);
    const extra = extractExtra(body, data);

    let prompt = '';
    let preferReviewOnMismatch = false;
    const parts: Array<Record<string, unknown>> = [];

    if (action === 'generate_description') {
      const existingNotes = [
        typeof data.notes === 'string' ? data.notes : '',
        typeof data.existingText === 'string' ? data.existingText : '',
      ]
        .filter(Boolean)
        .join(' | ');

      const aiCtx = buildListingAiPrompt({
        fn: 'description',
        listingType,
        extra,
        existingText: existingNotes || null,
      });
      preferReviewOnMismatch = aiCtx.preferReviewOnMismatch;

      prompt = `Դու պրոֆեսիոնալ փորձագետ և քոփիրայթեր ես BuySellCars.am հայտարարությունների կայքի համար։
Կազմիր գրավիչ, ազնիվ և վաճառող նկարագրություն նշված լեզվով (լռելյայն հայերեն, եթե այլ լեզու նշված չէ՝ ${
        typeof data.language === 'string' ? data.language : 'հայերեն'
      })։
Մի՛ հորինիր գոյություն չունեցող օպցիաներ, հիմնվիր միայն տրված տվյալների վրա։ Տեքստը դարձրու կառուցվածքային և հակիրճ (3-5 նախադասություն)։

Կատեգորիայի խիստ կանոններ՝
${aiCtx.prompt}

Լրացուցիչ տվյալներ՝
- Մակնիշ և մոդել՝ ${String(data.brand || '')} ${String(data.model || '')}
- Արտադրման տարեթիվ՝ ${String(data.year || '')}
- Վազք՝ ${String(data.mileage || '')}
- Շարժիչ / Վառելիք՝ ${String(data.engine || '')} ${String(data.fuel || '')}
- Փոխանցման տուփ՝ ${String(data.transmission || '')}
- Քարշակ՝ ${String(data.drive || '')}
- Պահեստամասի կատեգորիա / OEM / SKU՝ ${String(data.part_category || extra?.part_category || '')} / ${String(data.oem_code || extra?.oem_code || '')} / ${String(data.sku || extra?.sku || '')}
- Վիճակ / Լրացուցիչ՝ ${existingNotes}

Վերադարձրու միայն պատրաստի նկարագրության տեքստը՝ առանց ավելորդ նախաբանի։`;
      parts.push({ text: prompt });
    } else if (action === 'parse_search') {
      const aiCtx = buildListingAiPrompt({
        fn: 'search',
        listingType,
        extra,
        searchQuery: query,
      });

      prompt = `You are a smart, friendly Armenian automotive & parts consultant for BuySellCars.am.
User typed (may be partial word, translit Armenian, Armenian, Russian, or English): "${query}"
Listings catalog JSON: ${JSON.stringify(cars)}

Category rules from listing config:
${aiCtx.prompt}

1. Transliterate & normalize ("cleanQuery"):
- Convert Latin-script Armenian (translit) or partial words into clean, proper Armenian (or brand/model/OEM code).
- Examples: "chanaparh" -> "Ճանապարհին", "jip" -> "Ջիպ", "rastamozh" -> "Մաքսազերծված", "elant" -> "Hyundai Elantra", "bm" -> "BMW".

2. Match listings across ALL categories (car, damaged_for_parts, auction_car, parts, moto, truck, bus):
- Do NOT force non-car items into car-only rules.
- Support OEM/SKU/part searches when user looks for spare parts.

3. Write a short, helpful 1-2 sentence suggestion in Armenian ("suggestion").

Return ONLY valid raw JSON (no markdown):
{"matchedIds": [...], "listingType": "${listingType}", "cleanQuery": "...", "suggestion": "..."}`;
      parts.push({ text: prompt });
    } else if (action === 'moderate') {
      const aiCtx = buildListingAiPrompt({
        fn: 'moderation',
        listingType,
        extra,
        existingText: typeof data.description === 'string' ? data.description : '',
      });
      preferReviewOnMismatch = aiCtx.preferReviewOnMismatch;

      prompt = `Դու BuySellCars.am հայտարարությունների հարթակի AI մոդերատոր ես։
Ստուգիր հայտարարության և՛ տեքստը, և՛ բոլոր կցված նկարները՝ հաշվի առնելով ընտրված բաժինը։

Բաժնի կանոններ՝
${aiCtx.prompt}

Ընդհանուր կանոններ՝
1. Մերժիր ("approved": false) միայն եթե կա սպամ, խարդախություն, անպարկեշտ բառապաշար, վիրավորանք, արգելված ապրանք, կամ նկարները ամբողջությամբ կեղծ/կողմնակի են։
2. Եթե հայտարարությունը պահեստամասի ("parts"), վնասված մեքենայի ("damaged_for_parts"), աճուրդային մեքենայի ("auction_car"), մոտոյի ("moto"), բեռնատարի ("truck") կամ ավտոբուսի ("bus") է, ՄԻ՛ մերժիր միայն այն պատճառով, որ նկարում ամբողջական մարդատար մեքենա չէ։
3. Եթե կա կասկած կատեգորիայի/նկարի անհամապատասխանության վերաբերյալ, նշիր "needsReview": true։

Ստուգվող տվյալները՝
Բաժին՝ ${listingType}
Վերնագիր՝ ${String(data.title || '')}
Նկարագրություն՝ ${String(data.description || '')}

Պատասխանիր ՄԻԱՅՆ խիստ JSON ֆորմատով՝ առանց markdown-ի՝
{"approved": true կամ false, "needsReview": true կամ false, "reason": "եթե approved-ը false է, կարճ ու հստակ պատճառը հայերենով"}`;

      parts.push({ text: prompt });

      const urlsToCheck: string[] = Array.isArray(data.imageUrls)
        ? data.imageUrls.filter((u: unknown): u is string => typeof u === 'string' && u.length > 0)
        : typeof data.imageUrl === 'string' && data.imageUrl.length > 0
        ? [data.imageUrl]
        : [];

      if (urlsToCheck.length === 0) {
        return NextResponse.json({
          approved: false,
          needsReview: true,
          reason: 'Հայտարարությունը պետք է ունենա առնվազն մեկ նկար։',
        });
      }

      for (const url of urlsToCheck) {
        try {
          const imgRes = await fetch(url);
          if (!imgRes.ok) {
            return NextResponse.json({
              approved: false,
              needsReview: true,
              reason: 'Չհաջողվեց բեռնել նկարները ստուգման համար։ Խնդրում ենք վերբեռնել նորից։',
            });
          }
          const arrayBuffer = await imgRes.arrayBuffer();
          const base64Data = Buffer.from(arrayBuffer).toString('base64');
          const mimeType = imgRes.headers.get('content-type') || 'image/jpeg';
          parts.push({
            inline_data: {
              mime_type: mimeType,
              data: base64Data,
            },
          });
        } catch {
          return NextResponse.json({
            approved: false,
            needsReview: true,
            reason: 'Նկարների ստուգման ժամանակ սխալ առաջացավ։ Փորձեք կրկին։',
          });
        }
      }
    } else {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
        }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      if (action === 'moderate') {
        return NextResponse.json({
          approved: false,
          needsReview: true,
          reason: 'AI մոդերացիան ժամանակավորապես անհասանելի է։ Հայտարարությունը մնացել է սևագրերում։',
        });
      }
      return NextResponse.json(
        { error: result.error?.message || 'Gemini API error' },
        { status: response.status }
      );
    }

    const text = result.candidates?.[0]?.content?.parts?.[0]?.text || '';

    if (action === 'parse_search') {
      try {
        const cleaned = text.replace(/```json|```/g, '').trim();
        const parsed = JSON.parse(cleaned);
        return NextResponse.json({
          ...parsed,
          listingType: normalizeListingType(parsed?.listingType ?? listingType),
        });
      } catch {
        return NextResponse.json({ cleanQuery: '', listingType });
      }
    }

    if (action === 'moderate') {
      try {
        const cleaned = text.replace(/```json|```/g, '').trim();
        const parsed = JSON.parse(cleaned);
        const rawApproved = parsed?.approved === true;
        const needsReview =
          Boolean(parsed?.needsReview) || (!rawApproved && preferReviewOnMismatch);

        return NextResponse.json({
          approved: rawApproved,
          needsReview,
          listingType,
          reason: rawApproved
            ? ''
            : parsed?.reason || 'Հայտարարությունը չի անցել մոդերացիան։ Ստուգեք նկարներն ու տվյալները։',
        });
      } catch {
        return NextResponse.json({
          approved: false,
          needsReview: true,
          listingType,
          reason: 'Չհաջողվեց ստուգել հայտարարությունը, փորձեք կրկին։',
        });
      }
    }

    return NextResponse.json({ text: text.trim(), listingType });
  } catch (error) {
    console.error('Gemini route error:', error);
    return NextResponse.json(
      {
        approved: false,
        needsReview: true,
        error: 'Internal server error',
        reason: 'Սերվերի սխալ։ Հայտարարությունը չի հրապարակվել։',
      },
      { status: 500 }
    );
  }
}