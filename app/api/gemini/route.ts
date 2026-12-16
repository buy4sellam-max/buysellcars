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
    const { action, data, query } = body;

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
      prompt = `Դու BuySellCars.am ավտոհայտարարությունների կայքի խելացի AI որոնման օգնականն ես։
Օգտատերը որոնման դաշտում գրել է՝ "${query || ''}"։
Հարցումը կարող է լինել հայերեն, ռուսերեն, անգլերեն կամ լատինատառ հայերեն (translit, օրինակ՝ "meqena axjka hamar", "karmir avto", "ejan avto minchev 8000", "sev jip", "avtomat")։

Վերլուծիր հարցումը և վերադարձրու ՄԻԱՅՆ JSON օբյեկտ (առանց markdown-ի) հետևյալ դաշտերով՝
{
  "make": "Մակնիշը անգլերենով (օրինակ՝ Toyota, BMW, Mercedes-Benz, Hyundai, Nissan, Kia, Audi, Honda, Ford, Chevrolet, Volkswagen, Lexus, Mazda) կամ դատարկ տող ''",
  "priceFrom": թվային արժեք կամ null,
  "priceTo": թվային արժեք կամ null,
  "onlyElectric": true կամ false,
  "customs": "cleared" կամ "not_cleared" կամ "",
  "cleanQuery": "մնացած որոնման բանալի բառը կամ դատարկ տող ''"
}

Կարևոր կանոններ՝
- Եթե օգտատերը գրել է ընդհանուր արտահայտություն (օրինակ՝ "meqena axjka hamar", "լավ մեքենա", "ընտանեկան ավտո"), cleanQuery-ն դարձրու "" (դատարկ տող), որպեսզի չսահմանափակվի տեքստով և ցույց տա համապատասխան տարբերակներ։
- Եթե նշված է գույն (օրինակ՝ "karmir avto" -> "Կարմիր", "sev" -> "Սև", "spitak" -> "Սպիտակ"), cleanQuery-ում գրիր այդ գույնը հայերենով։
- Եթե նշված է մոդել (օրինակ՝ Camry, Elantra, Sentra), գրիր cleanQuery-ում։`;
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
