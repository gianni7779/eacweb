import nodemailer from 'nodemailer';

const MAILBOX = 'info@eactechnologies.it';
const MAX_BODY_BYTES = 16_000;
const MAX_LENGTH = {
  nome: 120,
  azienda: 160,
  email: 200,
  telefono: 60,
  tipo: 120,
  macchina: 120,
  modello: 160,
  budget: 80,
  descrizione: 5_000,
};

function value(form, name) {
  const raw = form.get(name);
  return typeof raw === 'string' ? raw.trim() : '';
}

function validEmail(address) {
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(address);
}

function json(body, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request) {
  const url = new URL(request.url);
  const source = url.searchParams.get('source');
  if (source !== 'site' && source !== 'cnc' && source !== 'vision') return json({ ok: false }, 400);

  const origin = request.headers.get('origin');
  if (origin) {
    let allowed = false;
    try {
      const submittedFrom = new URL(origin);
      allowed = submittedFrom.protocol === 'https:' && (
        submittedFrom.host === url.host ||
        submittedFrom.host === 'eactechnologies.it' ||
        submittedFrom.host === 'www.eactechnologies.it'
      );
    } catch { /* An invalid Origin is rejected below. */ }
    if (!allowed) return json({ ok: false }, 403);
  }
  const length = Number(request.headers.get('content-length'));
  if (length > MAX_BODY_BYTES) return json({ ok: false }, 413);

  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ ok: false }, 400);
  }
  if (value(form, 'sito')) return json({ ok: true });

  const data = Object.fromEntries(Object.keys(MAX_LENGTH).map(key => [key, value(form, key)]));
  if (Object.entries(MAX_LENGTH).some(([key, limit]) => data[key].length > limit)) return json({ ok: false }, 400);
  if (!data.nome || !validEmail(data.email) || !data.descrizione || value(form, 'privacy') !== 'si') {
    return json({ ok: false }, 400);
  }
  if (source === 'cnc' && !data.macchina) return json({ ok: false }, 400);
  if (source === 'vision' && !data.tipo) return json({ ok: false }, 400);
  if (source === 'site' && (!data.tipo || !data.budget)) return json({ ok: false }, 400);
  if (!process.env.EAC_SMTP_PASSWORD) return json({ ok: false }, 503);

  const transporter = nodemailer.createTransport({
    host: 'ssl0.ovh.net',
    port: 465,
    secure: true,
    auth: { user: MAILBOX, pass: process.env.EAC_SMTP_PASSWORD },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 20_000,
  });
  const labels = {
    nome: 'Nome e cognome', azienda: 'Azienda', email: 'Email', telefono: 'Telefono',
    tipo: 'Richiesta', macchina: 'Macchina', modello: 'Marca, modello e controllo',
    budget: 'Budget indicativo', descrizione: 'Descrizione',
  };
  const text = [
    `Nuova richiesta dal sito EAC (${source === 'cnc' ? 'CNC' : source === 'vision' ? 'EAC Vision' : 'home'}).`,
    '',
    ...Object.entries(labels).filter(([key]) => data[key]).map(([key, label]) => `${label}: ${data[key]}`),
  ].join('\n');

  try {
    await transporter.sendMail({
      from: `EAC Technologies <${MAILBOX}>`,
      to: MAILBOX,
      replyTo: { name: data.nome, address: data.email },
      subject: `Nuova richiesta EAC ${source === 'cnc' ? 'CNC' : source === 'vision' ? 'Vision' : 'sito'}`,
      text,
    });
    return json({ ok: true });
  } catch (error) {
    console.error('EAC contact email delivery failed:', error?.code || error?.message || 'unknown error');
    return json({ ok: false }, 502);
  }
}
