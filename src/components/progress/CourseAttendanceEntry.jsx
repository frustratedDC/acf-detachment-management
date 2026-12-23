import React, { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { GraduationCap, Search, Save } from 'lucide-react';
import { toast } from 'sonner';
import { isCadet } from '@/lib/accessLevels';
import {
  COURSE_LEVELS, coursesForLevel, hasCompletedCourse, holdsInstructorCourse, INSTRUCTOR_ACCESS_LEVEL,
} from '@/lib/starCourses';

/**
 * Ticks attendance for star-level courses (JCIC, SCIC).
 * Courses are not syllabus lessons — attendance is stored on the cadet's
 * PersonnelManager.CompletedCourses list.
 */
export default function CourseAttendanceEntry() {
  const queryClient = useQueryClient();
  const [level, setLevel] = useState(COURSE_LEVELS[0]);
  const [search, setSearch] = useState('');
  // changes[pnum][code] = desired attended state
  const [changes, setChanges] = useState({});

  const { data: personnel = [] } = useQuery({
    queryKey: ['all-personnel'],
    queryFn: () => base44.entities.PersonnelManager.filter({}),
  });

  const courses = coursesForLevel(level);

  const cadets = useMemo(() =>
    personnel
      .filter(p => isCadet(p.AccessLevel) && (p.PersonnelStatus || 'Active') === 'Active')
      .filter(c => !search || [c.Surname, c.FirstName, c.PNumber]
        .some(v => v?.toLowerCase().includes(search.toLowerCase())))
      .sort((a, b) => (a.Surname || '').localeCompare(b.Surname || '')),
    [personnel, search]
  );

  const isTicked = (cadet, code) =>
    changes[cadet.PNumber]?.[code] ?? hasCompletedCourse(cadet, code);

  const changeCount = Object.values(changes).reduce((sum, row) => sum + Object.keys(row).length, 0);

  function toggle(cadet, code) {
    const desired = !isTicked(cadet, code);
    setChanges(prev => {
      const next = { ...prev };
      const row = { ...(next[cadet.PNumber] || {}) };

      row[code] = desired;
      // JCIC is the pre-requisite for SCIC
      const course = courses.find(c => c.Code === code);
      if (desired && course?.Requires) row[course.Requires] = true;
      if (!desired) courses.filter(c => c.Requires === code).forEach(c => { row[c.Code] = false; });

      // drop entries that already match the stored value
      Object.keys(row).forEach(c => {
        if (row[c] === hasCompletedCourse(cadet, c)) delete row[c];
      });

      if (Object.keys(row).length === 0) delete next[cadet.PNumber];
      else next[cadet.PNumber] = row;
      return next;
    });
  }

  const saveMutation = useMutation({
    mutationFn: () => {
      const updates = Object.entries(changes)
        .map(([pnum, row]) => {
          const cadet = personnel.find(p => p.PNumber === pnum);
          if (!cadet) return null;
          const codes = new Set(cadet.CompletedCourses || []);
          Object.entries(row).forEach(([code, on]) => {
            if (on) codes.add(code);
            else codes.delete(code);
          });
          const update = { id: cadet.id, CompletedCourses: [...codes] };
          // JCIC/SCIC holders carry the Cadet Instructor role and access level
          if (cadet.Type === 'Cadet' && holdsInstructorCourse({ CompletedCourses: [...codes] })) {
            update.RoleName = 'Cadet Instructor';
            if ((cadet.AccessLevel ?? 0) < INSTRUCTOR_ACCESS_LEVEL) {
              update.AccessLevel = INSTRUCTOR_ACCESS_LEVEL;
            }
          }
          return update;
        })
        .filter(Boolean);
      return base44.entities.PersonnelManager.bulkUpdate(updates);
    },
    onSuccess: () => {
      toast.success('Course attendance saved');
      setChanges({});
      queryClient.invalidateQueries({ queryKey: ['all-personnel'] });
    },
    onError: () => toast.error('Failed to save course attendance'),
  });

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <GraduationCap className="w-4 h-4 text-primary" />
          Course Attendance
        </CardTitle>
        <p className="text-xs text-muted-foreground mt-1">
          Star-level courses are attended externally and have no lessons. Tick a cadet who has attended the course.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <Label className="text-xs mb-1 block font-semibold">Star Level</Label>
            <Select value={level} onValueChange={v => { setLevel(v); setChanges({}); }}>
              <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {COURSE_LEVELS.map(sl => <SelectItem key={sl} value={sl}>{sl}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input
              placeholder="Search cadets…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-8 h-8 w-40 text-xs"
            />
          </div>
          <Button
            size="sm"
            onClick={() => saveMutation.mutate()}
            disabled={changeCount === 0 || saveMutation.isPending}
          >
            <Save className="w-4 h-4 mr-1.5" />
            {saveMutation.isPending ? 'Saving…' : `Save ${changeCount || ''} Change${changeCount !== 1 ? 's' : ''}`.trim()}
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-muted border-b">
                <th className="text-left p-3 font-semibold min-w-[160px]">Cadet</th>
                {courses.map(course => (
                  <th key={course.Code} className="p-2 text-center font-semibold min-w-[120px]">
                    <div className="flex flex-col items-center gap-0.5">
                      <span className="font-mono text-xs">{course.Code}</span>
                      <span className="text-muted-foreground font-normal" style={{ fontSize: '0.65rem' }}>
                        {course.Name.length > 24 ? course.Name.slice(0, 22) + '…' : course.Name}
                      </span>
                      <span className={`font-bold text-xs ${course.IsMandatory ? 'text-destructive' : 'text-muted-foreground'}`}>
                        {course.IsMandatory ? 'Mandatory' : 'Optional'}
                      </span>
                      {course.Requires && (
                        <span className="text-muted-foreground font-normal" style={{ fontSize: '0.65rem' }}>
                          requires {course.Requires}
                        </span>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cadets.map(cadet => (
                <tr key={cadet.PNumber} className="border-b hover:bg-muted/20">
                  <td className="p-3">
                    <span className="font-medium">{[cadet.Rank, cadet.Surname].filter(Boolean).join(' ')}</span>
                    <span className="text-muted-foreground"> · {cadet.FirstName}</span>
                    <div className="mt-0.5">
                      <Badge variant="outline" className="text-xs py-0 h-4">{cadet.CurrentStarLevel}</Badge>
                    </div>
                  </td>
                  {courses.map(course => (
                    <td key={course.Code} className="p-2 text-center">
                      <Checkbox
                        checked={isTicked(cadet, course.Code)}
                        onCheckedChange={() => toggle(cadet, course.Code)}
                        className={isTicked(cadet, course.Code) ? 'border-primary' : ''}
                      />
                    </td>
                  ))}
                </tr>
              ))}
              {cadets.length === 0 && (
                <tr>
                  <td colSpan={courses.length + 1} className="text-center py-8 text-muted-foreground">
                    No active cadets found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}