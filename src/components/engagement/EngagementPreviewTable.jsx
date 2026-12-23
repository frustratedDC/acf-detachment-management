import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function EngagementPreviewTable({ rows, nameByPNumber }) {
  if (rows.length === 0) return null;

  return (
    <Card>
      <CardContent className="p-0">
        <div className="max-h-80 overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 sticky top-0">
              <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-2 font-medium">PNumber</th>
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium text-right">KA Points</th>
                <th className="px-4 py-2 font-medium text-right">CE Hours</th>
                <th className="px-4 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const name = nameByPNumber.get(row.PNumber);
                const problem = !row.PNumber
                  ? 'Missing PNumber'
                  : !name
                  ? 'Unknown PNumber'
                  : row.KAPoints <= 0 && row.CEHours <= 0
                  ? 'No amounts'
                  : null;
                return (
                  <tr key={index} className="border-t">
                    <td className="px-4 py-2 font-mono text-xs">{row.PNumber || '—'}</td>
                    <td className="px-4 py-2">{name || '—'}</td>
                    <td className="px-4 py-2 text-right">{row.KAPoints || 0}</td>
                    <td className="px-4 py-2 text-right">{row.CEHours || 0}</td>
                    <td className="px-4 py-2">
                      {problem ? (
                        <Badge variant="outline" className="border-destructive/40 text-destructive">{problem}</Badge>
                      ) : (
                        <Badge className="bg-chart-2/15 text-chart-2 border-0">Ready</Badge>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}