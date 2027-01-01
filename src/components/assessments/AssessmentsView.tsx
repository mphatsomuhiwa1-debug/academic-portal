import { useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Plus,
  Trash2,
} from 'lucide-react';

import { useLocalAcademic } from '../../context/LocalAcademicContext';

type StatusFilter = 'all' | 'upcoming' | 'submitted' | 'graded';

export function AssessmentsView() {
  const {
    modules,
    assessments,
    assessmentCategories,
    isLoading,
    error,
    createAssessment,
    markAssessmentSubmitted,
    recordAssessmentGrade,
    deleteAssessment,
  } = useLocalAcademic();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [createOpen, setCreateOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [moduleId, setModuleId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [assessmentDate, setAssessmentDate] = useState('');
  const [weightPercentage, setWeightPercentage] = useState(15);
  const [maximumScore, setMaximumScore] = useState(100);

  const [gradingId, setGradingId] = useState<string | null>(null);
  const [scoreDraft, setScoreDraft] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const moduleMap = useMemo(
    () => new Map(modules.map((module) => [module.id, module])),
    [modules],
  );

  const statistics = useMemo(() => {
    const graded = assessments.filter(
      (assessment) => assessment.status === 'graded',
    );

    const totalWeight = graded.reduce(
      (total, assessment) => total + (assessment.weightPercentage ?? 0),
      0,
    );

    const weightedScore = graded.reduce((total, assessment) => {
      const percentage =
        assessment.scoreAchieved !== null
          ? (assessment.scoreAchieved / assessment.maximumScore) * 100
          : 0;

      return total + percentage * (assessment.weightPercentage ?? 0);
    }, 0);

    return {
      upcoming: assessments.filter(
        (assessment) => assessment.status === 'upcoming',
      ).length,
      submitted: assessments.filter(
        (assessment) => assessment.status === 'submitted',
      ).length,
      average:
        totalWeight > 0
          ? Math.round(weightedScore / totalWeight)
          : null,
    };
  }, [assessments]);

  const filtered = useMemo(() => {
    return assessments
      .filter(
        (assessment) =>
          statusFilter === 'all' ||
          assessment.status === statusFilter,
      )
      .filter(
        (assessment) =>
          moduleFilter === 'all' ||
          assessment.moduleId === moduleFilter,
      )
      .sort((a, b) =>
        a.assessmentDate.localeCompare(b.assessmentDate),
      );
  }, [assessments, statusFilter, moduleFilter]);

  const resetForm = () => {
    setTitle('');
    setModuleId(modules[0]?.id ?? '');
    setCategoryId(assessmentCategories[0]?.id ?? '');
    setAssessmentDate('');
    setWeightPercentage(15);
    setMaximumScore(100);
  };

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionError(null);

    if (!title.trim() || !moduleId || !categoryId || !assessmentDate) {
      return;
    }

    try {
      await createAssessment({
        title: title.trim(),
        moduleId,
        categoryId,
        assessmentDate,
        weightPercentage,
        maximumScore,
      });

      resetForm();
      setCreateOpen(false);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to create assessment.',
      );
    }
  };

  const handleSaveGrade = async (id: string) => {
    const score = Number(scoreDraft);
    const assessment = assessments.find((item) => item.id === id);

    if (
      !assessment ||
      scoreDraft.trim() === '' ||
      !Number.isFinite(score) ||
      score < 0 ||
      score > assessment.maximumScore
    ) {
      setActionError('Enter a valid score within the maximum score.');
      return;
    }

    try {
      setActionError(null);
      await recordAssessmentGrade(id, score);
      setGradingId(null);
      setScoreDraft('');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to save grade.',
      );
    }
  };

  const handleSubmit = async (id: string) => {
    try {
      setActionError(null);
      await markAssessmentSubmitted(id);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to update assessment.',
      );
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this assessment? This cannot be undone.')) {
      return;
    }

    try {
      setActionError(null);
      await deleteAssessment(id);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to delete assessment.',
      );
    }
  };

  const formatDate = (date: string) =>
    new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  if (isLoading) {
    return <div className="p-6 text-sm">Loading assessments...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            Assessments
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Track upcoming exams, assignments, weights and graded results.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setCreateOpen(true);
          }}
          disabled={modules.length === 0 || assessmentCategories.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Add assessment
        </button>
      </div>

      {(error || actionError) && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          {actionError || error}
        </div>
      )}

      <div className="grid grid-cols-3 divide-x rounded-xl border bg-[var(--bg-surface)]">
        <div className="p-4">
          <p className="text-xs text-[var(--text-secondary)]">Upcoming</p>
          <p className="mt-2 text-2xl font-semibold text-[var(--warning)]">
            {statistics.upcoming}
          </p>
        </div>

        <div className="p-4">
          <p className="text-xs text-[var(--text-secondary)]">Awaiting grade</p>
          <p className="mt-2 text-2xl font-semibold">
            {statistics.submitted}
          </p>
        </div>

        <div className="p-4">
          <p className="text-xs text-[var(--text-secondary)]">Weighted average</p>
          <p className="mt-2 text-2xl font-semibold text-[var(--success)]">
            {statistics.average !== null ? `${statistics.average}%` : '—'}
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto">
          {(['all', 'upcoming', 'submitted', 'graded'] as const).map(
            (status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-md px-3 py-2 text-xs capitalize ${
                  statusFilter === status
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                {status}
              </button>
            ),
          )}
        </div>

        <select
          value={moduleFilter}
          onChange={(event) => setModuleFilter(event.target.value)}
          className="rounded-lg border bg-[var(--bg-surface)] px-3 py-2 text-sm"
          aria-label="Filter by module"
        >
          <option value="all">All modules</option>
          {modules.map((module) => (
            <option key={module.id} value={module.id}>
              {module.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border bg-[var(--bg-surface)] p-10 text-center">
          <h3 className="font-semibold">No matching assessments</h3>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Add an assessment or adjust your filters.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-[var(--bg-surface)]">
          <div className="hidden grid-cols-12 gap-2 border-b bg-[var(--bg-subtle)] px-5 py-3 text-xs font-medium md:grid">
            <div className="col-span-5">Assessment</div>
            <div className="col-span-2">Due</div>
            <div className="col-span-1 text-right">Weight</div>
            <div className="col-span-2 text-center">Status</div>
            <div className="col-span-2 text-right">Actions</div>
          </div>

          <ul className="divide-y">
            {filtered.map((item) => {
              const module = moduleMap.get(item.moduleId);
              const percentage =
                item.scoreAchieved !== null
                  ? Math.round(
                      (item.scoreAchieved / item.maximumScore) * 100,
                    )
                  : null;

              return (
                <li
                  key={item.id}
                  className="grid grid-cols-1 items-center gap-3 px-5 py-4 hover:bg-[var(--bg-hover)] md:grid-cols-12 md:gap-2"
                >
                  <div className="min-w-0 md:col-span-5">
                    <p className="text-sm font-medium">{item.title}</p>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {module?.name ?? 'Unknown module'} · {item.categoryName}
                    </p>
                    {item.feedback && (
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {item.feedback}
                      </p>
                    )}
                  </div>

                  <div className="text-xs md:col-span-2">
                    <p>{formatDate(item.assessmentDate)}</p>
                    {item.status === 'upcoming' && (
                      <p className="mt-1 flex items-center gap-1 text-[var(--text-secondary)]">
                        <CalendarClock className="h-3 w-3" />
                        Upcoming
                      </p>
                    )}
                  </div>

                  <div className="font-mono text-xs md:col-span-1 md:text-right">
                    <span className="md:hidden">Weight: </span>
                    {item.weightPercentage}%
                  </div>

                  <div className="text-xs font-medium md:col-span-2 md:text-center">
                    {item.status === 'graded' ? (
                      <span className="inline-flex items-center gap-1 text-[var(--success)]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Graded ({percentage}%)
                      </span>
                    ) : (
                      <span className="capitalize">{item.status}</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 md:col-span-2 md:justify-end">
                    {gradingId === item.id ? (
                      <>
                        <input
                          type="number"
                          min={0}
                          max={item.maximumScore}
                          value={scoreDraft}
                          onChange={(event) => setScoreDraft(event.target.value)}
                          placeholder={`/${item.maximumScore}`}
                          className="w-24 rounded-md border bg-transparent px-2 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => void handleSaveGrade(item.id)}
                          className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-xs text-white"
                        >
                          Save
                        </button>
                      </>
                    ) : (
                      <>
                        {item.status === 'upcoming' && (
                          <button
                            type="button"
                            onClick={() => void handleSubmit(item.id)}
                            className="rounded-md border px-3 py-1.5 text-xs"
                          >
                            Mark submitted
                          </button>
                        )}

                        {item.status === 'submitted' && (
                          <button
                            type="button"
                            onClick={() => {
                              setActionError(null);
                              setGradingId(item.id);
                              setScoreDraft('');
                            }}
                            className="rounded-md border px-3 py-1.5 text-xs"
                          >
                            Add score
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => void handleDelete(item.id)}
                          aria-label="Delete assessment"
                          className="rounded-md p-2 text-[var(--text-muted)] hover:text-[var(--danger)]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border bg-[var(--bg-surface)] p-6 shadow-xl">
            <h3 className="text-lg font-semibold">Add assessment</h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Keep deadlines and course weightings in one place.
            </p>

            <form onSubmit={handleCreate} className="mt-5 space-y-4">
              <label className="block text-sm">
                Title
                <input
                  required
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Immunology Final Exam"
                  className="mt-1 w-full rounded-lg border bg-transparent px-3 py-2"
                />
              </label>

              <label className="block text-sm">
                Module
                <select
                  required
                  value={moduleId}
                  onChange={(event) => setModuleId(event.target.value)}
                  className="mt-1 w-full rounded-lg border bg-transparent px-3 py-2"
                >
                  <option value="">Select module</option>
                  {modules.map((module) => (
                    <option key={module.id} value={module.id}>
                      {module.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm">
                Assessment type
                <select
                  required
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  className="mt-1 w-full rounded-lg border bg-transparent px-3 py-2"
                >
                  <option value="">Select category</option>
                  {assessmentCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-sm">
                  Assessment date
                  <input
                    type="date"
                    required
                    value={assessmentDate}
                    onChange={(event) => setAssessmentDate(event.target.value)}
                    className="mt-1 w-full rounded-lg border bg-transparent px-3 py-2"
                  />
                </label>

                <label className="block text-sm">
                  Weight (%)
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={weightPercentage}
                    onChange={(event) =>
                      setWeightPercentage(Number(event.target.value))
                    }
                    className="mt-1 w-full rounded-lg border bg-transparent px-3 py-2"
                  />
                </label>
              </div>

              <label className="block text-sm">
                Maximum score
                <input
                  type="number"
                  min={1}
                  required
                  value={maximumScore}
                  onChange={(event) =>
                    setMaximumScore(Number(event.target.value))
                  }
                  className="mt-1 w-full rounded-lg border bg-transparent px-3 py-2"
                />
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-lg border px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm text-white"
                >
                  Add assessment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}