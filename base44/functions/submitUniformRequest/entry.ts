import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const SIZING_KEYS = ['HeadCircumference', 'Height', 'Chest', 'Waist', 'SeatHips', 'InnerLeg', 'BootSize'];

function text(value, max = 200) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

// Public endpoint: accepts a uniform request from the shared link / QR poster.
// It only creates a request and a notice — it never returns stored records.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));

    const pNumber = text(body?.PNumber, 40);
    const surname = text(body?.Surname, 80);
    const firstName = text(body?.FirstName, 80);
    const requestType = body?.RequestType === 'Exchange' ? 'Exchange' : 'Initial Indent';

    if (!pNumber || !surname) {
      return Response.json({ error: 'Personnel number and surname are required' }, { status: 400 });
    }

    const today = new Date().toISOString().split('T')[0];

    // Link the request to an existing personnel record when the number matches
    const matches = await base44.asServiceRole.entities.PersonnelManager.filter({ PNumber: pNumber });
    const person = matches[0] || null;
    const fullName = person
      ? [person.Rank, person.FirstName, person.Surname].filter(Boolean).join(' ')
      : [firstName, surname].filter(Boolean).join(' ');

    if (requestType === 'Exchange') {
      const itemName = text(body?.itemName, 120);
      const sizeReturning = text(body?.sizeReturning, 60);
      const newSizeRequired = text(body?.newSizeRequired, 60);
      const reasonForReturn = text(body?.reasonForReturn, 600);

      if (!itemName || !sizeReturning || !newSizeRequired || !reasonForReturn) {
        return Response.json({ error: 'All exchange fields are required' }, { status: 400 });
      }

      await base44.asServiceRole.entities.UniformRequest.create({
        PNumber: pNumber,
        RequestType: 'Exchange',
        ItemName: itemName,
        SizeReturning: sizeReturning,
        ReasonForReturn: reasonForReturn,
        Status: 'Pending',
        DateSubmitted: today,
      });

      await base44.asServiceRole.entities.ImportantNotice.create({
        Title: `Uniform Exchange Request — ${fullName} (${itemName})`,
        Body: [
          `Cadet: ${fullName} (${pNumber})`,
          'Request Type: Exchange',
          `Item: ${itemName}`,
          `Size Returning: ${sizeReturning}`,
          `New Size Required: ${newSizeRequired}`,
          `Reason: ${reasonForReturn}`,
          'Submitted from the public uniform request link.',
        ].join('\n'),
        Priority: 'Normal',
        PublishedByPNumber: pNumber,
        IsActive: true,
      });

      return Response.json({ ok: true, linked: !!person });
    }

    const sizing = {};
    for (const key of SIZING_KEYS) {
      const value = text(body?.sizing?.[key], 20);
      if (!value) return Response.json({ error: `Missing measurement: ${key}` }, { status: 400 });
      sizing[key] = value;
    }
    const isBootOrder = body?.isBootOrder === true;

    await base44.asServiceRole.entities.UniformRequest.create({
      PNumber: pNumber,
      RequestType: 'Initial Indent',
      ItemName: 'Full Initial Indent',
      Status: 'Pending',
      DateSubmitted: today,
      ReasonForReturn: isBootOrder ? 'Boot order required' : '',
    });

    if (person) {
      await base44.asServiceRole.entities.PersonnelManager.update(person.id, {
        ...sizing,
        IsBootOrder: isBootOrder,
      });
    }

    await base44.asServiceRole.entities.ImportantNotice.create({
      Title: `Uniform Indent Request — ${fullName}`,
      Body: [
        `Cadet: ${fullName} (${pNumber})`,
        'Request Type: Initial INDENT',
        `Head: ${sizing.HeadCircumference}cm, Height: ${sizing.Height}cm`,
        `Chest: ${sizing.Chest}cm, Waist: ${sizing.Waist}cm`,
        `Seat/Hips: ${sizing.SeatHips}cm, Inner Leg: ${sizing.InnerLeg}cm`,
        `Boot Size: ${sizing.BootSize}`,
        `Boot Order Required: ${isBootOrder ? 'YES' : 'No'}`,
        'Submitted from the public uniform request link.',
      ].join('\n'),
      Priority: 'Normal',
      PublishedByPNumber: pNumber,
      IsActive: true,
    });

    return Response.json({ ok: true, linked: !!person });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}