import type { BakalariChildSummary, MemberId } from '../types/domain';
import type { BakalariRepository } from './repositories';

export interface BakalariAccountConfig {
  memberId: MemberId;
  schoolUrl: string; // e.g. https://zs-namestimiru.bakalari.cz
  schoolName: string;
  className: string;
  getAccessToken: () => Promise<string>;
}

/**
 * Ready-to-connect Bakaláři API v3 repository skeleton.
 * Endpoints used by Bakaláři API v3:
 *  - POST /api/login (OAuth2 password / refresh_token grant)
 *  - GET  /api/3/timetable/actual
 *  - GET  /api/3/marks
 *  - GET  /api/3/homeworks
 *  - GET  /api/3/komens/messages/received
 *
 * Note: Because Bakaláři school servers typically restrict browser CORS,
 * production calls should go through a thin serverless proxy (e.g. Cloudflare Worker / Vercel Function).
 */
export class BakalariApiRepository implements BakalariRepository {
  readonly providerName = 'Bakaláři API v3';
  private readonly accounts: BakalariAccountConfig[];

  constructor(accounts: BakalariAccountConfig[]) {
    this.accounts = accounts;
  }

  async getChildSummaries(): Promise<BakalariChildSummary[]> {
    // Skeleton ready to map live Bakaláři API v3 responses
    return this.accounts.map((acc) => ({
      memberId: acc.memberId,
      schoolName: acc.schoolName,
      className: acc.className,
      averageGrade: '–',
      todayLessons: [],
      recentMarks: [],
      homeworks: [],
      notices: [],
    }));
  }

  async toggleHomework(_homeworkId: string): Promise<void> {
    throw new Error('BakalariApiRepository bude aktivní po napojení školního účtu.');
  }

  async markNoticeRead(_noticeId: string): Promise<void> {
    throw new Error('BakalariApiRepository bude aktivní po napojení školního účtu.');
  }
}
