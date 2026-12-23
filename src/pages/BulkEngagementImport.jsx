import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { usePersonnel } from '@/lib/usePersonnel';
import { useAuth } from '@/lib/AuthContext';
import { hasAccess, ACCESS_LEVELS } from '@/lib/accessLevels';
import PageHeader from '@/components/shared/PageHeader';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Upload, Loader2, Lock, FileUp } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { parseEngagementCsv } from '@/lib/parseCsv';
import EngagementPreviewTable from '@/components/engagement/EngagementPreviewTable';

export default function BulkEngagementImport() {
  const { personnel } = usePersonnel();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const level = personnel?.AccessLevel ?? 0;
  const allowed = user?.role === 'admin' || hasAccess(level, ACCESS_LEVELS.DET_COMMANDER);

  const [rows, setRows] = useState([]);
  const [fileName, setFileName] = useState('');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState(null);

  const { data: allPersonnel = [] } = useQuery({
    queryKey: ['all-personnel'],
    queryFn: () => base44.entities.PersonnelManager.filter({}),
    enabled: allowed,
  });

  const nameByPNumber = new Map(
    allPersonnel.map(p => [p.PNumber, `${p.Rank || ''} ${p.Surname || ''}`.trim()])
  );

  const validRows = rows.filter(
    row => row.PNumber && nameByPNumber.has(row.PNumber) && (row.KAPoints > 0 || row.CEHours > 0)
  );

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const parsed = parseEngagementCsv(await file.text());
    setFileName(file.name);
    setRows(parsed);
    setResult(null);
    if (parsed.length === 0) {
      toast.error('No rows found — the file needs PNumber, KA Points and CE Hours columns');
    }
  };

  const handleImport = async () => {
    setImporting(true);
    try {
      const response = await base44.functions.invoke('bulkImportEngagement', {
        rows: validRows,
        date,
      });
      const data = response.data || {};
      if (data.error) {
        toast.error(data.error);
        return;
      }
      setResult(data);
      toast.success(`Updated ${data.kaCreated} KA logbook entries and ${data.ceCreated} CE entries`);
      queryClient.invalidateQueries();
    } finally {
      setImporting(false);
    }
  };

  if (!allowed) {
    return (
      <div>
        <PageHeader title="Bulk CE / KA Import" icon={Upload} />
        <Card>
          <CardContent className="py-12 text-center space-y-2">
            <Lock className="w-8 h-8 text-muted-foreground mx-auto" />
            <p className="font-medium">Restricted</p>
            <p className="text-sm text-muted-foreground">
              Only the Detachment Commander and admins can import engagement data.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Bulk CE / KA Import"
        description="Upload a CSV of PNumbers with KA points and CE hours to update every logbook at once"
        icon={Upload}
      />

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">1. Choose your file</CardTitle>
          <CardDescription>
            Columns: PNumber, KA Points, CE Hours. Amounts are added to each cadet's logbook as approved entries.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1">
              <Label className="text-xs">CSV file</Label>
              <div className="mt-1">
                <input
                  id="engagement-csv"
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFile}
                  className="hidden"
                />
                <Button variant="outline" asChild>
                  <label htmlFor="engagement-csv" className="cursor-pointer">
                    <FileUp className="w-4 h-4 mr-2" />{fileName || 'Select CSV file'}
                  </label>
                </Button>
              </div>
            </div>
            <div>
              <Label className="text-xs">Entry date</Label>
              <Input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="mt-1 w-full sm:w-44"
              />
            </div>
          </div>

          {rows.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-muted-foreground">
                  {validRows.length} of {rows.length} rows ready to import
                </p>
                <Button onClick={handleImport} disabled={importing || validRows.length === 0}>
                  {importing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
                  Import {validRows.length} rows
                </Button>
              </div>
              <EngagementPreviewTable rows={rows} nameByPNumber={nameByPNumber} />
            </div>
          )}

          {result && (
            <div className="rounded-lg border bg-muted/40 p-3 text-sm space-y-1">
              <p><span className="font-semibold">{result.kaCreated}</span> KA logbook entries created</p>
              <p><span className="font-semibold">{result.ceCreated}</span> CE logbook entries created</p>
              {result.unknown?.length > 0 && (
                <p className="text-destructive">
                  Not found in personnel: {result.unknown.join(', ')}
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}