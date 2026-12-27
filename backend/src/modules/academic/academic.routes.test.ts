
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";

import app from "../../app.js";
import { pool } from "../../db/client.js";

describe("Academic API", () => {
  let institutionId: string;

  beforeAll(async () => {
    const response = await request(app)
      .get("/api/academic/institutions");

    expect(response.status).toBe(200);

    const institution = response.body.data.find(
      (item: { name: string }) =>
        item.name === "Metrics Demo University"
    );

    expect(institution).toBeDefined();

    institutionId = institution.id;
  });

  afterAll(async () => {
    await pool.end();
  });

  it("should return the server health status", async () => {
    const response = await request(app)
      .get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("success");
  });

  it("should return active institutions", async () => {
    const response = await request(app)
      .get("/api/academic/institutions");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(response.body.data.length).toBeGreaterThan(0);
  });

  it("should return programmes for an institution", async () => {
    const response = await request(app)
      .get(`/api/academic/institutions/${institutionId}/programmes`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.length).toBeGreaterThan(0);

    expect(response.body.data[0]).toHaveProperty("durationYears");
  });

  it("should return academic periods for an institution", async () => {
    const response = await request(app)
      .get(`/api/academic/institutions/${institutionId}/periods`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.length).toBeGreaterThan(0);

    expect(
      response.body.data.some(
        (period: { isCurrent: boolean }) => period.isCurrent
      )
    ).toBe(true);
  });

  it("should reject an invalid institution ID", async () => {
    const response = await request(app)
      .get("/api/academic/institutions/invalid-id/programmes");

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it("should reject unauthenticated academic record access", async () => {
    const response = await request(app)
      .get("/api/academic/me");

    expect(response.status).toBe(401);
  });

  it("should reject unauthenticated academic record updates", async () => {
    const response = await request(app)
      .put("/api/academic/me")
      .send({
        programmeId: "00000000-0000-4000-8000-000000000001",
        yearOfStudy: 1,
        academicPeriodId: "00000000-0000-4000-8000-000000000002",
      });

    expect(response.status).toBe(401);
  });
});
