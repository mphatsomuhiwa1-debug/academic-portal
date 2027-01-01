import { academicApi } from '../../api/academic.api';
import { studyHubDatabase } from '../index';

export class AcademicSyncService {
  async syncProgrammeModules(accessToken: string) {
    // 1. Retrieve the latest modules from the backend.
    const cloudModules =
      await academicApi.getMyProgrammeModules(accessToken);

    // 2. Save or update them in the local SQLite database.
    const localModules =
      await studyHubDatabase.modules.syncFromCloud(cloudModules);

    // 3. Return the locally cached records.
    return localModules;
  }
}

export const academicSyncService = new AcademicSyncService();