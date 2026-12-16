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
    const { action, data } = body;

    let prompt = '';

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
    } else if (action === 'moderate') {
      prompt = `Ստուգիր BuySellCars.am կայքում ավտոմեքենայի վաճառքի հայտարարության տեքստը սպամի, խարդախության, անպարկեշտ բառապաշարի, վիրավորանքների, արգելված ապրանքների կամ անիմաստ սիմվոլների առկայության համար։

Ստուգվող տեքստը՝
Վերնագիր՝ ${data.title || ''}
Նկարագրություն՝ ${data.description || ''}

Պատասխանիր ԽԻՍՏ JSON ֆորմատով՝ առանց markdown-ի՝
{"approved": true կամ false, "reason": "կարճ պատճառը հայերենով, եթե approved: false է, հակառակ դեպքում դատարկ տող"}`;
    } else {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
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

    if (action === 'moderate') {
      try {
        const cleaned = text.replace(/```json|```/g, '').trim();
        const parsed = JSON.parse(cleaned);
        return NextResponse.json(parsed);
      } catch {
        return NextResponse.json({ approved: true, reason: '' });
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