import nodemailer from 'nodemailer';

const MAILBOX = 'info@eactechnologies.it';
const MAX_BODY_BYTES = 64 * 1024;

function reply(ok, status) {
  return Response.json({ ok }, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function field(form, name, max, multiline = false) {
  const raw = form.get(name);
  if (typeof raw !== 'string') return '';
  const normalized = raw.replace(/\r\n?/g, '\n').trim();
  return (multiline ? normalized : normalized.replace(/[\n\t]+/g, ' ')).slice(0, max);
}

function line(label, value) {
  return `${label}: ${value || '-'}`;
}

export default {
  async fetch(request) {
    if (request.method !== 'POST') return reply(false, 405);

    const url = new URL(request.url);
    const kind = url.searchParams.get('form');
    if (kind !== 'main' && kind !== 'cnc') return reply(false, 400);

    const origin = request.headers.get('origin');
    if (origin) {
      try {
        if (new URL(origin).host !== url.host) return reply(false, 403);
      } catch {
        return reply(false, 403);
      }
    }

    if (!request.headers.get('content-type')?.startsWith('multipart/form-data')) {
      return reply(false, 415);
    }
    if (Number(request.headers.get('content-length')) > MAX_BODY_BYTES) {
      return reply(false, 413);
    }

    let form;
    try {
      form = await request.formData();
    } catch {
      return reply(false, 400);
    }

    // La trappola invisibile evita di inoltrare richieste automatiche semplici.
    if (field(form, 'sito', 200)) return reply(true, 200);

    const nome = field(form, 'nome', 120);
    const azienda = field(form, 'azienda', 160);
    const email = field(form, 'email', 200);
    const telefono = field(form, 'telefono', 60);
    const tipo = field(form, 'tipo', 80);
    const macchina = field(form, 'macchina', 80);
    const modello = field(form, 'modello', 160);
    const budget = field(form, 'budget', 60);
    const descrizione = field(form, 'descrizione', 5000, true);
    const privacy = field(form, 'privacy', 10);

    if (!nome || !descrizione || privacy !== 'si' ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        (kind === 'cnc' && !macchina)) {
      return reply(false, 400);
    }

    if (!process.env.OVH_SMTP_PASSWORD) return reply(false, 503);

    const subject = kind === 'cnc'
      ? `EAC AlphaPilot - ${tipo || 'richiesta'}`
      : `Richiesta dal sito EAC - ${tipo || 'richiesta generica'}`;
    const lines = [
      kind === 'cnc' ? 'Nuova richiesta dal sito EAC AlphaPilot' : 'Nuova richiesta dal modulo contatti del sito EAC Technologies',
      '',
      line('Nome e cognome', nome),
      line('Azienda', azienda),
      line('Email', email),
      line('Telefono', telefono),
      line(kind === 'cnc' ? 'Interesse' : 'Tipo di progetto', tipo),
      line('Tipo di macchina CNC', macchina),
      line('Marca, modello e controllo', modello),
    ];
    if (kind === 'main') lines.push(line('Budget indicativo', budget));
    lines.push('', 'Descrizione del progetto:', descrizione, '', '--', "Per rispondere basta usare 'Rispondi': il messaggio va direttamente al cliente.");

    try {
      const transporter = nodemailer.createTransport({
        host: 'smtp.mail.ovh.net',
        port: 465,
        secure: true,
        auth: { user: MAILBOX, pass: process.env.OVH_SMTP_PASSWORD },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
      });
      await transporter.sendMail({
        from: { name: 'Sito EAC Technologies', address: MAILBOX },
        to: MAILBOX,
        replyTo: { name: nome, address: email },
        subject,
        text: lines.join('\n'),
      });
      return reply(true, 200);
    } catch (error) {
      console.error('Invio del modulo EAC non riuscito:', error?.code || error?.name || 'errore SMTP');
      return reply(false, 502);
    }
  },
};
