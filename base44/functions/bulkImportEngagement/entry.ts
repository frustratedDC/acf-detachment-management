import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Detachment Commander and above may import engagement data in bulk
const DC_LEVEL = 5;
const MAX_ROWS = 500;

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const isAdmin = user.role === 'admin';
    const accessLevel = Number(user.data?.AccessLevel ?? 0);
    if (!isAdmin && accessLevel < DC_LEVEL) {
      return Response.json(
        { error: 'Only the Detachment Commander or an admin can import engagement data' },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const rows = Array.isArray(body?.rows) ? body.rows : [];
    const date = typeof body?.date === 'string' && body.date
      ? body.date
      : new Date().toISOString().slice(0, 10);

    if (rows.length === 0) return Response.json({ error: 'No rows to import' }, { status: 400 });
    if (rows.length > MAX_ROWS) {
      return Response.json({ error: `Import is limited to ${MAX_ROWS} rows at a time` }, { status: 400 });
    }

    const pNumbers = [...new Set(rows.map(r => String(r?.PNumber || '').trim()).filter(Boolean))];
    if (pNumbers.length === 0) return Response.json({ error: 'No PNumbers found' }, { status: 400 });

    // One lookup for every cadet in the file
    const personnel = await base44.asServiceRole.entities.PersonnelManager.filter({
      PNumber: { $in: pNumbers },
    });
    const byPNumber = new Map(personnel.map(p => [p.PNumber, p]));

    const enteredBy = user.data?.PNumber || user.email;
    const kaRecords = [];
    const ceRecords = [];
    const unknown = [];
    const ceIncrements = new Map();

    for (const row of rows) {
      const pnum = String(row?.PNumber || '').trim();
      if (!pnum) continue;
      const cadet = byPNumber.get(pnum);
      if (!cadet) {
        unknown.push(pnum);
        continue;
      }

      const kaPoints = Number(row.KAPoints) || 0;
      const ceHours = Number(row.CEHours) || 0;

      if (kaPoints > 0) {
        kaRecords.push({
          Date: date,
          Name: pnum,
          Points: kaPoints,
          Notes: 'Bulk CSV import',
          Entered_By: enteredBy,
        });
      }

      if (ceHours > 0) {
        ceRecords.push({
          CadetPNumber: pnum,
          CadetName: `${cadet.Rank || ''} ${cadet.Surname || ''}`.trim(),
          Hours: ceHours,
          ActivityType: 'Other',
          Description: 'Bulk CSV import',
          Date: date,
          Status: 'Approved',
          ApprovedByPNumber: enteredBy,
        });
        ceIncrements.set(pnum, (ceIncrements.get(pnum) || 0) + ceHours);
      }
    }

    if (kaRecords.length) await base44.asServiceRole.entities.KA_LogBook.bulkCreate(kaRecords);
    if (ceRecords.length) await base44.asServiceRole.entities.CommunityEngagementLedger.bulkCreate(ceRecords);

    // Keep each cadet's CE hours total on their profile in step with the ledger
    const updates = [...ceIncrements.entries()].map(([pnum, hours]) => {
      const cadet = byPNumber.get(pnum);
      return { id: cadet.id, CEHours: (cadet.CEHours || 0) + hours };
    });
    if (updates.length) await base44.asServiceRole.entities.PersonnelManager.bulkUpdate(updates);

    return Response.json({
      kaCreated: kaRecords.length,
      ceCreated: ceRecords.length,
      unknown,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}