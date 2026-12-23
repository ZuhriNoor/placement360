import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/review-utils";
import {
  Banknote,
  Briefcase,
  GraduationCap,
  Linkedin,
  Users,
} from "lucide-react";

type PlacedStudent = {
  id: string;
  student_name: string;
  batch: string;
  linkedin_url: string | null;
  role: string | null;
  package: string | null;
  img_url?: string | null;
};

interface PlacedStudentsListProps {
  companyId: string;
}

export const PlacedStudentsList = ({ companyId }: PlacedStudentsListProps) => {
  const [students, setStudents] = useState<PlacedStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState<PlacedStudent | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const fetchStudents = async () => {
      if (!companyId) {
        setLoading(false);
        return;
      }

      setLoading(true);
      const { data, error } = await supabase
        .from("placed_students")
        .select("*")
        .eq("company_id", companyId)
        .order("batch", { ascending: false });

      if (cancelled) return;

      if (error) {
        console.error("Error fetching placed students:", error);
      } else if (data) {
        setStudents(data);
      }
      setLoading(false);
    };

    fetchStudents();
    return () => {
      cancelled = true;
    };
  }, [companyId]);

  const openStudent = (student: PlacedStudent) => {
    setSelectedStudent(student);
    setIsDialogOpen(true);
  };

  return (
    <section className="space-y-4" aria-labelledby="placed-students-heading">
      <div className="flex items-center gap-2.5">
        <h2 id="placed-students-heading" className="text-xl font-bold tracking-tight md:text-2xl">
          Placed Students
        </h2>
        {!loading && (
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold tabular-nums text-primary">
            {students.length}
          </span>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-start gap-4 rounded-xl border border-border bg-card p-5">
              <Skeleton className="h-12 w-12 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          ))}
        </div>
      ) : students.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-card/40 px-4 py-10 text-center">
          <Users className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">
            No placed students have been added for this company yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {students.map((student) => (
            <button
              key={student.id}
              type="button"
              onClick={() => openStudent(student)}
              className="group w-full rounded-xl border border-border bg-card p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/45 hover:bg-card-hover hover:shadow-[0_12px_30px_-18px_hsl(var(--primary)/0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:p-5"
            >
              <div className="flex items-start gap-3.5 sm:gap-4">
                <Avatar className="h-12 w-12 shrink-0 border border-border">
                  <AvatarImage src={student.img_url || undefined} alt={student.student_name} />
                  <AvatarFallback className="bg-primary/10 text-sm font-bold text-primary">
                    {getInitials(student.student_name)}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-base font-semibold transition-colors group-hover:text-primary">
                    {student.student_name}
                  </h3>
                  <div className="mt-1.5 space-y-1 text-xs text-muted-foreground sm:text-sm">
                    <div className="flex items-center gap-2">
                      <GraduationCap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Batch {student.batch}</span>
                    </div>
                    {student.role && (
                      <div className="flex items-center gap-2">
                        <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{student.role}</span>
                      </div>
                    )}
                    {student.package && (
                      <div className="flex items-center gap-2 font-medium text-primary">
                        <Banknote className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{student.package}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Student Details</DialogTitle>
            <DialogDescription>
              Placement information for this student.
            </DialogDescription>
          </DialogHeader>

          {selectedStudent && (
            <div className="flex flex-col items-center gap-5 py-2">
              <Avatar className="h-20 w-20 border-2 border-primary/20">
                <AvatarImage src={selectedStudent.img_url || undefined} alt={selectedStudent.student_name} />
                <AvatarFallback className="bg-primary/10 text-xl font-bold text-primary">
                  {getInitials(selectedStudent.student_name)}
                </AvatarFallback>
              </Avatar>

              <div className="space-y-1 text-center">
                <h3 className="text-xl font-bold">{selectedStudent.student_name}</h3>
                <p className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                  <GraduationCap className="h-4 w-4" aria-hidden="true" />
                  Batch {selectedStudent.batch}
                </p>
              </div>

              <div className="grid w-full gap-2.5">
                {selectedStudent.role && (
                  <div className="flex items-center gap-3 rounded-lg border border-border bg-secondary/50 p-3">
                    <Briefcase className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-muted-foreground">Role</p>
                      <p className="truncate text-sm font-semibold">{selectedStudent.role}</p>
                    </div>
                  </div>
                )}

                {selectedStudent.package && (
                  <div className="flex items-center gap-3 rounded-lg border border-border bg-secondary/50 p-3">
                    <Banknote className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-muted-foreground">Package</p>
                      <p className="truncate text-sm font-semibold">{selectedStudent.package}</p>
                    </div>
                  </div>
                )}

                {selectedStudent.linkedin_url && (
                  <Button asChild variant="outline" className="mt-1 w-full gap-2 border-border hover:border-primary/50">
                    <a
                      href={selectedStudent.linkedin_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Linkedin className="h-4 w-4" aria-hidden="true" />
                      View LinkedIn Profile
                    </a>
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
};
