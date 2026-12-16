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
      prompt = `You are the smart AI car consultant for BuySellCars.am (Armenian car marketplace).
User search query: "${query || ''}".
The query may be in Armenian, Russian, English, or Latin transliteration of Armenian (e.g., "chanaparhic", "jip", "axjka hamar avto", "ejan avto", "karmir meqena", "avtomat").

Available cars catalog in JSON:
${JSON.stringify(cars || [])}

Analyze the user's intent and select ALL matching cars from the catalog:
- If "chanaparhic", "ճանապարհից", or "ԱՄՆ-ից" -> select cars where customs_cleared is false OR location/description mentions USA, auction, Copart, IAAI, or in transit (ճանապարհին).
- If "jip", "ջիպ", "ամենագնաց", or "SUV" -> inspect make and model (e.g., Nissan Armada, Toyota Prado, RAV4, BMW X5, Lexus RX/GX/LX, Mercedes ML/GL/GLE, Jeep, Hyundai Tucson/Santa Fe, Kia Sportage/Sorento, etc.) and select all SUVs/crossovers.
- If "axjka hamar", "աղջկա համար" -> select compact sedans/hatchbacks/crossovers, automatic transmission, or stylish/bright colors (red, white, silver, blue, etc.).
- If price, make, color, fuel, or transmission is mentioned -> match all criteria.

IMPORTANT: Return the EXACT same id values as in the provided JSON (number or string unchanged).
Respond ONLY with raw JSON (no markdown):
{"matchedIds": [...]}`;
      parts.push({ text: prompt });
    } else if (action === 'moderate') {
      prompt = `Դու BuySellCars.am ավտոհայտարարությունների հարթակի խիստ AI մոդերատորն ես։
Ստուգիր հայտարարության Ե՛Վ տեքստը, Ե՛Վ կցված նկարը (եթե նկար կցված է)։

Մերժիր հայտարարությունը ("approved": false), եթե՝
1. Նկարում պատկերված ՉԷ ավտոմեքենա, մոտոցիկլետ, բեռնատար, ավտոբուս կամ դրանց սրահը/պահեստամասը (օրինակ՝ եթե նկարում մոմ է, կահույք, սնունդ, կենդանի, սելֆի, գովազդային բաններ կամ պատահական առարկա՝ անմիջապես մերժիր)։
2. Նկարում կան կողմնակի կայքերի մեծ ջրանիշներ (watermarks), հեռախոսահամարներ կամ անպարկեշտ բովանդակություն։
3. Տեքստում կա սպամ, խարդախություն, անպարկեշտ բառապաշար, վիրավորանք, արգելված ապրանք կամ անիմաստ սիմվոլներ։

Ստուգվող տեքստը՝
Վերնագիր՝ ${data.title || ''}
Նկարագրություն՝ ${data.description || ''}

Պատասխանիր ԽԻՍՏ JSON ֆորմատով՝ առանց markdown-ի՝
{"approved": true կամ false, "reason": "կարճ և հստակ պատճառը հայերենով, եթե approved: false է, հակառակ դեպքում դատարկ տող"}`;

      parts.push({ text: prompt });

      if (data.imageUrl && typeof data.imageUrl === 'string') {
        try {
          const imgRes = await fetch(data.imageUrl);
          if (imgRes.ok) {
            const arrayBuffer = await imgRes.arrayBuffer();
            const base64Data = Buffer.from(arrayBuffer).toString('base64');
            const mimeType = imgRes.headers.get('content-type') || 'image/jpeg';
            parts.push({
              inline_data: {
                mime_type: mimeType,
                data: base64Data,
              },
            });
          }
        } catch {
          // Եթե նկարը հնարավոր չեղավ բեռնել, ստուգում ենք առնվազն տեքստը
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
        return NextResponse.json(parsed);
      } catch {
        return NextResponse.json({
          approved: false,
          reason: 'Չհաջողվեց ստուգել հայտարարությունը, փորձեք կրկին',
        });
      }
    }

    return NextResponse.json({ text: text.trim() });
  } catch (error) {
    console.error('Gemini route error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
