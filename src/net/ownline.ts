import type { SiteProbe, Transport } from "./transport.ts";

const SITE_ANSWERS_WITHIN_MS = 600;

interface Absence {
  noticedAt: number;
  boutCount: number;
  silent: boolean;
  ownLineWorked: boolean | null;
}

export interface Roll {
  boutCount: number;
  boutIsOn: boolean;
  away: ReadonlyMap<number, { silent: boolean }>;
  isMember: (no: number) => boolean;
}

export class OwnLine {
  private probe: SiteProbe | null = null;
  private probedAt = 0;
  private readonly absences = new Map<number, Absence>();
  private readonly transport: Transport;

  constructor(transport: Transport) {
    this.transport = transport;
  }

  get siteReached(): boolean | null {
    return this.probe?.reached ?? null;
  }

  get isInDoubt(): boolean {
    return !!this.probe && !this.siteReached;
  }

  get workedWhileOthersWereAway(): boolean | null {
    const answers = [...this.absences.values()].map((a) => a.ownLineWorked);
    if (answers.includes(false)) return false;
    return !answers.length || answers.includes(null) ? null : true;
  }

  awaitsAnswer(now: number): boolean {
    return this.probe?.reached === null && now - this.probedAt < SITE_ANSWERS_WITHIN_MS;
  }

  watch(now: number, { boutCount, boutIsOn, away, isMember }: Roll): void {
    const { absences } = this;
    for (const [no, a] of absences) {
      const returned = isMember(no) && !away.has(no);
      const removedBeforeThisBout = !away.has(no) && a.boutCount !== boutCount;
      if (returned || removedBeforeThisBout) absences.delete(no);
    }
    const noticed = [...away].filter(
      ([no, { silent }]) => !absences.has(no) || (silent && !absences.get(no)!.silent),
    );
    for (const [no, { silent }] of noticed)
      absences.set(no, { noticedAt: now, boutCount, silent, ownLineWorked: null });
    if (!boutIsOn || !away.size) this.probe = null;
    else if (!this.probe || noticed.length) this.askSite(now);
    for (const a of absences.values())
      a.ownLineWorked ??=
        this.siteReached ??
        (this.probe && now - a.noticedAt >= SITE_ANSWERS_WITHIN_MS ? false : null);
  }

  askAgain(now: number): void {
    if (this.probe) this.askSite(now);
  }

  forget(): void {
    this.probe = null;
    this.absences.clear();
  }

  private askSite(now: number): void {
    const lastWasAnswered = this.probe?.reached !== null;
    if (lastWasAnswered) this.probedAt = now;
    this.probe = this.transport.probeSite();
  }
}
