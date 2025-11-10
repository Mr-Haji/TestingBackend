const { describe, expect, test } = require("@jest/globals");
const { getPreviousMonthsRange, getPreviousWeeksRange } = require("../dist/api/main/statistics/utils/misc");

describe("utility function works as expected fn(getPreviousMonthsRange)", () => {
  test("gets right month range", () => {
    const res = getPreviousMonthsRange(new Date("2023-03-30T10:59:59.000Z"), 2);

    expect(res[0].start_date.getTime()).toEqual(1672531200000);
    expect(res[1].start_date.getTime()).toEqual(1675209600000);
  });

  test("gets right week range", () => {
    // 14th week;
    const res = getPreviousWeeksRange(new Date("2023-04-12T10:59:59.000Z"), 2);

    // 91 days
    expect(res[1].start_date.getTime()).toEqual(new Date(2023, 3, 2, 0).getTime());
    expect(res[1].end_date.getTime()).toEqual(new Date(2023, 3, 9, 0).getTime());
    // 84 days
    expect(res[0].start_date.getTime()).toEqual(new Date(2023, 2, 26, 0).getTime());
    expect(res[0].end_date.getTime()).toEqual(new Date(2023, 3, 2, 0).getTime());
    // expect(res[1].start_date.getTime()).toEqual(1675209600000);
  });
});
