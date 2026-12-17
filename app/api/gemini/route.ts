import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY is not configured' },
        { status: 500 }
      );
    }

    const body = await req.json();
    const { action, data, query, cars } = body;

    let prompt = '';
    const parts: Array<Record<string, unknown>> = [];

    if (action === 'generate_description') {
      prompt = `Դու պրոֆեսիոնալ ավտոփորձագետ և քոփիրայթեր ես BuySellCars.am հայտարարությունների կայքի համար։
Կազմիր գրավիչ, ազնիվ և վաճառող նկարագրություն ավտոմեքենայի հայտարարության համար նշված լեզվով (լռելյայն հայերեն, եթե այլ լեզու նշված չէ՝ ${data.language || 'հայերեն'})։
Մի հորինիր գոյություն չունեցող օպցիաներ, հիմնվիր միայն տրված տվյալների վրա։ Տեքստը դարձրու կառուցվածքային և հակիրճ (3-5 նախադասություն)։

Ավտոմեքենայի տվյալները՝
- Մակնիշ և մոդել՝ ${data.brand || ''} ${data.model || ''}
- Արտադրման տարեթիվ՝ ${data.year || ''}
- Վազք՝ ${data.mileage || ''}
- Շարժիչ / Վառելիք՝ ${data.engine || ''} ${data.fuel || ''}
- Փոխանցման տուփ՝ ${data.transmission || ''}
- Քարշակ՝ ${data.drive || ''}
- Վիճակ / Լրացուցիչ՝ ${data.notes || ''}

Վերադարձրու միայն պատրաստի նկարագրության տեքստը՝ առանց ավելորդ նախաբանի։`;
      parts.push({ text: prompt });
    } else if (action === 'parse_search') {
      prompt = `You are a smart, friendly Armenian automotive consultant for BuySellCars.am.
User typed (may be partial word, translit Armenian, Armenian, Russian, or English): "${query || ''}"
Cars catalog JSON: ${JSON.stringify(cars || [])}

1. Transliterate & normalize ("cleanQuery"):
- Convert Latin-script Armenian (translit) or partial words into clean, proper Armenian (or proper brand/model name if it's a car brand like BMW, Toyota, Hyundai).
- Examples: "chanaparh" / "chanaparhin e" -> "Ճանապարհին", "jip" -> "Ջիպ", "axjka" -> "Աղջկա մեքենա", "rastamozh" -> "Մաքսազերծված", "elant" -> "Hyundai Elantra", "bm" -> "BMW".

2. Understand partial words & slang to match cars:
- "chanaparh", "usa", "amerik", "ճանապարհ" -> cars in transit / not customs cleared (customs_cleared === false, or mention of USA/transit/ճանապարհին).
- "rastamozh", "maqs", "մաքս" -> customs_cleared === true (unless "chmaqs", "aranc", "չմաքս" -> false).
- "jip", "ջիպ", "suv" -> SUVs & crossovers only (not sedans).
- "axjka", "աղջկա", "poqr", "փոքր" -> compact city cars, automatic.
- "ekonom", "էկոնոմ", "gaz", "գազ", "hybrid", "հիբրիդ", "el" -> fuel-efficient, gas, hybrid, or electric.
- Partial brands/models/prices ("bm", "toy", "minchev 10") -> closest matching cars.

3. Write a short, helpful 1-2 sentence suggestion in Armenian ("suggestion") for the buyer.

Return ONLY valid raw JSON (no markdown):
{"matchedIds": [...], "cleanQuery": "...", "suggestion": "..."}`;
      parts.push({ text: prompt });
    } else if (action === 'moderate') {
      prompt = `Դու BuySellCars.am ավտոհայտարարությունների հարթակի խիստ և մանրակրկիտ AI մոդերատոր ես։
Ստուգիր հայտարարության և՛ տեքստը, և՛ բոլոր կցված նկարները։

Մերժիր հայտարարությունը ("approved": false), եթե՝
1. Գոնե մեկ նկարում պատկերված ՉԷ իրական ավտոմեքենա, մոտոցիկլետ, բեռնատար, ավտոբուս կամ դրա սրահը/շարժիչը (օրինակ՝ մոմ, հագուստ, սքրինշոթ, գովազդ, կողմնակի առարկա)։
2. Նկարում երևացող մեքենայի մակնիշն ու մոդելը (լոգո, լույսեր, թափք) չեն համապատասխանում հայտարարության վերնագրին/տվյալներին (օրինակ՝ Opel-ի նկարով Mercedes վաճառել)։
3. Նկարում մեքենայի գույնը, թափքի տեսակը կամ սերունդը/տարեթիվը ակնհայտորեն չեն համապատասխանում գրվածին։
4. Նկարում կան կողմնակի կայքերի մեծ ջրանիշեր (watermarks) կամ հեռախոսահամարներ։
5. Տեքստում կա սպամ, խարդախություն, անպարկեշտ բառապաշար, վիրավորանք կամ արգելված ապրանք։

Ստուգվող տվյալները՝
Վերնագիր՝ ${data.title || ''}
Նկարագրություն՝ ${data.description || ''}

Պատասխանիր ՄԻԱՅՆ խիստ JSON ֆորմատով՝ առանց markdown-ի՝
{"approved": true կամ false, "reason": "եթե false է, կարճ ու հստակ պատճառը հայերենով"}`;

      parts.push({ text: prompt });

      const urlsToCheck: string[] = Array.isArray(data.imageUrls)
        ? data.imageUrls.filter((u: unknown) => typeof u === 'string' && u.length > 0)
        : data.imageUrl && typeof data.imageUrl === 'string'
        ? [data.imageUrl]
        : [];

      if (urlsToCheck.length === 0) {
        return NextResponse.json({
          approved: false,
          reason: 'Հայտարարությունը պետք է ունենա առնվազն մեկ իրական ավտոմեքենայի նկար։',
        });
      }

      for (const url of urlsToCheck) {
        try {
          const imgRes = await fetch(url);
          if (!imgRes.ok) {
            return NextResponse.json({
              approved: false,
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
        return NextResponse.json(parsed);
      } catch {
        return NextResponse.json({ cleanQuery: '' });
      }
    }

    if (action === 'moderate') {
      try {
        const cleaned = text.replace(/```json|```/g, '').trim();
        const parsed = JSON.parse(cleaned);
        const isApproved = parsed?.approved === true;
        return NextResponse.json({
          approved: isApproved,
          reason: isApproved
            ? ''
            : parsed?.reason || 'Հայտարարությունը չի անցել մոդերացիան։ Ստուգեք նկարներն ու տվյալները։',
        });
      } catch {
        return NextResponse.json({
          approved: false,
          reason: 'Չհաջողվեց ստուգել հայտարարությունը, փորձեք կրկին։',
        });
      }
    }

    return NextResponse.json({ text: text.trim() });
  } catch (error) {
    console.error('Gemini route error:', error);
    return NextResponse.json(
      {
        approved: false,
        error: 'Internal server error',
        reason: 'Սերվերի սխալ։ Հայտարարությունը չի հրապարակվել։',
      },
      { status: 500 }
    );
  }
}