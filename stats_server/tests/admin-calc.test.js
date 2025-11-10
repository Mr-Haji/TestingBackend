const { describe, expect, test } = require("@jest/globals");
const {
  getAdminOrdersToCount,
  getAdminOrdersToTime,
  getAdminCyclesToCapital,
} = require("../dist/api/main/statistics/utils/admin");

const { findGreatestTime, timeSpentInStatus2, msBetweenDates } = require("../dist/api/main/statistics/utils/misc");

describe("admin stats calculation fn(findGreatestTime)", () => {
  const times = {
    first: new Date("2022-06-01T14:47:27.814+00:00"),
    third: new Date("2022-06-03T14:48:09.555+00:00"),
    fourth: new Date("2022-06-05T14:48:09.554+00:00"),
    second: new Date("2022-06-02T14:47:37.270+00:00"),
    fifth: new Date("2022-07-06T19:17:11.231+00:00"),
    six: undefined,
    eighth: "banan",
    seventh: "2022-07-09T19:17:11.231+00:00",
  };

  test("returns correct timestamp", () => {
    expect(findGreatestTime([times.first, times.second, times.third])).toEqual(times.third);
  });

  test("returns correct  timestamp", () => {
    expect(findGreatestTime([times.second, times.first, times.third])).toEqual(times.third);
  });

  test("returns correct  timestamp", () => {
    expect(findGreatestTime([undefined, times.seventh, times.third])).toEqual(new Date(times.seventh));
  });
});

describe("admin stats calculation fn(timeSpentInStatus2)", () => {
  const ex1 = ["draft - 1/25/2023 6:00:00 AM", "awaiting transfer - 1/25/2023 6:05:00 AM"];

  test("returns correct time between", () => {
    expect(timeSpentInStatus2("draft", ex1)).toEqual(1000 * 60 * 5);
  });

  test("returns correct time between", () => {
    const statusDate = new Date(ex1[1].split(" - ")[1]);
    const now = new Date();
    const result = timeSpentInStatus2("awaiting transfer", ex1);
    expect(result).toBeGreaterThanOrEqual(msBetweenDates(statusDate, now));
    expect(result).toBeLessThanOrEqual(msBetweenDates(statusDate, now) + 100);
  });

  const ex2 = [
    "draft - 1/25/2023 6:00:00 AM",
    "awaiting transfer - 1/25/2023 6:06:00 AM",
    "draft - 1/25/2023 6:07:00 AM",
    "awaiting transfer - 1/25/2023 6:11:00 AM",
  ];

  test("returns correct time between", () => {
    expect(timeSpentInStatus2("draft", ex2)).toEqual(1000 * 60 * 5);
  });
});

describe("admin count and time stats generate correct values", () => {
  const dummyStatOrders = require("./dummy-data").statOrders;
  const result = getAdminOrdersToCount(dummyStatOrders);

  test("count is correct", () => {
    expect(result.in_progress_orders).toEqual(1);
  });
});

describe("admin capital stats generate correct values", () => {
  const dummyCycles = require("./dummy-data").dummyCycles;
  const result = getAdminCyclesToCapital(dummyCycles);
  test("function works", () => {
    expect(result.net).toEqual(0);
  });
  // const result = (dummyStatOrders);

  // test("count is correct", () => {
  //   expect(result.count.in_progress_orders).toEqual(1);
  // });
});

/*
describe("admin stats calculation fn(getNextStatusTimestamps)", () => {
  const ex1 = {
    created: new Date("2022-06-04T14:47:27.814+00:00"),
    redrafted: new Date("2022-06-04T14:47:37.270+00:00"),
    cancelled: new Date("2022-06-04T14:48:09.555+00:00"),
    deleted: new Date("2022-06-04T14:48:09.554+00:00"),
    updated: new Date("2022-07-24T19:17:11.231+00:00"),
  };

  test("returns correct next timestamp", () => {
    expect(getNextStatusTimestamps(ex1, "created")).toEqual(ex1["redrafted"]);
  });

  const ex2 = {
    first: new Date("2022-06-01T14:47:27.814+00:00"),
    third: new Date("2022-06-03T14:48:09.555+00:00"),
    fourth: new Date("2022-06-05T14:48:09.554+00:00"),
    second: new Date("2022-06-02T14:47:37.270+00:00"),
    fifth: new Date("2022-07-06T19:17:11.231+00:00"),
    six: undefined,
    eighth: "banan",
    seventh: "2022-07-09T19:17:11.231+00:00",
  };

  test("returns correct next timestamp", () => {
    expect(getNextStatusTimestamps(ex2, "first")).toEqual(ex2["second"]);
  });
  test("returns correct next timestamp", () => {
    expect(getNextStatusTimestamps(ex2, "second")).toEqual(ex2["third"]);
  });
  test("returns correct next timestamp", () => {
    expect(getNextStatusTimestamps(ex2, "third")).toEqual(ex2["fourth"]);
  });
  test("returns correct next timestamp", () => {
    expect(getNextStatusTimestamps(ex2, "fourth")).toEqual(ex2["fifth"]);
  });
  test("returns correct next timestamp", () => {
    expect(getNextStatusTimestamps(ex2, "fifth")).toEqual(new Date(ex2["seventh"]));
  });
  test("returns correct next timestamp", () => {
    expect(getNextStatusTimestamps(ex2, "seventh")).toEqual(null);
  });
  test("returns correct next timestamp", () => {
    expect(getNextStatusTimestamps(ex2, "not_found")).toEqual(null);
  });
});
*/
