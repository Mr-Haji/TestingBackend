import { IOrder } from "../../../../config/linked/types/order";

export function nowPlusHours(hours: number) {
  const now = Date.now() + 1000 * 60 * 60 * hours;
  return new Date(now);
}

export function getPreviousMonthsRange(currentDate: Date, monthsBack: number) {
  const ranges: { start_date: Date; end_date: Date }[] = [];
  const year = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();

  for (let i = monthsBack; i > 0; i--) {
    let targetMonth = currentMonth - i;
    let start_date = new Date(year, targetMonth, 1, 0, 0, 0);
    let end_date = new Date(year, targetMonth + 1, 1, 0, 0, -1);
    ranges.push({ start_date, end_date });
  }

  return ranges;
}
export function getPreviousWeeksRange(currentDate: Date, weeksBack: number) {
  // const ranges: { start_date: Date; end_date: Date }[] = [];

  // const weeksInYear = Math.floor(365 / 7);

  // const yearStart = new Date(currentDate.getFullYear(), 0, 1, 0);

  // let currentWeekIndex;

  // for (let i = 0; i < weeksInYear; i++) {
  //   const weekStartMs = yearStart.getTime() + i * 7 * 24 * 60 * 60 * 1000;
  //   const weekEndMs = yearStart.getTime() + (i + 1) * 7 * 24 * 60 * 60 * 1000;

  //   if (weekStartMs > currentDate.getTime()) continue;
  //   if (weekEndMs < currentDate.getTime()) continue;

  //   currentWeekIndex = i;
  //   break;
  // }

  // if (typeof currentWeekIndex === "undefined") throw new Error("Unable to find current week index ");

  // for (let i = weeksBack; i > 0; i--) {
  //   let targetWeek = currentWeekIndex - i;
  //   let start_date = new Date(yearStart.getTime() + targetWeek * 7 * 24 * 60 * 60 * 1000);
  //   let end_date = new Date(yearStart.getTime() + (targetWeek + 1) * 7 * 24 * 60 * 60 * 1000);
  //   ranges.push({ start_date, end_date });
  // }

  // return ranges;

  const ranges: { start_date: Date; end_date: Date }[] = [];
  const MILLISECONDS_IN_DAY = 24 * 60 * 60 * 1000;

  const yearStart = new Date(currentDate.getFullYear(), 0, 1, 0);
  const currentWeekIndex = Math.floor((currentDate.getTime() - yearStart.getTime()) / (7 * MILLISECONDS_IN_DAY));

  if (currentWeekIndex < 0) throw new Error("Invalid current week index");

  for (let i = weeksBack; i > 0; i--) {
    const targetWeek = currentWeekIndex - i;
    const start_date = new Date(yearStart.getTime() + targetWeek * 7 * MILLISECONDS_IN_DAY);
    const end_date = new Date(yearStart.getTime() + (targetWeek + 1) * 7 * MILLISECONDS_IN_DAY);
    ranges.push({ start_date, end_date });
  }

  return ranges;
}

export function statsDatePast(end_date?: Date) {
  if (!end_date) return false;
  const now = new Date();
  return now > end_date;
}

export function msBetweenDates(first_date: Date, second_date: Date, absolute_value = true) {
  const ms = new Date(first_date).getTime() - new Date(second_date).getTime();

  if (!absolute_value) return ms;
  return Math.abs(ms);
}

export function isValidDate(val: any) {
  if (!val) return false;
  let date = new Date(val);
  if (isNaN(date.getTime())) return false;
  return true;
}

export function findGreatestTime(dates: Array<Date | string | undefined>) {
  const filtered_dates = dates.filter(date => isValidDate(date)).map(val => new Date(val!));
  const greatest = filtered_dates.sort((a, b) => b.getTime() - a.getTime())[0];

  if (!greatest) return null;
  return greatest;
}

export function avg(arr: number[]) {
  return arr.reduce((sum, num) => sum + num, 0) / arr.length;
}

export function timeSpentInStatus2(status: string, timeline: IOrder["timeline"]) {
  const durations: number[] = [];

  for (let i = 0; i < timeline.length; i++) {
    const current = timeline[i];
    if (!current.startsWith(status)) continue;

    const next = timeline[i + 1];
    // if next status doesnt exist or is a duplicate
    if (next && next.startsWith(status)) continue;

    const current_time = new Date(current.split(" - ")[1]);
    if (!isValidDate(current_time)) continue;

    let next_time = next ? new Date(next.split(" - ")[1]) : new Date();
    if (!isValidDate(next_time)) continue;

    // if no next status, get time since then
    durations.push(msBetweenDates(next_time, current_time));
  }

  return durations.length ? avg(durations) : null;
}
