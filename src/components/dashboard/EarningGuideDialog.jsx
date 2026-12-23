import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { HelpCircle } from 'lucide-react';

const KA_ITEMS = [
  { label: 'Taking part', text: '2 points for every 30 minutes of a Keeping Active session.' },
  { label: 'Activity scores', text: 'Broad jump, squats, press-ups, shuttle run and MSFT each score up to 5 points.' },
  { label: "Night's best", text: '+1 bonus per activity where you post the best result of the night.' },
  { label: 'Personal best', text: '+1 bonus per activity where you beat your own previous best.' },
  { label: 'Scored for you', text: 'An instructor records and scores your session — points then show in your logbook.' },
];

const CE_ITEMS = [
  { label: 'Log your hours', text: 'Add an activity, its date and the hours you gave from My Logbook.' },
  { label: 'Approval', text: 'Hours only count once an adult instructor has approved them.' },
  { label: 'Duty roles', text: 'Duty NCO, NAAFI NCO and NAAFI Cadet earn 15 minutes of CE credit each night.' },
  { label: 'Requirements', text: '1 Star: 4h · 2 Star: 12h total · 3 Star: 28h total · 4 Star: 38h total plus an additional CE activity.' },
];

export default function EarningGuideDialog({ type = 'KA' }) {
  const isKA = type === 'KA';
  const items = isKA ? KA_ITEMS : CE_ITEMS;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="h-7 text-xs gap-1">
          <HelpCircle className="w-3 h-3" />
          How to earn
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isKA ? 'How to earn Keeping Active points' : 'How to earn Community Engagement hours'}
          </DialogTitle>
        </DialogHeader>
        <ul className="space-y-3">
          {items.map(item => (
            <li key={item.label} className="text-sm">
              <span className="font-semibold text-foreground">{item.label}</span>
              <span className="text-muted-foreground"> — {item.text}</span>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}