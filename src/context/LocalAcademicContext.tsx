
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import { academicSyncService } from '../database/services/academicSyncService';
import { authService } from '../api/auth.service';

import type { ReactNode } from 'react';

import { studyHubDatabase } from '../database';

import type {
  LocalModule,
  CreateModuleInput,
  UpdateModuleInput,
} from '../database/repositories/moduleRepository';

import type {
  LocalTopic,
  CreateTopicInput,
  UpdateTopicInput,
} from '../database/repositories/topicRepository';

import type {
  LocalAssessment,
  AssessmentCategory,
  CreateAssessmentInput,
  UpdateAssessmentInput,
} from '../database/repositories/assessmentRepository';

interface LocalAcademicContextType {
  modules: LocalModule[];
  topics: LocalTopic[];

  assessments: LocalAssessment[];
  assessmentCategories: AssessmentCategory[];

  isLoading: boolean;
  error: string | null;

  refreshAcademicData: () => Promise<void>;

  createModule: (input: CreateModuleInput) => Promise<LocalModule>;
  updateModule: (
    id: string,
    input: UpdateModuleInput,
  ) => Promise<LocalModule>;
  archiveModule: (id: string) => Promise<void>;

  createTopic: (input: CreateTopicInput) => Promise<LocalTopic>;
  updateTopic: (
    id: string,
    input: UpdateTopicInput,
  ) => Promise<LocalTopic>;
  archiveTopic: (id: string) => Promise<void>;

  createAssessment: (
    input: CreateAssessmentInput,
  ) => Promise<LocalAssessment>;

  updateAssessment: (
    id: string,
    input: UpdateAssessmentInput,
  ) => Promise<LocalAssessment>;

  markAssessmentSubmitted: (id: string) => Promise<LocalAssessment>;

  recordAssessmentGrade: (
    id: string,
    scoreAchieved: number,
    feedback?: string,
  ) => Promise<LocalAssessment>;

  deleteAssessment: (id: string) => Promise<void>;

  syncProgrammeModules: () => Promise<void>;
}

const LocalAcademicContext =
  createContext<LocalAcademicContextType | undefined>(undefined);

export function LocalAcademicProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [modules, setModules] = useState<LocalModule[]>([]);
  const [topics, setTopics] = useState<LocalTopic[]>([]);

  const [assessments, setAssessments] = useState<LocalAssessment[]>([]);
  const [assessmentCategories, setAssessmentCategories] = useState<
    AssessmentCategory[]
  >([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshAcademicData = useCallback(async () => {
    setError(null);

    const activeModules = await studyHubDatabase.modules.listActive();

    const [
      moduleTopics,
      localAssessments,
      categories,
    ] = await Promise.all([
      Promise.all(
        activeModules.map((module) =>
          studyHubDatabase.topicService.getModuleTopics(module.id),
        ),
      ),
      studyHubDatabase.assessments.list(),
      studyHubDatabase.assessments.listCategories(),
    ]);

    setModules(activeModules);
    setTopics(moduleTopics.flat());

    setAssessments(localAssessments);
    setAssessmentCategories(categories);
  }, []);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        await refreshAcademicData();
      } catch (err) {
        if (mounted) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load academic data.',
          );
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    void load();

    return () => {
      mounted = false;
    };
  }, [refreshAcademicData]);

  const createModule = async (input: CreateModuleInput) => {
    const module = await studyHubDatabase.modules.create(input);
    await refreshAcademicData();
    return module;
  };

  const updateModule = async (
    id: string,
    input: UpdateModuleInput,
  ) => {
    const module = await studyHubDatabase.modules.update(id, input);
    await refreshAcademicData();
    return module;
  };

  const archiveModule = async (id: string) => {
    await studyHubDatabase.modules.archive(id);
    await refreshAcademicData();
  };

  const createTopic = async (input: CreateTopicInput) => {
    const topic = await studyHubDatabase.topicService.createTopic(input);
    await refreshAcademicData();
    return topic;
  };

  const updateTopic = async (
    id: string,
    input: UpdateTopicInput,
  ) => {
    const topic = await studyHubDatabase.topics.update(id, input);
    await refreshAcademicData();
    return topic;
  };

  const archiveTopic = async (id: string) => {
    await studyHubDatabase.topics.archive(id);
    await refreshAcademicData();
  };

  const createAssessment = async (
    input: CreateAssessmentInput,
  ) => {
    const assessment = await studyHubDatabase.assessments.create(input);
    await refreshAcademicData();
    return assessment;
  };

  const updateAssessment = async (
    id: string,
    input: UpdateAssessmentInput,
  ) => {
    const assessment = await studyHubDatabase.assessments.update(
      id,
      input,
    );

    await refreshAcademicData();
    return assessment;
  };

  const markAssessmentSubmitted = async (id: string) => {
    const assessment =
      await studyHubDatabase.assessments.markSubmitted(id);

    await refreshAcademicData();
    return assessment;
  };

  const recordAssessmentGrade = async (
    id: string,
    scoreAchieved: number,
    feedback?: string,
  ) => {
    const assessment =
      await studyHubDatabase.assessments.recordGrade(
        id,
        scoreAchieved,
        feedback,
      );

    await refreshAcademicData();
    return assessment;
  };

  const deleteAssessment = async (id: string) => {
    await studyHubDatabase.assessments.delete(id);
    await refreshAcademicData();
  };

  const syncProgrammeModules = async (): Promise<void> => {
    const accessToken = authService.getAccessToken();

    if (!accessToken) {
      throw new Error('Please sign in before synchronising modules.');
    }

    await academicSyncService.syncProgrammeModules(accessToken);

    await refreshAcademicData();
  };

  return (
    <LocalAcademicContext.Provider
      value={{
        modules,
        topics,

        assessments,
        assessmentCategories,

        isLoading,
        error,

        refreshAcademicData,

        createModule,
        updateModule,
        archiveModule,

        createTopic,
        updateTopic,
        archiveTopic,

        createAssessment,
        updateAssessment,
        markAssessmentSubmitted,
        recordAssessmentGrade,
        deleteAssessment,

        syncProgrammeModules,
      }}
    >
      {children}
    </LocalAcademicContext.Provider>
  );
}

export function useLocalAcademic() {
  const context = useContext(LocalAcademicContext);

  if (!context) {
    throw new Error(
      'useLocalAcademic must be used inside LocalAcademicProvider.',
    );
  }

  return context;
}
