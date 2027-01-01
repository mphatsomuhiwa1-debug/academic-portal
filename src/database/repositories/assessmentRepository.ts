
import { SQLiteConnection } from '../connection';

export type AssessmentStatus = 'upcoming' | 'submitted' | 'graded';

export type AssessmentCategory = {
  id: string;
  name: string;
  isSystem: boolean;
  createdAt: string;
};

export type LocalAssessment = {
  id: string;
  moduleId: string;
  moduleName: string;
  moduleCode: string;
  categoryId: string;
  categoryName: string;
  title: string;
  assessmentDate: string;
  weightPercentage: number | null;
  maximumScore: number;
  scoreAchieved: number | null;
  status: AssessmentStatus;
  feedback: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateAssessmentInput = {
  moduleId: string;
  categoryId: string;
  title: string;
  assessmentDate: string;
  weightPercentage?: number | null;
  maximumScore: number;
};

export type UpdateAssessmentInput = {
  moduleId: string;
  categoryId: string;
  title: string;
  assessmentDate: string;
  weightPercentage?: number | null;
  maximumScore: number;
};

export type AssessmentFilters = {
  moduleId?: string;
  categoryId?: string;
  status?: AssessmentStatus;
  search?: string;
};

const ASSESSMENT_SELECT = `
  SELECT
    a.id,
    a.module_id,
    m.name,
    m.code,
    a.category_id,
    c.name,
    a.title,
    a.assessment_date,
    a.weight_percentage,
    a.maximum_score,
    a.score_achieved,
    a.status,
    a.feedback,
    a.created_at,
    a.updated_at
  FROM assessments a
  INNER JOIN local_modules m ON m.id = a.module_id
  INNER JOIN assessment_categories c ON c.id = a.category_id
`;

const ASSESSMENT_COLUMNS = `
  id,
  module_id,
  category_id,
  title,
  assessment_date,
  weight_percentage,
  maximum_score,
  score_achieved,
  status,
  feedback,
  created_at,
  updated_at
`;

function mapAssessment(row: unknown[]): LocalAssessment {
  return {
    id: String(row[0]),
    moduleId: String(row[1]),
    moduleName: String(row[2]),
    moduleCode: String(row[3]),
    categoryId: String(row[4]),
    categoryName: String(row[5]),
    title: String(row[6]),
    assessmentDate: String(row[7]),
    weightPercentage:
      row[8] === null ? null : Number(row[8]),
    maximumScore: Number(row[9]),
    scoreAchieved:
      row[10] === null ? null : Number(row[10]),
    status: String(row[11]) as AssessmentStatus,
    feedback: row[12] === null ? null : String(row[12]),
    createdAt: String(row[13]),
    updatedAt: String(row[14]),
  };
}

function mapCategory(row: unknown[]): AssessmentCategory {
  return {
    id: String(row[0]),
    name: String(row[1]),
    isSystem: Number(row[2]) === 1,
    createdAt: String(row[3]),
  };
}

export class AssessmentRepository {
  private readonly database: SQLiteConnection;

  constructor(database: SQLiteConnection) {
    this.database = database;
  }

  async listCategories(): Promise<AssessmentCategory[]> {
    const rows = await this.database.query(
      `
        SELECT id, name, is_system, created_at
        FROM assessment_categories
        ORDER BY name COLLATE NOCASE ASC
      `,
    );

    return rows.map(mapCategory);
  }

  async list(
    filters: AssessmentFilters = {},
  ): Promise<LocalAssessment[]> {
    const conditions: string[] = [];
    const values: (string | number | null)[] = [];

    if (filters.moduleId) {
      conditions.push('a.module_id = ?');
      values.push(filters.moduleId);
    }

    if (filters.categoryId) {
      conditions.push('a.category_id = ?');
      values.push(filters.categoryId);
    }

    if (filters.status) {
      conditions.push('a.status = ?');
      values.push(filters.status);
    }

    if (filters.search?.trim()) {
      conditions.push(
        '(a.title LIKE ? OR m.name LIKE ? OR m.code LIKE ? OR c.name LIKE ?)',
      );

      const searchTerm = `%${filters.search.trim()}%`;
      values.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(' AND ')}`
      : '';

    const rows = await this.database.query(
      `
        ${ASSESSMENT_SELECT}
        ${whereClause}
        ORDER BY
          CASE WHEN a.status = 'upcoming' THEN 0
               WHEN a.status = 'submitted' THEN 1
               ELSE 2
          END,
          a.assessment_date ASC,
          a.created_at DESC
      `,
      values,
    );

    return rows.map(mapAssessment);
  }

  async findById(id: string): Promise<LocalAssessment | null> {
    const rows = await this.database.query(
      `
        ${ASSESSMENT_SELECT}
        WHERE a.id = ?
        LIMIT 1
      `,
      [id],
    );

    return rows[0] ? mapAssessment(rows[0]) : null;
  }

  async create(
    input: CreateAssessmentInput,
  ): Promise<LocalAssessment> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await this.database.query(
      `
        INSERT INTO assessments (
          id,
          module_id,
          category_id,
          title,
          assessment_date,
          weight_percentage,
          maximum_score,
          score_achieved,
          status,
          feedback,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, NULL, 'upcoming', NULL, ?, ?)
      `,
      [
        id,
        input.moduleId,
        input.categoryId,
        input.title.trim(),
        input.assessmentDate,
        input.weightPercentage ?? null,
        input.maximumScore,
        now,
        now,
      ],
    );

    const assessment = await this.findById(id);

    if (!assessment) {
      throw new Error('Failed to retrieve the created assessment.');
    }

    return assessment;
  }

  async update(
    id: string,
    input: UpdateAssessmentInput,
  ): Promise<LocalAssessment> {
    const now = new Date().toISOString();

    const rows = await this.database.query(
      `
        UPDATE assessments
        SET
          module_id = ?,
          category_id = ?,
          title = ?,
          assessment_date = ?,
          weight_percentage = ?,
          maximum_score = ?,
          updated_at = ?
        WHERE id = ?
        RETURNING ${ASSESSMENT_COLUMNS}
      `,
      [
        input.moduleId,
        input.categoryId,
        input.title.trim(),
        input.assessmentDate,
        input.weightPercentage ?? null,
        input.maximumScore,
        now,
        id,
      ],
    );

    if (!rows.length) {
      throw new Error('Assessment not found.');
    }

    const assessment = await this.findById(id);

    if (!assessment) {
      throw new Error('Unable to retrieve the updated assessment.');
    }

    return assessment;
  }

  async markSubmitted(id: string): Promise<LocalAssessment> {
    const now = new Date().toISOString();

    const rows = await this.database.query(
      `
        UPDATE assessments
        SET
          status = 'submitted',
          score_achieved = NULL,
          feedback = NULL,
          updated_at = ?
        WHERE id = ?
          AND status = 'upcoming'
        RETURNING id
      `,
      [now, id],
    );

    if (!rows.length) {
      throw new Error(
        'Assessment not found or it has already been submitted or graded.',
      );
    }

    const assessment = await this.findById(id);

    if (!assessment) {
      throw new Error('Unable to retrieve the submitted assessment.');
    }

    return assessment;
  }

  async recordGrade(
    id: string,
    scoreAchieved: number,
    feedback?: string | null,
  ): Promise<LocalAssessment> {
    const now = new Date().toISOString();

    const rows = await this.database.query(
      `
        UPDATE assessments
        SET
          status = 'graded',
          score_achieved = ?,
          feedback = ?,
          updated_at = ?
        WHERE id = ?
        RETURNING id
      `,
      [scoreAchieved, feedback ?? null, now, id],
    );

    if (!rows.length) {
      throw new Error('Assessment not found.');
    }

    const assessment = await this.findById(id);

    if (!assessment) {
      throw new Error('Unable to retrieve the graded assessment.');
    }

    return assessment;
  }

  async delete(id: string): Promise<void> {
    const rows = await this.database.query(
      `
        DELETE FROM assessments
        WHERE id = ?
        RETURNING id
      `,
      [id],
    );

    if (!rows.length) {
      throw new Error('Assessment not found.');
    }
  }
}
