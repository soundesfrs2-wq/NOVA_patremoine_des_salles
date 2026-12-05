import { GoogleGenAI, Type } from '@google/genai';

// بيانات تجريبية للاختبار السريع (نبدلوها بـ PostgreSQL من بعد)
let tickets = [
  { id: 101, salle: 'Salle B12', urgence: 'urgent', delai_heures: 24, statut: 'en_retard', pannes_30j: 3, bloquant: true, cout: 15000 },
  { id: 102, salle: 'Amphi A1', urgence: 'important', delai_heures: 72, statut: 'ouvert', pannes_30j: 1, bloquant: false, cout: 8000 },
  { id: 103, salle: 'Labo Info 2', urgence: 'normal', delai_heures: 168, statut: 'ouvert', pannes_30j: 1, bloquant: false, cout: 4000 },
];

const statsOccupation = [
  { salle: 'Salle B12', reservees: 40, utilisees: 28, cout_maintenance: 35000 },
  { salle: 'Amphi A1', reservees: 60, utilisees: 54, cout_maintenance: 12000 },
  { salle: 'Labo Info 2', reservees: 30, utilisees: 12, cout_maintenance: 4000 },
];

const tools = [{
  functionDeclarations: [
    {
      name: 'get_tickets',
      description: 'يجلب قائمة تذاكر الصيانة المفتوحة مع الاستعجالية وعدد الأعطال في 30 يوماً.',
    },
    {
      name: 'planifier_ticket',
      description: 'يبرمج تدخل الصيانة لتذكرة معينة ويعين تقني وتاريخ تدخل.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          ticket_id: { type: Type.INTEGER },
          agent: { type: Type.STRING },
          date_intervention: { type: Type.STRING },
        },
        required: ['ticket_id', 'agent', 'date_intervention'],
      },
    },
    {
      name: 'get_rapport_data',
      description: 'يجلب إحصائيات الإشغال المحجوز مقابل المستعمل وتكاليف الصيانة لتوليد التقرير.',
    },
  ],
}];

function executeTool(name, args) {
  if (name === 'get_tickets') return tickets;
  if (name === 'planifier_ticket') {
    const t = tickets.find(x => x.id === args.ticket_id);
    if (!t) return { error: 'التذكرة غير موجودة' };
    t.statut = 'planifie';
    t.agent = args.agent;
    t.date_intervention = args.date_intervention;
    return { success: true, ticket: t };
  }
  if (name === 'get_rapport_data') return statsOccupation;
  return { error: 'أداة غير معروفة' };
}

export async function runMaintenanceAgent(ai, prompt) {
  const systemInstruction = `
أنت Agent ذكي لموديول الصيانة والرزنامة (R13).
قواعد العمل:
- الاستعجالية: urgent = 24h، important = 72h، normal = 7 jours.
- إذا كان pannes_30j >= 3، نبه بوضوح بوجود "عطل متكرر" (Panne récurrente).
- إذا كانت التذكرة في حالة en_retard، نبه بضرورة التصعيد (Escalade) للمسؤول ثم الأمين العام للكلية.
- أوقات العمل: الأحد إلى الخميس من 07:30 إلى 18:30 (الجمعة والسبت مغلق).
- عند طلب تقرير، اعرض جدولاً منظماً فيه: القاعة، نسبة الحجز، نسبة الاستعمال الفعلي، تكلفة الصيانة، والتوصيات.
`;

  const contents = [{ role: 'user', parts: [{ text: prompt }] }];
  let response = await ai.models.generateContent({
    model: 'gemini-3.6-flash',
    contents,
    config: { systemInstruction, tools },
  });


  while (response.functionCalls && response.functionCalls.length > 0) {
    const modelParts = response.candidates?.[0]?.content?.parts || [];
    if (modelParts.length > 0) {
      contents.push({ role: 'model', parts: modelParts });
    }

    const functionResponses = response.functionCalls.map((call) => {
      const result = executeTool(call.name, call.args || {});
      return {
        functionResponse: {
          name: call.name,
          response: { result },
        },
      };
    });

    contents.push({ role: 'user', parts: functionResponses });

    response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents,
      config: { systemInstruction, tools },
    });
  }


  return response.text;
}
