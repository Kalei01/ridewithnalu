import { lookupDriveTime, type DriveTime } from "@/lib/drive.functions";

/** Traffic older than this is read again, so with the shared answer it is never past about 5.5 minutes. */
const TRAFFIC_REFRESH_MS = 5 * 60_000;

/** A live drive time no more than ~5 min old (the lookup shares TomTom answers for 5 min). */
export async function freshDrive(ends: {
  fromLat: number;
  fromLon: number;
  toLat: number;
  toLon: number;
}): Promise<DriveTime | null> {
  let drive = await lookupDriveTime(ends);
  if (drive && Date.now() - drive.fetchedAt > TRAFFIC_REFRESH_MS)
    drive = await lookupDriveTime({ ...ends, forceRefresh: true });
  return drive;
}
