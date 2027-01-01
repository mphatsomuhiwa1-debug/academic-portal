import { apiRequest } from './client';

export interface ProgrammeModule {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  creditHours: number | null;
  yearOfStudy: number;
  periodSequence: number;
  isCompulsory: boolean;
}

interface ProgrammeModulesResponse {
  success: boolean;
  data: ProgrammeModule[];
}

export const academicApi = {
  async getMyProgrammeModules(
    accessToken: string
  ): Promise<ProgrammeModule[]> {
    const response = await apiRequest<ProgrammeModulesResponse>(
      '/academic/me/modules',
      { accessToken }
    );

    return response.data;
  },
};