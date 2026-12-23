import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dumbbell, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import EarningGuideDialog from '@/components/dashboard/EarningGuideDialog';
import { isReadyForAdvancement, STAR_ORDER } from '@/lib/progressUtils';
import { KA_POINT_BENCHMARKS } from '@/lib/engagementBenchmarks';

/** SVG ring showing progress of currentPoints toward a target */
function ProgressRing({ points, target, size = 88 }) {
  const r = (size - 12) / 2;
  const circ = 2 * Math.PI * r;
  const pct = target > 0 ? Math.min(1, points / target) : 0;
  const dash = pct * circ;

  return (
    <svg width={size} height={size} className="rotate-[-90deg]">
      <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={8} stroke="hsl(var(--muted))" fill="none" />
      <circle
        cx={size / 2} cy={size / 2} r={r} strokeWidth={8}
        stroke={pct >= 1 ? 'hsl(var(--chart-2))' : 'hsl(var(--primary))'}
        fill="none"
        strokeDasharray={`${dash} ${circ}`}
        strokeLinecap="round"
        style={{ transition: 'stroke-dasharray 0.5s ease' }}
      />
    </svg>
  );
}

export default function KADashboardWidget({ personnel }) {
  const pnum = personnel?.PNumber;
  const starLevel = personnel?.CurrentStarLevel;

  const { data: allEntries = [], isLoading } = useQuery({
    queryKey: ['ka-logbook-mine', pnum],
    queryFn: () => base44.entities.KA_LogBook.filter({ Name: pnum }),
    enabled: !!pnum,
  });

  const { data: syllabus = [] } = useQuery({
    queryKey: ['ka-syllabus-master'],
    queryFn: () => base44.entities.SyllabusMaster.list(),
    enabled: !!pnum,
  });

  const { data: approvedHistory = [] } = useQuery({
    queryKey: ['ka-approved-history', pnum],
    queryFn: () => base44.entities.TrainingHistory.filter({ CadetPNumber: pnum, Status: 'Approved' }),
    enabled: !!pnum,
  });

  // The star benchmarks are cumulative, so points are counted from the logbook total
  const totalPoints = allEntries.reduce((s, e) => s + (e.Points || 0), 0);

  // Keeping Active runs alongside the syllabus: once the lessons for the current
  // star level are complete, the card advances to the next level's target.
  const approvedCodes = new Set(approvedHistory.map(h => h.LessonCode));
  let kaLevel = starLevel;
  const levelIndex = STAR_ORDER.indexOf(starLevel);
  if (
    syllabus.length &&
    levelIndex >= 0 &&
    levelIndex < STAR_ORDER.length - 1 &&
    isReadyForAdvancement(starLevel, syllabus, approvedCodes, personnel)
  ) {
    kaLevel = STAR_ORDER[levelIndex + 1];
  }

  // Each benchmark sits at the next star level (Basic → 1 Star, 1 Star → 2 Star …)
  const nextIndex = STAR_ORDER.indexOf(kaLevel) + 1;
  const targetLevel = nextIndex > 0 && nextIndex < STAR_ORDER.length ? STAR_ORDER[nextIndex] : null;
  const benchmarkLevel = KA_POINT_BENCHMARKS[targetLevel] ? targetLevel : kaLevel;
  const target = KA_POINT_BENCHMARKS[benchmarkLevel] ?? KA_POINT_BENCHMARKS['3 Star'];

  if (isLoading) return null;

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Dumbbell className="w-4 h-4 text-primary" />
            Keeping Active
          </CardTitle>
          <div className="flex items-center gap-1">
            <EarningGuideDialog type="KA" />
            <Link to="/my-logbooks?tab=ka">
              <Button variant="ghost" size="sm" className="h-7 text-xs gap-1">
                Logbook <ArrowRight className="w-3 h-3" />
              </Button>
            </Link>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-5">
          {/* Progress ring — against the current benchmark */}
          <div className="relative shrink-0" style={{ width: 88, height: 88 }}>
            <ProgressRing points={totalPoints} target={target} size={88} />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-bold leading-none">{totalPoints}</span>
              <span className="text-[9px] text-muted-foreground leading-tight text-center">pts</span>
            </div>
          </div>

          {/* Text breakdown */}
          <div className="flex-1 space-y-2.5">
            <div>
              <p className="text-xs font-semibold text-foreground">
                {benchmarkLevel} Benchmark
              </p>
              <p className="text-xs text-muted-foreground">
                {totalPoints} / {target} pts
                {totalPoints >= target && (
                  <span className="ml-1.5 text-chart-2 font-semibold">✓ Target Met</span>
                )}
              </p>
              <div className="w-full bg-muted rounded-full h-1.5 mt-1">
                <div
                  className={`rounded-full h-1.5 transition-all ${totalPoints >= target ? 'bg-chart-2' : 'bg-primary'}`}
                  style={{ width: `${Math.min(100, (totalPoints / target) * 100)}%` }}
                />
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              {totalPoints >= target
                ? 'Target met — well done.'
                : `Need ${target - totalPoints} more pts to reach the ${benchmarkLevel} benchmark.`}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}