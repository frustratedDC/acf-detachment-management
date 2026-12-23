import React, { useState } from 'react';
import PageHeader from '@/components/shared/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { HelpCircle, Search } from 'lucide-react';
import { usePersonnel } from '@/lib/usePersonnel';
import { hasAccess } from '@/lib/accessLevels';
import { HELP_SECTIONS } from '@/lib/helpSections';

export default function HelpWiki() {
  const { personnel } = usePersonnel();
  const accessLevel = personnel?.AccessLevel ?? 0;
  const [search, setSearch] = useState('');

  const term = search.trim().toLowerCase();
  const filtered = HELP_SECTIONS
    .filter(section => hasAccess(accessLevel, section.minLevel ?? 0))
    .map(section => ({
      ...section,
      content: section.content.filter(item => item.level == null || hasAccess(accessLevel, item.level)),
    }))
    .filter(section => !term
      || section.title.toLowerCase().includes(term)
      || section.content.some(c => c.heading.toLowerCase().includes(term) || c.text.toLowerCase().includes(term))
    );

  return (
    <div>
      <PageHeader
        title="Help & Wiki"
        description="Reference guide for the ACF Training Manager"
        icon={HelpCircle}
      />

      <div className="relative mb-5">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search help topics…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground text-sm">
            No help topics match your search.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map(section => {
            const Icon = section.icon;
            return (
              <Card key={section.id} className={`border ${section.color}`}>
                <CardHeader className="pb-2 pt-4 px-4">
                  <CardTitle className={`text-sm font-bold flex items-center gap-2 ${section.headerColor}`}>
                    <Icon className="w-4 h-4 shrink-0" />
                    {section.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4 space-y-3">
                  {section.content.map((item, i) => (
                    <div key={i}>
                      <p className="text-xs font-semibold text-foreground mb-0.5">{item.heading}</p>
                      <p className="text-xs text-muted-foreground leading-relaxed">{item.text}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}